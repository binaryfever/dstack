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
