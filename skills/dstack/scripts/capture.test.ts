import assert from 'node:assert/strict'
import { spawn, spawnSync } from 'node:child_process'
import { mkdtempSync, readFileSync, readdirSync } from 'node:fs'
import { createServer } from 'node:http'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'

const root = join(import.meta.dirname, '../../..')
const script = join(root, 'skills/dstack/scripts/dstack.ts')
const fixtureDir = join(import.meta.dirname, 'fixtures/capture')
const fixtureTable = join(fixtureDir, 'Screen.states.md')
const fixturePage = join(fixtureDir, 'index.html')

function pngSize(path: string): { width: number; height: number } {
	const bytes = readFileSync(path)
	assert.equal(bytes.subarray(0, 8).toString('binary'), '\x89PNG\r\n\x1a\n')
	return { width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20) }
}

function playwrightPids(): Set<number> {
	const listed = spawnSync('ps', ['-ax', '-o', 'pid=,command='], { encoding: 'utf8' })
	const pids = new Set<number>()
	for (const line of listed.stdout.split('\n')) {
		if (!/ms-playwright|chrome-headless-shell|Chromium/.test(line)) continue
		const pid = Number.parseInt(line.trim(), 10)
		if (Number.isFinite(pid)) pids.add(pid)
	}
	return pids
}

function leftoverPlaywright(before: ReadonlySet<number>): number[] {
	return [...playwrightPids()].filter((pid) => !before.has(pid))
}

async function withFixtureServer(
	run: (url: string) => Promise<void>,
	html: string | Buffer = readFileSync(fixturePage),
): Promise<void> {
	const server = createServer((request, response) => {
		if (request.url == null) {
			response.writeHead(400)
			response.end()
			return
		}
		response.writeHead(200, { 'content-type': 'text/html; charset=utf-8' })
		response.end(html)
	})
	await new Promise<void>((resolve) => {
		server.listen(0, '127.0.0.1', () => resolve())
	})
	const address = server.address()
	assert.ok(address != null && typeof address === 'object')
	try {
		await run(`http://127.0.0.1:${address.port}/`)
	} finally {
		await new Promise<void>((resolve, reject) => {
			server.close((error) => (error == null ? resolve() : reject(error)))
		})
	}
}

function runCapture(args: string[]) {
	return spawnSync('node', ['--experimental-strip-types', script, 'capture', ...args], {
		cwd: root,
		encoding: 'utf8',
	})
}

function runCaptureAsync(args: string[]): Promise<{ status: number | null; stdout: string; stderr: string }> {
	return new Promise((resolve) => {
		const child = spawn('node', ['--experimental-strip-types', script, 'capture', ...args], {
			cwd: root,
		})
		let stdout = ''
		let stderr = ''
		child.stdout.setEncoding('utf8')
		child.stderr.setEncoding('utf8')
		child.stdout.on('data', (chunk: string) => {
			stdout += chunk
		})
		child.stderr.on('data', (chunk: string) => {
			stderr += chunk
		})
		child.on('close', (status) => {
			resolve({ status, stdout, stderr })
		})
	})
}

test('capture without flags prints usage and exits 2', () => {
	const result = spawnSync('node', ['--experimental-strip-types', script, 'capture'], {
		cwd: root,
		encoding: 'utf8',
	})
	assert.equal(result.status, 2)
	assert.match(result.stderr, /usage: dstack capture --url <url> --states <path\/to\/Screen\.states\.md> --out <dir>/)
})

test('capture writes desktop, 390px, and contact-sheet PNGs and closes Chromium', async () => {
	const before = playwrightPids()
	const out = mkdtempSync(join(tmpdir(), 'dstack-capture-'))
	await withFixtureServer(async (url) => {
		const result = await runCaptureAsync(['--url', url, '--states', fixtureTable, '--out', out])
		assert.equal(result.status, 0, `${result.stdout}\n${result.stderr}`)
	})
	const names = readdirSync(out).sort()
	assert.deepEqual(names, [
		'contact-sheet.png',
		'empty-desktop.png',
		'empty-mobile.png',
		'failed-desktop.png',
		'failed-mobile.png',
		'loading-desktop.png',
		'loading-mobile.png',
		'metrics.json',
		'populated-desktop.png',
		'populated-mobile.png',
	])
	for (const state of ['empty', 'loading', 'failed', 'populated']) {
		assert.deepEqual(pngSize(join(out, `${state}-desktop.png`)), { width: 1280, height: 800 })
		assert.deepEqual(pngSize(join(out, `${state}-mobile.png`)), { width: 390, height: 844 })
	}
	const sheet = pngSize(join(out, 'contact-sheet.png'))
	assert.ok(sheet.width >= 800)
	assert.ok(sheet.height >= 800)
	const report = JSON.parse(readFileSync(join(out, 'metrics.json'), 'utf8')) as {
		tapTargetMin: number
		mobileWidth: number
		shots: Array<{
			state: string
			viewport: string
			width: number
			overflow: { viewportWidth: number; overflows: boolean }
			tapTargets: { minWidth: number; minHeight: number; failures: unknown[]; elements: Array<{ selector: string; ok: boolean }> }
			fonts: { families: string[]; elements: Array<{ fontFamily: string; text: string }> }
		}>
		summary: { ok: boolean; mobileOverflow: boolean; tapTargetFailures: number; fontFamilies: string[] }
	}
	assert.equal(report.tapTargetMin, 44)
	assert.equal(report.mobileWidth, 390)
	assert.equal(report.shots.length, 8)
	assert.equal(report.summary.ok, true)
	assert.equal(report.summary.mobileOverflow, false)
	assert.equal(report.summary.tapTargetFailures, 0)
	assert.ok(report.summary.fontFamilies.some((family) => family.includes('sans-serif')))
	for (const shot of report.shots) {
		assert.equal(shot.overflow.overflows, false)
		assert.equal(shot.tapTargets.minWidth, 44)
		assert.equal(shot.tapTargets.minHeight, 44)
		assert.deepEqual(shot.tapTargets.failures, [])
		assert.ok(shot.tapTargets.elements.some((item) => item.selector === 'button#retry' && item.ok))
		assert.ok(shot.fonts.families.some((family) => family.includes('sans-serif')))
		assert.ok(shot.fonts.elements.some((item) => item.text.includes('Capture fixture')))
		if (shot.viewport === 'mobile') {
			assert.equal(shot.width, 390)
			assert.equal(shot.overflow.viewportWidth, 390)
		}
	}
	assert.deepEqual(leftoverPlaywright(before), [])
})

test('capture reports 390px overflow, undersized tap targets, and computed font families', async () => {
	const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <title>Metrics fixture</title>
  <style>
    body { margin: 0; font-family: Georgia, serif; }
    .wide { width: 520px; height: 24px; background: #c44; }
    button { width: 20px; height: 20px; padding: 0; border: 0; }
  </style>
</head>
<body>
  <p id="copy">Named face copy.</p>
  <div class="wide" id="spill"></div>
  <button id="tiny" type="button">x</button>
</body>
</html>`
	const out = mkdtempSync(join(tmpdir(), 'dstack-capture-metrics-'))
	await withFixtureServer(async (url) => {
		const result = await runCaptureAsync(['--url', url, '--states', fixtureTable, '--out', out])
		assert.equal(result.status, 0, `${result.stdout}\n${result.stderr}`)
	}, html)
	const report = JSON.parse(readFileSync(join(out, 'metrics.json'), 'utf8')) as {
		shots: Array<{
			viewport: string
			overflow: { overflows: boolean; viewportWidth: number; elements: Array<{ selector: string }> }
			tapTargets: { failures: Array<{ selector: string; width: number; height: number }> }
			fonts: { families: string[] }
		}>
		summary: { ok: boolean; mobileOverflow: boolean; tapTargetFailures: number; fontFamilies: string[] }
	}
	assert.equal(report.summary.ok, false)
	assert.equal(report.summary.mobileOverflow, true)
	assert.ok(report.summary.tapTargetFailures > 0)
	assert.ok(report.summary.fontFamilies.some((family) => family.includes('Georgia')))
	const mobile = report.shots.filter((shot) => shot.viewport === 'mobile')
	assert.ok(mobile.length > 0)
	for (const shot of mobile) {
		assert.equal(shot.overflow.viewportWidth, 390)
		assert.equal(shot.overflow.overflows, true)
		assert.ok(shot.overflow.elements.some((item) => item.selector === 'div#spill'))
		assert.ok(shot.tapTargets.failures.some((item) => item.selector === 'button#tiny' && item.width < 44 && item.height < 44))
		assert.ok(shot.fonts.families.some((family) => family.includes('Georgia')))
	}
})

test('capture exits non-zero when the server is down and still closes Chromium', () => {
	const before = playwrightPids()
	const out = mkdtempSync(join(tmpdir(), 'dstack-capture-down-'))
	const result = runCapture([
		'--url',
		'http://127.0.0.1:1/',
		'--states',
		fixtureTable,
		'--out',
		out,
	])
	assert.notEqual(result.status, 0)
	assert.deepEqual(leftoverPlaywright(before), [])
})

test('check still grades a table after capture is routed', () => {
	const result = spawnSync('node', ['--experimental-strip-types', script], {
		cwd: root,
		encoding: 'utf8',
	})
	assert.equal(result.status, 2)
	assert.match(result.stderr, /usage: dstack check \[table.states.md\]/)
	assert.match(result.stderr, /usage: dstack capture --url/)
})
