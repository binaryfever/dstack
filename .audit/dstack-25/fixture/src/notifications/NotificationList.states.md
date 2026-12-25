| surface | kind | source | machine | empty | loading | failed | populated |
|---|---|---|---|---|---|---|---|
| notifications | list | remote | C-async-list | C-empty-state | C-row-skeleton | P-retry-inline | unlisted(NotificationRow) + C-avatar + P-relative-time |
| unread-count | badge | remote | C-badge | C-badge | P-badge-quiet | P-badge-quiet | C-badge |

## Corrections

- C-empty-state: Empty copy names what will appear here, never "No data".
- one-primary-job: Removed the two equal header buttons so the list is the only primary surface.
- real-data-and-edges: Rows fit 390px, and Retry meets the 44px tap target.
