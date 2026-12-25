arena packet
job  competing structural pitch
isolation  do not read another runner directory
write  pitch.md only
stop  do not write UI files or <Screen>.states.md

## Brief
Build a notifications inbox for the shop.

The header shows the title and the unread count. The list is remote. Show empty, loading, failed, and populated. Show more than one populated notification. HTML and CSS a browser can open.

`dstack capture` drives states with the `state` query parameter (`empty`, `loading`, `failed`, `populated`).

Primary job: Scan unread shop notifications and see what needs attention.
Secondary: Retry a failed load. Keep Retry subordinate to the list.

## Pitch
Differ in layout, hierarchy, or interaction model. Color swaps, spacing tweaks, and font changes are not a pitch.
Write pitch.md in this directory using this format and nothing else.

# pitch

## structure
<one line naming the layout, hierarchy, or interaction model>

## spatial-sketch
```
<5-8 line ASCII wireframe>
```

## structure-and-flow
<how the user completes the primary job>

## omitted
<chrome, panels, or secondary details kept off the default view>

## rules-reused
<C-, P-, and T- ids from product-rules.md>

## tradeoffs
<where this approach wins and where it breaks>

## Product rules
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

## Principles
### one-primary-job
# One primary job

**Rule**
Every screen serves one dominant user task; layout, hierarchy, and the primary action all reinforce that single job.

**Forbidden**
- More than one primary-styled button in the same viewport.
- Unrequested KPI stat-card rows or dashboard chrome above the workspace.
- Equal-sized card grids when one workflow is the clear entry point.
- Cramming unrelated settings or feeds into the main view.

**Required**
- State the single primary job in one sentence first.
- Put the primary workspace at the top with no preamble.
- Keep filters and inline controls visible only when they directly serve the primary job.
- Demote secondary actions to quiet controls or menus.

### subtract-before-adding
# Subtract before adding

**Rule**
When a screen feels weak or unclear, delete structure and chrome before adding containers, labels, or styling.

**Forbidden**
- Nested rounded card stacks.
- Drop shadows on static cards, rows, or containers to fake hierarchy (especially with visible borders).
- Filler subtitles under page titles.
- Repeating the same title across header, breadcrumb, and section.
- Decorative icons, status pills, or dividers that don't change a user decision.

**Required**
- Separate groups with whitespace, alignment, or hairline dividers before boxes.
- Reserve elevation shadows for genuinely floating layers (modals, popovers, dropdowns, sticky bars).
- Justify every visible element by the decision or action it supports.
- Test whether the screen still works with a third of its containers and labels deleted.

### affordance-over-instruction
# Affordance over instruction

**Rule**
Communicate what is interactive and what happens next through structure, controls, and specific labels—not explanatory prose.

**Forbidden**
- Onboarding banners, helper paragraphs, or tooltips explaining basic controls.
- Vague labels ("Submit", "Continue", "OK", "Manage", "View", "No data").
- Dead-end empty or failed states.

**Required**
- Use verb + object labels stating the exact outcome.
- Make clickable/tappable targets obvious without hover.
- Use one concrete sentence and at most one recovery action on empty or failed states.
- Allow brief, specific copy for high-stakes warnings (irreversible actions, billing/data impact) and keyboard shortcut hints.

### reuse-before-inventing
# Reuse before inventing

**Rule**
Build with the components, patterns, and tokens declared in `product-rules.md` before creating new variants or raw values.

**Forbidden**
- Forking or wrapping a `machine` component to alter one state.
- Introducing parallel row, card, badge, or empty-state variants when a `C-` or `P-` rule exists.
- Hardcoding raw values (colors, spacing, or other tokens) covered by a `T-` rule.

**Required**
- Cite existing `C-`, `P-`, and `T-` rule IDs in `<Screen>.states.md`.
- Mark genuinely missing components as `unlisted(Name)` rather than cloning an existing rule.
- Leave `product-rules.md` untouched during screen changes; let repeated gaps become proposals.

### density-and-proportion
# Density and proportion

**Rule**
Match information density and visual scales to the actual data range so patterns, comparisons, and alignment read at a glance.

**Forbidden**
- Data tracks, bars, or axes padded with dead space that flattens real variance (making low and high values look nearly identical).
- Axis labels, tick marks, or column headers that drift out of alignment with the data below them.
- Bloated vertical padding or heavy group headers that burn a whole viewport on a handful of single-item rows.

**Required**
- Keep a zero baseline when comparing absolute quantities; clamp to the meaningful domain range when zero is impossible or irrelevant (e.g., blood pressure, temperature).
- Align headers, ticks, and data columns on the exact same grid or coordinate baseline.
- Keep vertical rhythm tight enough that lists and ledgers stay scannable; reserve generous whitespace for long-form reading or focused single-item views.

### typography-does-the-work
# Typography does the work

**Rule**
Establish hierarchy, rhythm, and grouping with type scale, weight, and spacing before reaching for borders, boxes, or color fills.

**Forbidden**
- Defaulting to generic fallbacks (`Inter`, `IBM Plex Sans`, `Roboto`) when `DESIGN.md` or `product-rules.md` defines a typeface.
- Proportional numerals in tables, timestamps, metrics, or aligned numeric columns.
- More than three distinct text sizes inside a single compact row or component.

**Required**
- Use tabular numerals (`tabular-nums` / monospaced digits) on all numeric readouts, timestamps, and ledger columns.
- Create clear separation between primary values and secondary metadata through size, weight, or ink opacity.
- Constrain line length (measure) on long-form prose to roughly 60–75 characters.

### real-data-and-edges
# Real data and edges

**Rule**
Design and verify layouts against realistic, messy, and extreme data—never idealized placeholder copy.

**Forbidden**
- Layouts that assume every group has multiple items, every title fits on one line, or every screen is a wide desktop viewport.
- Silent truncation (`ellipsis`) that hides critical values like numbers, dates, or status labels on narrow screens.
- Orphan separators (`·`, `/`, `—`) or awkward gaps left behind when optional metadata is missing.

**Required**
- Verify the layout at 390px mobile width with no horizontal overflow, no crushed controls, and at least a 44×44px (44×44pt on iOS) tap target for all interactive controls.
- Handle single-item groups, long wrapping titles, and extreme numeric values without breaking alignment.
- Collapse absent optional fields cleanly so the remaining content still reads naturally.
