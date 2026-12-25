import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import * as arenaModule from './arena.ts'

const root = join(import.meta.dirname, '../../..')
const script = join(root, 'skills/dstack-arena/scripts/arena.ts')
const skillDir = join(root, 'skills/dstack-arena')
const shopRules = join(root, 'skills/dstack/scripts/fixtures/shop/product-rules.md')
const PRINCIPLES = [
	'one-primary-job',
	'subtract-before-adding',
	'affordance-over-instruction',
	'reuse-before-inventing',
	'density-and-proportion',
	'typography-does-the-work',
	'real-data-and-edges',
] as const

function run(args: string[], cwd = root) {
	return spawnSync('node', ['--experimental-strip-types', script, ...args], { cwd, encoding: 'utf8' })
}

function briefFile(text = 'A notification list plus an unread count in the header. Data is remote.'): string {
	const dir = mkdtempSync(join(tmpdir(), 'dstack-arena-brief-'))
	const path = join(dir, 'brief.md')
	writeFileSync(path, `${text}\n`)
	return path
}

function sketch(label: string): string {
	return ['```', `${label} header`, `${label} primary`, `${label} row`, `${label} row`, `${label} action`, '```'].join(
		'\n',
	)
}

function pitch(structure: string, label: string): string {
	return [
		'# pitch',
		'',
		'## structure',
		structure,
		'',
		'## spatial-sketch',
		sketch(label),
		'',
		'## structure-and-flow',
		`The user scans the ${label} layout and opens one item.`,
		'',
		'## omitted',
		'Secondary filters stay off the default view.',
		'',
		'## rules-reused',
		'C-async-list, C-empty-state, C-badge, T-primary',
		'',
		'## tradeoffs',
		`${label} wins on scan speed and breaks on very wide comparison.`,
		'',
	].join('\n')
}

function prepare(count: 2 | 3 = 2): string {
	const out = join(mkdtempSync(join(tmpdir(), 'dstack-arena-out-')), 'arena')
	const result = run([
		'prepare',
		'--brief',
		briefFile(),
		'--rules',
		shopRules,
		'--out',
		out,
		'--count',
		String(count),
	])
	assert.equal(result.status, 0, result.stderr)
	return out
}

test('the module export keys are exactly arenaCommand', () => {
	assert.deepEqual(Object.keys(arenaModule).sort(), ['arenaCommand'])
})

test('dstack-arena ships as a standalone layout runner', () => {
	const skill = readFileSync(join(skillDir, 'SKILL.md'), 'utf8')
	assert.match(skill, /^---\nname: dstack-arena\n/)
	assert.match(skill, /disable-model-invocation: true/)
	assert.match(skill, /2 or 3/)
	assert.match(skill, /isolated/)
	assert.match(skill, /arena runners/)
	assert.match(skill, /Step 4/)
	assert.match(skill, /Do not write the pitches yourself/)
	assert.match(skill, /states\.md/)
	const readme = readFileSync(join(root, 'README.md'), 'utf8')
	assert.match(readme, /\| `\/dstack-arena` \|/)
	assert.match(readme, /arena.ts prepare/)
	assert.match(readme, /arena.ts collect/)
})

test('prepare writes isolated packets for 2 runners', () => {
	const brief = briefFile()
	const out = join(mkdtempSync(join(tmpdir(), 'dstack-arena-prep-')), 'arena')
	const result = run(['prepare', '--brief', brief, '--rules', shopRules, '--out', out, '--count', '2'])
	assert.equal(result.status, 0, result.stderr)
	assert.match(result.stdout, /^arena prepare\n/)
	assert.ok(result.stdout.includes('count  2'))
	assert.ok(result.stdout.includes(join(out, 'runner-1')))
	assert.ok(result.stdout.includes(join(out, 'runner-2')))
	assert.equal(result.stdout.includes('runner-3'), false)
	const packet1 = readFileSync(join(out, 'runner-1', 'packet.md'), 'utf8')
	const packet2 = readFileSync(join(out, 'runner-2', 'packet.md'), 'utf8')
	assert.equal(packet1, packet2)
	assert.match(packet1, /^arena packet\n/)
	assert.ok(packet1.includes('isolation  do not read another runner directory'))
	assert.ok(packet1.includes('write  pitch.md only'))
	assert.ok(packet1.includes('C-async-list'))
	assert.ok(packet1.includes('# pitch'))
	for (const id of PRINCIPLES) assert.ok(packet1.includes(`### ${id}`), id)
})

test('prepare writes 3 isolated runner directories', () => {
	const out = prepare(3)
	assert.equal(readFileSync(join(out, 'runner-3', 'packet.md'), 'utf8').startsWith('arena packet\n'), true)
})

test('prepare with a missing catalog exits 2', () => {
	const rules = join(mkdtempSync(join(tmpdir(), 'dstack-arena-rules-')), 'product-rules.md')
	writeFileSync(rules, '# Product rules\n')
	const out = join(mkdtempSync(join(tmpdir(), 'dstack-arena-out-')), 'arena')
	const result = run(['prepare', '--brief', briefFile(), '--rules', rules, '--out', out, '--count', '2'])
	assert.equal(result.status, 2)
	assert.equal(result.stdout, '')
	assert.match(result.stderr, /no-catalog/)
})

test('prepare refuses an existing output directory', () => {
	const out = mkdtempSync(join(tmpdir(), 'dstack-arena-exists-'))
	const result = run(['prepare', '--brief', briefFile(), '--rules', shopRules, '--out', out, '--count', '2'])
	assert.equal(result.status, 2)
	assert.equal(result.stdout, '')
	assert.match(result.stderr, /out-exists/)
})

test('collect of two structurally different pitches exits 0 and stops at Step 4', () => {
	const out = prepare(2)
	writeFileSync(join(out, 'runner-1', 'pitch.md'), pitch('scannable table with inline expansion', 'table'))
	writeFileSync(join(out, 'runner-2', 'pitch.md'), pitch('split master-detail pane', 'split'))
	const result = run(['collect', '--dir', out])
	assert.equal(result.status, 0, result.stderr)
	assert.match(result.stdout, /^arena collect\n/)
	assert.ok(result.stdout.includes('count  2'))
	assert.ok(result.stdout.includes('distinct  yes'))
	assert.ok(result.stdout.includes('stop  Step 4'))
	assert.ok(result.stdout.includes('scannable table with inline expansion'))
	assert.ok(result.stdout.includes('split master-detail pane'))
	assert.ok(result.stdout.includes('Stop for user selection'))
})

test('collect of three pitches exits 0', () => {
	const out = prepare(3)
	writeFileSync(join(out, 'runner-1', 'pitch.md'), pitch('scannable table with inline expansion', 'table'))
	writeFileSync(join(out, 'runner-2', 'pitch.md'), pitch('split master-detail pane', 'split'))
	writeFileSync(join(out, 'runner-3', 'pitch.md'), pitch('focused single-column queue', 'queue'))
	const result = run(['collect', '--dir', out])
	assert.equal(result.status, 0, result.stderr)
	assert.ok(result.stdout.includes('count  3'))
	assert.ok(result.stdout.includes('focused single-column queue'))
})

test('collect of matching structure lines exits 1', () => {
	const out = prepare(2)
	writeFileSync(join(out, 'runner-1', 'pitch.md'), pitch('scannable table with inline expansion', 'table'))
	writeFileSync(join(out, 'runner-2', 'pitch.md'), pitch('scannable table with inline expansion', 'split'))
	const result = run(['collect', '--dir', out])
	assert.equal(result.status, 1)
	assert.ok(result.stdout.includes('distinct  no'))
	assert.match(result.stderr, /same-structure/)
})

test('collect of a pitch missing a section exits 2', () => {
	const out = prepare(2)
	writeFileSync(join(out, 'runner-1', 'pitch.md'), pitch('scannable table with inline expansion', 'table'))
	writeFileSync(
		join(out, 'runner-2', 'pitch.md'),
		pitch('split master-detail pane', 'split').replace(/## tradeoffs[\s\S]*$/, ''),
	)
	const result = run(['collect', '--dir', out])
	assert.equal(result.status, 2)
	assert.equal(result.stdout, '')
	assert.match(result.stderr, /missing tradeoffs/)
})

test('collect without a pitch file exits 2', () => {
	const out = prepare(2)
	writeFileSync(join(out, 'runner-1', 'pitch.md'), pitch('scannable table with inline expansion', 'table'))
	const result = run(['collect', '--dir', out])
	assert.equal(result.status, 2)
	assert.equal(result.stdout, '')
	assert.match(result.stderr, /missing-pitch/)
})

test('collect with one runner directory exits 2', () => {
	const dir = mkdtempSync(join(tmpdir(), 'dstack-arena-one-'))
	mkdirSync(join(dir, 'runner-1'))
	writeFileSync(join(dir, 'runner-1', 'pitch.md'), pitch('scannable table with inline expansion', 'table'))
	const result = run(['collect', '--dir', dir])
	assert.equal(result.status, 2)
	assert.equal(result.stdout, '')
	assert.match(result.stderr, /bad-count 1/)
})

test('bad argv prints usage and exits 2', () => {
	const result = run(['prepare'])
	assert.equal(result.status, 2)
	assert.equal(result.stdout, '')
	assert.match(result.stderr, /usage: arena.ts prepare --brief <file>/)
})
