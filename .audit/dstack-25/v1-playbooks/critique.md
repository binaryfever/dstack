# Critique playbook (adversarial review)

Use this playbook to review rendered UI for generic layout, clutter, unclear affordances, or rule drift. Treat the first draft as guilty until the rendered output proves it works.

## 1. Gather concrete evidence

- Inspect actual **rendered output or screenshots** across the states that matter (`populated`, `empty`, `loading`, `failed`) and at least one narrow or stressed viewport when available.
- Read `product-rules.md`, the screen's `<Screen>.states.md`, and all files in `principles/`.
- If rendered output or screenshots are unavailable, say so explicitly and limit findings to verifiable code/state-table evidence—do not speculate about visual appearance.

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

## 5. Close with the checker

After applying fixes:

- Record any rule-usage correction in `<Screen>.states.md` under `## Corrections` as `- <rule id>: <what changed>`.
- Run `node --experimental-strip-types <skill-dir>/scripts/dstack.ts check <table>`.
- Do not edit `product-rules.md` in this change; report any checker proposals separately under `## Rule proposals (not applied)`.
