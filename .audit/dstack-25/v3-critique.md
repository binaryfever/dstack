# Critique: Notifications (first draft, v3)

Evidence: `lint-before.txt`, `capture-before/metrics.json`, `capture-before/interrogate-judgment.md`, and `dstack check` on a fixture checkout.

## Findings

**[Blocker] `real-data-and-edges`** - populated mobile
- **Evidence:** `metrics.json` `summary.mobileOverflow` is true. Interrogate `real-data-and-edges` failed. Rows use `min-width: 480px`.
- **Fix:** Drop the 480px row minimum so the list fits 390px.

**[Blocker] `P-retry-inline` / `affordance-over-instruction`** - failed
- **Evidence:** Failed capture shows one sentence and no Retry. Interrogate failed affordance. The table cites `P-retry-inline`.
- **Fix:** Add one Retry button in the failed slot.

**[Blocker] `C-empty-state`** - empty
- **Evidence:** Check exit 1: `"No data"` breaks `C-empty-state`. Empty capture shows `No data` and no illustration.
- **Fix:** Render the empty-state illustration and a sentence that names what will appear here.

**[Major] `one-primary-job`** - header, all states
- **Evidence:** Interrogate failed. Two equal filled buttons, Mark all read and Open inbox.
- **Fix:** Remove both buttons. The list is the primary workspace.

**[Major] `affordance-over-instruction`** - helper copy
- **Evidence:** Interrogate failed. Helper text: "Use the list below to see your notifications. Click a row to read more."
- **Fix:** Delete the helper paragraph.

**[Major] `subtract-before-adding`** - list panel
- **Evidence:** Interrogate failed. Nested row cards, shadows, and the subtitle "Your shop inbox and recent account activity."
- **Fix:** Delete the subtitle, row cards, and shadows. Keep one list.

**[Major] `T-primary` / lint hex** - header buttons
- **Evidence:** Lint: `hard-coded hex #C45C26`. Buttons ignore `var(--color-primary)`.
- **Fix:** Remove the raw hex. Remaining primary color comes from the token.

**[Major] lint tap / capture tap** - header buttons
- **Evidence:** Lint: `.actions button height 28px is under 44px`. Capture `tapTargetFailures` is 16.
- **Fix:** Remove those buttons. Any remaining control is at least 44px.

**[Major] lint font / typography** - body
- **Evidence:** Lint: `unapproved fallback font Inter`. Capture fonts: `Inter, sans-serif`. `DESIGN.md` names Liberation Sans.
- **Fix:** Use Liberation Sans.

**[Minor] lint tabular** - unread badge
- **Evidence:** Lint: `.badge needs tabular-nums or .monospacedDigit()`.
- **Fix:** Add `font-variant-numeric: tabular-nums` on `.badge`.
