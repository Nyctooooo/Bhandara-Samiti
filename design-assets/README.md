# Bhandara Samiti — final UI/UX design

Updated 13 September 2026. This supersedes the earlier design handoff.

- [Desktop design](https://www.figma.com/design/Kfnyilrq6O0z3turm2fHjk?node-id=161-2)
- [Mobile design](https://www.figma.com/design/Kfnyilrq6O0z3turm2fHjk?node-id=161-21)
- [Tablet reference](https://www.figma.com/design/Kfnyilrq6O0z3turm2fHjk?node-id=161-56)
- [Designer handoff](https://www.figma.com/design/Kfnyilrq6O0z3turm2fHjk?node-id=183-23)

## Final scope

Desktop and mobile were rebuilt from scratch for the $50,000 UI/UX brief. The direction is brutal maximalism: oversized Anton type, cream/cobalt surfaces, tomato/lime/violet accents, square controls, strong rules and four transparent 3D illustrations.

Desktop contains 15 main screens, 20 dialog states, six campus examples and two time-filter examples: 43 frames. Mobile contains 45 screens, states and references, including its own menu and a 320 px layout. Tablet contains five responsive references at 834 px.

Desktop dialogs use centered 640 px panels within a dimmed desktop overlay. Mobile uses dedicated screens with Back navigation. The obsolete desktop/mobile canvases are no longer in the file.

## Included journeys

Food discovery, campus and time selection, listing details, regular meals, map, alerts, contributor application and sign-in, workspace, one-time and recurring publishing, reviews, drafts, sharing, reports, confirmations, ended events, moderation, contact, privacy and community guidelines.

## Assets and components

Use hero-cutout.png, alerts-cutout.png, serving-stack.png and campus-pin.png. All four have transparent backgrounds. The older bhandara-3d images are retained as source history. These are raster images, not editable 3D models.

Fonts: Anton, Manrope and IBM Plex Mono. Reusable button, status and field components, variants, colour variables and typography styles are retained in their dedicated Figma pages.

## Motion

Native Figma artwork tracks rise 10 px and settle over three seconds. The desktop hero sticker settles over 650 ms. Screen/dialog transitions use a 180 ms dissolve; shared buttons have a 180 ms hover transition. Disable decorative motion for reduced-motion preferences in implementation.

Keyframe data was verified. Exported animation/video playback has not been checked.

## Verification

Final checks found no horizontal overflow, clipped content, empty frames or invalid page-navigation destinations on the desktop and mobile canvases. Tablet clipping and overflow checks also passed after correcting the sticker line height. Canvas spacing and representative screens were checked in the preceding pass.

There are 660 desktop and 576 mobile action references, including shared component interactions. These counts do not represent distinct user journeys or end-to-end browser tests.

## Implementation boundary

This is the final Figma UI/UX design and prototype, not a deployed website. Forms, events, addresses, maps, distances and serving confirmations use example content. Authentication, real notifications, location permission, clipboard sharing, publishing and moderation require connected implementation. Privacy copy should match actual operation before launch.

## References

[Cuberto — Potion](https://cuberto.com/projects/potion/) informed characterful 3D artwork and responsive compositions. [Awwwards — Buzz Kinetic Type](https://www.awwwards.com/inspiration/buzz-kinetic-type-the-haircut) informed expressive typography. The layouts and generated artwork are original to this project.

final-state.json contains current node IDs and validation results. revamp-*.js files record construction steps; they are not a website implementation or scripts to rerun against the finished file.


## Buy me a coffee

A responsive creator-support section is included above the homepage footer on desktop, mobile, tablet, campus/time variants, and the 320 px reference. Layout checks passed. The support button awaits the owner's Buy Me a Coffee profile URL. Node IDs are in coffee-section-state.json.
