# pitch

## structure
Unread-first two-band inbox: a Needs attention stack above a quieter Earlier archive

## spatial-sketch
```
Notifications                         3
───────────────────────────────────────
NEEDS ATTENTION
[av] Order delayed              2h
[av] Refund posted              5h
EARLIER
[av] Shipment sent            Mon
```

## structure-and-flow
The header holds the title and the unread Badge, so the count is visible before any row is read. The populated slot of the remote list is two stacked bands: unread shop notifications first under Needs attention, then read notifications under Earlier. The user scans the top band to see what needs attention; unread rows stay visually first and heavier, while Earlier stays on the same page as quieter context. Empty, loading, and failed each occupy the list slot. A failed load shows one sentence and Retry in place of the list, so Retry stays subordinate to the inbox.

## omitted
Mark all read, filters, search, settings, tabs, a detail pane, KPI cards, helper copy, and a second primary action. Read notifications stay in the default view as the lower band, not as a separate screen.

## rules-reused
C-async-list, C-row-skeleton, C-empty-state, C-badge, C-avatar, P-retry-inline, P-badge-quiet, P-relative-time, T-primary

## tradeoffs
Wins when unread items are few and the job is to see what needs attention: the scan starts at the top band and the unread count sits in the header. Breaks when unread volume is large, because Needs attention becomes a long list and Earlier is pushed down; it also assumes unread is the same as needs attention.
