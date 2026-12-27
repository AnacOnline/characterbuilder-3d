# Simulation Reference — Character Builder 3D

This document describes how the GLB model studio behaves: the world and axes, rotation state,
camera-relative plane movement, the circular boundary, procedural dynamics (scripted gaits and the
character rigs), camera flights, telemetry and persistence.
It complements [`README.md`](../README.md) and [`DEVELOPMENT_PLAN.md`](DEVELOPMENT_PLAN.md) (Parts 5–6).

The engine lives in [`src/three/engine.ts`](../src/three/engine.ts) and
[`src/three/camera.ts`](../src/three/camera.ts); the procedural character rigs live in
[`src/three/models/characterRig.ts`](../src/three/models/characterRig.ts). Values shared with the UI
come from [`src/data/simulation.ts`](../src/data/simulation.ts); engine-only tuning lives in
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
| `dynamics.mode`, `dynamics.tempo` | `StudioConfig` | Yes | Scripted motion preset and tempo multiplier |
| `posX`, `posZ`, `velX`, `velZ` | Engine | No | Position on the disc, starts at `(0, 0)` |
| `spinOffset` | Engine | No | Extra heading contributed by auto-rotate, Turn and rim / orbit steering |
| `heldKeys`, `padDirections` | Engine | No | Currently held movement inputs |
| `glide` | Engine | No | Active eased movement to a target point |
| `dynamicsSuspended`, `rimSteerSign` | Engine | No | Local manual interrupt latch and chosen rim tangent side |
| `gaitPhase`, `poseWalk`, `poseRun`, `poseTurn`, `poseCirculate` | Engine | No | Stride phase (radians) and eased per-motion rig weights |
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
- **Dynamics interaction**: the configured heading (`config.rotation`) is the anchor for scripted
  motion. Choosing a non-idle dynamics mode turns `autoRotate` off; moving the heading slider, the
  ±15° buttons, `Q` / `E` or enabling `autoRotate` sets `dynamics.mode` back to `idle` (see 5.2).
  Turn and the steering gaits add their rotation through `spinOffset`, never by writing
  `config.rotation`.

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

`moving` (telemetry) is true when a glide is active, any movement direction is held, residual speed
exceeds `0.02 u/s`, or a scripted dynamics mode is running (Walk, Run, Turn and Circulate all report
`Moving`, including Turn which has zero ground speed). The HUD state badge and Motion panel show
`Moving` or `Idle` from this flag.

## 5. Procedural dynamics

The **Dynamics** tab runs scripted, fully procedural motions on either base model. No baked animation
clips are used: the engine integrates a small motion field on the disc and drives a procedural rig
from the resulting gait phase.

### 5.1 Modes and presets

| Mode | Ground speed (tempo 1) | Cadence (tempo 1) | Motion |
| --- | --- | --- | --- |
| `idle` | `0` | – | Blend back to the shipped rest pose (T-pose) |
| `walk` | `0.85 u/s` | `1.55 cycles/s` | Walk forward along the facing heading, curving along the disc rim |
| `run` | `2.20 u/s` | `2.60 cycles/s` | Same field as Walk with a faster, leaning run gait |
| `turn` | `0` | `1.35 cycles/s` | Rotate in place at `75°/s` (stepping gait, no travel) |
| `circulate` | `1.10 u/s` | `1.80 cycles/s` | Follow a tangent + radial velocity field onto a `0.95 u` centre orbit |

Presets live in `DYNAMICS_MOTION` (`src/data/simulation.ts`). The tempo slider multiplies **speed,
turn rate and stride cadence together** by `tempo ∈ [0.5, 1.5]` (default `1`), so the gait stays in
step with the distance covered. One stride cycle is `2π` radians and contains two steps.

### 5.2 Effective mode, exclusivity and manual interrupts

The engine never runs scripted motion and manual control at the same time:

```text
effectiveMode = dynamicsSuspended || config.autoRotate ? 'idle' : config.dynamics.mode
```

- **Auto-rotate is mutually exclusive with Dynamics.** Selecting Walk / Run / Turn / Circulate in
  `useCharacterBuilder` sets `autoRotate = false`; turning Auto-rotate on (switch or stage HUD button)
  or moving the heading slider / pressing `Q` / `E` / the turn buttons sets `dynamics.mode = 'idle'`.
  If a restored payload asks for both, `sanitizeStudioConfig` keeps the scripted motion and clears
  `autoRotate`. While `autoRotate` is true the engine also resolves the effective mode to `idle`, so
  the spin always wins even before React updates.
- **Manual interrupts.** Keyboard movement (`WASD` / arrows), a D-pad press, a D-pad nudge
  (`detail === 0` click or plain tap), Return to centre (`R`), and `Q` / `E` all call
  `interruptDynamics()` before doing their normal job. Non-idle motion is latched off locally
  (`dynamicsSuspended = true`, `rimSteerSign = 0`, `velX = velZ = 0`) and `EngineOptions.onDynamicsInterrupt`
  fires; `BuilderPage` responds with `setDynamicsMode('idle')`, so the Dynamics tab, HUD and persisted
  config all show Idle while the manual action (walk, nudge glide, turn step…) proceeds.
- **Held input in the loop.** Every frame, `updateSimulation` checks `hasManualInput()` (any held
  movement key or pressed D-pad direction) and interrupts the same way. Selecting Walk while `W` is
  already held therefore hands control to the manual walk immediately.
- **Resuming.** `setConfig` clears the local suspension whenever `dynamics.mode` changes, and also
  when a fresh config object (for example a re-select batched with the interrupt) still asks for the
  same non-idle mode. Entering a non-idle mode drops any active glide (`glide = null`) and zeroes the
  velocity; the scripted field takes over on the next frame. Changing model, mesh layers, skin or
  scene while a mode is active leaves the simulation running across the reload.
- **Leaving a mode** returns `spinOffset` to its normal settle behaviour (see section 3) and blends
  the pose weights back to zero; the position stays wherever the motion ended.

### 5.3 Walk and Run — heading travel with rim steering

Walk and Run share one motion field:

```text
targetSpeed = preset.speed × tempo
vel += (targetVel − vel) × (1 − e^(−12·dt))        // MOVE_EASE_RATE
pos += vel × dt, then the 1.40 u boundary clamp (section 4.4) applies
```

While the model is well inside the disc the target velocity points along the **effective heading**
(not the camera):

```text
forward(H) = (sin H, 0, cos H)                    // H = current heading in radians
targetVel  = forward(H) × targetSpeed
```

Near the rim the field curves the path instead of letting the clamp stall it:

- If `dist > 0.86 × MOVE_RADIUS` (`1.204 u`) and the heading is not pointing inward enough — i.e.
  `cos(H − θ) ≥ −0.05`, where `θ = atan2(x, z)` is the position angle — the engine steers the heading
  toward the tangent `θ + sign × 90°` at `DYNAMICS_HEADING_EASE_RATE = 7 s⁻¹` (eased via
  `spinOffset`).
- The tangent side `sign = rimSteerSign` is latched the first time (`+1` when `sin(H − θ) ≥ 0`,
  otherwise `−1`) and kept until the model points inward again or the mode changes, so it does not
  flip-flop on the boundary. The heading-target error is wrapped to `(−180°, 180°]`, so the model
  always turns the short way onto the tangent.
- Inward headings (`cos(H − θ) < −0.05`) clear the latch and travel straight until the rim is reached
  again.

The effective speed is `|vel|` after the boundary clamp: while sliding along the rim a small outward
component is removed each frame, so Walk settles just below `0.85 u/s` and Run just below
`2.2 u/s` (the steady heading lags the rotating tangent by roughly `ω / 7` radians).

### 5.4 Turn — rotate in place

Turn adds `turnRate × tempo × dt` (`75°/s × tempo`) directly to the wrapped `spinOffset`, with no
translation: `x` / `z` stay put, the effective heading rotates left (increasing), and the rig runs a
stepping in-place gait. Its telemetry `speed` is `0.00 u/s` while `moving` stays `true`.

### 5.5 Circulate — centre orbit

Circulate ignores the facing heading and follows a velocity field built from the radial position:

```text
θ      = atan2(x, z)                                   // 0 at the centre → +Z
radial = clamp((R − dist) × 1.6, −0.9, +0.9)           // R = 0.95 u, radial gain / limit
dir    = normalize((cos θ + sin θ × radial, −sin θ + cos θ × radial))
targetVel = dir × (1.10 × tempo)
vel    = targetVel                                     // followed directly, no easing
```

- The tangent term `(cos θ, −sin θ)` moves toward increasing `θ` (seen from above, a clockwise orbit
  starting toward `+X` from the front). The radial term pulls inward when `dist > R` and pushes
  outward when `dist < R`, capped at `±0.9` so the velocity never vanishes or reverses.
- The velocity is assigned **directly** rather than eased: the tangent rotates by `ω ≈ 1.1 rad/s`
  and velocity lag from the `12 s⁻¹` easing would leave a steady outward drift (settling near
  `r ≈ 1.01 u` instead of `0.95 u`). Direct assignment converges onto the `0.95 u` orbit within a
  few seconds from anywhere on the disc and is stable just above `0.95 u` (~`0.956 u`) under
  frame-stepping.
- The heading eases toward `atan2(dirX, dirZ)` at `DYNAMICS_HEADING_EASE_RATE = 7 s⁻¹`, so the model
  faces where it travels and leans into the curve. The 1.40 u boundary clamp still applies. Speed
  settles near `1.10 u/s × tempo`.

### 5.6 Gait phase and pose blending

- `gaitPhase` (radians, wrapped to `[0, 2π)`) advances from the preset cadence:

  ```text
  cadence  = 2π × preset.cadence × tempo
  ratio    = clamp(speed / max(targetSpeed, 1e-4), 0, 1.1)     // Walk / Run / Circulate
  gaitPhase += cadence × ratio × dt                            // Turn uses ratio = 1
  ```

  Tying the phase to the speed actually achieved means the legs slow down while a boundary clamp
  trims speed and never slide faster than the ground speed. Turn always advances its phase.
- Four pose weights `poseWalk`, `poseRun`, `poseTurn`, `poseCirculate ∈ [0, 1]` ease toward `1` for the
  active effective mode and toward `0` for the others:

  ```text
  value += (target − value) × (1 − e^(−8·dt))                  // DYNAMICS_POSE_BLEND_RATE
  snap to target when within 0.004
  ```

  Because every mode change crosses through blended weights, switching Walk → Run or stopping into
  Idle eases instead of popping. When all weights reach `0` (Idle, auto-rotate, manual interrupt),
  the rig restores every bone's rest quaternion and hips translation, reproducing the shipped T-pose.
- Telemetry `gait` is `wrapAngle(deg(gaitPhase))` rounded to whole degrees in `[0, 359]`, and `0`
  whenever the effective mode is `idle`.

### 5.7 Character rigs

Both models expose the same `ModelRig` contract (`root`, `apply(pose)`, `dispose()`) from
`src/three/models/characterRig.ts`, with `RigPose = { walk, run, turn, circulate, phase }`:

- **Shared gait engine (`ProceduralRig`).** On construction it stores each mapped bone's rest
  quaternion and its parent's rest world quaternion. `apply(pose)` first restores the rest pose, then
  blends the weighted `GAIT_STYLES` into one stride style (leg swing, knee base/amplitude, arm
  lowering + swing + elbow flex, hip/chest yaw counter-rotation, torso lean/roll, hip sway and bob,
  foot compensation and toe lift). Each bone rotation is authored in the **character root axes**
  (`X` = model left, `Y` = up, `Z` = front) and converted into the bone's parent-rest frame with
  `delta = P_rest⁻¹ · qRoot · P_rest`, then `bone.quaternion = delta · restQuat`. The hips sway and
  bob are translated through the inverse parent rest world rotation and scale. Because the pose is
  expressed in root axes, one style definition works identically on the Mixamo skeleton and the
  generated female skeleton.
- **Male rig.** Wraps a clone of the shipped GLB; `MALE_BONE_PATTERNS` maps the 19 rig keys (hips,
  spine, chest, neck, head, shoulders, upper/lower arms, hands, upper/lower legs, feet) onto the
  Mixamo bone names (`mixamorig:Hips`, `…LeftArm_01`, `…LeftForeArm_01`, `…LeftUpLeg_01`, …). The
  remaining finger and helper bones stay at rest.
- **Female rig (auto-rig).** The shipped female GLB is a static T-pose mesh with no skeleton. After
  the template is cloned and decimated, `convertFemaleTemplate` wraps it in a normalising group,
  bakes every mesh's world matrix into a geometry clone, generates a 19-bone skeleton matching the
  1.82 u body (hips at `y = 0.955`, spine, chest, neck, head, shoulder / upper arm / lower arm / hand
  on both sides, upper leg / lower leg / foot on both sides) and assigns up to four smoothed skin
  influences per vertex from height and lateral bands: torso chain by `y`, arm band by `|x|` and `y`
  (shoulder → upper arm → elbow → wrist → hand), leg band below the hips with left/right share
  across `x = 0`, knee at `y ≈ 0.455` and ankle at `y ≈ 0.055`. Body and eye meshes become
  `SkinnedMesh`es bound to that skeleton, with both eyes 100 % weighted to `Head` so they follow the
  face.
- **ModelView integration.** Every variant (the smooth source mesh and the low-poly Light / Medium /
  Heavy proxies) is built from a cloned template wrapped by `createCharacterRig(asset.id, template)`
  and cached per layer, so switching layers or skins during a gait keeps the same pose. Materials are
  re-applied per mesh kind (body tint / eye green / flat low-poly / wireframe cage) and rigs are
  disposed with their extra geometries when replaced.

## 6. Camera rig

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

## 7. Telemetry

`StudioTelemetry` is emitted through `EngineOptions.onTelemetry`:

```ts
interface StudioTelemetry {
  x: number          // rounded to 3 decimals
  z: number          // rounded to 3 decimals
  heading: number    // effective heading wrapped into [0, 360)
  moving: boolean
  dynamics: DynamicsMode // effective scripted mode ('idle' when none is running)
  speed: number      // current ground speed, rounded to 2 decimals (u/s)
  gait: number       // gait phase in whole degrees 0–359; 0 when dynamics is 'idle'
}
```

- The first snapshot is emitted after the first model frame renders (alongside `onReady`).
- Snapshots are emitted only when one of the seven values changes, and at most once every
  `TELEMETRY_INTERVAL_MS = 100 ms`, except that the transition from moving to stopped is emitted
  immediately so the HUD reports `Idle` promptly. Because a running scripted motion changes `x` / `z`
  / `heading` / `speed` / `gait` every frame, dynamics telemetry updates at the full 10 Hz.
- The stage HUD formats `x` / `z` with a true minus sign and 2 decimals, heading as whole degrees, and
  state as `Idle` / `Moving`. While `telemetry.dynamics !== 'idle'` it also shows a `Gait <Mode>`
  reading (`Gait Walk`, `Gait Run`, `Gait Turn`, `Gait Circulate`) and adds the `is-scripted` accent
  class; the state text stays `Moving` / `Idle` so existing selectors keep working.
- The Motion panel shows `x`, `z`, heading, state and `Distance d / 1.40 u` computed from the
  **rounded** telemetry values. The Dynamics panel shows `Speed`, `Heading`, `Position`
  (`x, z`), `Gait phase` (whole degrees, or `Rest pose` in Idle), the disc radius and
  `x.xx× tempo`; its title and active dot follow `telemetry.dynamics`, so an interrupt by manual
  controls immediately reads `Idle` even before the config round-trip finishes.
- Because the HUD rounds to 2 decimals while the engine rounds to 3, the rounded pair can have a
  hypot a few thousandths larger than the exact boundary — e.g. `Distance 1.40 / 1.40 u` at the rim
  while the displayed X/Z values hypot to about `1.404`. This is a display-rounding artefact, not a
  boundary bug; the clamp is applied at exactly `1.40 u`.

## 8. Persistence and reset

- **Storage key**: `characterbuilder-3d:studio:v1`
- **Payload**: `{ "version": 1, "config": StudioConfig }`
- **Saved fields**: `model`, `skinTone`, `showMesh`, `showLowPoly`, `lowPolyLevel`, `rotation`,
  `autoRotate`, `moveSpeed`, `dynamics.mode`, `dynamics.tempo`, `scene.mood`, `scene.guides`.
- **Restore**: on load the hook parses the payload, checks `version === 1`, and runs it through
  `sanitizeStudioConfig` — unknown models / levels / moods / dynamics modes / non-hex colours /
  out-of-range numbers or wrong types fall back to `DEFAULT_CONFIG` (a malformed or non-object
  `dynamics` payload restores Idle at tempo `1.00`). Tempo is clamped to `0.5–1.5` and rounded to 2
  decimals. A restored non-idle mode forces `autoRotate` to `false`. A corrupt or mismatched payload
  is replaced by defaults (and ignored safely if `localStorage` is unavailable).
- **Session-only state**: camera view, position on the disc, velocities, spin offset, gait phase and
  pose weights, local interrupt latch, active tab, loading/error overlays and toasts. A reload with a
  saved non-idle mode resumes that motion from the centre (`walk` / `run` immediately, `turn` keeps
  turning, `circulate` merges onto the orbit).
- **Reset studio**: restores `DEFAULT_CONFIG` (Female Base, source mesh visible, low-poly off, Medium,
  heading 0°, auto-rotate off, speed 1.8 u/s, dynamics Idle at tempo `1.00`, Studio mood, guides on,
  Honey skin), saves it, and applies the reset to the stage: new config reaches the engine, the
  character glides back to the centre, the rig returns to the rest pose, and the camera returns to
  the Angle station. The action is disabled while nothing has changed.

## 9. Tuning constants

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
| `DYNAMICS_TEMPO_RANGE` | `0.5–1.5` (default `1`) | Dynamics tempo slider; scales speed, turn rate and cadence |
| `DYNAMICS_MOTION` | see 5.1 | Per-mode speed, cadence, turn rate and orbit radius at tempo 1 |
| `DYNAMICS_HEADING_EASE_RATE` | `7 s⁻¹` | Heading ease toward the rim tangent / orbit travel direction |
| `DYNAMICS_POSE_BLEND_RATE` | `8 s⁻¹` | Pose weight easing between rest and scripted gaits |
| `DYNAMICS_RIM_STEER_FRACTION` / `DYNAMICS_RIM_OUTWARD_LIMIT` | `0.86` / `−0.05` | Rim steering starts beyond `0.86 × MOVE_RADIUS` when `cos(H − θ) ≥ −0.05` |
| `DYNAMICS_ORBIT_RADIAL_GAIN` / `DYNAMICS_ORBIT_RADIAL_LIMIT` | `1.6` / `0.9` | Circulate radial pull toward the `0.95 u` orbit (capped at `±0.9` before normalising) |
| `RIG_KEYS` / `MAX_INFLUENCES` | `19` bones / `4` | Shared rig key set and skin influences per female vertex |
