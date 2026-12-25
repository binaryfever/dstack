# Refine playbook (tighten without redesigning)

Use this playbook for targeted visual, copy, density, alignment, or state fixes on an existing screen whose overall layout is already settled. Do not pitch 3 new layouts.

## 1. Read context

- Read `product-rules.md` at the repo root.
- Read the relevant files in `principles/`.
- Read the existing `<Screen>.states.md` (if present) and the screen's entry file.

## 2. Scope check (escalate if structural)

State the exact 1–3 flaws being fixed and which principle or rule each violates.
- If the user did not name specific flaws, run `dstack lint` on the screen source and `dstack capture` with the screen's `<Screen>.states.md`, then run `playbooks/critique.md` on that evidence to identify the top 1–3 principle violations before editing.
- **Stop and switch to `playbooks/explore.md`** if the requested change alters the screen's primary job, adds a major new surface, or requires restructuring the layout hierarchy.

## 3. Apply surgical fixes

- Change only what is needed to resolve the named flaws.
- Do not refactor unrelated layout, invent new components when existing rules apply, or edit `product-rules.md`.
- Preserve all required states (`empty`, `loading`, `failed`, `populated`).

## 4. Update states and log corrections

- Update `<Screen>.states.md` if any surface or rule mapping changed.
- When fixing a reviewer-caught issue or principle violation, log `- <rule or principle id>: <what changed>` under `## Corrections` in `<Screen>.states.md`.

## 5. Verify

1. Run `playbooks/critique.md` on the capture output (desktop and 390px), explicitly confirming the named flaws are fixed with no regressions. Critique calls `/dstack-interrogate`. The builder model never grades its own UI.
2. Run the mandatory verification gates from the product repo:

```text
node --experimental-strip-types <skill-dir>/scripts/dstack.ts lint <screen-source>
node --experimental-strip-types <skill-dir>/scripts/dstack.ts capture --url <url> --states <table> --out <dir>
node --experimental-strip-types <skill-dir>/scripts/dstack.ts check <table>
```

`dstack lint` and `dstack capture` are mandatory alongside `dstack.ts check`. Re-run `/dstack-interrogate` on the capture directory. Do not finish while lint reports findings, capture exits non-zero, `metrics.json` has `summary.ok` false, interrogate exits non-zero, or check reports findings.
