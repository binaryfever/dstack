import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { scanSource } from './lint.ts'

const root = join(import.meta.dirname, '../../..')
const script = join(root, 'skills/dstack/scripts/dstack.ts')

function runLint(cwd: string, args: string[] = []) {
	return spawnSync('node', ['--experimental-strip-types', script, 'lint', ...args], {
		cwd,
		encoding: 'utf8',
	})
}

function lintRepo(files: Record<string, string>): string {
	const dir = mkdtempSync(join(tmpdir(), 'dstack-lint-'))
	for (const [path, text] of Object.entries(files)) {
		const abs = join(dir, path)
		mkdirSync(join(abs, '..'), { recursive: true })
		writeFileSync(abs, text)
	}
	return dir
}

test('lint without a path scans the current directory', () => {
	const dir = lintRepo({
		'screen.css': 'button { min-height: 44px; }\n',
	})
	const result = runLint(dir)
	assert.equal(result.status, 0, `${result.stdout}\n${result.stderr}`)
	assert.match(result.stdout, /errors 0/)
})

test('lint extra arguments print usage and exit 2', () => {
	const result = spawnSync('node', ['--experimental-strip-types', script, 'lint', 'a', 'b'], {
		cwd: root,
		encoding: 'utf8',
	})
	assert.equal(result.status, 2)
	assert.match(result.stderr, /usage: dstack lint \[path\]/)
})

test('lint flags hard-coded hex values', () => {
	const findings = scanSource('screen.css', 'body { color: #1A73E8; }\n', new Set())
	assert.equal(findings.some((finding) => finding.kind === 'hex' && finding.message.includes('#1A73E8')), true)
})

test('lint allows hex on a CSS custom property', () => {
	const findings = scanSource('tokens.css', ':root { --color-primary: #1A73E8; }\n', new Set())
	assert.equal(findings.some((finding) => finding.kind === 'hex'), false)
})

test('lint flags unapproved fallback fonts Inter and IBM Plex Sans', () => {
	const inter = scanSource('screen.css', 'body { font-family: Inter, sans-serif; }\n', new Set())
	const plex = scanSource('screen.css', 'body { font-family: "IBM Plex Sans", sans-serif; }\n', new Set())
	assert.equal(inter.some((finding) => finding.kind === 'font' && finding.message.includes('Inter')), true)
	assert.equal(plex.some((finding) => finding.kind === 'font' && finding.message.includes('IBM Plex Sans')), true)
})

test('lint allows Inter when product-rules.md names that typeface', () => {
	const dir = lintRepo({
		'product-rules.md': '# Product rules\n\nTypeface: Inter\n',
		'screen.css': 'body { font-family: Inter, sans-serif; }\nbutton { min-height: 44px; }\n',
	})
	const result = runLint(dir)
	assert.equal(result.status, 0, `${result.stdout}\n${result.stderr}`)
	assert.doesNotMatch(result.stdout, /unapproved fallback font Inter/)
})

test('lint flags missing tabular-nums on numeric readouts', () => {
	const css = scanSource('screen.css', '.mention time { color: inherit; }\n', new Set())
	const html = scanSource('screen.html', '<time datetime="2026-12-24">3h</time>\n', new Set())
	const swift = scanSource('Screen.swift', 'Text("\\(count)").font(.body)\n', new Set())
	assert.equal(css.some((finding) => finding.kind === 'tabular'), true)
	assert.equal(html.some((finding) => finding.kind === 'tabular'), true)
	assert.equal(swift.some((finding) => finding.kind === 'tabular'), true)
})

test('lint accepts tabular-nums and monospacedDigit on numeric readouts', () => {
	const css = scanSource(
		'screen.css',
		'.mention time { font-variant-numeric: tabular-nums; }\nbutton { min-height: 44px; }\n',
		new Set(),
	)
	const swift = scanSource('Screen.swift', 'Text("\\(count)").monospacedDigit()\n', new Set())
	assert.equal(css.some((finding) => finding.kind === 'tabular'), false)
	assert.equal(swift.some((finding) => finding.kind === 'tabular'), false)
})

test('lint flags sub-44px interactive controls', () => {
	const css = scanSource('screen.css', 'button { width: 32px; height: 32px; }\n', new Set())
	const html = scanSource('screen.html', '<button style="height: 28px">Retry</button>\n', new Set())
	const jsx = scanSource('Screen.tsx', '<button className="h-8 w-8">Retry</button>\n', new Set())
	assert.equal(css.some((finding) => finding.kind === 'tap'), true)
	assert.equal(html.some((finding) => finding.kind === 'tap'), true)
	assert.equal(jsx.some((finding) => finding.kind === 'tap'), true)
})

test('lint accepts a 44px interactive control', () => {
	const findings = scanSource('screen.css', 'button { min-width: 44px; min-height: 44px; }\n', new Set())
	assert.equal(findings.some((finding) => finding.kind === 'tap'), false)
})

test('lint exits 1 and prints each finding for a dirty screen', () => {
	const dir = lintRepo({
		'screen.css': `body { color: #1b1b1b; font-family: Inter, sans-serif; }
.badge { min-width: 20px; }
button { height: 32px; }
`,
	})
	const result = runLint(dir, ['screen.css'])
	assert.equal(result.status, 1, `${result.stdout}\n${result.stderr}`)
	assert.match(result.stdout, /hard-coded hex #1b1b1b/)
	assert.match(result.stdout, /unapproved fallback font Inter/)
	assert.match(result.stdout, /tabular-nums/)
	assert.match(result.stdout, /under 44px/)
})

test('lint exits 2 for a missing path', () => {
	const dir = lintRepo({ 'screen.css': 'button { min-height: 44px; }\n' })
	const result = runLint(dir, ['missing.css'])
	assert.equal(result.status, 2)
	assert.match(result.stderr, /not a readable path/)
})

test('check still prints usage after lint is routed', () => {
	const result = spawnSync('node', ['--experimental-strip-types', script], {
		cwd: root,
		encoding: 'utf8',
	})
	assert.equal(result.status, 2)
	assert.match(result.stderr, /usage: dstack lint \[path\]/)
	assert.match(result.stderr, /usage: dstack capture --url/)
})
