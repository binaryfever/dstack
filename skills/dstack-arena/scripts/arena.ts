import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const PRINCIPLES_DIR = join(dirname(fileURLToPath(import.meta.url)), '../../dstack/principles')
const RULE_HEADING = /^### [CPT]-/m
const RUNNER_DIR = /^runner-([1-3])$/
const PITCH_SECTIONS = [
	'structure',
	'spatial-sketch',
	'structure-and-flow',
	'omitted',
	'rules-reused',
	'tradeoffs',
] as const

const PRINCIPLES = [
	'one-primary-job',
	'subtract-before-adding',
	'affordance-over-instruction',
	'reuse-before-inventing',
	'density-and-proportion',
	'typography-does-the-work',
	'real-data-and-edges',
] as const

type PrincipleId = (typeof PRINCIPLES)[number]
type PitchSection = (typeof PITCH_SECTIONS)[number]
type Count = 2 | 3

type Pitch = {
	runner: string
	path: string
	text: string
	structure: string
	sketch: string
	sections: Record<PitchSection, string>
}

type CommandError =
	| { type: 'bad-argv' }
	| { type: 'unreadable'; path: string }
	| { type: 'empty-brief'; path: string }
	| { type: 'empty-rules'; path: string }
	| { type: 'no-catalog'; path: string }
	| { type: 'missing-principle'; id: PrincipleId; path: string }
	| { type: 'out-exists'; path: string }
	| { type: 'missing-dir'; path: string }
	| { type: 'bad-count'; count: number }
	| { type: 'missing-pitch'; path: string }
	| { type: 'pitch-syntax'; path: string; problem: string }
	| { type: 'same-structure'; structure: string }
	| { type: 'same-sketch' }

const USAGE = `usage: arena.ts prepare --brief <file> --rules <file> --out <dir> --count 2|3
usage: arena.ts collect --dir <dir>
`

function formatError(error: CommandError): string {
	switch (error.type) {
		case 'bad-argv':
			return USAGE.trimEnd()
		case 'unreadable':
			return `arena unreadable ${error.path}`
		case 'empty-brief':
			return `arena empty-brief ${error.path}`
		case 'empty-rules':
			return `arena empty-rules ${error.path}`
		case 'no-catalog':
			return `arena no-catalog ${error.path}`
		case 'missing-principle':
			return `arena missing-principle ${error.id} ${error.path}`
		case 'out-exists':
			return `arena out-exists ${error.path}`
		case 'missing-dir':
			return `arena missing-dir ${error.path}`
		case 'bad-count':
			return `arena bad-count ${error.count}`
		case 'missing-pitch':
			return `arena missing-pitch ${error.path}`
		case 'pitch-syntax':
			return `arena pitch-syntax ${error.path} ${error.problem}`
		case 'same-structure':
			return `arena same-structure ${error.structure}`
		case 'same-sketch':
			return 'arena same-sketch'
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

function readText(path: string): string | CommandError {
	try {
		return readFileSync(path, 'utf8')
	} catch {
		return { type: 'unreadable', path }
	}
}

function principlePath(id: PrincipleId): string {
	return join(PRINCIPLES_DIR, `${id}.md`)
}

function loadPrincipleTexts(): Map<PrincipleId, string> | CommandError {
	const texts = new Map<PrincipleId, string>()
	for (const id of PRINCIPLES) {
		const path = principlePath(id)
		if (!existsSync(path)) return { type: 'missing-principle', id, path }
		const text = readText(path)
		if (typeof text !== 'string') return text
		texts.set(id, text)
	}
	return texts
}

function pitchTemplate(): string {
	return [
		'# pitch',
		'',
		'## structure',
		'<one line naming the layout, hierarchy, or interaction model>',
		'',
		'## spatial-sketch',
		'```',
		'<5-8 line ASCII wireframe>',
		'```',
		'',
		'## structure-and-flow',
		'<how the user completes the primary job>',
		'',
		'## omitted',
		'<chrome, panels, or secondary details kept off the default view>',
		'',
		'## rules-reused',
		'<C-, P-, and T- ids from product-rules.md>',
		'',
		'## tradeoffs',
		'<where this approach wins and where it breaks>',
	].join('\n')
}

function renderPacket(brief: string, rules: string, principles: Map<PrincipleId, string>): string {
	const lines: string[] = [
		'arena packet',
		'job  competing structural pitch',
		'isolation  do not read another runner directory',
		'write  pitch.md only',
		'stop  do not write UI files or <Screen>.states.md',
		'',
		'## Brief',
		brief.trimEnd(),
		'',
		'## Pitch',
		'Differ in layout, hierarchy, or interaction model. Color swaps, spacing tweaks, and font changes are not a pitch.',
		'Write pitch.md in this directory using this format and nothing else.',
		'',
		pitchTemplate(),
		'',
		'## Product rules',
		rules.trimEnd(),
		'',
		'## Principles',
	]
	for (const id of PRINCIPLES) {
		lines.push(`### ${id}`, (principles.get(id) ?? '').trimEnd(), '')
	}
	while (lines.length > 0 && lines[lines.length - 1] === '') lines.pop()
	return `${lines.join('\n')}\n`
}

function parseCount(value: string): Count | null {
	if (value === '2') return 2
	if (value === '3') return 3
	return null
}

function parsePrepareArgs(
	argv: readonly string[],
): { brief: string; rules: string; out: string; count: Count } | CommandError {
	if (
		argv.length !== 9 ||
		argv[0] !== 'prepare' ||
		argv[1] !== '--brief' ||
		argv[3] !== '--rules' ||
		argv[5] !== '--out' ||
		argv[7] !== '--count'
	) {
		return { type: 'bad-argv' }
	}
	const brief = argv[2] ?? ''
	const rules = argv[4] ?? ''
	const out = argv[6] ?? ''
	const count = parseCount(argv[8] ?? '')
	if (
		brief === '' ||
		brief.startsWith('-') ||
		rules === '' ||
		rules.startsWith('-') ||
		out === '' ||
		out.startsWith('-') ||
		count == null
	) {
		return { type: 'bad-argv' }
	}
	return { brief, rules, out, count }
}

function parseCollectArgs(argv: readonly string[]): { dir: string } | CommandError {
	if (argv.length !== 3 || argv[0] !== 'collect' || argv[1] !== '--dir') return { type: 'bad-argv' }
	const dir = argv[2] ?? ''
	if (dir === '' || dir.startsWith('-')) return { type: 'bad-argv' }
	return { dir }
}

function loadBrief(path: string): string | CommandError {
	if (!existsSync(path)) return { type: 'unreadable', path }
	const text = readText(path)
	if (typeof text !== 'string') return text
	if (text.trim() === '') return { type: 'empty-brief', path }
	return text
}

function loadRules(path: string): string | CommandError {
	if (!existsSync(path)) return { type: 'unreadable', path }
	const text = readText(path)
	if (typeof text !== 'string') return text
	if (text.trim() === '') return { type: 'empty-rules', path }
	if (!RULE_HEADING.test(text)) return { type: 'no-catalog', path }
	return text
}

function runnerName(index: number): string {
	return `runner-${index}`
}

function prepare(args: { brief: string; rules: string; out: string; count: Count }): 0 | 2 {
	const brief = loadBrief(resolve(args.brief))
	if (typeof brief !== 'string') return fail(brief)
	const rules = loadRules(resolve(args.rules))
	if (typeof rules !== 'string') return fail(rules)
	const principles = loadPrincipleTexts()
	if (!(principles instanceof Map)) return fail(principles)
	const out = resolve(args.out)
	if (existsSync(out)) return fail({ type: 'out-exists', path: args.out })
	mkdirSync(out, { recursive: true })
	const packet = renderPacket(brief, rules, principles)
	const lines = ['arena prepare', `out  ${out}`, `count  ${args.count}`]
	for (let index = 1; index <= args.count; index += 1) {
		const name = runnerName(index)
		const cwd = join(out, name)
		mkdirSync(cwd)
		const packetPath = join(cwd, 'packet.md')
		const pitchPath = join(cwd, 'pitch.md')
		writeFileSync(packetPath, packet)
		lines.push(`${name}  ${cwd}`, `packet-${index}  ${packetPath}`, `pitch-${index}  ${pitchPath}`)
	}
	process.stdout.write(`${lines.join('\n')}\n`)
	return 0
}

function extractSketch(body: string, path: string): string | CommandError {
	const lines = splitLines(body)
	const start = lines.findIndex((line) => line.trim() === '```')
	if (start < 0) return { type: 'pitch-syntax', path, problem: 'missing sketch fence' }
	const end = lines.findIndex((line, index) => index > start && line.trim() === '```')
	if (end < 0) return { type: 'pitch-syntax', path, problem: 'unclosed sketch fence' }
	const sketchLines = lines.slice(start + 1, end).filter((line) => line.trim() !== '')
	if (sketchLines.length < 5 || sketchLines.length > 8) {
		return { type: 'pitch-syntax', path, problem: 'sketch line count' }
	}
	return sketchLines.join('\n')
}

function parsePitch(text: string, path: string, runner: string): Pitch | CommandError {
	const lines = splitLines(text)
	if (lines.length === 0) return { type: 'pitch-syntax', path, problem: 'empty file' }
	if (lines[0] !== '# pitch') return { type: 'pitch-syntax', path, problem: 'bad heading' }
	const sections: Partial<Record<PitchSection, string>> = {}
	const seen = new Set<string>()
	let i = 1
	while (i < lines.length) {
		if ((lines[i] ?? '').trim() === '') {
			i += 1
			continue
		}
		const section = /^## (.+)$/.exec(lines[i] ?? '')
		if (section == null) return { type: 'pitch-syntax', path, problem: 'bad section' }
		const id = section[1] ?? ''
		i += 1
		if (seen.has(id)) return { type: 'pitch-syntax', path, problem: 'repeated section' }
		seen.add(id)
		if (!PITCH_SECTIONS.includes(id as PitchSection)) {
			return { type: 'pitch-syntax', path, problem: `extra section ${id}` }
		}
		const body: string[] = []
		while (i < lines.length && !(lines[i] ?? '').startsWith('## ')) {
			body.push(lines[i] ?? '')
			i += 1
		}
		const textBody = body.join('\n').trim()
		if (textBody === '') return { type: 'pitch-syntax', path, problem: `empty ${id}` }
		sections[id as PitchSection] = textBody
	}
	for (const id of PITCH_SECTIONS) {
		if (sections[id] == null) return { type: 'pitch-syntax', path, problem: `missing ${id}` }
	}
	const structure = (sections.structure ?? '').split('\n')[0]?.trim() ?? ''
	if (structure === '' || (sections.structure ?? '').includes('\n')) {
		return { type: 'pitch-syntax', path, problem: 'structure line' }
	}
	const sketch = extractSketch(sections['spatial-sketch'] ?? '', path)
	if (typeof sketch !== 'string') return sketch
	return {
		runner,
		path,
		text,
		structure,
		sketch,
		sections: sections as Record<PitchSection, string>,
	}
}

function listRunners(dir: string): string[] | CommandError {
	let names: string[]
	try {
		names = readdirSync(dir)
	} catch {
		return { type: 'unreadable', path: dir }
	}
	const runners = names.filter((name) => RUNNER_DIR.test(name)).sort()
	if (runners.length < 2 || runners.length > 3) return { type: 'bad-count', count: runners.length }
	for (let index = 1; index <= runners.length; index += 1) {
		if (runners[index - 1] !== runnerName(index)) return { type: 'bad-count', count: runners.length }
	}
	return runners
}

function collect(dirArg: string): 0 | 1 | 2 {
	const dir = resolve(dirArg)
	if (!existsSync(dir)) return fail({ type: 'missing-dir', path: dirArg })
	const runners = listRunners(dir)
	if (!Array.isArray(runners)) return fail(runners)
	const pitches: Pitch[] = []
	for (const runner of runners) {
		const path = join(dir, runner, 'pitch.md')
		if (!existsSync(path)) return fail({ type: 'missing-pitch', path })
		const text = readText(path)
		if (typeof text !== 'string') return fail(text)
		const pitch = parsePitch(text, path, runner)
		if ('type' in pitch) return fail(pitch)
		pitches.push(pitch)
	}
	const structures = new Map<string, string>()
	const sketches = new Set<string>()
	for (const pitch of pitches) {
		const key = pitch.structure.toLowerCase()
		if (structures.has(key)) {
			process.stdout.write(renderCollect(pitches, false))
			process.stderr.write(`${formatError({ type: 'same-structure', structure: pitch.structure })}\n`)
			return 1
		}
		structures.set(key, pitch.runner)
		if (sketches.has(pitch.sketch)) {
			process.stdout.write(renderCollect(pitches, false))
			process.stderr.write(`${formatError({ type: 'same-sketch' })}\n`)
			return 1
		}
		sketches.add(pitch.sketch)
	}
	process.stdout.write(renderCollect(pitches, true))
	return 0
}

function renderCollect(pitches: readonly Pitch[], distinct: boolean): string {
	const lines = [
		'arena collect',
		`count  ${pitches.length}`,
		`distinct  ${distinct ? 'yes' : 'no'}`,
		'stop  Step 4',
		'pick  choose one option or graft',
		'',
	]
	for (const pitch of pitches) {
		lines.push(`## ${pitch.runner}`, `structure  ${pitch.structure}`, '', pitch.text.trimEnd(), '')
	}
	lines.push(
		'Stop for user selection. Do not write <Screen>.states.md or edit UI files until the user chooses or grafts.',
	)
	return `${lines.join('\n')}\n`
}

export function arenaCommand(argv: readonly string[]): 0 | 1 | 2 {
	if (argv[0] === 'prepare') {
		const args = parsePrepareArgs(argv)
		if ('type' in args) return fail(args)
		return prepare(args)
	}
	if (argv[0] === 'collect') {
		const args = parseCollectArgs(argv)
		if ('type' in args) return fail(args)
		return collect(args.dir)
	}
	return fail({ type: 'bad-argv' })
}

const entry = process.argv[1]
if (entry != null && import.meta.url === pathToFileURL(entry).href) {
	process.exit(arenaCommand(process.argv.slice(2)))
}
