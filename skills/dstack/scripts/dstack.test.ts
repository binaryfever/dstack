import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { cpSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'

const root = join(import.meta.dirname, '../../..')
const script = join(root, 'skills/dstack/scripts/dstack.ts')
const shopRules = join(import.meta.dirname, 'fixtures/shop/product-rules.md')
const fixedTable = join(import.meta.dirname, 'fixtures/shop-two/src/notifications/NotificationList.states.md')

function git(dir: string, args: string[]): void {
	const result = spawnSync('git', args, { cwd: dir, encoding: 'utf8' })
	assert.equal(result.status, 0, result.stderr)
}

function commitAll(dir: string, message: string): void {
	git(dir, ['add', '.'])
	git(dir, ['-c', 'user.email=a@b.c', '-c', 'user.name=dstack', 'commit', '-m', message])
}

function runCheck(dir: string, table: string) {
	return spawnSync('node', ['--experimental-strip-types', script, 'check', table], {
		cwd: dir,
		encoding: 'utf8',
	})
}

function shopRepo(options: { commitRules: boolean; commitTable: boolean }): string {
	const dir = mkdtempSync(join(tmpdir(), 'dstack-check-'))
	mkdirSync(join(dir, 'src/notifications'), { recursive: true })
	cpSync(shopRules, join(dir, 'product-rules.md'))
	cpSync(fixedTable, join(dir, 'src/notifications/NotificationList.states.md'))
	writeFileSync(
		join(dir, 'src/notifications/NotificationList.tsx'),
		'export function NotificationList() { return "AsyncList EmptyState RowSkeleton Avatar Badge" }\n',
	)
	git(dir, ['init'])
	if (options.commitRules && options.commitTable) {
		commitAll(dir, 'shop')
		return dir
	}
	if (options.commitTable) git(dir, ['add', 'src'])
	if (options.commitRules) git(dir, ['add', 'product-rules.md'])
	if (options.commitRules || options.commitTable) {
		git(dir, ['-c', 'user.email=a@b.c', '-c', 'user.name=dstack', 'commit', '-m', 'partial'])
	}
	return dir
}

test('check hints when product-rules.md is untracked instead of failing as a rules edit', () => {
	const dir = shopRepo({ commitRules: false, commitTable: false })
	const result = runCheck(dir, 'src/notifications/NotificationList.states.md')
	assert.equal(result.status, 0, `${result.stdout}\n${result.stderr}`)
	assert.match(result.stderr, /product-rules\.md is untracked/)
	assert.doesNotMatch(result.stdout, /Ship the rules edit as its own change/)
	assert.doesNotMatch(result.stderr, /Ship the rules edit as its own change/)
})

test('check still fails when a tracked product-rules.md and a state table both change', () => {
	const dir = shopRepo({ commitRules: true, commitTable: true })
	const rules = join(dir, 'product-rules.md')
	const table = join(dir, 'src/notifications/NotificationList.states.md')
	writeFileSync(rules, `${readFileSync(rules, 'utf8')}\n`)
	writeFileSync(table, `${readFileSync(table, 'utf8')}\n`)
	const result = runCheck(dir, 'src/notifications/NotificationList.states.md')
	assert.equal(result.status, 1)
	assert.match(result.stdout, /Ship the rules edit as its own change/)
})

test('check rejects a Corrections bullet that is not - <id>: <change>', () => {
	const dir = shopRepo({ commitRules: true, commitTable: true })
	const table = join(dir, 'src/notifications/NotificationList.states.md')
	writeFileSync(
		table,
		`${readFileSync(table, 'utf8').trimEnd()}\n\n## Corrections\n\n- C-empty-state missing colon and change\n`,
	)
	const result = runCheck(dir, 'src/notifications/NotificationList.states.md')
	assert.equal(result.status, 1, `${result.stdout}\n${result.stderr}`)
	assert.match(result.stdout, /Correction bullet must be - <id>: <change>/)
})

test('check accepts a well-formed Corrections bullet', () => {
	const dir = shopRepo({ commitRules: true, commitTable: true })
	const table = join(dir, 'src/notifications/NotificationList.states.md')
	writeFileSync(
		table,
		`${readFileSync(table, 'utf8').trimEnd()}\n\n## Corrections\n\n- C-empty-state: Names the thing that will appear here.\n`,
	)
	commitAll(dir, 'correction')
	const result = runCheck(dir, 'src/notifications/NotificationList.states.md')
	assert.equal(result.status, 0, `${result.stdout}\n${result.stderr}`)
	assert.match(result.stdout, /corrected C-empty-state/)
})

test('check allows a static row with blank loading and failed cells', () => {
	const dir = mkdtempSync(join(tmpdir(), 'dstack-static-'))
	mkdirSync(join(dir, 'src/about'), { recursive: true })
	cpSync(shopRules, join(dir, 'product-rules.md'))
	writeFileSync(
		join(dir, 'src/about/About.states.md'),
		`| surface | kind | source | machine | empty | loading | failed | populated |
|---|---|---|---|---|---|---|---|
| about | unlisted(about) | static | none |  |  |  | none |
`,
	)
	writeFileSync(join(dir, 'src/about/About.tsx'), 'export function About() { return "about" }\n')
	git(dir, ['init'])
	commitAll(dir, 'static')
	const result = runCheck(dir, 'src/about/About.states.md')
	assert.equal(result.status, 0, `${result.stdout}\n${result.stderr}`)
	assert.doesNotMatch(result.stdout, /needs a loading cell/)
	assert.doesNotMatch(result.stdout, /needs a failed cell/)
})

test('check still requires loading and failed cells on a remote row', () => {
	const dir = mkdtempSync(join(tmpdir(), 'dstack-remote-'))
	mkdirSync(join(dir, 'src/about'), { recursive: true })
	cpSync(shopRules, join(dir, 'product-rules.md'))
	writeFileSync(
		join(dir, 'src/about/About.states.md'),
		`| surface | kind | source | machine | empty | loading | failed | populated |
|---|---|---|---|---|---|---|---|
| about | unlisted(about) | remote | none | none |  |  | none |
`,
	)
	writeFileSync(join(dir, 'src/about/About.tsx'), 'export function About() { return "about" }\n')
	git(dir, ['init'])
	commitAll(dir, 'remote')
	const result = runCheck(dir, 'src/about/About.states.md')
	assert.equal(result.status, 1)
	assert.match(result.stdout, /needs a loading cell/)
	assert.match(result.stdout, /needs a failed cell/)
})
