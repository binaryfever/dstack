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
