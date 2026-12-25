# dstack

dstack is a design workflow skill and state-compliance checker that keeps coding agents from shipping generic first-draft UI. It pairs a diverge-first workflow, short editable design principles, and adversarial critique with a deterministic TypeScript verification gate against `product-rules.md`.

## Workflow

`Diverge -> Principles -> Build -> Critique -> dstack.ts check`

1. **Diverge (`playbooks/explore.md`):** Before writing UI code, state the screen's single primary job, pitch 3 structurally different layout/interaction approaches with tradeoffs (not color swaps), and stop for user selection or grafting.
2. **Principles (`principles/`):** Ground decisions in short **Rule / Forbidden / Required** principles alongside the repo's `product-rules.md`.
3. **Build:** Write `<Screen>.states.md` next to the screen's entry file, then implement the chosen approach by reusing the components, patterns, and tokens named in `product-rules.md`.
4. **Critique (`playbooks/critique.md`):** Run an adversarial review on rendered output or screenshots against the principles, keeping only findings backed by concrete evidence.
5. **Verify (`scripts/dstack.ts check`):** Run the TypeScript checker as the final gate. Repeated gaps across two screens become proposed edits to `product-rules.md` (never applied automatically).

## Skill structure

```text
skills/dstack/
  SKILL.md                          # Thin router + inline principles index
  playbooks/
    explore.md                      # Diverge-before-converge flow for new screens/redesigns
    critique.md                     # Adversarial, evidence-only review playbook
  principles/
    one-primary-job.md              # Starter principle (Rule / Forbidden / Required)
    subtract-before-adding.md
    affordance-over-instruction.md
    reuse-before-inventing.md
  scripts/                          # Deterministic checker (dstack.ts, model.ts, tests, fixtures)
```

Edit the files under `skills/dstack/principles/` to match your own design taste, and keep the 1-line index in `skills/dstack/SKILL.md` in sync.

## Install

Copy `skills/dstack` into the product's `.cursor/skills/dstack` directory, or install this repo as a Cursor plugin. The product repo keeps `product-rules.md` at its root. Run checks from that repo:

```text
node --experimental-strip-types <dstack>/skills/dstack/scripts/dstack.ts check src/notifications/NotificationList.states.md
```

`check` with no path reads every `*.states.md` file. Exit 0 means no findings. Exit 1 means fix the findings. Exit 2 means dstack could not run. Notes and proposals do not change the exit code.

Node 22 runs the script. TypeScript is a dev dependency for `npm test` and `npm run typecheck`.

## Write product-rules.md

Each rule is a level-3 heading. `C-` is a component, `P-` is a pattern, and `T-` is a token. A component or token names its code symbol in backticks. `Covers:` lists the states that rule owns. `list` means the whole list, so that rule is the list's state machine. `list.loading` means the loading state. A token has a `Value:` line. Other prose is for people.

```product-rules
# Product rules

## Components

### C-async-list `AsyncList`
Covers: list
Switches between its empty, loading, failed, and populated slots. Pass each slot. Never fork it.

### C-row-skeleton `RowSkeleton`
Covers: list.loading

### C-empty-state `EmptyState`
Covers: list.empty, detail.empty
One illustration, one sentence, at most one action.

### C-badge `Badge`
Covers: badge, badge.empty, badge.populated
Hidden at zero. Shows `99+` above 99.

### C-avatar `Avatar`

## Patterns

### P-retry-inline
Covers: detail.failed
One sentence and a Retry button in place of the content.

### P-badge-quiet
Covers: badge.loading, badge.failed
A badge renders nothing until its count arrives.

### P-relative-time
Under 7 days renders relative ("3h"). Older renders the date.

## Tokens

### T-primary `color.primary`
Value: #1A73E8
```

Two rules cannot cover the same state. The check names both headings when they do.

## Accept a proposal

A proposal is a unified diff in the check output. Apply it in a change that does not touch a `*.states.md` file. The next check then tells every screen that still cites the old name to use the new rule. A decline is also a rules edit, such as a `Covers:` line that says the state renders nothing, so the decision lives in `product-rules.md`.
