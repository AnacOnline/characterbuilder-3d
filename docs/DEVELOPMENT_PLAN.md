# Character Builder 3D — Objectives & Development Plan

> **Current scope (Part 5):** the studio now uses two shipped GLB base models (`src/models/female_model.glb`,
> `src/models/male_model.glb`) as the character body base, with mesh-layer comparison, rotation, camera
> stations, plane movement on a circular disc and PNG export. Parts 0–4 below are kept as the record of
> the original procedural-builder work; Part 5 documents the pivot and supersedes the primitive
> character, hair, outfit, pose and preset parts.

## 1. Objectives → Key Points

1. **Character prototype in Three.js**
   - A stylized, basic humanoid built from primitive/parametric geometry (no external model files).
   - Clear, separate body parts (head, hair, face, neck, torso, pelvis, arms, hands, legs, feet).
   - Two body bases: **male** and **female**, with adjustable body proportions.
2. **Clean, reusable architecture**
   - `src/three/` — every Three.js use case (renderer, scene, lights, stage, camera, controls, character builders, poses, animation, capture).
   - `src/utils/` — framework-agnostic reusable helpers (math, color, storage, files, object, string).
   - `src/components/` — reusable React components (UI primitives, layout, builder pieces, viewport wrapper).
   - `src/pages/` — route-level pages (Builder, About, Not Found).
   - `src/styles/` — all CSS (design tokens, base, animations, components, layout, pages).
   - Everything reusable is **exported** through folder barrels (`index.ts`).
3. **Three.js as a local dependency**
   - `three` + `@types/three` installed in the project, used directly (no wrapper library).
4. **Gradual delivery**
   - Work is split into parts (each with subparts), committed and pushed to `origin/main` as each part is finished.

## 2. Development Key Parts

### Part 0 — Project setup, dependencies & plan
- Install `three` and `@types/three` locally.
- Remove unused/broken Vite template leftovers.
- Align Vite `base`, package metadata and routing with the repository name (`characterbuilder-3d`).
- Add this plan, README skeleton and a buildable placeholder app.
- **Push 1.**

### Part 1 — Foundations: types, data, utils, styles, shell
- 1.1 Domain model (`src/types`): `CharacterConfig`, body/appearance/outfit/scene settings, camera views.
- 1.2 Data catalogs (`src/data`): skin tones, hair/eye/outfit palettes, hair/top/bottom/shoe options, presets, defaults, limits.
- 1.3 Utilities (`src/utils`): math, random, color, storage, files, string/classnames, object equality — all exported.
- 1.4 Design system (`src/styles`): tokens, base, animations, layout.
- 1.5 Routing + app shell: `App`, `AppHeader`, placeholder pages (Builder, About, Not Found).
- **Push 2.**

### Part 2 — Three.js engine (`src/three`)
- 2.1 Core: renderer, scene, studio camera, orbit controls, camera views + fly-to, resize, render loop, cleanup.
- 2.2 Stage & lighting: floor disc, mood presets (studio / dawn / midnight), gradient background.
- 2.3 Character metrics & profiles: gender bases + slider morphing, torsos, pelvis, head profile.
- 2.4 Body builders: torso, pelvis, bust, neck, head, face, ears, arms, hands, legs, feet.
- 2.5 Hair library: bald, short, bob, long, bun, ponytail (parametric hair cap + curtain + extras).
- 2.6 Outfit: tops (tank / tee / long-sleeve), bottoms (shorts / pants / skirt), shoes (sneakers / boots / barefoot).
- 2.7 Rig, poses (neutral, relaxed, hero, runway, wave, T-pose), smooth transitions, idle motion, turntable.
- 2.8 Engine facade (`createCharacterEngine`) with `setConfig`, `setCameraView`, `captureImage`, `dispose`.
- **Push 3.**

### Part 3 — Builder experience (React)
- 3.1 Reusable UI primitives: Icon, Button, SegmentedControl, Slider, ColorSwatches, Tabs, Section, Toggle, Spinner, PresetCard.
- 3.2 `CharacterViewport` React wrapper around the engine + overlay HUD (camera views, turntable, hints, loading).
- 3.3 `useCharacterBuilder` state hook: config updates, presets, randomize, reset, persistence.
- 3.4 Control panels: Body, Style, Outfit, Pose & Stage; presets sidebar.
- 3.5 Builder page layout, responsive behaviour, PNG export.
- **Push 4.**

### Part 4 — Polish, docs & verification
- About page, NotFound page, accessibility pass, motion/responsive refinements.
- README with screenshots, controls, architecture, scripts and deployment notes.
- Lint + type-check + production build, browser QA on desktop and mobile sizes.
- **Push 5.**

### Part 5 — Pivot: GLB base models, layer compare & plane-movement simulation
- 5.1 Shared simulation contract (`src/types`, `src/data`)
  - Replace the body/outfit/pose config with `StudioConfig` (model, skin tone, source/low-poly layers, decimation level, heading, auto-rotate, move speed, mood, guides) and `StudioTelemetry` (`x`, `z`, `heading`, `moving`).
  - Add `MODEL_INFO` for both GLB assets: measured source and low-poly triangle/vertex/mesh counts, model badges, and CC-BY-4.0 credits (author, source and licence URLs).
  - Add the low-poly levels (Light / Medium / Heavy ≈ 60% / 35% / 20% of body triangles, eyes intact), skin-tone and mood catalogs, camera options, `DEFAULT_CONFIG` and `sanitizeStudioConfig` for `characterbuilder-3d:studio:v1`.
  - Add Three-free `src/data/simulation.ts` constants shared with the UI: disc radius 2.05 u, movement boundary 1.40 u, model height 1.82 u, 15° turn step, 0.35 u D-pad nudge, 0.6–3.0 u/s speed range (default 1.8), default camera Angle.
- 5.2 Three.js GLB pipeline (`src/three`)
  - Load the shipped GLBs with `GLTFLoader`, normalise both bodies to 1.82 u with feet at `y = 0` and centre on the disc, and split body meshes from eye meshes.
  - Build low-poly proxies in-browser with `SimplifyModifier`; cache each asset promise per session, preload the other model 500 ms after the first loads, ignore stale switch responses, and evict failed loads so retry refetches.
  - Implement the layer matrix: smooth source only; flat-shaded low-poly only; source + low-poly wireframe cage with low-poly eyes hidden to avoid z-fighting; or empty stage with disc and guides remaining. Skin tone tints every body layer while eyes keep their studio green.
  - Rework the stage as a circular platform (radius 2.05 u) with guide rings, Studio / Dawn / Midnight moods and skin-tone-safe lighting.
  - Engine facade keeps `CharacterEngine` / `EngineOptions` / `createCharacterEngine`; friendly `onError` for WebGL start failure, lost WebGL context and model load failure; loading/ready notifications.
- 5.3 Rotation, camera & plane-movement simulation (`src/three`)
  - Effective heading = wrapped `config.rotation + spinOffset`; heading slider, ±15° buttons and `Q` / `E` steps (auto-repeat ignored); auto-rotate adds 0.55 rad/s to the spin offset and eases back to the configured heading when switched off.
  - Camera-relative movement from `WASD` / arrows and the on-screen D-pad; exponential velocity smoothing, normalised diagonals, 1.40 u circular clamp that removes outward velocity so input slides along the rim; D-pad tap / keyboard activation glides 0.35 u; `R` and Return to centre glide home. Clear inputs on blur / hidden tab; ignore shortcuts in text entry and with modifiers; leave slider arrow keys to sliders.
  - Telemetry throttled to 100 ms, emitted immediately on settle and once after the first model frame; engine rounds x/z to 3 decimals, HUD shows 2 decimals, heading and state.
  - OrbitControls (drag orbit, wheel/pinch zoom, panning disabled, damping on) with Front / Angle / Side / Back stations; 700 ms flights interpolate a spherical arc around the target using the shortest azimuth delta; flush drag inertia before flights; exact re-frame when clicking the active pill; drag cancels flights; narrow-aspect pull-back; `prefers-reduced-motion` instant cuts.
  - Synchronous PNG export of the current frame.
- 5.4 React studio & styling (`src/components`, `src/pages`, `src/hooks`, `src/styles`)
  - New `ModelRail` (model cards with stats, badges, CC-BY credit lines and Reset studio), `BuilderStage` (HUD, camera pills, telemetry, auto-rotate and Export PNG with toasts), `CharacterViewport` host (loading / busy / error overlays with Try again), and Mesh / Motion / Scene panels.
  - `useCharacterBuilder` exposes granular actions, `updateConfig`, `reset` and `canReset`, persisting config under `characterbuilder-3d:studio:v1`; camera view stays session-only and resets to Angle on reload.
  - Rewrite the About page for the model studio (features, steps, architecture, CC-BY-4.0 credit cards), redesign builder CSS, and add mobile sticky stage + tabs and tablet rail strip layouts.
- 5.5 Docs, QA & release
  - Rewrite `README.md` (features, controls, mesh rules, movement, camera, persistence, architecture, credits, verification); add `docs/SIMULATION.md` as the simulation reference; append Part 5 while keeping Parts 0–4.
  - Run `npm run lint` and `npm run build`; verify in headless Chrome on desktop, tablet and mobile: layers, rotation, camera flights and reset, movement and boundary, D-pad hold/touch, persistence, PNG export, model-load failure retry, WebGL context-loss retry, reduced motion, About/404, and the production build under `/characterbuilder-3d/`.
  - **Push 6.**

## 3. Conventions
- No Three.js import outside `src/three/`.
- No CSS outside `src/styles/`.
- Reusable code is exported via `index.ts` barrels.
- Every part must type-check (`npm run build`) and lint (`npm run lint`) before being pushed.
