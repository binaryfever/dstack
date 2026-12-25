# DSTACK-25 verify v3 loop

End-to-end run of `dstack-arena` → `dstack capture` + `dstack lint` → `dstack-interrogate` → `refine.md` on a shop notifications fixture, then a defect-catch comparison against single-agent v1.

- `brief.md` — screen brief
- `defects.md` — 10 planted defects
- `arena/` — prepare/collect artifacts
- `first-draft/` — defective screen used for catch-rate scoring
- `fixture/` — screen after `refine.md`
- `lint-before.txt`, `capture-before/` — v3 evidence on the first draft
- `v1-critique.md` — single-agent v1 findings
- `v3-critique.md` — v3 findings
- `lint-after.txt`, `capture-after/` — verification after refine
- `comparison.md` — catch-rate table
