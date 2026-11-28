# MindCare desktop cinema preview
This experimental branch preserves the existing production home and all Flask routes, authorization, database, forms, CSRF fields and game/call handlers.
- Visit /?cinema=1 to enable the new six-scene landing and an opt-in desktop authenticated skin; /?cinema=0 restores classic mode. Session storage holds only the visual preference.
- The scene renderer is self-contained WebGL, with procedural geometry and a static fallback. It is not the photorealistic concept render or a finished 3D asset pipeline.
- No live patient photos or health metrics are used in public scenes. Login is required for actual activities.
- Check desktop 1366x768, 1920x1080 and 1440x900; keyboard navigation, touch swipe, reduced motion, lost WebGL context, login/register, patient/caregiver permissions, games, reminders, family photos and video calls before merging.
- Remaining: high-quality original models and materials, seamless authenticated page transitions and full visual/functional browser regression. Do not deploy as the final presentation before those checks.
