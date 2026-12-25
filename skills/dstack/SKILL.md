---
name: dstack
description: "Build one product screen from product-rules.md. Write the state table first, reuse the components, patterns, and tokens the rules name, and propose a rules edit when two screens share a gap. Use for /dstack, building a screen, or writing a state table. Bootstrapping product-rules.md is /dstack-init. Applying a proposal is /dstack-accept. Driving the UI is /dstack-verify. A skill regression is /dstack-eval."
disable-model-invocation: true
---

# dstack

Build one screen. The repo README lists the other skills under Playbooks.

Read `product-rules.md` at the repo root. Cite rules by id. If that file is missing, or it has no `### C-`, `### P-`, or `### T-` heading, stop and tell the user to run `/dstack-init`.

## Route the task

Classify the request and open the matching playbook before taking action:

- **New screen or redesign** -> read `playbooks/explore.md` (do not write UI code before completing its stop point).
- **Targeted fix or polish on an existing screen** -> read `playbooks/refine.md` (do not pitch 3 new layouts; escalate to `playbooks/explore.md` if structural).
- **Critique or review existing UI** -> read `playbooks/critique.md`.

If the task mixes exploration or refinement with review, start with `playbooks/explore.md` or `playbooks/refine.md` and run `playbooks/critique.md` after building.

## Principles index

Read the relevant files in `principles/` when exploring, building, or critiquing:

- `principles/one-primary-job.md` - Give each screen one dominant job; keep secondary actions subordinate.
- `principles/subtract-before-adding.md` - Remove redundant chrome, wrappers, and noise before adding elements.
- `principles/affordance-over-instruction.md` - Make the next action obvious from layout and controls, not explanatory prose.
- `principles/reuse-before-inventing.md` - Reuse `C-`, `P-`, and `T-` rules from `product-rules.md` before inventing variants.
- `principles/density-and-proportion.md` - Match density and visual scales to the actual data range so variance and alignment read at a glance.
- `principles/typography-does-the-work.md` - Build hierarchy with type scale, weight, spacing, and tabular numerals before adding borders or fills.
- `principles/real-data-and-edges.md` - Design and verify against messy, narrow-screen, and edge-case data rather than idealized placeholders.

**Exceptions:** You may break a principle when the screen's primary job genuinely requires it, but you must name the principle and state the reason in your reply.

Before any UI code, write `<Screen>.states.md` next to the screen's entry file, or edit the table that is already there. This skill has no sample screen. The columns are the whole pattern. Add one row for each part of the screen you were asked to build. Name that row from the screen. Set `source` to `remote`, `local`, or `static` from how that part loads. A `remote` row fills every state cell. A `local` row fills `empty` and `populated` and leaves `loading` and `failed` blank. A `static` row fills `populated` and leaves the other state cells blank. Put the rule that covers the row's kind in `machine`. Cite other rule ids in the state cells that use them.

| surface | kind | source | machine | empty | loading | failed | populated |
|---|---|---|---|---|---|---|---|

## Corrections

- C-empty-state: Empty copy names what will appear here, never "No data".

A rule in the `machine` column is a state machine. Fill its slots. Do not wrap it or fork it.

`source` is `remote`, `local`, or `static`. That column decides which state cells are required. Leave a cell blank only when that source does not use the state.

From the product repo, run `node --experimental-strip-types <directory of this file>/scripts/dstack.ts check <table>`.

`playbooks/explore.md` Step 3 calls `/dstack-arena`. `playbooks/critique.md` calls `/dstack-interrogate`. Model roles live in `.cursor/rules/pstack-models.mdc`. The builder model never grades its own UI.

`playbooks/critique.md` and `playbooks/refine.md` also run `dstack lint` and `dstack capture` as mandatory verification gates alongside that check.

Fix every error. The error names the rule and its line in `product-rules.md`.

When a reviewer corrects how a rule was used, fix the screen and add `- <rule id>: <what changed>` under `## Corrections`.

Reply with the table, the check result, the notes, and each proposal under `## Rule proposals (not applied)`. Do not edit `product-rules.md` in this change. Applying a proposal is `/dstack-accept`. Driving the real UI through the states in the table is `/dstack-verify`. Comparing a skill run with a no-skill run is `/dstack-eval`. When the named skill is missing from this repo, stop.

When the proposals count is above 0, run `node --experimental-strip-types <directory of this file>/scripts/dstack.ts gate <key>` for each proposal key.

Exit 0 pastes that stdout under `## Gate`.

Exit 3 is the reviewer packet. Spawn one readonly generalPurpose reviewer per `interrogate reviewers` entry in `.cursor/rules/pstack-models.mdc`. The prompt is the packet bytes after the packet header, verbatim. Write the score JSON from the packet schema. Run `node --experimental-strip-types <directory of this file>/scripts/dstack.ts gate <key> --panel <file> --hash <64-hex>` with the hash the packet printed. Paste the exit 0 stdout under `## Gate`.

Exit 2 pastes stderr and stops.

`stance  block` and `stance  clear` both leave the proposal unaccepted.

## Experience

After `dstack check`, score a registered screen with `node --experimental-strip-types <directory of this file>/scripts/dstack.ts experience score <screen-id> --actor agent --judgment <agent-judgment.md>`. Run `experience rubric` for the bars. Write those judgment sections.

An experience miss is not a correction bullet and not a rule proposal. Do not edit `product-rules.md` to record it. Driving the live UI remains `/dstack-verify`. When that skill is missing, stop that request.
