# pitch

## structure
Unread-first two-band inbox: unread notifications fill the primary list; read items sit in a quieter second band so attention is scanned before history.

## spatial-sketch
```
Notifications                 3
─────────────────────────────
●  Order #1842 delayed     2h
●  Payment failed          5h
●  New review on listing   1d
─────────────────────────────
   Payout sent            Tue
   Listing published      Mon
```

## structure-and-flow
The header is the title plus a quiet unread badge. The remote list is one AsyncList. On populated, unread rows occupy the first band in scan order; read rows follow in a quieter second band so the primary job is scanning what needs attention without hunting through history. Loading fills the list slot with row skeletons. Empty is one illustration, one sentence, and at most one action. Failed keeps the header and puts one sentence plus Retry in the list slot so Retry stays subordinate to the list. Relative time and tabular numerals keep the scan column stable at 390px.

## omitted
Search, filters, mark-all-read, settings, category tabs, a detail pane, helper paragraphs, KPI cards, and decorative icons stay off the default view. Read history is visible but demoted; it is not a separate screen.

## rules-reused
C-async-list, C-row-skeleton, C-empty-state, C-badge, C-avatar, P-retry-inline, P-badge-quiet, P-relative-time, T-primary

## tradeoffs
Wins when the job is scanning unread shop notifications: the first band is the whole attention surface, and Retry never competes with the list. Breaks when most rows are unread, because the second band adds little, and when the user must find a specific read item, because that item sits below the attention band.
