# Admin character assets

Five original adult 3D anime swimsuit characters, generated using the built-in image tool and optimized with `scripts/optimize-admin-art.mjs`. Real alpha transparency is preserved.

| File | Dimensions | Bytes |
| --- | --- | --- |
| admin-hero.webp | 720×900 | 80,474 |
| admin-approvals.webp | 580×725 | 42,770 |
| admin-security.webp | 580×725 | 50,134 |
| admin-messages.webp | 580×725 | 49,470 |
| admin-empty.webp | 320×400 | 20,232 |

Total: 243,080 bytes. Integration: `src/lib/admin-config.ts` and `src/components/admin/art.tsx`. The hero is preloaded; supporting art uses normal lazy loading. All figures are decorative, with empty alt text.

Final prompt set and master-file mapping: `design-assets/admin-character-prompts.md`. Earlier SVG sources are retained for reference but are not selected in the interface.
