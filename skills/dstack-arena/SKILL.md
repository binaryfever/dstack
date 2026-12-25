---
name: dstack-arena
description: "Generate 2-3 competing structural layout pitches with isolated subagents. Use for /dstack-arena. Stops before the explore Step 4 hard stop."
disable-model-invocation: true
---

# dstack-arena

Collect 2 or 3 competing structural pitches for one screen. Isolated subagents write the pitches. This skill does not pick a layout, write UI, or write `<Screen>.states.md`.

The script is `node --experimental-strip-types <directory of this file>/scripts/arena.ts`.

## Run

When invoked as `/dstack-arena`:

1. The human request is the screen brief. If that request is empty, stop.
2. Read `product-rules.md` at the repo root. If that file is missing, or it has no `### C-`, `### P-`, or `### T-` heading, stop and tell the user to run `/dstack-init`.
3. Write the brief to a file. Choose an output directory that does not already exist.
4. Read the `arena runners` line in `.cursor/rules/pstack-models.mdc`. If that line is missing, stop. Do not pick a model. Count the named models. Spawn 2 isolated subagents when the line names 1 or 2 models. Spawn 3 when it names 3 or more. An `inherit-parent` or `auto` entry omits `model`.
5. Run `node --experimental-strip-types <directory of this file>/scripts/arena.ts prepare --brief <brief> --rules product-rules.md --out <dir> --count <2|3>`. If the script exits 2, paste stderr and stop.
6. Spawn that many isolated `generalPurpose` subagents in one turn. Each subagent's workspace is its `runner-N` directory from prepare stdout. Paste that directory's `packet.md`. Tell the subagent to write `pitch.md` in that directory and nothing else. A runner must not read another runner directory, `product-rules.md`, or the rest of the repo. Do not write the pitches yourself.
7. Wait for every runner. Run `node --experimental-strip-types <directory of this file>/scripts/arena.ts collect --dir <dir>`.
8. Paste stdout. Exit 0 means the pitches are structurally different. Exit 1 means two pitches share a structure or a sketch. Exit 2 is a bad run. Stop.

Each pitch names a layout, hierarchy, or interaction model, not a color swap. The required sections are `structure`, `spatial-sketch`, `structure-and-flow`, `omitted`, `rules-reused`, and `tradeoffs`.

Stop here and ask the user to choose one option or graft specific parts across options. This is the explore Step 4 hard stop. Do **not** create `<Screen>.states.md` or edit UI files until the user responds.

Do not edit `product-rules.md`. This skill pitches layouts. It does not build or fix a screen.
