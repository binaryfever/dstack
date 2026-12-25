# Explore playbook (diverge before converge)

Use this playbook for any new screen or redesign. Do not write UI code or `<Screen>.states.md` until the user picks or grafts an approach.

## 1. Read context

- Read `product-rules.md` at the repo root.
- Read the principle files in `principles/`.
- Inspect nearby screens and shared components to see what already exists.

## 2. State the primary job

Write one sentence naming the single primary job of the screen (`principles/one-primary-job.md`). List any secondary actions separately and explain how they will stay subordinate.

## 3. Pitch 3 structurally different approaches

Present 3 options that differ in **layout, hierarchy, or interaction model**—not color swaps, spacing tweaks, or font changes. For example: a scannable table with inline expansion, a split master-detail pane, or a focused single-column queue.

For each option, include:

- **Spatial sketch:** a compact 5–8 line ASCII wireframe showing the layout hierarchy.
- **Structure & flow:** how the user completes the primary job step by step.
- **What is omitted:** what chrome, panels, or secondary details stay off the default view (`principles/subtract-before-adding.md`).
- **Existing rules reused:** `C-`, `P-`, and `T-` IDs from `product-rules.md` (`principles/reuse-before-inventing.md`).
- **Tradeoffs:** where this approach wins and where it breaks down (density, mobile/narrow viewports, empty/failed/large-data states).

End with a 1-sentence recommendation naming which option you would pick and why.

## 4. Stop for user selection

Stop here and ask the user to choose one option or graft specific parts across options. Do **not** create `<Screen>.states.md` or edit UI files until the user responds.

## 5. Build and lock down states

Only after the user selects an approach:

1. Create or update `<Screen>.states.md` next to the screen's entry file:

```markdown
| surface | kind | source | machine | empty | loading | failed | populated |
|---|---|---|---|---|---|---|---|
| notifications | list | remote | C-async-list | C-empty-state | C-row-skeleton | P-retry-inline | unlisted(NotificationRow) + C-avatar + P-relative-time |
| unread-count | badge | remote | C-badge | C-badge | P-badge-quiet | P-badge-quiet | C-badge |

## Corrections

- C-empty-state: Empty copy names what will appear here, never "No data".
```

   - A rule in the `machine` column is a state machine. Fill its slots. Do not wrap or fork it.
   - `source` is `remote`, `local`, or `static`. Leave a cell blank only when that source does not use the state.
   - Cite rules by ID from `product-rules.md`. Use `unlisted(Name)` only when no rule exists yet.

   > Note: If implementation reveals that the chosen layout breaks on narrow viewports or a required state, stop and flag the friction to the user instead of silently hacking around it.

2. Implement the UI for the chosen approach across every required state, reusing `product-rules.md` components, patterns, and tokens.
3. If the UI can be rendered, run `playbooks/critique.md` on the rendered output before finalizing.
4. Run the verification gate from the product repo:

```text
node --experimental-strip-types <skill-dir>/scripts/dstack.ts check <table>
```

5. Fix every error (each error names the rule and its line in `product-rules.md`).
6. When a reviewer corrects how a rule was used, fix the screen and add `- <rule id>: <what changed>` under `## Corrections`.
7. Reply with the chosen approach summary, the state table, critique findings resolved, the check result, notes, and each proposal under `## Rule proposals (not applied)`. Do not edit `product-rules.md` in this change.
