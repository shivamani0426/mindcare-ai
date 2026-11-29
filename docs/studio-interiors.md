# MindCare Studio — interior redesign

Approved boundary: do not modify public landing HTML, Earth scene, asset preparation, original scroll choreography, authentication routes, permissions, database, caregiver approval, or call signalling. New interior-only stylesheet and motion module, default Ascend on direct private/auth URLs unless explicit legacy opt-out. Preserve Classic recovery and accessibility modes.

## References reviewed
- React Bits: https://reactbits.dev/get-started/index — catalog and Animated Content; independently adapt slide/reveal and staggered lists to the existing server-rendered Jinja application using native Web Animations. No React runtime migration.
- MotionSites: https://motionsites.ai/ — public motion-design guidance, cinematic hierarchy, restrained coordinated transitions. No premium prompt or video asset copied.
- Unsloth Studio: https://github.com/unslothai/unsloth/tree/main/studio/frontend — inspected login-page.tsx, app-sidebar.tsx and dashboard-layout.tsx. Separate studio/LICENSE.AGPL-3.0; independently implement persistent navigation, centered readable content, functional list layouts and typography, without copying source.

## Page treatments
- Login/registration: open editorial split, same Earth, form separated by a hairline instead of glass card; original input IDs, role selection and OAuth link.
- Overview: persistent desktop sidebar, readable two-column daily agenda and activity, flat list shortcuts; support remains exposed.
- Caregiver: flat KPI strip, full-width directory rows, visible support and approval workflows.
- Games: numbered editorial activity list; existing game runtime and controls unchanged, no decorative game objects. Game boards retain necessary tile boundaries.
- Family: actual approved photographs and existing interactive gallery, upload and lightbox remain; no invented images.
- Reminders: chronological line-separated rows, original edit/add/done actions.
- Help, settings, security, onboarding, detail, error and calls: coherent typography, open sections, functional fields, preserved emergency affordances and privacy; video surfaces retain boundaries.
- Reduced motion, high contrast, large text, simplified mode and forced colors remain available. Motion is non-blocking and never hides emergency actions. No paid runtime dependency.

Release gate: inspect actual desktop/mobile screenshots; run full CI; do not merge draft until reviewed. This first implementation is not a claim that every pixel is final.

Authentication scene uses the left-hand Earth stop rather than placing the globe behind the password fields. The scene renderer, model, animation entrance, and public stop values are untouched. All private layout rules are scoped to the interior theme; explicit Classic and accessibility modes remain unchanged.

## Browser screenshot review
Both initial commits passed all eight automated jobs. Actual screenshots revealed inherited authentication ordering and low contrast in the emergency section. Third pass explicitly places the Earth/story left and form right on desktop (form first on mobile), replaces old bright emergency surface with high-contrast red-accented area, removes leftover settings/game-start boxes, and aligns notification/support colors. Added direct mobile overflow and emergency visibility assertions; runs the original caregiver approval, support, photo, filtering and revocation workflow again with the Studio interface active, separately from GPU rendering. Public Earth remains unmodified. Final checks pending.

## Single approved UI
All accounts now render the editorial workspace regardless of legacy simple-view flags, old cookies or old cinema/classic query parameters. Retired switch controls and alternate scene scripts are not served. Large-text, high-contrast and reduced-motion preferences remain available on the same template. Old source remains in Git history for recovery. Replaced retired visual-path CI jobs with universal-layout regressions; patient, caregiver, reminder, game, emergency, translation, mobile and recovery checks remain active.

## Orbit workspace navigation
Adapted the user-supplied React Bits OrbitImages motion design (Dominik Koch, https://reactbits.dev/animations/orbit-images) to existing Flask/Jinja using native SVG and DOM. Actual role-specific links, elliptical depth, 1.3s fan-out, hover/focus pause, drag and a dedicated pause control. No new React runtime or placeholder stock images. Patient support remains above the launcher; existing account controls and all routes remain. Reduced motion, contrast, large text and JS-disabled users receive stationary links. Only the dashboard navigation changes, not the approved Earth landing. Browser tests verify movement, pause and keyboard navigation.
