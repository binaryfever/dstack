import { existsSync, readFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const CONTACT_SHEET = 'contact-sheet.png'
const METRICS_FILE = 'metrics.json'
const PNG_MAGIC = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
const PRINCIPLES_DIR = join(dirname(fileURLToPath(import.meta.url)), '../../dstack/principles')

const PRINCIPLES = [
	{
		id: 'one-primary-job',
		bar: 'Every screen serves one dominant user task; layout, hierarchy, and the primary action all reinforce that single job.',
	},
	{
		id: 'subtract-before-adding',
		bar: 'When a screen feels weak or unclear, delete structure and chrome before adding containers, labels, or styling.',
	},
	{
		id: 'affordance-over-instruction',
		bar: 'Communicate what is interactive and what happens next through structure, controls, and specific labels, not explanatory prose.',
	},
	{
		id: 'reuse-before-inventing',
		bar: 'Build with the components, patterns, and tokens declared in product-rules.md before creating new variants or raw values.',
	},
	{
		id: 'density-and-proportion',
		bar: 'Match information density and visual scales to the actual data range so patterns, comparisons, and alignment read at a glance.',
	},
	{
		id: 'typography-does-the-work',
		bar: 'Establish hierarchy, rhythm, and grouping with type scale, weight, and spacing before reaching for borders, boxes, or color fills.',
	},
	{
		id: 'real-data-and-edges',
		bar: 'Design and verify layouts against realistic, messy, and extreme data, never idealized placeholder copy.',
	},
] as const

type PrincipleId = (typeof PRINCIPLES)[number]['id']
type Mark = 'pass' | 'fail'

type Judgment = {
	[K in PrincipleId]: { mark: Mark; because: string }
}

type CaptureFiles = {
	dir: string
	sheet: string
	metricsPath: string
	metricsText: string
	metrics: MetricsReport
}

type MetricsReport = {
	shots: unknown[]
	summary: {
		ok: boolean
		mobileOverflow: boolean
		tapTargetFailures: number
		fontFamilies: unknown[]
	}
}

type CommandError =
	| { type: 'bad-argv' }
	| { type: 'missing-capture'; path: string }
	| { type: 'missing-sheet'; path: string }
	| { type: 'missing-metrics'; path: string }
	| { type: 'bad-sheet'; path: string }
	| { type: 'bad-metrics'; path: string; problem: string }
	| { type: 'missing-principle'; id: PrincipleId; path: string }
	| { type: 'unreadable'; path: string }
	| { type: 'judgment-syntax'; line: number; problem: string }
	| { type: 'missing-mark'; id: PrincipleId }
	| { type: 'extra-principle'; id: string }

const PRINCIPLE_IDS = new Set<string>(PRINCIPLES.map((item) => item.id))

const USAGE = `usage: interrogate.ts rubric
usage: interrogate.ts packet --capture <dir>
usage: interrogate.ts score --capture <dir> --judgment <file>
`

function formatError(error: CommandError): string {
	switch (error.type) {
		case 'bad-argv':
			return USAGE.trimEnd()
		case 'missing-capture':
			return `interrogate missing-capture ${error.path}`
		case 'missing-sheet':
			return `interrogate missing-sheet ${error.path}`
		case 'missing-metrics':
			return `interrogate missing-metrics ${error.path}`
		case 'bad-sheet':
			return `interrogate bad-sheet ${error.path}`
		case 'bad-metrics':
			return `interrogate bad-metrics ${error.path} ${error.problem}`
		case 'missing-principle':
			return `interrogate missing-principle ${error.id} ${error.path}`
		case 'unreadable':
			return `interrogate unreadable ${error.path}`
		case 'judgment-syntax':
			return `interrogate judgment-syntax ${error.line} ${error.problem}`
		case 'missing-mark':
			return `interrogate missing-mark ${error.id}`
		case 'extra-principle':
			return `interrogate extra-principle ${error.id}`
	}
}

function fail(error: CommandError): 2 {
	process.stderr.write(`${formatError(error)}\n`)
	return 2
}

function splitLines(text: string): string[] {
	const lines = text.split('\n')
	if (lines.length > 0 && lines[lines.length - 1] === '') lines.pop()
	return lines
}

function isRecord(value: unknown): value is Record<string, unknown> {
	return typeof value === 'object' && value != null && !Array.isArray(value)
}

function parseMetrics(text: string, path: string): MetricsReport | CommandError {
	let parsed: unknown
	try {
		parsed = JSON.parse(text) as unknown
	} catch {
		return { type: 'bad-metrics', path, problem: 'invalid json' }
	}
	if (!isRecord(parsed)) return { type: 'bad-metrics', path, problem: 'not an object' }
	if (!Array.isArray(parsed.shots)) return { type: 'bad-metrics', path, problem: 'missing shots' }
	if (!isRecord(parsed.summary)) return { type: 'bad-metrics', path, problem: 'missing summary' }
	const summary = parsed.summary
	if (typeof summary.ok !== 'boolean') return { type: 'bad-metrics', path, problem: 'missing summary.ok' }
	if (typeof summary.mobileOverflow !== 'boolean') {
		return { type: 'bad-metrics', path, problem: 'missing summary.mobileOverflow' }
	}
	if (typeof summary.tapTargetFailures !== 'number') {
		return { type: 'bad-metrics', path, problem: 'missing summary.tapTargetFailures' }
	}
	if (!Array.isArray(summary.fontFamilies)) {
		return { type: 'bad-metrics', path, problem: 'missing summary.fontFamilies' }
	}
	return {
		shots: parsed.shots,
		summary: {
			ok: summary.ok,
			mobileOverflow: summary.mobileOverflow,
			tapTargetFailures: summary.tapTargetFailures,
			fontFamilies: summary.fontFamilies,
		},
	}
}

function loadCapture(dir: string): CaptureFiles | CommandError {
	const captureDir = resolve(dir)
	if (!existsSync(captureDir)) return { type: 'missing-capture', path: dir }
	const sheet = join(captureDir, CONTACT_SHEET)
	const metricsPath = join(captureDir, METRICS_FILE)
	if (!existsSync(sheet)) return { type: 'missing-sheet', path: sheet }
	if (!existsSync(metricsPath)) return { type: 'missing-metrics', path: metricsPath }
	let sheetBytes: Buffer
	try {
		sheetBytes = readFileSync(sheet)
	} catch {
		return { type: 'unreadable', path: sheet }
	}
	if (sheetBytes.length < PNG_MAGIC.length || !sheetBytes.subarray(0, PNG_MAGIC.length).equals(PNG_MAGIC)) {
		return { type: 'bad-sheet', path: sheet }
	}
	let metricsText: string
	try {
		metricsText = readFileSync(metricsPath, 'utf8')
	} catch {
		return { type: 'unreadable', path: metricsPath }
	}
	const metrics = parseMetrics(metricsText, metricsPath)
	if ('type' in metrics) return metrics
	return { dir: captureDir, sheet, metricsPath, metricsText, metrics }
}

function principlePath(id: PrincipleId): string {
	return join(PRINCIPLES_DIR, `${id}.md`)
}

function loadPrincipleTexts(): Map<PrincipleId, string> | CommandError {
	const texts = new Map<PrincipleId, string>()
	for (const item of PRINCIPLES) {
		const path = principlePath(item.id)
		if (!existsSync(path)) return { type: 'missing-principle', id: item.id, path }
		try {
			texts.set(item.id, readFileSync(path, 'utf8'))
		} catch {
			return { type: 'unreadable', path }
		}
	}
	return texts
}

function renderRubric(): string {
	const blocks: string[] = []
	for (const item of PRINCIPLES) {
		blocks.push(`${item.id}\n${item.bar}`)
	}
	return `${blocks.join('\n\n')}\n`
}

function judgmentTemplate(): string {
	const lines = ['# interrogate', '']
	for (const item of PRINCIPLES) {
		lines.push(`## ${item.id}`, 'mark: pass', 'because: <one line>', '')
	}
	while (lines.length > 0 && lines[lines.length - 1] === '') lines.pop()
	return lines.join('\n')
}

function renderPacket(capture: CaptureFiles, principles: Map<PrincipleId, string>): string {
	const lines: string[] = [
		'interrogate packet',
		`capture  ${capture.dir}`,
		`sheet  ${capture.sheet}`,
		`metrics  ${capture.metricsPath}`,
		'reviewer  separate vision model',
		'builder  does not grade',
		`summary.ok  ${capture.metrics.summary.ok}`,
		`summary.mobileOverflow  ${capture.metrics.summary.mobileOverflow}`,
		`summary.tapTargetFailures  ${capture.metrics.summary.tapTargetFailures}`,
		`summary.fontFamilies  ${capture.metrics.summary.fontFamilies.map(String).join(', ')}`,
		'',
		'## Marks',
	]
	for (const item of PRINCIPLES) lines.push(`${item.id}  ${item.bar}`)
	lines.push(
		'',
		'## Judgment',
		'Score every principle pass or fail from the contact sheet and the DOM metrics. Do not skip a principle.',
		'',
		judgmentTemplate(),
		'',
		'## Metrics',
		capture.metricsText.trimEnd(),
		'',
		'## Principles',
	)
	for (const item of PRINCIPLES) {
		lines.push(`### ${item.id}`, (principles.get(item.id) ?? '').trimEnd(), '')
	}
	while (lines.length > 0 && lines[lines.length - 1] === '') lines.pop()
	return `${lines.join('\n')}\n`
}

function parseJudgment(text: string): Judgment | CommandError {
	const lines = splitLines(text)
	if (lines.length === 0) return { type: 'judgment-syntax', line: 1, problem: 'empty file' }
	if (lines[0] !== '# interrogate') return { type: 'judgment-syntax', line: 1, problem: 'bad heading' }
	const parsed: Partial<Record<PrincipleId, { mark: Mark; because: string }>> = {}
	const seen = new Set<string>()
	let i = 1
	while (i < lines.length) {
		if ((lines[i] ?? '').trim() === '') {
			i += 1
			continue
		}
		const section = /^## (.+)$/.exec(lines[i] ?? '')
		if (section == null) return { type: 'judgment-syntax', line: i + 1, problem: 'bad section' }
		const id = section[1] ?? ''
		i += 1
		if (seen.has(id)) return { type: 'judgment-syntax', line: i, problem: 'repeated id' }
		seen.add(id)
		if (!PRINCIPLE_IDS.has(id)) return { type: 'extra-principle', id }
		let mark: Mark | null = null
		let because: string | null = null
		while (i < lines.length) {
			const line = lines[i] ?? ''
			if (line.startsWith('## ')) break
			if (line.trim() === '') {
				i += 1
				continue
			}
			const markMatch = /^mark:\s*(pass|fail)$/.exec(line.trim())
			if (markMatch != null) {
				if (mark != null) return { type: 'judgment-syntax', line: i + 1, problem: 'duplicate mark' }
				mark = markMatch[1] as Mark
				i += 1
				continue
			}
			const becauseMatch = /^because:\s*(.+)$/.exec(line)
			if (becauseMatch != null) {
				if (because != null) return { type: 'judgment-syntax', line: i + 1, problem: 'duplicate because' }
				because = becauseMatch[1] ?? ''
				i += 1
				continue
			}
			return { type: 'judgment-syntax', line: i + 1, problem: 'unexpected line' }
		}
		if (mark == null || because == null) return { type: 'judgment-syntax', line: i, problem: 'incomplete section' }
		parsed[id as PrincipleId] = { mark, because }
	}
	for (const item of PRINCIPLES) {
		if (parsed[item.id] == null) return { type: 'missing-mark', id: item.id }
	}
	return parsed as Judgment
}

function renderScore(judgment: Judgment): { text: string; ok: boolean } {
	const lines: string[] = ['interrogate score', '']
	let ok = true
	for (const item of PRINCIPLES) {
		const cell = judgment[item.id]
		if (cell.mark === 'fail') ok = false
		lines.push(`${item.id} ${cell.mark}`)
		lines.push(`because ${cell.because}`)
		lines.push('')
	}
	lines.push(`result ${ok ? 'pass' : 'fail'}`)
	return { text: `${lines.join('\n')}\n`, ok }
}

function parsePacketArgs(argv: readonly string[]): { capture: string } | CommandError {
	if (argv.length !== 3 || argv[0] !== 'packet' || argv[1] !== '--capture') return { type: 'bad-argv' }
	const capture = argv[2] ?? ''
	if (capture === '' || capture.startsWith('-')) return { type: 'bad-argv' }
	return { capture }
}

function parseScoreArgs(argv: readonly string[]): { capture: string; judgment: string } | CommandError {
	if (argv.length !== 5 || argv[0] !== 'score' || argv[1] !== '--capture' || argv[3] !== '--judgment') {
		return { type: 'bad-argv' }
	}
	const capture = argv[2] ?? ''
	const judgment = argv[4] ?? ''
	if (capture === '' || capture.startsWith('-') || judgment === '' || judgment.startsWith('-')) {
		return { type: 'bad-argv' }
	}
	return { capture, judgment }
}

export function interrogateCommand(argv: readonly string[]): 0 | 1 | 2 {
	if (argv.length === 1 && argv[0] === 'rubric') {
		process.stdout.write(renderRubric())
		return 0
	}
	if (argv[0] === 'packet') {
		const args = parsePacketArgs(argv)
		if ('type' in args) return fail(args)
		const capture = loadCapture(args.capture)
		if ('type' in capture) return fail(capture)
		const principles = loadPrincipleTexts()
		if ('type' in principles) return fail(principles)
		process.stdout.write(renderPacket(capture, principles))
		return 0
	}
	if (argv[0] === 'score') {
		const args = parseScoreArgs(argv)
		if ('type' in args) return fail(args)
		const capture = loadCapture(args.capture)
		if ('type' in capture) return fail(capture)
		const judgmentPath = resolve(args.judgment)
		if (!existsSync(judgmentPath)) return fail({ type: 'unreadable', path: args.judgment })
		let judgmentText: string
		try {
			judgmentText = readFileSync(judgmentPath, 'utf8')
		} catch {
			return fail({ type: 'unreadable', path: args.judgment })
		}
		const judgment = parseJudgment(judgmentText)
		if ('type' in judgment) return fail(judgment)
		const scored = renderScore(judgment)
		process.stdout.write(scored.text)
		return scored.ok ? 0 : 1
	}
	return fail({ type: 'bad-argv' })
}

const entry = process.argv[1]
if (entry != null && import.meta.url === pathToFileURL(entry).href) {
	process.exit(interrogateCommand(process.argv.slice(2)))
}
