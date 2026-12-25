# Critique playbook (adversarial review)

Use this playbook to review rendered UI for generic layout, clutter, unclear affordances, or rule drift. Treat the first draft as guilty until the rendered output proves it works.

## 1. Gather concrete evidence

Run the mandatory evidence gates from the product repo before writing findings:

```text
node --experimental-strip-types <skill-dir>/scripts/dstack.ts lint <screen-source>
node --experimental-strip-types <skill-dir>/scripts/dstack.ts capture --url <url> --states path/to/Screen.states.md --out <dir>
```

- Lint the screen's source. Capture every required state from the screen's `<Screen>.states.md` at desktop `1280x800` and mobile `390x844`.
- Read `contact-sheet.png` and `metrics.json` from the capture directory. Treat lint findings, mobile overflow, tap targets under 44px, and computed fonts as evidence.
- Read `product-rules.md`, the screen's `<Screen>.states.md`, and all files in `principles/`.
- If lint or capture cannot run, stop and say so. Do not speculate about visual appearance.

## 2. Attack against the principles

Check every file in `principles/` and look specifically for failure modes:

- `one-primary-job.md`: competing focal points, equal-weight CTAs, dashboard-style card grids hiding the main task.
- `subtract-before-adding.md`: nested borders/cards, redundant headers or subtitles, decorative badges/icons with no decision value.
- `affordance-over-instruction.md`: helper paragraphs explaining obvious controls, vague labels ("Submit", "OK"), dead-end empty or failed states with no next step.
- `reuse-before-inventing.md`: one-off wrappers around a `machine` component, duplicate row/card variants, raw token values instead of `T-` tokens.

## 3. Apply the evidence bar

Keep a finding **only** if it includes concrete evidence:

- The exact location: rendered region/state (or screenshot reference) and/or `file:line`.
- The principle file or `product-rules.md` rule ID violated.
- What specifically breaks for the user (not vague taste words like "feels generic", "could pop more", or "needs polish").

Drop any finding that cannot pass this bar.

## 4. Report findings and smallest fixes

List findings ordered by severity:

- **[Blocker / Major / Minor] `<principle or rule id>`** - `<location/state>`
  - **Evidence:** what is actually visible or written.
  - **Fix:** smallest concrete change (prefer removing an element or reusing an existing rule over adding new UI).

If no principle violations survive the evidence bar, say so directly.

## 5. Close with the verification gates

After applying fixes, or when the review made no edits:

- Record any rule-usage correction in `<Screen>.states.md` under `## Corrections` as `- <rule id>: <what changed>`.
- Re-run `dstack lint` on the screen source and `dstack capture` with the same `--url`, `--states`, and `--out`. Both are mandatory verification gates alongside `dstack.ts check`.
- Run `node --experimental-strip-types <skill-dir>/scripts/dstack.ts check <table>`.
- Do not finish while lint reports findings, capture exits non-zero, `metrics.json` has `summary.ok` false, or check reports findings.
- Do not edit `product-rules.md` in this change; report any checker proposals separately under `## Rule proposals (not applied)`.
