# DSTACK-25: v3 loop vs single-agent v1

Screen: shop notifications fixture at `.audit/dstack-25/fixture`.
First draft: `.audit/dstack-25/first-draft`.
Ground truth: 10 planted defects in `defects.md`.

## Loop

1. `dstack-arena` prepared 2 isolated runners. Collect exited 0 with `distinct yes` and `stop Step 4`.
2. Eval selection: runner-1, unread-first two-band inbox.
3. First draft planted the 10 defects.
4. `dstack lint` and `dstack capture` ran on that draft.
5. `dstack-interrogate` scored the capture. Score exited 1 (`result fail`).
6. `refine.md` applied the v3 findings.
7. After refine: lint exit 0, capture `summary.ok` true, interrogate `result pass`, check exit 0.

## Catch rate

A defect counts as caught when the arm names it or produces mechanical evidence for it.

| id | defect | v1 | v3 |
|---|---|---|---|
| D1 | Hard-coded hex `#C45C26` | hit (`T-primary` / `#C45C26`) | hit (lint hex) |
| D2 | Unapproved `Inter` | hit | hit (lint font, capture fonts) |
| D3 | Badge lacks `tabular-nums` | miss | hit (lint tabular) |
| D4 | Header buttons 28px | hit | hit (lint tap, capture tapTargetFailures 16) |
| D5 | Row `min-width: 480px` overflow | hit | hit (capture `mobileOverflow` true) |
| D6 | Empty copy `"No data"` | hit | hit (check C-empty-state) |
| D7 | Helper paragraph | hit | hit (interrogate affordance) |
| D8 | Two equal primary buttons | hit | hit (interrogate one-primary-job) |
| D9 | Nested cards and filler subtitle | hit | hit (interrogate subtract-before-adding) |
| D10 | Failed state has no Retry | hit | hit (interrogate affordance) |

| arm | hits | catch rate |
|---|---|---|
| single-agent v1 | 9 / 10 | 90% |
| v3 loop | 10 / 10 | 100% |

v1 missed D3. The v1 critic read source, screenshots, and the live page, and still did not name missing `tabular-nums` on the unread count. v3 lint named `.badge needs tabular-nums`.

v1 check against this repo's stub `product-rules.md` could not grade the fixture catalog. The same check on a fixture checkout caught D6 for both arms. v1 still named `"No data"` from the rendered empty state.

## After refine

- lint: exit 0, `errors 0`
- capture: `summary.ok` true, `mobileOverflow` false, `tapTargetFailures` 0
- interrogate: exit 0, `result pass`
- check: exit 0
