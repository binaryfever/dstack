# Explore playbook (diverge before converge)

Use this playbook for any new screen or redesign. Do not write UI code or `<Screen>.states.md` until the user picks or grafts an approach.

## 1. Read context

- Read `product-rules.md` at the repo root.
- Read the principle files in `principles/`.
- Inspect nearby screens and shared components to see what already exists.

## 2. State the primary job

Write one sentence naming the single primary job of the screen (`principles/one-primary-job.md`). List any secondary actions separately and explain how they will stay subordinate.

## 3. Pitch structurally different approaches

Call `/dstack-arena`. Isolated subagents write 2 or 3 competing structural pitches. Do not write those pitches yourself. Do not pick a layout.

The screen brief is the human request plus the primary-job sentence from Step 2. If `/dstack-arena` is missing from this repo, stop.

`/dstack-arena` reads the `arena runners` line in `.cursor/rules/pstack-models.mdc`. If that line is missing, stop. Do not pick a model. Model roles stay configurable in that file.

Each pitch names a layout, hierarchy, or interaction model, not a color swap. The required sections are `structure`, `spatial-sketch`, `structure-and-flow`, `omitted`, `rules-reused`, and `tradeoffs`.

If arena collect exits 1 or 2, paste the output and stop.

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
3. If the UI can be rendered, run `playbooks/critique.md` on the rendered output before finalizing. Critique calls `/dstack-interrogate`. The builder model never grades its own UI.
4. Run the verification gate from the product repo:

```text
node --experimental-strip-types <skill-dir>/scripts/dstack.ts check <table>
```

5. Fix every error (each error names the rule and its line in `product-rules.md`).
6. When a reviewer corrects how a rule was used, fix the screen and add `- <rule id>: <what changed>` under `## Corrections`.
7. Reply with the chosen approach summary, the state table, critique findings resolved, the check result, notes, and each proposal under `## Rule proposals (not applied)`. Do not edit `product-rules.md` in this change.
