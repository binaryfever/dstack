# Critique playbook (adversarial review)

Use this playbook to review rendered UI for generic layout, clutter, unclear affordances, or rule drift. Treat the first draft as guilty until the rendered output proves it works.

## 1. Gather concrete evidence

Run the mandatory evidence gates from the product repo before writing findings:

```text
node --experimental-strip-types <skill-dir>/scripts/dstack.ts lint <screen-source>
node --experimental-strip-types <skill-dir>/scripts/dstack.ts capture --url <url> --states path/to/Screen.states.md --out <dir>
```

- Lint the screen's source. Capture every required state from the screen's `<Screen>.states.md` at desktop `1280x800` and mobile `390x844`.
- Read `metrics.json` from the capture directory. Treat lint findings, mobile overflow, tap targets under 44px, and computed fonts as evidence.
- Call `/dstack-interrogate` on the capture directory. If `/dstack-interrogate` is missing from this repo, stop.
- `/dstack-interrogate` reads the `interrogate reviewers` line in `.cursor/rules/pstack-models.mdc`. If that line is missing, stop. Do not pick a model. If the value is `inherit-parent` or `auto`, stop. The builder model never grades its own UI. Model roles stay configurable in that file.
- Do not score `contact-sheet.png` yourself. The interrogate judgment is the principle grade for all 7 principles. Exit 1 is a fail: keep each failed principle as a finding and continue the review. Exit 2 is a bad run: paste stderr and stop.
- Read `product-rules.md`, the screen's `<Screen>.states.md`, and all files in `principles/`.
- If lint or capture cannot run, stop and say so. Do not speculate about visual appearance.

## 2. Attack against the principles

Use the interrogate judgment as the pass or fail for each principle. A fail on any principle is a finding. Look specifically for these failure modes when you write the evidence and the smallest fix:

- `one-primary-job.md`: competing focal points, equal-weight CTAs, dashboard-style card grids hiding the main task.
- `subtract-before-adding.md`: nested borders/cards, redundant headers or subtitles, decorative badges/icons with no decision value.
- `affordance-over-instruction.md`: helper paragraphs explaining obvious controls, vague labels ("Submit", "OK"), dead-end empty or failed states with no next step.
- `reuse-before-inventing.md`: one-off wrappers around a `machine` component, duplicate row/card variants, raw token values instead of `T-` tokens.
- `density-and-proportion.md`: density or scale that hides the actual data range.
- `typography-does-the-work.md`: hierarchy carried by borders or fills instead of type scale, weight, spacing, or tabular numerals.
- `real-data-and-edges.md`: idealized placeholders, overflow at 390px, or tap targets under 44px.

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
- Re-run `/dstack-interrogate` on that capture directory. The builder model still does not grade the contact sheet.
- Run `node --experimental-strip-types <skill-dir>/scripts/dstack.ts check <table>`.
- Do not finish while lint reports findings, capture exits non-zero, `metrics.json` has `summary.ok` false, interrogate exits non-zero, or check reports findings.
- Do not edit `product-rules.md` in this change; report any checker proposals separately under `## Rule proposals (not applied)`.
