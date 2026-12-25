---
name: dstack
description: "Design and verify product UI with a diverge-first workflow, short design principles, adversarial critique, and product-rules.md state/reuse checks. Use for /dstack."
disable-model-invocation: true
---

# dstack

Read `product-rules.md` at the repo root. If it is missing, stop and tell the user. Do not edit `product-rules.md` in a screen change.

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

## Verification gate

Every UI build or fix ends by updating `<Screen>.states.md` and running the deterministic checker (never skipped):

```text
node --experimental-strip-types <directory of this file>/scripts/dstack.ts check <table>
```

Exit 0 means no findings. Exit 1 means fix every finding. Exit 2 means the checker could not run.

| surface | kind | source | machine | empty | loading | failed | populated |
|---|---|---|---|---|---|---|---|
| notifications | list | remote | C-async-list | C-empty-state | C-row-skeleton | P-retry-inline | unlisted(NotificationRow) + C-avatar + P-relative-time |
| unread-count | badge | remote | C-badge | C-badge | P-badge-quiet | P-badge-quiet | C-badge |
