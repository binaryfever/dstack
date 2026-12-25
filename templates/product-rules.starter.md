# Product rules

Starter file for a product that installs dstack. Replace every placeholder with this product's own names. Do not copy colors, typefaces, or domain terms from another product.

## Tokens and constraints

Name the tokens this product already ships. Cite a token instead of a raw value.

- Color, type, spacing, and radius tokens this product uses
- Constraints that travel with those tokens (minimum size, contrast, density)
- Leave a value unset until this product names it

## Component reuse rules

Reuse a named component before inventing a variant.

- Cite the components this product already ships
- Fill the slots a component owns. Do not wrap or fork it for one state
- Mark a missing component as unlisted rather than cloning a nearby one

## Forbidden defaults

Do not ship these unless a later rule in this file names an exception.

- Empty copy that does not name what will appear
- A generic fallback typeface when this product already names a typeface
- Hardcoded raw values for a token this file already names
- Interactive controls smaller than this product's minimum tap target
- A second list, row, badge, or empty-state variant when a reuse rule already covers that part
