# dstack

dstack is a Cursor skill pack and a Node CLI. It checks a product screen against the root file `product-rules.md`. The screen has a `*.states.md` state table. The check grades reuse of the components, patterns, and tokens that file names. A gap on one screen is a note. The same gap on two or more screens is a proposal. The check leaves `product-rules.md` unchanged.

`/dstack` also runs a 3-layer workflow: `explore`, `refine`, and `critique`. Short design principles sit beside `product-rules.md`. `explore` Step 3 calls `/dstack-arena`. `critique` calls `/dstack-interrogate`. Model roles live in `.cursor/rules/pstack-models.mdc`, so the builder model never grades its own UI. `refine` and `critique` close with `dstack lint`, `dstack capture`, and `dstack.ts check` as mandatory verification gates.

## Workflow

`/dstack` routes each request to one of three playbooks:

1. **explore (`playbooks/explore.md`):** Use for a new screen or redesign. Before writing UI code, state the screen's single primary job, call `/dstack-arena` for 2 or 3 structurally different layout/interaction pitches (not color swaps), and stop for user selection or grafting. Isolated subagents write those pitches. The `arena runners` line in `.cursor/rules/pstack-models.mdc` names the models.
2. **refine (`playbooks/refine.md`):** Use for a targeted fix or polish on an existing screen whose layout is already settled. Do not pitch 3 new layouts. Escalate to `explore` if the change is structural. When flaws are unspecified, run `critique` first. Close with `dstack lint`, `dstack capture`, and `dstack.ts check`.
3. **critique (`playbooks/critique.md`):** Use to review existing UI. Run `dstack lint` and `dstack capture` for evidence, then call `/dstack-interrogate` so a separate vision model grades the contact sheet against the 7 principles. Keep only findings backed by concrete evidence. Close with `dstack lint`, `dstack capture`, `/dstack-interrogate`, and `dstack.ts check`. The `interrogate reviewers` line in `.cursor/rules/pstack-models.mdc` names that vision model. The builder model never grades its own UI.

Ground decisions in the principles under `skills/dstack/principles/` and the repo's `product-rules.md`. After a build or fix, write `<Screen>.states.md` next to the screen's entry file, implement by reusing the components, patterns, and tokens named in `product-rules.md`, then run the checker. Repeated gaps across two screens become proposed edits to `product-rules.md` (never applied automatically).

## Principles

All seven principles live in `skills/dstack/principles/`:

- `skills/dstack/principles/one-primary-job.md` — Give each screen one dominant job; keep secondary actions subordinate.
- `skills/dstack/principles/subtract-before-adding.md` — Remove redundant chrome, wrappers, and noise before adding elements.
- `skills/dstack/principles/affordance-over-instruction.md` — Make the next action obvious from layout and controls, not explanatory prose.
- `skills/dstack/principles/reuse-before-inventing.md` — Reuse `C-`, `P-`, and `T-` rules from `product-rules.md` before inventing variants.
- `skills/dstack/principles/density-and-proportion.md` — Match density and visual scales to the actual data range so variance and alignment read at a glance.
- `skills/dstack/principles/typography-does-the-work.md` — Build hierarchy with type scale, weight, spacing, and tabular numerals before adding borders or fills.
- `skills/dstack/principles/real-data-and-edges.md` — Design and verify against messy, narrow-screen, and edge-case data rather than idealized placeholders.

Edit those files to match your own design taste, and keep the 1-line index in `skills/dstack/SKILL.md` in sync.

From the product repo, run:

```text
node --experimental-strip-types <skill-dir>/scripts/dstack.ts check <table>
```

## Skill structure

```text
skills/dstack/
  SKILL.md                          # Thin router + inline principles index
  playbooks/
    explore.md                      # Diverge-before-converge flow for new screens/redesigns
    refine.md                       # Targeted fixes without redesigning
    critique.md                     # Adversarial, evidence-only review playbook
  principles/
    one-primary-job.md
    subtract-before-adding.md
    affordance-over-instruction.md
    reuse-before-inventing.md
    density-and-proportion.md
    typography-does-the-work.md
    real-data-and-edges.md
  scripts/                          # Deterministic checker (dstack.ts, model.ts, tests, fixtures)
```

## Quickstart

From the product repo, symlink the skill and copy the starter rules file. `<dstack>` is the directory that contains `skills/`.

```text
mkdir -p .cursor/skills
ln -s <dstack>/skills/dstack .cursor/skills/dstack
cp <dstack>/templates/product-rules.starter.md product-rules.md
```

The symlink lands at `.cursor/skills/dstack`. Copy the starter only when the product has no `product-rules.md`. Edit the starter so it names this product's tokens, reuse rules, and forbidden defaults. `/dstack-init` writes the `C-`, `P-`, and `T-` catalog when that file has no rule headings.

## Install

Copy each folder under `skills/` into the product repo's `.cursor/skills/` directory, or install this repo as a Cursor plugin. The plugin manifest is `.cursor-plugin/plugin.json`. The product repo keeps `product-rules.md` at its root. A copy install puts `dstack.ts` at `.cursor/skills/dstack/scripts/dstack.ts` and `init.ts` at `.cursor/skills/dstack-init/scripts/init.ts`.

Run commands from the product repo. `<dstack>` means the directory that contains `skills/`.

Node 22 runs the scripts. TypeScript is a dev dependency for `npm test` and `npm run typecheck`.

## Command reference

`check`, `accept`, `gate`, `experience`, `capture`, and `lint` are subcommands of `skills/dstack/scripts/dstack.ts`. `check`, `accept`, `gate`, and `experience` need a git checkout. Drop the `usage:` prefix when you invoke the script. An unknown subcommand prints the usage block and exits 2. A `check` with extra arguments does the same. Shape errors print the usage block and exit 2. Rejected keys print their own stderr (`Bad key ...`).

```text
node --experimental-strip-types <dstack>/skills/dstack/scripts/dstack.ts
```

```text
usage: dstack check [table.states.md]
usage: dstack accept [--write] unlisted <CodeName>
usage: dstack accept [--write] corrected <RuleId>
usage: dstack gate <key>
usage: dstack gate <key> --panel <file> --hash <64-hex>
usage: dstack gate <key> --skip <reason>
usage: dstack experience rubric
usage: dstack experience score <screen> --actor agent|judge --judgment <file>
usage: dstack experience compare <agent-score> <judge-score>
usage: dstack capture --url <url> --states <path/to/Screen.states.md> --out <dir>
usage: dstack lint [path]
```

The accept contract is under Accept. The gate contract is under Gate. The experience contract is under Experience. The capture contract is under Capture. The lint contract is under Lint.

### Check

```text
node --experimental-strip-types <dstack>/skills/dstack/scripts/dstack.ts check path/to/Screen.states.md
```

Pass one `*.states.md` path. Omit the path to read every `*.states.md` file git lists in the checkout. A path argument still loads every git-listed `*.states.md`. Findings, notes, and proposals print only when a hit touches that path.

The columns are `surface`, `kind`, `source`, `machine`, `empty`, `loading`, `failed`, and `populated`. `source` is `remote`, `local`, or `static`. `remote` requires empty, loading, failed, and populated. `local` requires empty and populated. `static` requires populated. A state the row's `source` does not use must stay blank. `/dstack-verify` drives those same sets.

Exit 0 means no findings. Exit 1 means fix the findings. Exit 2 means dstack could not run. Notes and proposals are printed with the findings. The findings count selects exit 0 or exit 1.

`check` loads `## Corrections` from `skills/dstack/SKILL.md` next to the script. The shipped bullet is `- C-empty-state: Empty copy names what will appear here, never "No data".` When the table cites that rule, a quoted phrase forbids that phrase in screen source. A hit is a finding. A bullet with no quoted phrase is unchecked. The script prints `<rule> is unchecked: no quoted phrase` on stderr and continues. A missing skill file, or a missing `## Corrections` section, exits 2. A duplicate correction bullet exits 2. A `## Corrections` bullet in a state table is a note on one screen. The same rule on two or more screens is a `corrected` proposal. An unknown rule id in that bullet is a finding.

### Catalog script

`/dstack-init` runs `skills/dstack-init/scripts/init.ts`. It is not a `dstack.ts` subcommand. It needs a git checkout.

```text
node --experimental-strip-types <dstack>/skills/dstack-init/scripts/init.ts
node --experimental-strip-types <dstack>/skills/dstack-init/scripts/init.ts write --approve <digest>
```

The digest is 12 lowercase hex digits. Run the script with no arguments. No-arg init can print show, `dstack-init unchanged <digest>`, or `dstack-init refuse already-citeable`. A show starts with `dstack-init show`. Show prints `tables-dirty:` with `none` or a path list. A later command passes that digest to `write --approve`. The write updates `product-rules.md` when the digest matches, the state tables are clean, and the catalog is not already citeable with a differing scan. A bare yes is not approval. The script leaves every `*.states.md` file unchanged.

A catalog that already matches the scan prints `dstack-init unchanged` and the digest. A catalog that already has rule ids and differs from the scan exits 2 with `dstack-init refuse already-citeable`. A successful write prints `dstack-init wrote` and the digest.

When the scan finds a design-system package, those symbols merge into the same show and the same digest. The package roots are `packages/ui`, `packages/tokens`, `packages/components`, and `packages/design-system`. A `dstack-design-system` fence in `DESIGN.md` adds roots. `design-system.figma.json` adds symbols from that file.

Exit 0 covers show, write, and unchanged. Exit 2 is a refusal or a bad invocation. Write refuses with `dstack-init refuse table-dirty` while those tables remain in the diff. `digest-mismatch` means the digest is stale. Run show again.

## Capture

`capture` screenshots a running screen and writes DOM metrics beside those shots. It does not need a git checkout. Pass the page URL, the screen's `*.states.md` table, and an output directory.

```text
node --experimental-strip-types <dstack>/skills/dstack/scripts/dstack.ts capture --url <url> --states path/to/Screen.states.md --out <dir>
```

The command reads the table, then opens each required state at desktop `1280x800` and mobile `390x844`. A `remote` row captures `empty`, `loading`, `failed`, and `populated`. A `local` row captures `empty` and `populated`. A `static` row captures `populated`. Capture sets the `state` query parameter on `--url` to the state name. The page uses that parameter to hold empty, loading, failed, or populated.

Each shot is `<state>-desktop.png` or `<state>-mobile.png` in `--out`. Capture also writes `contact-sheet.png` with every shot and `metrics.json` with one DOM report per shot. Each report records 390px horizontal overflow on the mobile viewport, visible interactive tap targets against a `44x44` minimum, and computed `font-family` values for text elements. `summary.ok` is false when a mobile shot overflows or any tap target is under 44px. Metric misses stay in the JSON. Exit 0 writes those files. Exit 1 is a server or render failure. Exit 2 is a bad invocation or an unreadable state table. The browser closes on success, failure, and interrupt.

## Lint

`lint` statically scans UI source for visual-constraint violations before a screen is captured. It does not need a git checkout or a browser. Pass a file or directory. Omit the path to scan the current directory.

```text
node --experimental-strip-types <dstack>/skills/dstack/scripts/dstack.ts lint [path]
```

The scanner reads `.css`, `.scss`, `.html`, `.tsx`, `.jsx`, `.ts`, `.js`, `.vue`, `.svelte`, and `.swift` files. It flags a hard-coded hex value, an unapproved fallback font (`Inter`, `IBM Plex Sans`), a numeric readout that lacks `tabular-nums` or `.monospacedDigit()`, and an interactive control whose written size is under 44px. Hex on a CSS custom property or in a `tokens.css` file is a token declaration. `Inter` or `IBM Plex Sans` is approved when `product-rules.md` or `DESIGN.md` names that typeface. Exit 0 means no findings. Exit 1 means fix the findings. Exit 2 is a bad invocation or an unreadable path.

## Interrogate

`/dstack-interrogate` grades one `dstack capture` directory against the 7 principles. It is a sibling skill. `playbooks/critique.md` calls it after capture. The builder model does not score the contact sheet. The script is `skills/dstack-interrogate/scripts/interrogate.ts`. It does not need a git checkout.

```text
node --experimental-strip-types <dstack>/skills/dstack-interrogate/scripts/interrogate.ts rubric
node --experimental-strip-types <dstack>/skills/dstack-interrogate/scripts/interrogate.ts packet --capture <dir>
node --experimental-strip-types <dstack>/skills/dstack-interrogate/scripts/interrogate.ts score --capture <dir> --judgment <file>
```

`--capture` is the directory `dstack capture` wrote. That directory must contain `contact-sheet.png` and `metrics.json`. `packet` prints those paths, the metrics summary, the 7 principle bars, and the judgment format. The skill sends that packet and the contact sheet to a separate vision model named on the `interrogate reviewers` line in `.cursor/rules/pstack-models.mdc`. The reviewer returns a judgment with `mark: pass` or `mark: fail` and a `because:` line for every principle: `one-primary-job`, `subtract-before-adding`, `affordance-over-instruction`, `reuse-before-inventing`, `density-and-proportion`, `typography-does-the-work`, and `real-data-and-edges`.

```text
# interrogate

## one-primary-job
mark: pass
because: <one line>
```

`score` prints one pass or fail line per principle and a final `result pass` or `result fail`. Exit 0 means every principle passed. Exit 1 means at least one principle failed. Exit 2 is a bad invocation, a missing capture file, or an unreadable judgment. A fail does not edit `product-rules.md`.

## Arena

`/dstack-arena` collects 2 or 3 competing structural layout pitches before the explore Step 4 hard stop. It is a sibling skill. `playbooks/explore.md` Step 3 calls it. Isolated subagents write the pitches. The builder does not write those pitches. The script is `skills/dstack-arena/scripts/arena.ts`. It does not need a git checkout.

```text
node --experimental-strip-types <dstack>/skills/dstack-arena/scripts/arena.ts prepare --brief <file> --rules product-rules.md --out <dir> --count 2|3
node --experimental-strip-types <dstack>/skills/dstack-arena/scripts/arena.ts collect --dir <dir>
```

`prepare` reads the screen brief and `product-rules.md`, then writes one isolated `runner-N` directory per pitch. Each directory gets the same `packet.md`: the brief, the pitch format, the product rules, and the 7 principles. `--count` is `2` or `3`. `--out` must not already exist. The skill reads the `arena runners` line in `.cursor/rules/pstack-models.mdc`. It spawns 2 isolated subagents when that line names 1 or 2 models, and 3 when it names 3 or more. Each runner writes `pitch.md` in its own directory and does not read another runner.

A pitch differs in layout, hierarchy, or interaction model. The required sections are `structure`, `spatial-sketch`, `structure-and-flow`, `omitted`, `rules-reused`, and `tradeoffs`. `spatial-sketch` is a 5-8 line ASCII wireframe.

```text
# pitch

## structure
<one line naming the layout, hierarchy, or interaction model>
```

`collect` reads `runner-1/pitch.md` through `runner-N/pitch.md`. Exit 0 prints the pitches and `stop  Step 4`. Exit 1 means two pitches share a structure line or a sketch. Exit 2 is a bad invocation, a missing pitch, or a malformed pitch. The skill then stops and asks the user to choose or graft. It does not write `<Screen>.states.md` or edit UI files.

## Playbooks

Each job is a skill. The table names the job. The skill file holds the procedure.

| Skill | Job |
|---|---|
| `/dstack` | Build one screen. Write the state table first, reuse the rules, and run `check`. See `skills/dstack/SKILL.md`. |
| `/dstack-init` | Bootstrap `product-rules.md` when the file is missing or has no `### C-`, `### P-`, or `### T-` heading. The catalog script is under Command reference. See `skills/dstack-init/SKILL.md`. |
| `/dstack-accept` | Accept one proposal. The command contract is under Accept. See `skills/dstack-accept/SKILL.md`. |
| `/dstack-verify` | Generate a `.dstack-verify/` harness in the product repo and drive the states `source` requires. Check lists those sets. A missing state table stops the skill. This skill ships no screen. See `skills/dstack-verify/SKILL.md`. |
| `/dstack-eval` | Compare a skill run with a no-skill run. The directory `skills/dstack-eval` is absent. `/dstack` stops when that named skill is missing. |
| `/dstack-interrogate` | Grade a `dstack capture` contact sheet and `metrics.json` against the 7 principles with a separate vision model. The command contract is under Interrogate. See `skills/dstack-interrogate/SKILL.md`. |
| `/dstack-arena` | Collect 2 or 3 competing structural layout pitches from isolated subagents and stop at the explore Step 4 hard stop. The command contract is under Arena. See `skills/dstack-arena/SKILL.md`. |

Design-system load belongs to the catalog script. Corrections belong to `check`. The gate record is under Gate. Experience scoring is under Experience.

## Gate

A proposal means two or more screens share one gap. `gate` records a verdict or a skip for that key. `gate` leaves `product-rules.md` unchanged.

The record path is `<git-dir>/dstack-gates/<encodeURIComponent(key)>.json`. `<git-dir>` comes from `git rev-parse --git-dir` in the checkout. A linked worktree uses that worktree's git directory. `git status` omits the file.

`/dstack` runs `gate` for each proposal key when the proposals count is above 0. `/dstack-accept` runs `gate` when the human names a key on an accept.

```text
node --experimental-strip-types <dstack>/skills/dstack/scripts/dstack.ts gate unlisted NotificationRow
node --experimental-strip-types <dstack>/skills/dstack/scripts/dstack.ts gate unlisted NotificationRow --panel /tmp/notification-row.panel.json --hash <64 lowercase hex>
node --experimental-strip-types <dstack>/skills/dstack/scripts/dstack.ts gate unlisted NotificationRow --skip "reason the human wrote"
```

The hash is 64 lowercase hex digits. Exit 0 prints the human text. Exit 3 prints the reviewer packet. Exit 2 is a refusal. A key that is not a live proposal exits 2. A changed proposal hash prints `proposal changed` on stderr, prints a packet on stdout, and exits 2.

## Experience

Experience scores one registered screen. `check` does not run it. An experience exit leaves the check exit unchanged. An experience miss stays out of `product-rules.md` and out of `## Corrections`.

`experience rubric` prints the bars and exits 0. The criteria are `empty-copy`, `hierarchy`, and `visual`. Each one is a judgment.

The only registered screen id is `spruce`. Its proofs and build live under `.audit/`.

```text
node --experimental-strip-types <dstack>/skills/dstack/scripts/dstack.ts experience rubric
node --experimental-strip-types <dstack>/skills/dstack/scripts/dstack.ts experience score spruce --actor agent --judgment .audit/experience/spruce/agent-judgment.md
node --experimental-strip-types <dstack>/skills/dstack/scripts/dstack.ts experience score spruce --actor judge --judgment <judge-judgment.md>
node --experimental-strip-types <dstack>/skills/dstack/scripts/dstack.ts experience compare <agent-score> <judge-score>
```

Pass judgment paths and score paths relative to the repo root. `experience score` accepts only `score <screen> --actor <agent|judge> --judgment <file>` in that order. The judgment file starts with `# <screen> <actor>`. The actor word matches `--actor`. The sections are `empty-copy`, `hierarchy`, and `visual`. Each section has a `mark:` line of `0` or `1` and a `because:` line.

```text
# spruce agent

## empty-copy
mark: 1
because: <one line>

## hierarchy
mark: 1
because: <one line>

## visual
mark: 1
because: <one line>
```

`score` exits 0 when it prints the score. A judgment mark of 0 stays in that score. Exit 2 is a bad invocation, an unknown screen, or unreadable input.

`compare` reads two score files from the repo root. It prints one line per criterion. The line is `<id> <agent mark> <judge mark> agree` when the marks match. The last word is `differ` for unequal marks. Exit 0 prints that report. Exit 2 is a bad invocation, an unreadable score, or two scores for different screens.

## Accept

The skill is `/dstack-accept`. The commands run from the product repo.

```text
node --experimental-strip-types <dstack>/skills/dstack/scripts/dstack.ts accept [--write] unlisted <CodeName>
node --experimental-strip-types <dstack>/skills/dstack/scripts/dstack.ts accept [--write] corrected <RuleId>
```

`--write` is the only write. The key is two words. Put `--write` once, before both words or after both words. A second `--write` exits 2. Without `--write`, stdout prints the next `product-rules.md` and the caller lines, and the file on disk stays as it was. `status  current` means the file stayed unchanged. That run also prints `write  no`. A completed write prints `write  yes`. The command leaves `*.states.md` unchanged. The command does not commit.

Exit 0 prints the decision. Exit 0 can still leave the file unchanged. Exit 2 prints the reason on stderr.

`unlisted` and `corrected` are the accept keys. A `Covers:` line names a kind, so there is no per-state accept key.

The accept command does not read gate files. On an accept, gate exit 0 comes first. Then run accept with `--write` off. Pass `--write` only when a later message includes the flag `--write`. A bare yes is not a write. On that accept, run the gate again and require exit 0 before `accept --write`. `stance  block` and `stance  clear` both leave the proposal unaccepted.

After the rules file is written, the skill edits named state-table cells in a later turn. That edit waits until `product-rules.md` is absent from the changed paths.

## Product-rules grammar

A root file with no `### C-`, `### P-`, or `### T-` heading is an empty catalog. `/dstack-init` writes the catalog. The next block is the heading grammar. It matches `skills/dstack/scripts/fixtures/shop/product-rules.md`. The scan chooses the ids. The root `product-rules.md` in this repository is a stub.

Each rule is a level-3 heading. `C-` is a component, `P-` is a pattern, and `T-` is a token. A component or a token names its code symbol in backticks. A `Covers:` line names the kind that the rule owns. That kind covers the part in every state, so that rule is the part's state machine. A token has a `Value:` line. Other prose is for people.

Two rules cannot cover the same kind. The check names both headings when they do.

```product-rules
# Product rules

## Components

### C-async-list `AsyncList`
Covers: list
Switches between its empty, loading, failed, and populated slots. Pass each slot. Never fork it.

### C-row-skeleton `RowSkeleton`

### C-empty-state `EmptyState`
One illustration, one sentence, at most one action.

### C-badge `Badge`
Covers: badge
Hidden at zero. Shows `99+` above 99.

### C-avatar `Avatar`

## Patterns

### P-retry-inline
One sentence and a Retry button in place of the content.

### P-badge-quiet
A badge renders nothing until its count arrives.

### P-relative-time
Under 7 days renders relative ("3h"). Older renders the date.

## Tokens

### T-primary `color.primary`
Value: #1A73E8
```
