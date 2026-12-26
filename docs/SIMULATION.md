# Simulation Reference — Character Builder 3D

This document describes how the GLB model studio behaves: the world and axes, rotation state,
camera-relative plane movement, the circular boundary, camera flights, telemetry and persistence.
It complements [`README.md`](../README.md) and [`DEVELOPMENT_PLAN.md`](DEVELOPMENT_PLAN.md) (Part 5).

The engine lives in [`src/three/engine.ts`](../src/three/engine.ts) and
[`src/three/camera.ts`](../src/three/camera.ts). Values shared with the UI come from
[`src/data/simulation.ts`](../src/data/simulation.ts); engine-only tuning lives in
[`src/three/constants.ts`](../src/three/constants.ts).

## 1. World and coordinate system

| Quantity | Value | Source |
| --- | --- | --- |
| Up axis | `+Y` | Three.js convention |
| Stage plane | `XZ` at `y = 0` (`FLOOR_Y`) | `src/three/constants.ts` |
| Disc top-surface radius | `2.05 u` | `DISC_RADIUS` |
| Stage thickness | `0.09 u` | `STAGE_HEIGHT` |
| Movement boundary radius | `1.40 u` | `MOVE_RADIUS` |
| Normalised model height | `1.82 u` | `MODEL_HEIGHT` |
| Camera target | `(0, 0.95, 0)` | `CAMERA_TARGET` |

- `1 u` is one world unit. Both GLB models are normalised to the same height, feet at `y = 0`, centred
  on the origin in `XZ`.
- **Heading `0°`** faces the **Front** camera (the model's front looks toward `+Z`).
- Heading is measured in degrees, wrapped into `[0, 360)`. Increasing heading turns the model
  counter-clockwise seen from above: `Q` / **Turn left** adds `+15°`, `E` / **Turn right** subtracts
  `−15°` (`ROTATE_STEP_DEGREES = 15`).
- Heading and travel direction are independent: the model never turns to face where it walks.

## 2. State ownership

| State | Owner | Persisted? | Notes |
| --- | --- | --- | --- |
| `model`, `skinTone`, `showMesh`, `showLowPoly`, `lowPolyLevel` | `StudioConfig` (React hook) | Yes | Mesh layer selection |
| `rotation`, `autoRotate`, `moveSpeed`, `scene.mood`, `scene.guides` | `StudioConfig` | Yes | Rotation is the configured "rest" heading |
| `posX`, `posZ`, `velX`, `velZ` | Engine | No | Position on the disc, starts at `(0, 0)` |
| `spinOffset` | Engine | No | Extra heading contributed by auto-rotate |
| `heldKeys`, `padDirections` | Engine | No | Currently held movement inputs |
| `glide` | Engine | No | Active eased movement to a target point |
| `cameraView` | `BuilderPage` (React state) | No | Session-only; `DEFAULT_CAMERA_VIEW = 'three-quarter'` |

## 3. Rotation model

The engine never writes auto-rotation into `config.rotation`. Instead it keeps a separate
`spinOffset` in degrees and renders the model at:

```text
effectiveHeading = wrap360(config.rotation + spinOffset)
```

- **Slider / buttons / `Q` / `E`** update `config.rotation` (slider `0–359`, steps wrap around 360°).
  `Q` and `E` ignore keyboard auto-repeat (`event.repeat`), so holding a key turns exactly one step.
- **Auto-rotate on**: `spinOffset` advances by `AUTO_ROTATE_SPEED` (`0.55 rad/s ≈ 31.5°/s`, roughly
  11.4 s per full turn), wrapping modulo 360. The configured heading slider stays where the user left it.
- **Auto-rotate off**: `spinOffset` eases exponentially toward the nearest full turn
  (`target = spinOffset > 180 ? 360 : 0`) at rate `ROTATE_SETTLE_RATE = 9 s⁻¹`:

  ```text
  spinOffset += (target − spinOffset) × (1 − e^(−9·dt))
  ```

  Once within `0.05°` of the target it snaps to `0`, so the model lands exactly on `config.rotation`.
- Telemetry and the stage HUD always show the **effective** heading (rounded to whole degrees for
  display), while the slider shows the configured heading.

## 4. Movement on the circular plane

### 4.1 Camera-relative axes

Movement directions are rebuilt every frame from the live orbit camera, independent of model heading:

```text
F = normalize( (cameraWorldDirection.x, 0, cameraWorldDirection.z) )   // flat "forward"
R = normalize( F × (0, 1, 0) )                                         // flat "right"
```

With the default Angle camera, `F` points away from the viewer and slightly left, and `R` points to
the viewer's right. Orbiting the camera rotates the walking frame with it.

### 4.2 Inputs

- **Keyboard**: physical `event.code` values are mapped so layout does not matter:

  | Direction | Keys |
  | --- | --- |
  | `forward` | `KeyW`, `ArrowUp` |
  | `back` | `KeyS`, `ArrowDown` |
  | `left` | `KeyA`, `ArrowLeft` |
  | `right` | `KeyD`, `ArrowRight` |

  A key press adds its code to `heldKeys` (and cancels any active glide); key-up removes it.
  `heldKeys` and `padDirections` are cleared on window blur and when the tab becomes hidden.
- **D-pad hold**: pointer-down on an on-screen D-pad button adds that direction to `padDirections`
  (with best-effort pointer capture); pointer-up, pointer-cancel or lost capture removes it. A real
  pointer press therefore walks while held.
- **D-pad activation by keyboard / assistive tech**: clicks with `event.detail === 0` (Enter/Space on
  the focused button) call `nudge(direction)` instead — see 4.5.
- **Keyboard guards**: shortcuts are skipped for `Ctrl` / `Cmd` / `Alt` combinations, when
  `event.defaultPrevented` is already set, when focus is in a text-entry control, and — for arrow keys
  only — when focus is on a range slider (the slider handles its own arrows). Unhandled movement keys
  call `preventDefault()` so arrows do not scroll the page.

### 4.3 Hold-to-walk (per animation frame)

```text
dt         = clamp((now − lastFrame) / 1000, 0, 0.05)
forwardIn  = (forward held ? 1 : 0) − (back held ? 1 : 0)
rightIn    = (right held ? 1 : 0)   − (left held ? 1 : 0)
moveVec    = F · forwardIn + R · rightIn          // normalised if |moveVec| > 1
targetVel  = hasInput ? moveVec · config.moveSpeed : (0, 0)

vel       += (targetVel − vel) × (1 − e^(−12·dt))  // MOVE_EASE_RATE = 12 s⁻¹
if (!hasInput && |vel| < 0.01) vel = (0, 0)

next       = pos + vel · dt
```

- Diagonal input is normalised, so walking diagonally is not faster.
- Releasing all inputs does not stop instantaneously: velocity decays exponentially and snaps to zero
  below `0.01 u/s`, which gives the model a short eased stop.
- `moveSpeed` comes from the Motion tab slider (`0.6–3.0 u/s`, step `0.1`, default `1.8`).

### 4.4 Circular boundary clamp

After integration, if `|next| > MOVE_RADIUS` (`1.40 u`):

```text
next    = next × (1.40 / |next|)          // project back onto the circle
outward = vel · normalize(next)
if (outward > 0) vel = vel − outward × normalize(next)
```

The position is clamped to the boundary and only the outward component of velocity is removed.
Holding a direction therefore slides the model along the rim of the walkable circle; the platform's
outer ring (radius `2.05 u`) stays visible beyond the limit. Once input stops, the model comes to rest
on or inside the boundary.

### 4.5 Eased glides: D-pad taps and returning to centre

`nudge(direction, distance = 0.35)` (`NUDGE_DISTANCE`) and `resetPosition()` do not teleport: they
start a `glide` toward a target point.

- A nudge samples the camera-relative direction at call time, targets
  `pos + direction × 0.35`, and clamps the target to `MOVE_RADIUS`. If the resulting displacement is
  under `0.002 u` (for example pushing straight into the boundary), it is a no-op.
- **Return to centre** (`R`, or the Motion tab button) targets `(0, 0)`.
- While a glide is active, each frame applies `pos += (target − pos) × (1 − e^(−rate·dt))`, with
  `rate = 11` for nudge (`NUDGE_EASE_RATE`) and `10` for home (`HOME_EASE_RATE`); velocities are held at
  zero. It completes when the remaining distance is under `0.004 u`, snapping exactly onto the target.
- Starting a nudge clears velocity and replaces any existing glide. Any fresh hold-to-walk input cancels
  the glide and takes over.
- A glide reports `moving = true` until it completes.

The return-to-centre button is enabled when the displayed position is more than `0.005 u` from the
origin or the model is moving.

### 4.6 "Moving" state

`moving` (telemetry) is true when a glide is active, any movement direction is held, or residual speed
exceeds `0.02 u/s`. The HUD state badge and Motion panel show `Moving` or `Idle` from this flag.

## 5. Camera rig

Stations are defined in `src/three/constants.ts`:

| View | Pill label | Position (before fit scaling) | Target |
| --- | --- | --- | --- |
| `front` | Front | `(0, 3.0, 9.8)` | `(0, 0.95, 0)` |
| `three-quarter` | Angle | `(4.4, 3.3, 8.6)` | `(0, 0.95, 0)` |
| `side` | Side | `(9.6, 3.0, 0.8)` | `(0, 0.95, 0)` |
| `back` | Back | `(0, 3.1, −9.8)` | `(0, 0.95, 0)` |

- **Aspect fit**: `fit = clamp(0.84 / max(aspect, 0.3), 1, 2.2)`. The station offset from the target is
  multiplied by `fit`, pulling the camera back on narrow (portrait / mobile) viewports so the whole
  disc stays in frame. On resize the current offset is scaled by `nextFit / previousFit` (clamped to
  the distance limits) and any in-flight flight is cancelled.
- **Orbit limits**: FOV `30°`, near `0.1`, far `80`; `minDistance 2.6`, `maxDistance 24`,
  `minPolarAngle 0.35 rad`, `maxPolarAngle 1.5 rad`. OrbitControls has damping on, panning disabled and
  its own `autoRotate` off (the turntable spins the model, not the camera).
- **Flights** (`setView(view)`): last `700 ms` (`CAMERA_TRANSITION_MS`) with cubic ease-in-out.
  Instead of a straight line through the character, the camera moves on a **spherical arc around the
  target**:
  - target lerps from the old target to the new target;
  - radius, polar angle `phi` and azimuth `theta` each lerp in spherical coordinates;
  - `theta` uses the shortest signed delta wrapped into `(−π, π]`, so a flight never takes the long
    way around.
  The Angle → Back flight is about 153° of azimuth, so opposite stations keep a nearly constant
  distance from the model throughout the flight.
- **Exact landings**: before a flight or cut begins, residual OrbitControls damping inertia is flushed
  (damping briefly disabled, `controls.update()` called, damping re-enabled). Otherwise leftover drag
  momentum would nudge the camera off the station after landing.
- **Cancellation & cuts**: OrbitControls' `start` event (pointer/touch/wheel interaction) sets the
  active transition to `null`. `setView(view, { immediate: true })` and
  `prefers-reduced-motion: reduce` skip the flight and snap straight to the destination. Clicking the
  active pill calls `setView` for that same station (re-frame). The studio opens on Angle and
  `Reset studio` cuts/flies back to Angle.
- Camera view is intentionally **not persisted**: it is page-local session state, so a reload restores
  the saved mesh/motion/scene config while the camera returns to Angle.

## 6. Telemetry

`StudioTelemetry` is emitted through `EngineOptions.onTelemetry`:

```ts
interface StudioTelemetry {
  x: number       // rounded to 3 decimals
  z: number       // rounded to 3 decimals
  heading: number // effective heading wrapped into [0, 360)
  moving: boolean
}
```

- The first snapshot is emitted after the first model frame renders (alongside `onReady`).
- Snapshots are emitted only when one of the four values changes, and at most once every
  `TELEMETRY_INTERVAL_MS = 100 ms`, except that the transition from moving to stopped is emitted
  immediately so the HUD reports `Idle` promptly.
- The stage HUD formats `x` / `z` with a true minus sign and 2 decimals, heading as whole degrees, and
  state as `Idle` / `Moving`. The Motion panel shows the same fields, plus
  `Distance d / 1.40 u` computed from the **rounded** telemetry values.
- Because the HUD rounds to 2 decimals while the engine rounds to 3, the rounded pair can have a
  hypot a few thousandths larger than the exact boundary — e.g. `Distance 1.40 / 1.40 u` at the rim
  while the displayed X/Z values hypot to about `1.404`. This is a display-rounding artefact, not a
  boundary bug; the clamp is applied at exactly `1.40 u`.

## 7. Persistence and reset

- **Storage key**: `characterbuilder-3d:studio:v1`
- **Payload**: `{ "version": 1, "config": StudioConfig }`
- **Saved fields**: `model`, `skinTone`, `showMesh`, `showLowPoly`, `lowPolyLevel`, `rotation`,
  `autoRotate`, `moveSpeed`, `scene.mood`, `scene.guides`.
- **Restore**: on load the hook parses the payload, checks `version === 1`, and runs it through
  `sanitizeStudioConfig` — unknown models / levels / moods / non-hex colours / out-of-range numbers or
  wrong types fall back to `DEFAULT_CONFIG`. A corrupt or mismatched payload is replaced by defaults
  (and ignored safely if `localStorage` is unavailable).
- **Session-only state**: camera view, position on the disc, velocities, spin offset, active tab,
  loading/error overlays and toasts.
- **Reset studio**: restores `DEFAULT_CONFIG` (Female Base, source mesh visible, low-poly off, Medium,
  heading 0°, auto-rotate off, speed 1.8 u/s, Studio mood, guides on, Honey skin), saves it, and
  applies the reset to the stage: new config reaches the engine, the character glides back to the
  centre, and the camera returns to the Angle station. The action is disabled while nothing has changed.

## 8. Tuning constants

| Constant | Value | Meaning |
| --- | --- | --- |
| `DISC_RADIUS` | `2.05 u` | Top surface radius of the circular platform |
| `MOVE_RADIUS` | `1.40 u` | Maximum distance from centre the character may reach |
| `MODEL_HEIGHT` | `1.82 u` | Normalised height of both GLB bodies |
| `ROTATE_STEP_DEGREES` | `15°` | One `Q` / `E` press or turn-button step |
| `NUDGE_DISTANCE` | `0.35 u` | D-pad tap / keyboard activation step |
| `MOVE_SPEED_RANGE` | `0.6–3.0 u/s` (default `1.8`) | Motion tab speed slider |
| `CAMERA_TRANSITION_MS` | `700 ms` | Preset-to-preset flight duration |
| `AUTO_ROTATE_SPEED` | `0.55 rad/s` | Turntable angular speed (~11.4 s per turn) |
| `ROTATE_SETTLE_RATE` | `9 s⁻¹` | Ease rate back to the configured heading when auto-rotate stops |
| `MOVE_EASE_RATE` | `12 s⁻¹` | Velocity smoothing rate while walking |
| `NUDGE_EASE_RATE` / `HOME_EASE_RATE` | `11` / `10 s⁻¹` | Glide rates for D-pad steps and return-to-centre |
| `MAX_FRAME_DT` | `0.05 s` | Frame time clamp to keep the simulation stable after tab stalls |
| `TELEMETRY_INTERVAL_MS` | `100 ms` | Maximum telemetry emission rate |
| `CAMERA_FIT_ASPECT` / `CAMERA_FIT_MAX` | `0.84` / `2.2` | Narrow-viewport pull-back formula |
