# Composition: where the camera stands, and why

Read this when you place cameras, name presets, choose a lens, move a camera, or sequence shots. The bar from `SKILL.md` is: a focal point, depth in readable layers, and a reason the camera is where it is. A technically correct scene shot from an unconsidered position scores low. The reference project's design bible lists one of its starting presets, a view that shows the underside of a slab, as a failed preset (described in section 1).

---

## 1. A preset is a composition

A camera preset is not coordinates. It is a decision about what the viewer looks at and why from here. Store each one with a one-line intent, so anyone can check the frame against the reason:

```ts
{ position: [x, EYE, z], target: [x, y, z], fov: 58, intent: 'Contre-jour toward the west window bay to read the light beams.' }
```

That is the shape the reference project used (position, target, optional fov, intent). Write the intent so a reviewer can answer yes or no from the screenshot. Before you save a preset answer five questions in it:

1. **Focal point:** what is the one thing the eye should land on?
2. **Reason:** why from here and not three metres to the left?
3. **Height:** eye level (1.6–1.7 m for a visitor), or a deliberate high or low position?
4. **Foreground:** what is in the first two metres, and does it help or block?
5. **Light:** which way does the key light fall relative to the view (toward the camera, across it, behind it)?

**Derive preset coordinates from the layout module** (`construction.md`, section 7), not from literals. When a wall moves, the preset moves with it. Add a Node test for every preset: the line from the camera to the target must not hit geometry before the target, and the camera must not be inside a solid. A preset that shows a wall's back face is one test away from being caught.

**Signature-moment shot list.** From the Look Brief's 3–8 moments, build a table before you touch a camera. These rows only show the format (illustrative, not from a project):

| Moment | Must read as | Preset | Focal point and reason | Lens, height |
|---|---|---|---|---|
| First look at the hall | An old station hall at sunset: scale, warm light, depth | `hall` | The clock at the far end, centred between two columns; columns frame it | 45° vertical, 1.7 m, centre line |
| The void | Vertigo: a drop with a bright floor far below | `rim` | The bright disc far below, framed by the rail in the foreground, rail lines pointing at it | 60°, 1.7 m, at the rail |
| The hero object | A single machine, close | `machine` | The mechanism at one third from the left, with room on the right for the motion | 30°, shallow focus, height of the object's middle |

Every signature moment has a preset reachable by URL, and the review for that moment is that preset.

**Failed presets, and what each looks like:**

- **The underside.** One of the reference project's starting presets: a dark grey slab underside crosses the frame diagonally and fills about two thirds of it, sky shows as three thin triangles, two cream corners poke in from the sides, nothing is the subject. The preset was named for the sky overhead, and a slab crossed it. Detect it: cast a ray along the view direction; if the first hit is closer than about 1.5 m and it is not the subject, or the hit face points away from the camera, move the camera.
- **Camera inside or against geometry.** The near plane slices a wall into a hole. Keep a clear sphere of about 0.12–0.3 m around the camera.
- **Cluttered foreground.** A prop, chair or plant with the same contrast as the subject sits in the first two metres and crosses the frame edge. It competes with the subject. Remove it, move the camera, or make it a deliberate frame (section 3).
- **Subject at the edge or cropped.** The focal point or its main edges sit within 5% of the frame border by accident.
- **Tilt.** The horizon or the verticals lean for no reason. Roll is zero unless you chose it; keep `camera.up` at (0, 1, 0) and let `lookAt` do the aiming.
- **Wrong lens for the room.** A 70° vertical field in a 3 m corridor stretches the edges and makes the walls lean outward.
- **No depth.** Everything is at the same distance and the same brightness; the frame is a flat wall.
- **Aimed at a light.** The brightest fixture sits dead centre and is blown out, and the actual subject is dark.

---

## 2. Lens and eye height

`fov` in three is the **vertical** field of view in degrees (PerspectiveCamera.js:48–55). The default is 50° (PerspectiveCamera.js:33), which at 16:9 is about 80° horizontal: already wide. Photographers talk in focal length; `camera.setFocalLength(mm)` converts using a 35 mm film gauge applied to the **larger** dimension (`getFilmHeight() = filmGauge / max(aspect, 1)`, PerspectiveCamera.js:164, 219), so at 16:9 a "35 mm lens" is 31.4° vertical and 53° horizontal, as on a full-frame camera's width. Check the conversions below by calling `setFocalLength` on your own camera (they were run against r186 at 16:9):

| Lens | 14 mm | 18 | 24 | 35 | 50 | 85 | 135 |
|---|---|---|---|---|---|---|---|
| Vertical FOV (16:9) | 70° | 57° | 45° | 31° | 22° | 13° | 8° |
| Horizontal FOV | 103° | 88° | 72° | 53° | 39° | 23° | 15° |

**Choose by the job:**

| Job | Vertical FOV | Notes |
|---|---|---|
| Walkable first person | 45–60° (24 mm to 17 mm equivalent). Up to 65–70° only in a space too small to step back from | The reference project's presets ran wide: of 56 presets with an explicit fov the median was 66° (about a 15 mm lens) and 14 were 70° or more (14 mm and wider). Wide lenses stretch near objects toward the frame edge; look at the corners of your frame, and choose the narrowest lens that still shows the space. |
| Architectural stills | about 30–55°, camera level | Keep verticals vertical: pitch zero, and shift the lens (section 4) instead of tilting. |
| Product, macro, cinematic close-up | 15–40° | The reference product film ran 32–44° and put the camera 0.15–0.6 m from a 5 cm marble on its close shots. Narrower lenses compress depth and isolate the subject. |
| Games | whatever keeps the next decision readable | Readability beats realism: the player must see what they must respond to, with their reaction time to spare. Raise or pull back before widening the lens. |

**Eye height.** A visitor's eyes are at 1.6–1.7 m (the reference used 1.7). That height is what makes a vast hall read as vast. Above about 2.5 m the view reads as a drone or a model, and below about 1 m it reads as a child or a pet, so leave those for a reason: low (0.3–0.6 m) to make a hero object monumental, high to explain a layout.

**Near and far.** Make `near` as large as the scene allows. The default 0.1 gives a 24 mm depth step at 200 m (`construction.md`, section 6) and one tenfold increase gives ten times the precision. Check that handrails and hands are not clipped.

**Depth of field** is a property of the shot, and it is a post effect, not a camera setting. With the `postprocessing` package, `DepthOfFieldEffect` takes `focusDistance`, `focusRange` and `bokehScale`, and the focus can be driven per frame through `cocMaterial.focusDistance` and `.focusRange` (typings in postprocessing 6.39.5). The reference film set an aperture (the `bokehScale`) per shot: 0.6 on the wide helix reveal, 0.9–1.5 on the close shots, and a focus range of `max(0.6, 0.2 × focusDistance)` scene units. Rules:

- Focus where the viewer should look. The commonest DOF error is focusing on the aim point behind the subject. Update the focus distance every frame from the camera-to-subject distance.
- Real depth of field is thin and you can check against optics: a 50 mm lens at f/2.8 focused at 3 m keeps about 2.7–3.3 m sharp; a 100 mm macro at f/2.8 at 0.5 m keeps about 3 mm sharp (hyperfocal formula, 0.03 mm circle of confusion). A convincing macro frame has razor-thin focus.
- No effect stays on at a constant default. Every shot sets its own aperture, fov and post.

**Emulating a real camera** (lens distortion, vignetting, sensor noise and grain, handheld or found-footage camera language) is its own topic. This file covers where the camera goes and how it moves; read `photoreal.md` for how it should look as if a physical camera recorded it.

---

## 3. Framing tools

Use these as tools to fix a named problem. None of them is a law.

**Squint test.** Blur the frame to about 1/16 of its size and take it to grayscale (the shoot script produces both). Then:
- Where is the highest local contrast, or the single brightest or darkest shape? The focal point should own it.
- How many distinct value planes are there? You want at least three (near, middle, far) with about a 10–15% step between neighbours (a working number, not a standard). If two planes have the same value they fuse into one.
- Are there large dead mid-grey areas, or bright shapes touching the frame edge? Those pull the eye out of the frame.

**Foreground framing (repoussoir).** A dark or low-contrast element along an edge or corner (an arch, a column, a door frame, a handrail, foliage) tells the eye "this is the near plane" and guides it inward. It should occupy about 10–25% of the frame, be darker than the focal point, and belong to the place. An element with no reason to be there is clutter (section 1).

**Leading lines.** Rails, edges, floor joints, light strips and shadow lines that converge on the focal point give the eye a path. Rails running into a vanishing point behind the focal point, or an escalator flight pointing at the thing at its end, are the same device. Choose the camera position so the lines converge there and not at the frame edge.

**Depth layers separated by value and haze.** Near, middle and far need to read as separate planes. Do it with value steps, with atmospheric perspective (distant layers lighter and less contrasty, tinted toward the haze colour), and with scale cues (a figure-sized object in each layer). The reference film's wide helix shots were murky in review because the set barely read: no clear silhouettes, no haze between layers, no light on the structure's edges. The fix named was clear silhouettes, haze-separated layers, scale cues, and furnace light on the helix's inner edge.

**Negative space.** An empty area gives the focal point room and a pause. Make it deliberate: one calm large area and one accent. A large empty area with nothing to resolve it is dead space (and looks sterile, see `life.md`).

**Rule of thirds, as a tool.** Placing the focal point near a third line gives the frame asymmetry and room to look or move into. When the subject faces or moves in a direction, leave more room in front of it than behind. Centre it when symmetry is the point, as in a one-point view down a hall or a monumental facade, and then make the symmetry exact. Put the horizon on a third, or in the middle only for a symmetric reflection.

**Verticals and horizon.** Keep roll at zero. In architecture keep pitch near zero too: a camera tilted 20° up makes verticals converge. Aim level and shift (section 4).

**Lines of sight in static presets.** A preset is only a composition if the focal point is visible. Check by ray (section 1). For moving cameras the same check runs every frame (section 4).

---

## 4. Camera motion

**Smooth by damping, not by lerping.** `camera.position.lerp(goal, 0.1)` per frame gives different smoothness at 30 and 144 fps. Use a frame-rate-independent form: `MathUtils.damp(x, y, lambda, dt)` (MathUtils.js:134) for simple eases. For a camera following a moving subject use a critically damped spring with the subject's velocity fed forward. A plain damped follower trails a target moving at *v* by about `v × smoothTime`, which at macro range pushes the subject out of the frame. This version was run in Node; it settles to 95% of a step in about 2.4 × `smoothTime`, shows no overshoot, and the steady-state lag on a goal moving at 2 m/s with `smoothTime` 0.4 fell from 0.77–0.79 m to 0.03 m or less with feed-forward:

```ts
interface Spring1 { x: number; v: number }

/** Critically damped spring toward `goal`. `feed` = the goal's own velocity, which removes the lag a moving goal causes. Run once per axis. */
function smoothDamp(s: Spring1, goal: number, smoothTime: number, dt: number, feed = 0): void {
  const lead = goal + feed * smoothTime;                   // aim where a goal moving at `feed` will be
  const w = 2 / smoothTime, k = w * dt;
  const decay = 1 / (1 + k + 0.48 * k * k + 0.235 * k * k * k);
  const c = s.x - lead, t = (s.v + w * c) * dt;
  s.v = (s.v - w * t) * decay;
  s.x = lead + (c + t) * decay;
}
```

Feed it **the subject's velocity, smoothed over about 0.1 s**, not the velocity of the blended camera goal. The reference project first fed the goal's velocity and got runaway leads during shot blends, then switched to the subject's. Aim the look-at point by the same rule, and lead the aim a little along the subject's path (`lookAhead`) so the frame shows where it is going.

**Easing for dollies and blends.** `MathUtils.smootherstep(x, min, max)` (MathUtils.js:187) has zero velocity and acceleration at both ends. Note its argument order: the value comes first, unlike GLSL's `smoothstep(edge0, edge1, x)`. The reference blended neighbouring shots with `smootherstep(progressIntoShot / blendLength, 0, 1)`. A cut resets the springs.

**Shot rigs.** The reference director took a shot list of `{fromProgress, toProgress, rig, offset, lookAhead, fov, focusOn, aperture, damping, blend}` and picked shots by the subject's progress along its path. Four rigs covered it:

| Rig | What it does | Use |
|---|---|---|
| follow | camera sits at an offset in the subject's horizontal frame (x forward, y up, z left) | close action, rides with the subject |
| orbit | circles a fixed centre, tracking the subject's bearing | wide shots of a structure the subject circles |
| fixed | locked position, pans to keep the subject | impact, plunge, release |
| dolly | travels from A to B across the shot, eased with `smootherstep` | reveals |

Damping times of 0.25–0.6 s suited it: short for close macro, long for wide pulls. An anchor point that pulls the aim part-way (weight 0.75) held a whole tower in frame while the subject travelled inside it.

**Shot motion runs on film time.** The camera's springs and blends are driven by film time (simulation time including automatic slow-motion), so the shot slows with the world and behaves identically at any test speed. Only the viewer's look-around, if you offer one, runs on wall time. The reference look-around was clamped to ±35° yaw and ±20° pitch, sprung back in about 1.2 s, and never overrode the directed shot. See `life.md` for the three clocks.

**No jitter.** Causes, in order of how often they occur:
1. A physics body stepped at a fixed rate and rendered at a variable one. Render the interpolation between the last two physics states and follow that.
2. The camera updated before the subject moves in the same frame. Order it: update the subject, then the camera, then render.
3. A spring driven by wall time while the subject moves on film time (two clocks).
4. Very large world coordinates. A 32-bit float has a spacing of about 0.06 mm at 1 km from the origin, 1 mm at 10 km and 8 mm at 100 km (24-bit mantissa), which shows up close as vertex swimming and camera shake. Re-centre the world on the camera when the scene spans tens of kilometres.
5. Quantised or spiky input smoothed after the camera moved instead of before.

**Clear lines of sight.** Cast from the subject toward the intended camera position every frame with a sphere (the reference used 0.12 scene units, 1.2 cm at its 10 cm-per-unit scale). If the view stays blocked for longer than a grace period (0.3 s), swing the camera up around the subject in 4° steps, keeping its distance, to the lowest elevation that clears (capped at 82°), smoothed over about 0.25 s; as a last resort pull it in along the line. Brief blockages (a thin slab sweeping past) are ridden out. Two details from the reference:
- **Keep thin moving parts out of the camera query.** Gates and paddles flicker in and out of a sphere cast and make the camera swing for nothing. Give them a collision group the camera ignores.
- **Measure it.** Track the longest stretch the subject was out of frame or occluded. The acceptance bar there was never more than 0.5 s.

**Lens shift for tall subjects.** To show the top of a building without tilting (which converges the verticals), keep the camera level and render a window taken from the upper part of a taller virtual frame with `camera.setViewOffset(fullWidth, fullHeight, x, y, width, height)` (PerspectiveCamera.js:304). Three details, checked by projecting points in Node: the `fov` then describes the *whole* virtual frame, so derive it from the horizontal angle you want; `aspect` is overwritten by `fullWidth / fullHeight`, so call this after your resize handler; and vertical edges stay exactly vertical.

```ts
// Keep a 90° horizontal field and raise the view: virtual frame k times taller, window = its top part.
const W = canvas.width, H = canvas.height, k = 1.4;
camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(90 / 2)) * (H * k) / W));  // 76.4° here
camera.setViewOffset(W, H * k, 0, 0, W, H);   // horizon lands at NDC y = 1 - k = -0.4; clearViewOffset() undoes it
```

---

## 5. Pacing for sequences and experiences

A sequence is read in time. Treat it as a score, with beats, durations and contrast.

**Beat sheet first.** Write each beat with a target duration and keep to it. The reference film's slice ran: drop 2 s, switchbacks 10 s, gate cascade 5 s, helix 12 s, leap 4 s, then plunge 3 s, reveal 4 s, rail 8 s, wheel 7 s, exit 3 s. Targets were ±15%, and a test measured every beat on thirty seeds. The rules that governed it:

- **A new idea every 20–30 s, and no segment over 40 s.** Past that the viewer stops looking.
- **Alternate tension and release.** Tension is narrow, dark, fast, close, or timed to a near miss. Release is wide, light, slow, a reveal. Four tight beats in a row are tiring, four wide ones are limp.
- **Each act has one hero shot,** and it gets triple the effort. Name it in the beat sheet; the director reviewed the hero frames first.
- **The subject arrives changed.** Each beat leaves a visible difference in the subject or the place.

**Compression, then release.** A large space reads larger after a small one. Send the viewer through a low, narrow, dim passage and then open the volume. The reference station's journey ran: curiosity (light seen from far), vertigo (the drop), time travel (a ride past layers), the wow (emerging under a new sky), then awe and calm. The order of feelings is the design; the preset list follows it.

**Reveals.** Hide, then show. The first two seconds of any shot must already show a readable subject; the camera begins composed. When a shot exists to reveal something large, get to the reveal within about a second of the shot starting (the reference fixed its helix shot to do exactly that). Do not spend the reveal in the opening frame unless the opening is the point.

**Walkable pacing.** Walking speed is about 1.4 m/s, so 20–30 s between signature moments is 28–42 m of route. Place the signature views along the route at that spacing, and put a compressing space before each big one. Check by walking it.

**Hero shot checklist.** A hero shot has its own preset, its own lens, a considered depth of field, a deliberate post setup, a visible light source or story, and a still that passes the seeing protocol on its own before the sequence is judged.

---

## 6. Symptom, cause, fix

| You see | Usual cause | Fix |
|---|---|---|
| A dark slab or wall fills the frame | Camera under or behind a surface | Ray from camera to target; move the camera; for moving cameras, the occlusion swing (section 4) |
| Subject drifts out of frame in motion | Spring trails the goal; look-ahead too large | Feed the subject's smoothed velocity forward; use an anchor point; measure out-of-frame time |
| Camera lurches when the shot changes | Goal velocity fed forward during a blend; springs not reset on a cut | Feed the subject's velocity; blend with `smootherstep`; reset springs on cuts |
| Camera jitters against the subject | Fixed-step physics rendered uninterpolated; camera updated before the subject; two clocks | Interpolate physics; subject then camera then render; one clock for the camera |
| Camera motion changes with frame rate or time scale | Per-frame lerp; wall time mixed with film time | `damp` or a critically damped spring; shot motion on film time |
| Verticals lean inward | Camera pitched up or down | Level camera and `setViewOffset` shift |
| Objects at the corners look stretched | Lens too wide | Narrow the fov; step back; keep key objects away from the corners |
| Flat, no depth | One plane, one value; no layers | Foreground element, three value planes, haze, leading lines |
| Wide shot is murky | Layers have equal value; no haze separation; set not lit at its edges | Separate planes by value and haze; light on the silhouette edges; check the squint version |
| Dead space around a small subject | No focal point or scale; subject too far | Move in or lengthen the lens; give the frame one anchor |
| Cluttered | Several equal-contrast items competing | Remove or push them out of focus; darken the foreground |
| Subject is blurry | Focus distance stale or aimed at the look-at point | Set focus to the camera-to-subject distance each frame |
| Everything is sharp and looks like a model | No depth of field, no haze | Per-shot aperture; atmospheric perspective |
| Hero shot lands flat | No compression before it; same shot size as the last beat | Preceding narrow, dim beat; change scale between beats |
| Viewer loses interest mid-sequence | Segment over 40 s; no new idea for 30 s; same tension level | Add a beat, alternate tension and release |
| Preset passes for coordinates, fails in the image | Never looked at it, or tied to literals that went stale | Derive from layout, test the ray, shoot and squint every preset after layout changes |
