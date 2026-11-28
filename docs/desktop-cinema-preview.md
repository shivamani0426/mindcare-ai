# Desktop cinema edition — iteration 2
- Opt in at /?cinema=1, or use Cinema view in the desktop header. Classic view clears the tab's preference without changing an account. No route, database, authorization, forms, game rules or video signaling changes.
- Six local WebGL sculptures with smooth vertex normals, a botanical brain, ceramic-style lighting, wheel/arrow/swipe navigation, and a shared renderer reused for interior feature heroes.
- Desktop palettes for authenticated pages, sign-in, depth-styled game controls, existing curved photo gallery, and call layout. Urgent support and live video do not receive extra GPU rendering.
- Renderer pauses offscreen/hidden, reduces pixel density under sustained slow frames, respects reduced motion, and falls back on missing/lost WebGL. High contrast, large text and simple view retain the original authenticated layout.
- New browser smoke and JS syntax checks in CI. Run existing regression tests and manually inspect Chrome and Firefox at 1366×768 and 1920×1080. Verify call, reminder, game save, caregiver consent and gallery actions before merging.
- Sculptures are original procedural meshes, not production-quality scanned or sculpted assets; visual fidelity to the approved render and actual measured frame rate still require browser validation. CSS depth effects do not replace the six game mechanics with new 3D games.

## Iteration 3
Desktop dashboard layout, patient and caregiver panels, sculpture sizing/material refinements, pointer-reactive perspective controls for playable games, photo frame styling, interior motion preference and decorative arrival transitions. These preserve native links, forms, keyboard actions and existing game scoring. New caregiver registration/overview smoke checks. Visual quality is still procedural rather than photorealistic; desktop visual inspection is required before release.

Native same-origin view transitions progressively enhance games, family and reminders on supported desktop browsers; normal navigation remains the fallback. Authentication, urgent help, calls and dashboard routes are deliberately excluded from cross-document snapshots. Smoke test also opens every playable game, including the no-family-photo state.

Legacy comet release now clears inert/hidden state before animation cancellation, with an independent CSS watchdog and unchanged gravity smoke timeout. Classic landing does not load the new cinema renderer. Cinema smoke now requires an actual WebGL draw on Chromium software rendering; fallback-only rendering is no longer sufficient for this test.

## Pipeline 06/14 refinement
Original, locally generated botanical model: elongated cerebral hemispheres, irregular Voronoi-inspired folded surfaces, swept vine, tapered leaves and flowers. Refined studio light, pedestal and shading. Not anatomical teaching material or a photorealistic asset. Browser smoke samples visible GPU pixels for every scene. Legacy comet tests now identify the actual opacity animation rather than the independent watchdog; timing and completion assertions remain unchanged.

Cinema WebGL validation now runs as an independent required-by-release-review CI job, with synthetic public screenshots uploaded for visual inspection. Legacy spark regression samples the whole particle field while requiring 30 unique trajectories, three first-particle keyframes, and actual rendered spark visibility. No legacy checks disabled.
