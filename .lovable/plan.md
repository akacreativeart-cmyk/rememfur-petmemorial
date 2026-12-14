# Rememfur / Wabi Creative redesign

## Direction
Restyle the existing app as a quiet, memorial-first editorial experience: cool ink, slate, mist, moss and midnight blue; Playfair Display for emotional headings and Inter for UI/body. Keep the pinned-photo mechanics, readable handwritten letters, candle photography, both worlds, and theme switching, but remove warm color treatment and ornamental/glossy styling.

## Implementation
1. Replace the global color/type/shadow/button/form/navigation tokens with an accessible cool Wabi system for light and dark themes; retain legacy class names so existing screens inherit the redesign.
2. Restyle the shared header, mobile navigation, page heroes, footer, dialogs, cards and feed/community surfaces without changing their actions or data flow.
3. Refine the existing concept-led homepage around one clear memorial journey, calmer supporting actions, secondary keepsakes, and consistent cool-toned imagery.
4. Add a restrained scroll-driven mist/rainbow/meadow reveal using layered artwork and small pet silhouettes; use transform/opacity only, preserve normal scrolling, and provide a static reduced-motion state.
5. Keep every existing route, authentication flow, server function, integration, database table and interactive feature intact. No schema or production-data changes.

## Verification
- Run the available build/type checks and inspect the preview logs.
- Exercise the homepage, memorial creation, memorial view, garden, community and authentication screens at phone and desktop sizes in both themes where practical.
- Verify primary links/actions still work, no horizontal overflow appears, and reduced-motion disables parallax animation.

## Notes
The existing pinned-photo tilt and handwritten notes remain; only colors/materials move into the cool palette. Imagery will use consistent cool grading and new artwork only if it improves the existing composition.