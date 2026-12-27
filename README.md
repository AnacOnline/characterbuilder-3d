# Character Builder 3D

A browser-based **GLB model studio and character-builder simulation**, built with
[Three.js](https://threejs.org/) and React. Instead of assembling a character from primitives, the
studio loads two real GLB base bodies shipped in [`src/models`](src/models), puts them on a circular
stage, and lets you compare the source mesh with a low-poly proxy, rotate and frame the model, walk it
around the disc and export a clean PNG. Everything runs client-side — no backend, no uploads.

> Earlier parts of the project built a procedural character builder. The [development plan](docs/DEVELOPMENT_PLAN.md)
> keeps that history in Parts 0–4; **Part 5** documents the GLB-model pivot and **Part 6** adds procedural Dynamics for both models.

## Studio at a glance

- **Two shipped GLB base bodies**, normalised to 1.82 world units tall with their feet on the stage
  and centred on the disc:

  | Model | Source mesh | Low-poly proxies (Light / Medium / Heavy) | Notes |
  | --- | --- | --- | --- |
  | **Female Base** | 13,014 tris · 8,492 verts · 3 meshes | 8,816 / 6,194 / 4,618 tris | Static high-detail mesh, auto-rigged at runtime for Dynamics; eye meshes stay intact at every level |
  | **Male Base** | 2,954 tris · 5,986 verts · 1 mesh | 1,772 / 1,034 / 590 tris | Low-poly body with a Mixamo skeleton; no baked animations (procedural gaits drive its bones) |

  Low-poly variants are generated **in the browser** from the loaded GLB with Three.js
  `SimplifyModifier`. Light, Medium and Heavy keep roughly 60%, 35% and 20% of the source body
  triangles; eye meshes are preserved so the face stays readable.

- **Mesh and low-poly layer control** — display or remove either layer independently, pick the
  decimation level and read live triangle counts, vertices, mesh count and reduction percentage.
- **Heading control** — turn the model with the heading slider, the ±15° buttons, `Q` / `E`, or let
  auto-rotate spin it and settle back when switched off.
- **Orbit camera with camera-relative movement** — drag to orbit, scroll to zoom, jump between four
  preset stations, and walk the model across the circular stage with `WASD`, arrow keys or the on-screen
  D-pad.
- **Dynamics tab** — both models share procedural Walk, Run, Turn and Circulate gaits plus an Idle
  rest pose. Tempo scales motion speed and cadence; walk/run follow the facing direction and curve
  along the disc rim, while Circulate merges onto a centre orbit. Manual controls interrupt a scripted
  motion immediately. The male GLB drives its shipped Mixamo skeleton; the static female mesh is
  auto-rigged at runtime (19-bone skeleton, up to 4 skin influences per vertex, eyes following the
  head), and every source / low-poly layer animates together.
- **Scene & surface** — eight skin tones (tinting all mesh layers while the eyes keep their studio
  green), three lighting moods (Studio / Dawn / Midnight) and optional disc guides.
- **PNG export** — renders the current frame synchronously and downloads it as
  `female-base-YYYYMMDD-HHMMSS.png` (or `male-base-…png`), with an in-stage confirmation toast.
- **Local persistence** — config is saved in `localStorage`; camera framing stays session-only.

## Controls

| Input | Action |
| --- | --- |
| Drag on the stage (mouse / touch) | Orbit the camera; drag-cancels any in-flight camera flight |
| Mouse wheel / pinch on the stage | Zoom the camera |
| Camera pills (`Front`, `Angle`, `Side`, `Back`) | Fly to that station (700 ms arc); click the active pill to re-frame it |
| **Mesh** tab switches | Show / remove the source mesh and low-poly proxy |
| Light / Medium / Heavy | Choose the low-poly decimation level |
| Skin swatches | Tint the body for every mesh layer |
| Heading slider / Turn left / Turn right | Set absolute heading or step ±15° |
| Auto-rotate switch | Continuous turntable spin without moving the heading slider |
| `Q` / `E` | Turn left (+15°) / right (−15°) |
| Hold `W` `A` `S` `D` or `↑` `←` `↓` `→` | Walk camera-relative across the disc |
| Hold an on-screen D-pad button | Walk in that direction while held; release to stop |
| Tap / click a D-pad button (or activate it with `Space` / `Enter`) | Glide 0.35 u in that camera-relative direction |
| `R` or **Return to centre** | Glide back to the middle of the disc |
| Move speed slider | Set walking speed from 0.6 to 3.0 u/s (default 1.8) |
| **Dynamics** tab | Choose Idle / Walk / Run / Turn / Circulate and adjust scripted tempo (0.5x–1.5x) |
| Manual WASD / D-pad / Q / E during a scripted motion | Pause Dynamics and take manual control |
| **Scene** tab | Lighting mood, disc guides, camera framing |
| Auto-rotate / Export PNG buttons | Toggle turntable spin / download the current view as PNG |
| `Reset studio` | Restore default config, re-centre the model and return the camera to Angle |

Keyboard shortcuts are ignored while typing in a text field and while `Ctrl` / `Cmd` / `Alt` is held.
Arrow keys pressed on a focused range slider move that slider instead of the character. Movement keys
are released automatically if the window loses focus or the tab becomes hidden.

## Mesh layer rules

| Source mesh | Low-poly mesh | What the stage shows |
| :---: | :---: | --- |
| On | Off | Smooth source mesh exactly as exported from the GLB |
| Off | On | Flat-shaded solid low-poly body with smooth eye material; casts its own shadow |
| On | On | Source mesh + low-poly body as a wireframe cage; the low-poly copy's eyes are hidden so the source eyes stand in without z-fighting |
| Off | Off | Empty stage — disc, guides and lighting remain, and controls keep working |

## Movement on the circular disc

Both models are actors on a flat circular plane — all movement happens on the `XZ` plane at `y = 0`,
with the model staying upright. The stage's top surface has radius **2.05 u**; the character's centre
is clamped to a **1.40 u** boundary so the body never walks off the platform.

- **Direction is camera-relative.** Forward is the camera's horizontal look direction and right is
  derived from it, so `W` always walks away from the camera regardless of orbit angle. The model's
  heading is independent of its travel direction.
- **Hold-to-walk** uses exponential velocity smoothing (rate 12 s⁻¹) and integrates each animation
  frame (`dt` capped at 50 ms). Diagonal input is normalised so it is not faster.
- **Boundary clamp**: if the next position would pass 1.40 u, it is projected back onto the circle and
  the outward part of the velocity is removed, so holding a direction slides along the rim.
- **D-pad taps / `R`** start an eased glide to a target point (`NUDGE_DISTANCE = 0.35 u` or the
  centre). Glides are clamped to the boundary and cancelled by any fresh hold-to-walk input.
- **Live telemetry** reports `x`, `z`, effective `heading` and `moving` at up to 10 Hz (immediately when
  movement settles). The engine rounds `x` / `z` to 3 decimals; the HUD and Motion panel display 2
  decimals and degrees, so the rounded pair's distance from the centre can differ by ~0.004 u from the
  exact value.

## Procedural dynamics

The stage and manual movement of Part 5 are unchanged; the **Dynamics** tab adds scripted motion on
top of them.

| Mode | Travel | Tempo 1 motion |
| --- | --- | --- |
| **Idle** | – | Eases back to the shipped rest pose (T-pose) |
| **Walk** | `0.85 u/s × tempo` | Walks along the facing heading; at the rim it steers onto the tangent |
| **Run** | `2.20 u/s × tempo` | Same field as Walk with a faster, forward-leaning run gait |
| **Turn** | in place | Turns left at `75°/s × tempo` with a stepping gait |
| **Circulate** | `1.10 u/s × tempo` | Merges onto a `0.95 u` orbit around the centre |

- **Tempo** (`0.50×–1.50×`) scales speed, turn rate and stride cadence together, so feet never slide
  faster than the ground.
- **World rules**: scripted modes use the same `1.40 u` boundary as manual movement; `WASD` / arrows,
  a D-pad press or tap, `R`, Return to centre or `Q` / `E` interrupt the scripted motion at once and
  pause Dynamics (the dynamics readout, radio and saved config switch to Idle). Choosing a mode turns
  Auto-rotate off, and enabling Auto-rotate or changing the heading returns Dynamics to Idle.
- **Live readout**: Speed, Heading, Position, Gait phase (degrees), disc radius and tempo; the stage
  HUD adds `Gait <Mode>` while a scripted motion runs, while its state badge still reads `Moving` /
  `Idle`.
- **Rigs**: one shared gait definition drives both skeletons through root-axis bone rotations. Idle
  restores every bone's rest quaternion, so the shipped T-pose is reproduced exactly.

For the complete model — input axes, rotation state, boundary maths, dynamics fields and steering
maths, gait blending, rigs, telemetry and persistence — see [`docs/SIMULATION.md`](docs/SIMULATION.md).

## Camera

- Four stations frame the stage: **Front**, **Angle** (three-quarter, default), **Side** and **Back**.
  Station targets sit at `(0, 0.95, 0)`, roughly chest height.
- Flights last 700 ms with cubic easing and interpolate **spherically around the target** (radius, polar
  angle, shortest signed azimuth delta). Angle → Back therefore orbits around the model at constant
  radius instead of flying through it.
- Clicking the active camera pill re-frames that station; grabbing the canvas cancels the flight;
  leftover OrbitControls inertia is flushed before every flight so the landing is exact.
- Narrow viewports automatically pull the camera back (up to 2.2×) so the whole disc stays in frame.
- `prefers-reduced-motion: reduce` replaces flights with instant cuts and disables the HUD pulse and
  CSS entrance animations.
- OrbitControls panning is disabled; damping is enabled; distance is limited to 2.6–24 u and polar
  angle to 0.35–1.5 rad. Camera view is **session state** and is not persisted.

## Scene, errors and persistence

- **Moods**: Studio (cool gallery light), Dawn (warm golden hour) and Midnight (deep blue rim light).
  Each mood swaps the backdrop gradient, fog, light rig, stage accents and tone-mapping exposure.
- **Model loading**: GLB assets are loaded once and cached by URL for the session; the other model is
  preloaded 500 ms after the first succeeds. A stale response from an earlier model switch is ignored.
  A failed load is evicted from the cache, shows a friendly "3D preview unavailable" overlay with a
  **Try again** button, and can be retried without reloading.
- **Failure states**: WebGL startup failure, lost WebGL context and GLB load failures all surface a
  friendly overlay in the stage instead of a blank canvas or uncaught exception.
- **Saved config**: `localStorage` key `characterbuilder-3d:studio:v1`, JSON
  `{ "version": 1, "config": { ... } }`, containing `model`, `skinTone`, `showMesh`, `showLowPoly`,
  `lowPolyLevel`, `rotation`, `autoRotate`, `moveSpeed`, `dynamics.mode`, `dynamics.tempo`,
  `scene.mood` and `scene.guides`. Stored values
  are sanitised against the catalogs and ranges on restore; invalid or outdated payloads fall back to
  defaults.
- **Not saved**: camera view, character position, in-flight auto-rotate offset, gait phase, active tab
  and toasts. After a reload the studio restores the saved mesh/motion/scene config and returns the
  camera to Angle with the character starting from the centre; a saved non-idle Dynamics mode
  resumes immediately (and a saved non-idle mode always wins over a conflicting `autoRotate`).

## Tech stack

- **React 19** + **TypeScript** + **Vite 8** (base path `/characterbuilder-3d/`)
- **Three.js 0.188** used directly (`three` + `@types/three`, no wrapper library)
- `GLTFLoader` + `SimplifyModifier` from `three/examples/jsm`
- **React Router** for the Builder, About and Not Found routes
- Plain CSS with custom properties for tokens, layout, animations and pages

## Getting started

```bash
npm install
npm run dev        # dev server — open http://localhost:5173/characterbuilder-3d/
npm run build      # tsc -b + production build into dist/
npm run lint       # ESLint (includes react-hooks and react-refresh rules)
npm run preview    # serve the production build — http://localhost:4173/characterbuilder-3d/
npm run typecheck  # tsc -b only
```

The build emits hashed JS/CSS bundles plus both GLB files under `dist/assets/`, and copies
`dist/index.html` to `dist/404.html` so client-side routes survive a hard refresh on GitHub Pages.
The site is designed to be served from `https://anaconline.github.io/characterbuilder-3d/`.

## Project structure

```text
src/
  components/   reusable React components: ui/, layout/, builder/, three/, barrels
  data/         model metadata & credits, simulation constants, catalogs, defaults, sanitize
  hooks/        useCharacterBuilder (persisted config + actions), usePageTitle
  models/       female_model.glb, male_model.glb (CC-BY-4.0 base assets)
  pages/        BuilderPage, AboutPage, NotFoundPage
  styles/       all CSS: tokens, base, animations, layout, components, pages
  three/        all Three.js code: engine, camera rig, models, scene, constants, types
  types/        shared TypeScript contracts (StudioConfig, StudioTelemetry, …)
  utils/        framework-agnostic math, colour, format, download, class-name helpers
docs/           DEVELOPMENT_PLAN.md, SIMULATION.md
```

Architecture rules kept throughout the codebase:

- **No Three.js import outside `src/three/`** — React talks to the engine only through the
  `CharacterEngine` facade (`createCharacterEngine`) and serialisable props/telemetry.
- **No CSS outside `src/styles/`** — components use semantic class names; the only inline style is a
  CSS custom property (`--slider-progress`) on the range slider.
- **Everything reusable is re-exported through folder barrels (`index.ts`)** — pages import from
  `components`, `data`, `hooks`, `types` and `utils`; nothing in React reaches into `src/three/`.
- **Shared simulation constants are Three-free** (`src/data/simulation.ts`) so panels can quote the
  exact disc radius, boundary, step and speed values without pulling in the 3D bundle.

## Verification

Each part is checked with `npm run lint` and `npm run build`. The final studio was exercised in
headless Chrome (hardware-accelerated WebGL via ANGLE) on desktop 1440×900, tablet 1024×768 and mobile
390×844 with zero unexpected console errors or warnings:

- Model rail stats, layer combinations, low-poly levels, skin tones, reset and localStorage persistence
  (including sanitisation of invalid stored payloads).
- Heading slider, ±15° buttons, `Q`/`E`, auto-rotate spin and settle, camera pills, active-pill
  re-frame, orbit/zoom/reframe, camera flight mid-frame, spatial mood and disc-guide changes.
- `WASD`/arrow movement, D-pad hold-to-walk, pointer release, keyboard-activated nudge, speed slider,
  centre return, boundary clamp, live telemetry, PNG export (`toDataURL`) and toast dismissal.
- Procedural Idle / Walk / Run / Turn / Circulate on both models (source and low-poly layers),
  visibly changing pose, travel / heading, tempo, boundary following, orbiting, manual interruption,
  auto-rotate exclusion, keyboard radio-group navigation, saved settings and responsive Dynamics layout.
- Rapid female ↔ male switching, failed GLB load → error overlay → **Try again** recovery, WebGL
  context loss → **Try again** recovery, `prefers-reduced-motion` instant camera cuts.
- Mobile sticky stage + tab strip, touch D-pad hold/release, tablet rail layout, About and 404 pages,
  and the production build served under `/characterbuilder-3d/` (hashed assets, GLB URLs, SPA
  fallback for `/about`).

## Asset credits & licensing

Both GLB base models are licensed under
[Creative Commons Attribution 4.0 International (CC-BY-4.0)](https://creativecommons.org/licenses/by/4.0/).
Attribution is repeated in the app: on every card in the model rail and on the About page.

| Model | Title & source | Author | License | Changes |
| --- | --- | --- | --- | --- |
| Female Base (`src/models/female_model.glb`) | [Free Pack - Female Base Mesh](https://sketchfab.com/3d-models/free-pack-female-base-mesh-9f531dd8102c4fb195e4310f21557c1a) | [DuNguyn - Assets store](https://sketchfab.com/nguyenvuduc2000) | [CC-BY-4.0](https://creativecommons.org/licenses/by/4.0/) | Normalised in scale/position at load; low-poly proxies generated at runtime in the browser; eye meshes kept intact |
| Male Base (`src/models/male_model.glb`) | [Male base character low poly](https://sketchfab.com/3d-models/male-base-character-low-poly-127bc5c2e03b49b3a441e06da3dc5a1e) | [Jithran](https://sketchfab.com/theassman) | [CC-BY-4.0](https://creativecommons.org/licenses/by/4.0/) | Normalised in scale/position at load; low-poly proxies generated at runtime in the browser |

The shipped `.glb` files are the unmodified downloads from Sketchfab; normalisation, wireframe
overlays and decimated proxies are computed in memory in the browser and are not redistributed as
separate files.

## Documentation

- [`docs/DEVELOPMENT_PLAN.md`](docs/DEVELOPMENT_PLAN.md) — objectives and Parts 0–4 (original
  procedural builder) plus Part 5 (GLB model pivot) and Part 6 (procedural Dynamics).
- [`docs/SIMULATION.md`](docs/SIMULATION.md) — movement, rotation, camera, telemetry, layer and
  persistence reference for the model studio.
