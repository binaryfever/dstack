import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { extname, join, relative, resolve } from 'node:path'

const TAP_TARGET_MIN = 44
const ROOT_FONT_PX = 16
const SKIP_DIRS = new Set(['.git', 'node_modules', 'dist', 'coverage', '.dstack-verify', '.cursor'])
const UI_EXTENSIONS = new Set([
	'.css',
	'.scss',
	'.html',
	'.htm',
	'.tsx',
	'.jsx',
	'.ts',
	'.js',
	'.mjs',
	'.cjs',
	'.vue',
	'.svelte',
	'.swift',
])
const TOKEN_FILE = /(?:^|\/)tokens\.(?:css|scss|ts|js|mjs)$/i
const TEST_FILE = /\.test\.(?:ts|tsx|js|jsx|mjs|cjs)$/i
const FALLBACK_FONTS = ['Inter', 'IBM Plex Sans'] as const
const HEX = /#(?:[0-9A-Fa-f]{3,4}|[0-9A-Fa-f]{6}|[0-9A-Fa-f]{8})\b/g
const LINT_USAGE = 'usage: dstack lint [path]\n'

type FindingKind = 'hex' | 'font' | 'tabular' | 'tap'

type Finding = {
	path: string
	line: number
	kind: FindingKind
	message: string
}

type CssRule = {
	selector: string
	body: string
	line: number
}

function lineAt(text: string, index: number): number {
	let line = 1
	for (let i = 0; i < index && i < text.length; i++) {
		if (text[i] === '\n') line += 1
	}
	return line
}

function stripComments(text: string, ext: string): string {
	const chars = text.split('')
	const blank = (start: number, end: number): void => {
		for (let i = start; i < end && i < chars.length; i++) {
			if (chars[i] !== '\n') chars[i] = ' '
		}
	}
	let i = 0
	while (i < chars.length) {
		const two = `${chars[i] ?? ''}${chars[i + 1] ?? ''}`
		if ((ext === '.html' || ext === '.htm' || ext === '.vue' || ext === '.svelte') && text.startsWith('<!--', i)) {
			const end = text.indexOf('-->', i + 4)
			const stop = end === -1 ? chars.length : end + 3
			blank(i, stop)
			i = stop
			continue
		}
		if (two === '/*') {
			const end = text.indexOf('*/', i + 2)
			const stop = end === -1 ? chars.length : end + 2
			blank(i, stop)
			i = stop
			continue
		}
		if (
			two === '//' &&
			ext !== '.css' &&
			ext !== '.scss' &&
			ext !== '.html' &&
			ext !== '.htm'
		) {
			let end = i + 2
			while (end < chars.length && chars[end] !== '\n') end += 1
			blank(i, end)
			i = end
			continue
		}
		i += 1
	}
	return chars.join('')
}

function approvedFonts(roots: readonly string[]): Set<string> {
	const approved = new Set<string>()
	for (const root of roots) {
		for (const name of ['product-rules.md', 'DESIGN.md']) {
			const path = join(root, name)
			if (!existsSync(path)) continue
			let text = ''
			try {
				text = readFileSync(path, 'utf8')
			} catch {
				continue
			}
			for (const font of FALLBACK_FONTS) {
				const pattern = font === 'Inter' ? /\bInter\b/ : /\bIBM Plex Sans\b/i
				if (pattern.test(text)) approved.add(font)
			}
		}
	}
	return approved
}

function lengthPx(raw: string): number | null {
	const value = raw.trim().replace(/!important$/i, '').trim()
	const px = /^(-?\d+(?:\.\d+)?)px$/i.exec(value)
	if (px != null) return Number(px[1])
	const rem = /^(-?\d+(?:\.\d+)?)r?em$/i.exec(value)
	if (rem != null) return Number(rem[1]) * ROOT_FONT_PX
	const bare = /^(-?\d+(?:\.\d+)?)$/.exec(value)
	if (bare != null) return Number(bare[1])
	return null
}

function interactiveSelector(selector: string): boolean {
	return (
		/\b(button|input|select|textarea|summary)\b/i.test(selector) ||
		/(^|[\s,>+~])a([\s,.:#[\]>+~]|$)/i.test(selector) ||
		/\[role\s*=\s*['"]?(button|link|menuitem|tab)['"]?\]/i.test(selector) ||
		/\.(btn|button|icon-button|icon-btn)\b/i.test(selector)
	)
}

function numericSelector(selector: string): boolean {
	return (
		/(^|[\s,>+~])(time|td|th)([\s,.:#[\]>+~]|$)/i.test(selector) ||
		/\b(count|metric|amount|price|timestamp|ledger|numeric|unread|badge|num)\b/i.test(selector)
	)
}

function hasTabular(text: string): boolean {
	return /tabular-nums|font-variant-numeric|fontVariantNumeric|monospacedDigit|tabularNums/i.test(text)
}

function cssRules(text: string): CssRule[] {
	const rules: CssRule[] = []
	let i = 0
	while (i < text.length) {
		const open = text.indexOf('{', i)
		if (open === -1) break
		let depth = 1
		let j = open + 1
		while (j < text.length && depth > 0) {
			if (text[j] === '{') depth += 1
			else if (text[j] === '}') depth -= 1
			j += 1
		}
		const selectorStart = text.lastIndexOf('}', open - 1) + 1
		const rawSelector = text.slice(selectorStart, open)
		const selector = rawSelector.trim()
		const body = text.slice(open + 1, Math.max(open + 1, j - 1))
		if (selector !== '' && !selector.startsWith('@')) {
			rules.push({ selector, body, line: lineAt(text, selectorStart + rawSelector.search(/\S/)) })
		} else if (selector.startsWith('@') && body.includes('{')) {
			for (const nested of cssRules(body)) {
				rules.push({ ...nested, line: lineAt(text, open + 1) + nested.line - 1 })
			}
		}
		i = j
	}
	return rules
}

function scanHex(path: string, text: string, findings: Finding[]): void {
	if (TOKEN_FILE.test(path)) return
	HEX.lastIndex = 0
	let match = HEX.exec(text)
	while (match != null) {
		const value = match[0]
		const index = match.index
		const before = text.slice(Math.max(0, index - 80), index)
		const lineStart = text.lastIndexOf('\n', index - 1) + 1
		const lineEnd = text.indexOf('\n', index)
		const line = text.slice(lineStart, lineEnd === -1 ? text.length : lineEnd)
		const customProp = /(?:^|[;{\s])(?:--[\w-]+|\$[\w-]+)\s*:\s*$/.test(before)
		const selector = /^\s*#[0-9A-Za-z_-]/.test(line) && !/[:{][^;]*#/.test(line.slice(0, index - lineStart + value.length))
		if (!customProp && !selector) {
			findings.push({
				path,
				line: lineAt(text, index),
				kind: 'hex',
				message: `hard-coded hex ${value}. Use a token.`,
			})
		}
		match = HEX.exec(text)
	}
}

function scanFonts(path: string, text: string, approved: ReadonlySet<string>, findings: Finding[]): void {
	const lines = text.split('\n')
	for (let i = 0; i < lines.length; i++) {
		const line = lines[i] ?? ''
		const fontContext =
			/font-family|fontFamily|@font-face|--font|Font\.custom|\.custom\(|\bfont\s*:/i.test(line) ||
			/IBM Plex Sans|\bInter\b/.test(line)
		if (!fontContext) continue
		for (const font of FALLBACK_FONTS) {
			if (approved.has(font)) continue
			const pattern = font === 'Inter' ? /\bInter\b/ : /\bIBM Plex Sans\b/i
			if (!pattern.test(line)) continue
			if (
				!/font-family|fontFamily|@font-face|--font|Font\.custom|\.custom\(|\bfont\s*:/i.test(line) &&
				!/font-family|fontFamily|--font/i.test(lines[i - 1] ?? '')
			) {
				continue
			}
			findings.push({
				path,
				line: i + 1,
				kind: 'font',
				message: `unapproved fallback font ${font}.`,
			})
		}
	}
}

function scanTabular(path: string, ext: string, text: string, findings: Finding[]): void {
	if (ext === '.css' || ext === '.scss' || text.includes('{')) {
		for (const rule of cssRules(text)) {
			if (!numericSelector(rule.selector)) continue
			if (hasTabular(rule.body) || hasTabular(rule.selector)) continue
			findings.push({
				path,
				line: rule.line,
				kind: 'tabular',
				message: `${rule.selector} needs tabular-nums or .monospacedDigit().`,
			})
		}
	}
	if (ext === '.css' || ext === '.scss') return
	const lines = text.split('\n')
	for (let i = 0; i < lines.length; i++) {
		const line = lines[i] ?? ''
		const numericMarkup =
			/<time\b/i.test(line) ||
			/\bdatetime\s*=/.test(line) ||
			/\b(class|className)\s*=\s*['"][^'"]*\b(count|metric|amount|price|timestamp|ledger|numeric|unread|badge)\b/i.test(
				line,
			)
		if (numericMarkup && !hasTabular(line) && !hasTabular(text)) {
			findings.push({
				path,
				line: i + 1,
				kind: 'tabular',
				message: 'numeric readout needs tabular-nums or .monospacedDigit().',
			})
		}
		if (
			ext === '.swift' &&
			/\bText\s*\(/.test(line) &&
			(/\d/.test(line) || /\\\(/.test(line) || /\b(count|amount|price|total|qty|quantity)\b/.test(line)) &&
			!hasTabular(text)
		) {
			findings.push({
				path,
				line: i + 1,
				kind: 'tabular',
				message: 'numeric readout needs tabular-nums or .monospacedDigit().',
			})
		}
	}
}

function scanTapCss(path: string, text: string, findings: Finding[]): void {
	for (const rule of cssRules(text)) {
		if (!interactiveSelector(rule.selector)) continue
		const size = /(?:^|[;\s{])((?:min-|max-)?)(width|height)\s*:\s*([^;}{]+)/gi
		let match = size.exec(rule.body)
		while (match != null) {
			const px = lengthPx(match[3] ?? '')
			if (px != null && px < TAP_TARGET_MIN) {
				findings.push({
					path,
					line: rule.line,
					kind: 'tap',
					message: `${rule.selector} ${match[1] ?? ''}${match[2]} ${px}px is under ${TAP_TARGET_MIN}px.`,
				})
			}
			match = size.exec(rule.body)
		}
	}
}

function scanTapMarkup(path: string, text: string, findings: Finding[]): void {
	const tag = /<(button|a|input|select|textarea|summary)\b([^>]*)>/gi
	let match = tag.exec(text)
	while (match != null) {
		const attrs = match[2] ?? ''
		const line = lineAt(text, match.index)
		const styleSizes = /(?:^|[;\s"'{\\(])((?:min-|max-)?)(width|height)\s*:\s*([^;"'}]+)/gi
		let style = styleSizes.exec(attrs)
		while (style != null) {
			const px = lengthPx(style[3] ?? '')
			if (px != null && px < TAP_TARGET_MIN) {
				findings.push({
					path,
					line,
					kind: 'tap',
					message: `${match[1]} ${style[1] ?? ''}${style[2]} ${px}px is under ${TAP_TARGET_MIN}px.`,
				})
			}
			style = styleSizes.exec(attrs)
		}
		const attrSizes = /\b((?:min|max)?)(width|height)\s*=\s*['"]?(\d+(?:\.\d+)?)(px)?['"]?/gi
		let attr = attrSizes.exec(attrs)
		while (attr != null) {
			const px = Number(attr[3])
			if (px < TAP_TARGET_MIN) {
				findings.push({
					path,
					line,
					kind: 'tap',
					message: `${match[1]} ${attr[2]} ${px}px is under ${TAP_TARGET_MIN}px.`,
				})
			}
			attr = attrSizes.exec(attrs)
		}
		const tw = /\b(?:(min|max)-)?([hw]|size)-(\d+)\b/g
		let twMatch = tw.exec(attrs)
		while (twMatch != null) {
			const px = Number(twMatch[3]) * 4
			if (px < TAP_TARGET_MIN) {
				findings.push({
					path,
					line,
					kind: 'tap',
					message: `${match[1]} ${twMatch[2]}-${twMatch[3]} is under ${TAP_TARGET_MIN}px.`,
				})
			}
			twMatch = tw.exec(attrs)
		}
		const jsxSize = /\b((?:min|max)?)(Width|Height)\s*:\s*['"]?(\d+(?:\.\d+)?)(px)?/g
		let jsx = jsxSize.exec(attrs)
		while (jsx != null) {
			const px = Number(jsx[3])
			if (px < TAP_TARGET_MIN) {
				findings.push({
					path,
					line,
					kind: 'tap',
					message: `${match[1]} ${jsx[2].toLowerCase()} ${px}px is under ${TAP_TARGET_MIN}px.`,
				})
			}
			jsx = jsxSize.exec(attrs)
		}
		match = tag.exec(text)
	}
}

function scanTapSwift(path: string, text: string, findings: Finding[]): void {
	const frame = /\.frame\s*\(([^)]*)\)/g
	let match = frame.exec(text)
	while (match != null) {
		const args = match[1] ?? ''
		const before = text.slice(Math.max(0, match.index - 200), match.index)
		if (!/\b(Button|Toggle|NavigationLink|Link)\b/.test(before) && !/\bonTapGesture\b/.test(text.slice(match.index, match.index + 80))) {
			match = frame.exec(text)
			continue
		}
		const dim = /\b(?:min|max)?(Width|Height)\s*:\s*(\d+(?:\.\d+)?)/g
		let item = dim.exec(args)
		while (item != null) {
			const px = Number(item[2])
			if (px < TAP_TARGET_MIN) {
				findings.push({
					path,
					line: lineAt(text, match.index),
					kind: 'tap',
					message: `control ${item[1].toLowerCase()} ${px}px is under ${TAP_TARGET_MIN}px.`,
				})
			}
			item = dim.exec(args)
		}
		match = frame.exec(text)
	}
}

export function scanSource(path: string, source: string, approved: ReadonlySet<string>): Finding[] {
	const ext = extname(path).toLowerCase()
	const text = stripComments(source, ext)
	const findings: Finding[] = []
	scanHex(path, text, findings)
	scanFonts(path, text, approved, findings)
	scanTabular(path, ext, text, findings)
	if (ext === '.css' || ext === '.scss' || text.includes('{')) scanTapCss(path, text, findings)
	if (ext !== '.css' && ext !== '.scss' && ext !== '.swift') scanTapMarkup(path, text, findings)
	if (ext === '.swift') scanTapSwift(path, text, findings)
	return findings
}

function uiFile(path: string): boolean {
	const ext = extname(path).toLowerCase()
	if (!UI_EXTENSIONS.has(ext)) return false
	if (TEST_FILE.test(path)) return false
	if (path.endsWith('.d.ts')) return false
	return true
}

function walk(root: string, dir: string, files: string[]): void {
	let entries
	try {
		entries = readdirSync(dir, { withFileTypes: true })
	} catch {
		return
	}
	for (const entry of entries) {
		if (entry.name.startsWith('.') && entry.name !== '.') {
			if (SKIP_DIRS.has(entry.name) || entry.isDirectory()) continue
		}
		if (SKIP_DIRS.has(entry.name)) continue
		const abs = join(dir, entry.name)
		if (entry.isDirectory()) {
			walk(root, abs, files)
			continue
		}
		if (!entry.isFile()) continue
		const rel = relative(root, abs) || entry.name
		if (uiFile(rel) || uiFile(entry.name)) files.push(abs)
	}
}

function collectFiles(target: string): string[] | { error: string } {
	if (!existsSync(target)) return { error: `${target} is not a readable path.\n` }
	const stat = statSync(target)
	if (stat.isFile()) {
		if (!uiFile(target)) return { error: `${target} is not a UI source file.\n` }
		return [target]
	}
	if (!stat.isDirectory()) return { error: `${target} is not a readable path.\n` }
	const files: string[] = []
	walk(target, target, files)
	files.sort()
	return files
}

function displayPath(root: string, file: string): string {
	const rel = relative(root, file)
	return rel === '' ? file : rel
}

function report(label: string, fileCount: number, findings: readonly Finding[]): string {
	const lines = [`lint  ${label}, ${fileCount} ${fileCount === 1 ? 'file' : 'files'}`, `errors ${findings.length}`]
	for (const finding of findings) {
		lines.push(`  ${finding.path}:${finding.line} ${finding.message}`)
	}
	return `${lines.join('\n')}\n`
}

export function lintCommand(argv: readonly string[]): 0 | 1 | 2 {
	if (argv.length > 1 || (argv[0] != null && argv[0].startsWith('-'))) {
		process.stderr.write(LINT_USAGE)
		return 2
	}
	const cwd = process.cwd()
	const target = resolve(cwd, argv[0] ?? '.')
	const files = collectFiles(target)
	if (!Array.isArray(files)) {
		process.stderr.write(files.error)
		return 2
	}
	const scanRoot = statSync(target).isDirectory() ? target : resolve(target, '..')
	const approved = approvedFonts([scanRoot, cwd])
	const findings: Finding[] = []
	for (const file of files) {
		let source = ''
		try {
			source = readFileSync(file, 'utf8')
		} catch {
			process.stderr.write(`${file} is not a readable path.\n`)
			return 2
		}
		const rel = displayPath(scanRoot, file)
		for (const finding of scanSource(rel, source, approved)) findings.push(finding)
	}
	findings.sort((a, b) => a.path.localeCompare(b.path) || a.line - b.line || a.kind.localeCompare(b.kind))
	const label = argv[0] ?? '.'
	process.stdout.write(report(label, files.length, findings))
	return findings.length > 0 ? 1 : 0
}
