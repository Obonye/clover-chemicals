---
target: /products catalogue
total_score: 24
max_score: 40
na_heuristics: 
p0_count: 1
p1_count: 2
timestamp: 2026-11-13T21-19-05Z
slug: components-product-catalogue-tsx
---
## Design Health Score
| # | Heuristic | Score | Key Issue |
|---|---|---|---|
| 1 | Visibility of System Status | 2 | Search/division/sort stay live on a not-ready range but change nothing |
| 2 | Match System / Real World | 2 | "Add to RFQ" vs "Add … to my quote" vs "Get a quote" |
| 3 | User Control and Freedom | 3 | Drawer "Clear" doesn't clear category/query |
| 4 | Consistency and Standards | 2 | Ready and not-ready chips look identical, behave differently |
| 5 | Error Prevention | 2 | Search placeholder suggests unlisted items (X-ray film, sanitiser) |
| 6 | Recognition Rather Than Recall | 3 | Must click each chip to learn if it has products |
| 7 | Flexibility and Efficiency | 3 | URL state, instant filter, SDS quick link |
| 8 | Aesthetic and Minimalist Design | 2 | Repeated eyebrows, repeated stock image, double Contact Us |
| 9 | Error Recovery | 2 | Zero results never points to the not-ready range that sells it |
| 10 | Help and Documentation | 3 | How-it-works only on the quote panel |
| **Total** | | **24/40** | **Acceptable** |

## Priority Issues
- [P0] Search dead-ends on things Clover sells: matches listed products only; zero results reads as "not stocked". Fix: match pending range names/descriptions, empty state offers "Add Pool Products to my quote"; fix placeholder.
- [P1] Toolbar stays interactive above the range quote panel but does nothing. Fix: hide/disable it, or let a query run a real search.
- [P1] Ready and not-ready chips identical. Fix: mark pending chips ("Quote" suffix / dashed outline), ready first.
- [P2] No visible heading or quote-model framing; h1 sr-only; skipped heading h1→h3 (detector). Fix: visible header with title/subtitle primitives, one name "Add to quote".
- [P2] Card polish: 10px text ×4 off ramp (detector, product-card.tsx 48/66/84/104), grade at foreground/30 fails contrast, line-clamp bleed, repeated eyebrow and stock image.

## Persona Red Flags
- Casey: chips 32px tall, overflow row without scroll cue, many controls before first product.
- Jordan: no orientation, "RFQ" jargon, search dead-end.
- Sam: panel swap not announced (aria-live count disappears), grade contrast, no visible search label.

## Minor Observations
Double Contact Us CTAs; "Browse products" CTA on /products; drawer Clear vs Clear filters scope; skeleton shows 5 chips vs 6; mono uppercase overused; ~92ch "We source on request" line.

## Questions
- With 1 of 6 ranges listed, should the default view be range-first rather than a product grid?
- Could "Add to quote" be one tap, with quantities on /rfq?
- Is the monochrome group surface a deliberate choice over Clover Green?
