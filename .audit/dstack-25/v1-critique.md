# Critique: Notifications (first draft)

Reviewed rendered output at `http://127.0.0.1:8765/?state=populated|empty|loading|failed`, the attached screenshots (populated desktop, empty desktop, failed desktop, loading desktop, populated mobile), and a live 390×844 viewport. Source: `NotificationList.js`, `notifications.css`, `index.html`, `DESIGN.md`, `product-rules.md`, `NotificationList.states.md`, and every file in `principles/`.

Primary job: read shop notifications and see what is unread.

## Findings

**[Blocker] `real-data-and-edges.md`** - populated and loading, 390px mobile; `notifications.css:101`, `notifications.css:74`
- **Evidence:** Live 390px populated rows compute to `min-width: 480px` and render 514px wide inside a 350px panel (`left: 33`, `right: 547`). `.panel { overflow: hidden }` clips the overflow. Timestamps `3h`, `5h`, `4d`, and `Dec 12` sit at `left: 486–530`, past the 390px viewport, and are absent from the populated mobile screenshot. Document `scrollWidth` stays 390, so the dates are clipped with no scroll. Loading skeleton rows at 390px also overflow the panel (`left: -62`, `right: 452`). `real-data-and-edges.md` requires a 390px layout with no horizontal overflow and forbids silent truncation of dates.
- **Fix:** Delete `min-width: 480px` from `.row` so each row shrinks to the panel and the timestamp column stays visible.

**[Blocker] `P-retry-inline` / `affordance-over-instruction.md`** - failed desktop and failed 390px; `NotificationList.js:147-153`
- **Evidence:** Failed panel text is only `The shop did not send your notifications.` Live HTML is `<div class="failed"><p>The shop did not send your notifications.</p></div>`. No Retry button is rendered. `product-rules.md` `P-retry-inline` requires one sentence and a Retry button in place of the content. `affordance-over-instruction.md` forbids dead-end failed states and requires one concrete sentence plus at most one recovery action. The state table cites `P-retry-inline` for this slot.
- **Fix:** Keep the existing sentence and add one Retry button in the failed slot.

**[Blocker] `C-empty-state` / `affordance-over-instruction.md`** - empty desktop and empty 390px; `NotificationList.js:111-122`
- **Evidence:** Empty panel text is only `No data`. Live HTML is `<div class="empty"><p>No data</p></div>`. No illustration and no action. `paintEmpty` calls `EmptyState({ illustration: 'bell', sentence: 'No data', action: null })` and then appends only the sentence. `C-empty-state` requires one illustration, one sentence, and at most one action. `affordance-over-instruction.md` lists `No data` as a forbidden vague label and forbids dead-end empty states.
- **Fix:** Render the `EmptyState` illustration and replace `No data` with one concrete sentence, such as `No notifications yet.`

**[Major] `one-primary-job.md`** - all states, desktop and mobile; `NotificationList.js:59-67`, `notifications.css:47-56`
- **Evidence:** Every state shows two equal filled buttons, `Mark all read` and `Open inbox`, both `rgb(196, 92, 38)`, both `flex: 1`, both 28px tall, side by side above the list. `one-primary-job.md` forbids more than one primary-styled button in the same viewport and requires secondary actions to be quiet controls. The list is the workspace for reading notifications; these two CTAs compete with it and with each other.
- **Fix:** Remove `Open inbox` from this screen, and restyle `Mark all read` as a quiet text control.

**[Major] `affordance-over-instruction.md`** - all states; `NotificationList.js:55-57`, `NotificationList.js:176-196`
- **Evidence:** Helper copy on every state reads `Use the list below to see your notifications. Click a row to read more.` Rows are `<li class="row">` with no `role`, `tabindex`, or click handler; computed cursor is `auto`. Clicking the first populated row leaves the URL and panel unchanged. `affordance-over-instruction.md` forbids helper paragraphs that explain basic controls. The helper also promises a row action the rows do not provide. Full message text is already visible, so the instruction is unnecessary.
- **Fix:** Delete the helper paragraph. Leave rows as readable list items unless a real detail view is added.

**[Major] `affordance-over-instruction.md`** - `Mark all read` and `Open inbox`, populated; `NotificationList.js:61-66`
- **Evidence:** After `Mark all read`, unread row count stays 2 and the badge stays `2`. After `Open inbox`, the URL stays `/?state=populated`. Neither button has an `onclick` handler. The labels name outcomes the controls do not produce.
- **Fix:** Wire `Mark all read` to clear unread state, or remove the button until that action exists. `Open inbox` should leave this screen if it remains.

**[Major] `subtract-before-adding.md`** - populated and loading; `notifications.css:72-78`, `notifications.css:96-108`
- **Evidence:** The list sits in a white rounded panel with a `1px` border. Each notification is another white rounded card with its own `1px` border, `0.75rem` radius, and `box-shadow: 0 1px 2px rgb(0 0 0 / 0.06)`. Loading repeats the same nested row cards. `subtract-before-adding.md` forbids nested rounded card stacks and drop shadows on static rows, especially with visible borders.
- **Fix:** Remove the per-row border, radius, and shadow. Separate rows with spacing or a hairline divider inside the existing panel.

**[Major] `T-primary` / `reuse-before-inventing.md`** - action buttons, all states; `notifications.css:53`, `product-rules.md` T-primary, `DESIGN.md`
- **Evidence:** `.actions button` sets `background: #C45C26`. `T-primary` is `#1A73E8` (`--color-primary` in `tokens.css`). The unread badge uses `var(--color-primary)` and renders blue. `DESIGN.md` says primary actions use `color.primary`. `reuse-before-inventing.md` forbids hardcoded raw values covered by a `T-` rule.
- **Fix:** If a filled primary button remains, set its background to `var(--color-primary)`. Prefer demoting the control instead, per the one-primary-job finding.

**[Major] `real-data-and-edges.md`** - `Mark all read` and `Open inbox`, desktop and 390px; `notifications.css:49`
- **Evidence:** Both buttons measure 28px tall on desktop (`282×28`) and at 390px (`169×28`). `real-data-and-edges.md` requires at least a 44×44px tap target for interactive controls.
- **Fix:** Raise the remaining control to at least 44px height, or replace it with a text control that still meets 44px hit area.

**[Minor] `subtract-before-adding.md`** - header, all states; `NotificationList.js:51-53`
- **Evidence:** Under `Notifications`, every state shows `Your shop inbox and recent account activity.` The title already names the screen. The line does not change a decision or action. `subtract-before-adding.md` forbids filler subtitles under page titles.
- **Fix:** Delete the subtitle.

**[Minor] `typography-does-the-work.md`** - page chrome; `notifications.css:5`, `DESIGN.md`
- **Evidence:** `body` sets `font-family: Inter, sans-serif`. Live computed font is `Inter, sans-serif`. `DESIGN.md` says the shop uses Liberation Sans for UI text. `typography-does-the-work.md` forbids defaulting to Inter when `DESIGN.md` defines a typeface.
- **Fix:** Set `font-family` to Liberation Sans, as `DESIGN.md` specifies.

## Checker

`node --experimental-strip-types skills/dstack/scripts/dstack.ts check .audit/dstack-25/first-draft/src/notifications/NotificationList.states.md` ran and exited 1.

The checker loads `product-rules.md` from the git checkout root. That file currently lists only required states and 0 catalog rules, so check reported unknown kinds and unknown `C-`/`P-` IDs from the first-draft table. Those checker errors are catalog-path mismatch, not extra UI findings. An absolute table path exited 2 (`not a state table in this checkout`).

No screen edits were made. `NotificationList.states.md` was not updated.

## Rule proposals (not applied)

Checker proposal from the checkout catalog:

- `unlisted NotificationRow` → add `C-notification-row`. The first-draft table already marks populated rows as `unlisted(NotificationRow)`.

No `product-rules.md` edits.
