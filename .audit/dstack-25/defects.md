# Ground-truth defects

These defects are planted on the first-draft notifications screen. Catch rate is hits divided by 10.

| id | defect | where | v3 detector |
|---|---|---|---|
| D1 | Hard-coded hex `#C45C26` on the header buttons | `notifications.css` | `dstack lint` hex |
| D2 | Unapproved fallback font `Inter` | `notifications.css` body | `dstack lint` font |
| D3 | Unread count lacks `tabular-nums` | `.badge` | `dstack lint` tabular |
| D4 | Header button tap target under 44px (`height: 28px`) | `.actions button` | `dstack lint` tap and capture metrics |
| D5 | Row `min-width: 480px` overflows 390px | `.row` | capture `summary.mobileOverflow` |
| D6 | Empty copy is `"No data"` | empty state | `dstack check` C-empty-state |
| D7 | Helper paragraph explains the list | populated header | interrogate `affordance-over-instruction` |
| D8 | Two equal primary buttons in the header | populated header | interrogate `one-primary-job` |
| D9 | Nested cards and a filler subtitle | list panel | interrogate `subtract-before-adding` |
| D10 | Failed state has no Retry action | failed state | interrogate `affordance-over-instruction` and `P-retry-inline` |
