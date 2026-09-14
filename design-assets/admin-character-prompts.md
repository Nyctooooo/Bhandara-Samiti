# Final admin character artwork

Generated on 2026-09-14 using the built-in image generation tool. The owner's final direction is adult 3D anime swimsuit fashion. The final assets are original characters with real transparent backgrounds. The following normalized prompt set records the final creative direction for each asset.

## Shared prompt

Use case: stylized-concept. Create one original, unmistakably adult woman around 30, tall, slim and toned with mature proportions and a confident fashion-editorial pose. Premium stylized 3D anime rendering: sculpted hair, anime facial design, polished stylized materials. Conventional opaque swimwear, non-explicit presentation. Head-to-knee vertical composition with complete hair and useful margins. Warm cream lighting with cobalt/lime/violet rim highlights to match the Bhandara palette. Actual transparent background, no scene, lettering, logos or watermark. Avoid photographic realism, childish features and recognizable franchise characters.

## Character variations

1. **Hero:** adult East Asian woman; long black ponytail; black one-piece swimsuit with cobalt trim; lime sunglasses on her head and gold earrings. Confident three-quarter editorial pose. This is the primary command-center and sign-in character.
2. **Approvals:** adult Indian woman; long wavy dark hair; cream/beige sporty two-piece swimsuit with high-waisted bottoms and a cream sarong; cobalt tablet at her side. Composed, confident pose facing toward the card's copy.
3. **Security:** adult British woman; sculpted plum bob; cobalt high-neck one-piece swimsuit and translucent violet cropped jacket; silver earrings. Assured expression and composed editorial stance.
4. **Messages:** adult Russian woman; dark-blonde waves; opaque coral-orange one-piece swimsuit with broad straps, cream short sarong and gold earrings. Playful confident standing pose looking slightly left; one hand lifting sunglasses and the other on her hip.
5. **Empty state:** adult Mongolian woman; straight black shoulder-length hair; opaque muted-lime sporty high-neck cropped swim top and high-waisted bottoms, cream wrap skirt and gold earrings. Relaxed hand-on-hip pose with sunglasses lowered.

## Source manifest

Original PNG masters remain in `C:\Users\nycto\.codex\generated_images\01a090f2-7b9c-7591-b2f5-bc91306c2fb3\`:

| Slot | Master | Delivered asset |
| --- | --- | --- |
| Hero | exec-b6adf7c7-1892-4b62-9e13-f7f3f58887d1.png | public/admin-art/admin-hero.webp |
| Approvals | exec-ae07f186-3569-4900-94c7-185099c30f96.png | public/admin-art/admin-approvals.webp |
| Security | exec-161c9d6c-9408-4b72-9a73-52484349c6bf.png | public/admin-art/admin-security.webp |
| Messages | exec-143fd740-1bb2-42e3-8b43-2bf2740cc737.png | public/admin-art/admin-messages.webp |
| Empty | exec-9484122e-5ec0-47e5-bdb9-ce5db2cc35a1.png | public/admin-art/admin-empty.webp |

## Integration and reproduction

`node scripts/optimize-admin-art.mjs <slot> <master-path>` encodes an approved master into the corresponding WebP. Sharp only resizes and encodes; it does not alter image content. Quality 82, alpha quality 92, effort 6; 4:5 transparent containment. Hero width 720, supporting width 580, empty width 320. Original masters are kept intact.

`src/lib/admin-config.ts` selects all five WebPs. The shared `AdminArt` component uses Next/Image with reserved dimensions, responsive sizing, decorative alt text and hero-only preload. CSS controls placement and cropping. Artwork must remain clear of copy, controls and focus rings; mobile auth uses separate text and art columns. Run `node scripts/audit-admin.mjs` with the app and isolated preview running to recheck the responsive interface.
