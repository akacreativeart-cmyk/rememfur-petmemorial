# Rememfur design-only refresh

## Direction
Restyle the existing app as a quiet, memorial-first editorial experience: warm ivory/paper light surfaces, charcoal near-black dark surfaces, restrained lavender accents, serif emotional headings and a clean sans UI. Keep meaningful pet photography, pinned-photo mechanics, readable handwritten letters, candle photography, both worlds and every existing feature. Avoid generic gradients, glassmorphism, decorative clutter and excessive rounded cards.

## Implementation
1. Replace global color/type/spacing/shadow/button/form/navigation tokens with accessible light and dark themes; persist the existing theme choice.
2. Restyle shared header, compact mobile navigation, page heroes, footer, dialogs, cards and community surfaces without changing actions or data flow.
3. Refine the existing concept-led homepage around the memorial journey, with Consolations, digital cards, keepsakes, supportive messages and grief support remaining visible and usable.
4. Keep community, pet profiles, memories/timeline, galleries, candles, Paws, badges, sharing and marketplace functionality intact. No schema, integration, route or backend changes.
5. Where it fits the existing homepage, use a restrained scroll reveal with the existing meadow/sky assets; provide a static reduced-motion state and never obstruct content.

## Verification
- Run the available build/type checks and inspect preview logs.
- Exercise the homepage, memorial creation, memorial view, garden, community, Consolations and authentication screens at phone and desktop sizes in both themes.
- Verify primary links/actions still work and no horizontal overflow appears.

## Notes
Only tightly scoped UI, navigation, theme and responsive changes. Existing functionality and production data remain untouched.