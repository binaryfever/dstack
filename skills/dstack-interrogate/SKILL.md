---
name: dstack-interrogate
description: "Grade a captured screen against the 7 principles with a separate vision model. Use for /dstack-interrogate. Takes the dstack capture contact sheet and DOM metrics JSON."
disable-model-invocation: true
---

# dstack-interrogate

Grade one `dstack capture` directory. The current model does not score the contact sheet. A separate vision reviewer does.

The script is `node --experimental-strip-types <directory of this file>/scripts/interrogate.ts`.

## Run

When invoked as `/dstack-interrogate`:

1. The capture directory must contain `contact-sheet.png` and `metrics.json` from `dstack capture`. If the human did not name that directory, stop.
2. Run `node --experimental-strip-types <directory of this file>/scripts/interrogate.ts packet --capture <dir>`. If the script exits 2, paste stderr and stop.
3. Read the `interrogate reviewers` line in `.cursor/rules/pstack-models.mdc`. If that line is missing, stop. Do not pick a model. If the value is `inherit-parent` or `auto`, stop. The builder model does not grade its own UI.
4. Spawn one readonly `generalPurpose` reviewer on the first model named on that line. Attach `contact-sheet.png`. Paste the packet stdout. Tell the reviewer to return only the judgment format from the packet. Do not grade the sheet yourself.
5. Write the reviewer reply to `<dir>/interrogate-judgment.md`.
6. Run `node --experimental-strip-types <directory of this file>/scripts/interrogate.ts score --capture <dir> --judgment <dir>/interrogate-judgment.md`.
7. Paste stdout. Exit 0 is a pass. Exit 1 is a fail. Exit 2 is a bad run. Stop.

The rubric is pass or fail for all 7 principles: `one-primary-job`, `subtract-before-adding`, `affordance-over-instruction`, `reuse-before-inventing`, `density-and-proportion`, `typography-does-the-work`, and `real-data-and-edges`. A fail on any principle fails the capture.

Do not edit `product-rules.md`. Do not edit the screen. This skill grades a capture. It does not build or fix a screen.
