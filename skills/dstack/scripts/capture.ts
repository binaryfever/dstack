import { existsSync, mkdirSync, readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { chromium, type Browser, type Page } from 'playwright'
import {
	REQUIRED_STATES,
	UI_STATES,
	parseTable,
	tablePath,
	type UiState,
} from './model.ts'

const DESKTOP = { name: 'desktop', width: 1280, height: 800 } as const
const MOBILE = { name: 'mobile', width: 390, height: 844 } as const
const VIEWPORTS = [DESKTOP, MOBILE] as const

type Viewport = (typeof VIEWPORTS)[number]

type CaptureArgs = {
	url: string
	states: string
	out: string
}

type Shot = {
	state: UiState
	viewport: Viewport
	path: string
}

let activeBrowser: Browser | null = null

async function closeActiveBrowser(): Promise<void> {
	const browser = activeBrowser
	activeBrowser = null
	if (browser == null) return
	await browser.close().catch(() => undefined)
}

function installBrowserCleanup(): void {
	const stop = (): void => {
		void closeActiveBrowser().finally(() => {
			process.exit(1)
		})
	}
	process.once('SIGINT', stop)
	process.once('SIGTERM', stop)
	process.once('uncaughtException', (error) => {
		process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`)
		stop()
	})
	process.once('unhandledRejection', (error) => {
		process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`)
		stop()
	})
}

function parseCaptureArgs(argv: readonly string[]): CaptureArgs | null {
	let url: string | null = null
	let states: string | null = null
	let out: string | null = null
	for (let i = 0; i < argv.length; i++) {
		const arg = argv[i]
		const value = argv[i + 1]
		if (arg === '--url') {
			if (url != null || value == null || value.startsWith('-')) return null
			url = value
			i += 1
			continue
		}
		if (arg === '--states') {
			if (states != null || value == null || value.startsWith('-')) return null
			states = value
			i += 1
			continue
		}
		if (arg === '--out') {
			if (out != null || value == null || value.startsWith('-')) return null
			out = value
			i += 1
			continue
		}
		return null
	}
	if (url == null || states == null || out == null) return null
	return { url, states, out }
}

const CAPTURE_USAGE =
	'usage: dstack capture --url <url> --states <path/to/Screen.states.md> --out <dir>\n'

function statesFromTable(path: string): UiState[] | { error: string } {
	if (!existsSync(path)) return { error: `${path} is not a readable state table.\n` }
	let text: string
	try {
		text = readFileSync(path, 'utf8')
	} catch {
		return { error: `${path} is not a readable state table.\n` }
	}
	const parsed = parseTable(tablePath(path), text)
	if (parsed.table.surfaces.length === 0) {
		return { error: `${path} has no surfaces to capture.\n` }
	}
	const needed = new Set<UiState>()
	for (const surface of parsed.table.surfaces) {
		for (const state of REQUIRED_STATES[surface.source]) needed.add(state)
	}
	return UI_STATES.filter((state) => needed.has(state))
}

function urlForState(base: string, state: UiState): string {
	const url = new URL(base)
	url.searchParams.set('state', state)
	return url.toString()
}

function shotName(state: UiState, viewport: Viewport): string {
	return `${state}-${viewport.name}.png`
}

async function screenshotState(
	page: Page,
	target: string,
	path: string,
): Promise<void> {
	const response = await page.goto(target, { waitUntil: 'load', timeout: 20_000 })
	if (response != null && !response.ok() && !target.startsWith('file:')) {
		throw new Error(`render failed: ${target} returned ${response.status()}`)
	}
	await page.screenshot({
		path,
		animations: 'disabled',
		caret: 'hide',
	})
}

async function writeContactSheet(browser: Browser, outDir: string, shots: readonly Shot[]): Promise<void> {
	const cells = shots
		.map((shot) => {
			const encoded = readFileSync(shot.path).toString('base64')
			const width = shot.viewport.name === 'desktop' ? 640 : 195
			return `<figure style="margin:0"><img src="data:image/png;base64,${encoded}" width="${width}" alt="${shot.state} ${shot.viewport.name}" style="display:block;background:#fff"><figcaption style="padding:6px 0 10px">${shot.state} ${shot.viewport.name} ${shot.viewport.width}x${shot.viewport.height}</figcaption></figure>`
		})
		.join('')
	const html = `<!doctype html><html><body style="margin:0;padding:12px;background:#111;color:#eee;font:13px/1.3 sans-serif"><div style="display:grid;grid-template-columns:640px 195px;gap:12px 16px;align-items:start">${cells}</div></body></html>`
	const page = await browser.newPage({
		viewport: { width: 880, height: 900 },
		deviceScaleFactor: 1,
	})
	try {
		await page.setContent(html, { waitUntil: 'load' })
		await page.screenshot({
			path: join(outDir, 'contact-sheet.png'),
			fullPage: true,
			animations: 'disabled',
			caret: 'hide',
		})
	} finally {
		await page.close().catch(() => undefined)
	}
}

export async function captureCommand(argv: readonly string[]): Promise<0 | 1 | 2> {
	const args = parseCaptureArgs(argv)
	if (args == null) {
		process.stderr.write(CAPTURE_USAGE)
		return 2
	}
	let parsedUrl: URL
	try {
		parsedUrl = new URL(args.url)
	} catch {
		process.stderr.write(`capture --url must be an absolute URL.\n`)
		return 2
	}
	if (parsedUrl.protocol !== 'http:' && parsedUrl.protocol !== 'https:' && parsedUrl.protocol !== 'file:') {
		process.stderr.write(`capture --url must be an http, https, or file URL.\n`)
		return 2
	}
	const statesPath = resolve(args.states)
	const states = statesFromTable(statesPath)
	if (!Array.isArray(states)) {
		process.stderr.write(states.error)
		return 2
	}
	const outDir = resolve(args.out)
	mkdirSync(outDir, { recursive: true })
	installBrowserCleanup()
	try {
		activeBrowser = await chromium.launch({ headless: true })
		const shots: Shot[] = []
		for (const state of states) {
			const target = urlForState(args.url, state)
			for (const viewport of VIEWPORTS) {
				const page = await activeBrowser.newPage({
					viewport: { width: viewport.width, height: viewport.height },
					deviceScaleFactor: 1,
				})
				const path = join(outDir, shotName(state, viewport))
				try {
					await page.emulateMedia({ reducedMotion: 'reduce' })
					await screenshotState(page, target, path)
				} finally {
					await page.close().catch(() => undefined)
				}
				shots.push({ state, viewport, path })
			}
		}
		await writeContactSheet(activeBrowser, outDir, shots)
		process.stdout.write(`captured ${shots.length} screenshots and contact-sheet.png in ${outDir}\n`)
		return 0
	} catch (error) {
		const message = error instanceof Error ? error.message : String(error)
		process.stderr.write(`${message}\n`)
		return 1
	} finally {
		await closeActiveBrowser()
	}
}
