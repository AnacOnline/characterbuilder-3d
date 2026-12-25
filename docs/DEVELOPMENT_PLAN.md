# Character Builder 3D — Objectives & Development Plan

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

## 3. Conventions
- No Three.js import outside `src/three/`.
- No CSS outside `src/styles/`.
- Reusable code is exported via `index.ts` barrels.
- Every part must type-check (`npm run build`) and lint (`npm run lint`) before being pushed.
