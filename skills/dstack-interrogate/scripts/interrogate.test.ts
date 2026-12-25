import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import * as interrogateModule from './interrogate.ts'

const root = join(import.meta.dirname, '../../..')
const script = join(root, 'skills/dstack-interrogate/scripts/interrogate.ts')
const skillDir = join(root, 'skills/dstack-interrogate')
const PNG_1X1 = Buffer.from(
	'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
	'base64',
)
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

function metrics(ok = true): string {
	return `${JSON.stringify(
		{
			url: 'http://127.0.0.1/screen',
			states: 'Screen.states.md',
			tapTargetMin: 44,
			mobileWidth: 390,
			shots: [],
			summary: {
				ok,
				mobileOverflow: !ok,
				tapTargetFailures: ok ? 0 : 1,
				fontFamilies: ['"Source Serif 4", serif'],
			},
		},
		null,
		'\t',
	)}\n`
}

function captureDir(options: { sheet?: boolean; metrics?: boolean; png?: boolean; metricsText?: string } = {}): string {
	const dir = mkdtempSync(join(tmpdir(), 'dstack-interrogate-'))
	if (options.sheet !== false) {
		writeFileSync(join(dir, 'contact-sheet.png'), options.png === false ? 'not-a-png' : PNG_1X1)
	}
	if (options.metrics !== false) writeFileSync(join(dir, 'metrics.json'), options.metricsText ?? metrics())
	return dir
}

function judgment(marks: Partial<Record<(typeof PRINCIPLES)[number], 'pass' | 'fail'>> = {}): string {
	const lines = ['# interrogate', '']
	for (const id of PRINCIPLES) {
		lines.push(`## ${id}`, `mark: ${marks[id] ?? 'pass'}`, `because: ${id} holds on the contact sheet.`, '')
	}
	return `${lines.join('\n')}`
}

test('the module export keys are exactly interrogateCommand', () => {
	assert.deepEqual(Object.keys(interrogateModule).sort(), ['interrogateCommand'])
})

test('dstack-interrogate ships as a standalone vision reviewer', () => {
	const skill = readFileSync(join(skillDir, 'SKILL.md'), 'utf8')
	assert.match(skill, /^---\nname: dstack-interrogate\n/)
	assert.match(skill, /disable-model-invocation: true/)
	assert.match(skill, /contact-sheet\.png/)
	assert.match(skill, /metrics\.json/)
	assert.match(skill, /separate vision/)
	assert.match(skill, /interrogate reviewers/)
	assert.match(skill, /does not grade/)
	for (const id of PRINCIPLES) assert.match(skill, new RegExp(id))
	const readme = readFileSync(join(root, 'README.md'), 'utf8')
	assert.match(readme, /\| `\/dstack-interrogate` \|/)
})

test('interrogate rubric exits 0 and names all 7 principles', () => {
	const result = run(['rubric'])
	assert.equal(result.status, 0, result.stderr)
	for (const id of PRINCIPLES) assert.ok(result.stdout.includes(id), id)
	assert.ok(result.stdout.includes('Every screen serves one dominant user task'))
	assert.ok(result.stdout.includes('never idealized placeholder copy'))
})

test('packet prints the contact sheet, metrics, and all 7 principles', () => {
	const dir = captureDir()
	const result = run(['packet', '--capture', dir])
	assert.equal(result.status, 0, result.stderr)
	assert.match(result.stdout, /^interrogate packet\n/)
	assert.ok(result.stdout.includes(join(dir, 'contact-sheet.png')))
	assert.ok(result.stdout.includes(join(dir, 'metrics.json')))
	assert.ok(result.stdout.includes('reviewer  separate vision model'))
	assert.ok(result.stdout.includes('builder  does not grade'))
	assert.ok(result.stdout.includes('summary.ok  true'))
	assert.ok(result.stdout.includes('# interrogate'))
	for (const id of PRINCIPLES) {
		assert.ok(result.stdout.includes(id), id)
		assert.ok(result.stdout.includes(`### ${id}`), id)
	}
	assert.ok(result.stdout.includes('Every screen serves one dominant user task'))
})

test('packet without a contact sheet exits 2 with empty stdout', () => {
	const dir = captureDir({ sheet: false })
	const result = run(['packet', '--capture', dir])
	assert.equal(result.status, 2)
	assert.equal(result.stdout, '')
	assert.match(result.stderr, /missing-sheet/)
})

test('packet without metrics.json exits 2 with empty stdout', () => {
	const dir = captureDir({ metrics: false })
	const result = run(['packet', '--capture', dir])
	assert.equal(result.status, 2)
	assert.equal(result.stdout, '')
	assert.match(result.stderr, /missing-metrics/)
})

test('packet with a non-png contact sheet exits 2', () => {
	const dir = captureDir({ png: false })
	const result = run(['packet', '--capture', dir])
	assert.equal(result.status, 2)
	assert.equal(result.stdout, '')
	assert.match(result.stderr, /bad-sheet/)
})

test('packet with invalid metrics json exits 2', () => {
	const dir = captureDir({ metricsText: '{nope' })
	const result = run(['packet', '--capture', dir])
	assert.equal(result.status, 2)
	assert.equal(result.stdout, '')
	assert.match(result.stderr, /bad-metrics/)
})

test('score of an all-pass judgment exits 0 and prints result pass', () => {
	const dir = captureDir()
	const path = join(dir, 'interrogate-judgment.md')
	writeFileSync(path, judgment())
	const result = run(['score', '--capture', dir, '--judgment', path])
	assert.equal(result.status, 0, result.stderr)
	for (const id of PRINCIPLES) assert.match(result.stdout, new RegExp(`^${id} pass$`, 'm'))
	assert.match(result.stdout, /^result pass$/m)
})

test('score of one fail exits 1 and prints result fail', () => {
	const dir = captureDir()
	const path = join(dir, 'interrogate-judgment.md')
	writeFileSync(path, judgment({ 'real-data-and-edges': 'fail' }))
	const result = run(['score', '--capture', dir, '--judgment', path])
	assert.equal(result.status, 1, result.stderr)
	assert.match(result.stdout, /^real-data-and-edges fail$/m)
	assert.match(result.stdout, /^result fail$/m)
})

test('score missing a principle exits 2 with empty stdout', () => {
	const dir = captureDir()
	const path = join(dir, 'interrogate-judgment.md')
	writeFileSync(path, judgment().replace(/## real-data-and-edges[\s\S]*$/, ''))
	const result = run(['score', '--capture', dir, '--judgment', path])
	assert.equal(result.status, 2)
	assert.equal(result.stdout, '')
	assert.match(result.stderr, /missing-mark real-data-and-edges/)
})

test('score with an extra principle exits 2', () => {
	const dir = captureDir()
	const path = join(dir, 'interrogate-judgment.md')
	writeFileSync(path, `${judgment()}\n## visual\nmark: pass\nbecause: extra.\n`)
	const result = run(['score', '--capture', dir, '--judgment', path])
	assert.equal(result.status, 2)
	assert.equal(result.stdout, '')
	assert.match(result.stderr, /extra-principle visual/)
})

test('bad argv prints usage and exits 2', () => {
	const result = run(['packet'])
	assert.equal(result.status, 2)
	assert.equal(result.stdout, '')
	assert.match(result.stderr, /usage: interrogate.ts packet --capture <dir>/)
})

test('score still requires the capture files', () => {
	const dir = mkdtempSync(join(tmpdir(), 'dstack-interrogate-empty-'))
	mkdirSync(dir, { recursive: true })
	const path = join(dir, 'interrogate-judgment.md')
	writeFileSync(path, judgment())
	const result = run(['score', '--capture', dir, '--judgment', path])
	assert.equal(result.status, 2)
	assert.match(result.stderr, /missing-sheet/)
})
