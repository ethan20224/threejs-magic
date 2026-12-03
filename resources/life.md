# Life: motion with causes, stillness by choice

Read this when you add motion of any kind (wind, water, creatures, particles, vehicles, mechanisms, day and night, sound), or when a frame feels dead and you need to decide whether that is a flaw or the brief.

## Contents

1. [When to add life, and when not to](#1-when-to-add-life-and-when-not-to)
2. [Motion has causes, on three time scales](#2-motion-has-causes-on-three-time-scales)
3. [Nature](#3-nature)
4. [Mechanical motion](#4-mechanical-motion)
5. [Reactivity](#5-reactivity)
6. [Three clocks, and reproducible frames](#6-three-clocks-and-reproducible-frames)
7. [Day, night and weather without changing the lights](#7-day-night-and-weather-without-changing-the-lights)
8. [Sound](#8-sound)
9. [Symptom, cause, fix](#9-symptom-cause-fix)

---

## 1. When to add life, and when not to

**Add life when the brief asks for it, or the user approves it.** Not otherwise. In the reference project the first concept said "emptiness is a feature": a precise, silent, empty station. The client judged it "lifeless", and the project then added a cloud forest, waterfall, birds, day and night on a key. Later the client said life should come only when the brief asks. Both facts matter. Life you add unasked can read as noise, and it costs budget. A scene you leave still without thinking reads as dead. So the rule has two halves: settle the question in Phase 0, and when you decide on stillness, make it **calm**, not **sterile**.

Put one question in the Look Brief's feeling line and get an answer: should this place feel **inhabited**, **empty but alive in its air and light**, or **still**? If the user says nothing, default to calm with atmosphere. Creatures, crowds and scripted events need the brief or a yes.

**Calm and sterile differ in what was considered.**

| Calm (chosen) | Sterile (unconsidered) |
|---|---|
| One dominant light with falloff; shadows with a direction | Even fill; no sense of where the light comes from |
| Air: haze, soft depth, far surfaces lighter and cooler or warmer, dust seen only in the light | Crisp and clear to the far wall |
| Surfaces vary by roughly 5–15% in value, roughness and wear; junction stains; no two identical copies | Uniform colour over metres; identical repeats |
| A few slow things with causes: a cloud shadow, a pennant, a ripple, a light that breathes by under 5% over 10–20 s | Frozen, or only the camera moves |
| Evidence of time or scale: patina, a small object, one lit window | Nothing that implies anyone, anything or any when |
| Room tone, if the medium has sound | Silence, or one loop |

A quick test: describe the frame literally (`SKILL.md`, seeing protocol, step 1). If every sentence is about geometry and none is about light, air or time, one of those three is missing. Even the calmest scene has all three.

Where life usually does not belong: a product macro (the physics is the motion), a game's play space (motion is feedback and must stay readable), a website hero (it competes with the page). In each, keep the air and light work and skip the creatures.

---

## 2. Motion has causes, on three time scales

If you cannot name what moves a thing, delete the motion or give it a cause. Viewers do not know the rule, but they feel when leaves move without wind.

| Cause | What it moves | How | The tell when uncaused |
|---|---|---|---|
| Wind | foliage, hanging moss, cloth, steam and mist drift, surface ripples | vertex-shader sums of sines with a travelling gust (section 3) | everything sways in step, or against the lean of the trees |
| Water flow | streams, falls, drips, ripples | shader scroll along the flow; free-fall acceleration for falls | a texture slides at constant speed regardless of slope |
| Gravity | drops, spray, debris, anything settling | ballistic motion, impact, a splash | particles drift up or at constant speed |
| Time | day and night, clouds, clocks, shadows | one state variable that every system reads | the light changes but the lamps do not |
| Schedule | vehicles, doors, signals | a deterministic timetable; precursors before arrivals | things appear without a warning |
| The player | gates, lights, escalators | smoothed proximity (section 5) | reactions that snap, or fire with nobody near |

**Directions agree.** Wind has one direction at a time: foliage leans downwind, mist and smoke drift downwind, cloud shadows cross the ground the same way. Water falls down. Steam rises.

**Three time scales** (stack at least two inside any signature view, each with its own phase):

| Scale | Examples | Numbers from the reference project |
|---|---|---|
| Seconds | leaf sway, dust, ripples, flames, water | sway at 0.14 and 0.37 Hz, gust envelope period about 27 s, mist drifting at about 0.1–0.2 m/s in two layers moving different ways, a 45 s cycle for a kinetic ceiling |
| Minutes | vehicles, cloud shadows crossing the sun, doors and lifts on demand | effective headway per track about 125 s; clouds dimming the sun by up to 42% at irregular intervals (value noise on a 14 s lattice) |
| Hours | day and night | compressed to a 14 s transition on a key press, with a held golden hour |

**Avoid a visible loop.** Two layers of the same period read as a loop. Use unrelated periods (for example 7, 11 and 13 s), long cycles, and a different phase per object. The reference generated its looping water and air noise with prime-length buffers for exactly this reason.

**Budget the moving things.** In any one view, about two to four independent moving systems is a working number, with at most one in the foreground that grabs attention. A frame where every system peaks together reads as noise; stagger them (the reference film's pacing rule was a new idea every 20–30 s, none over 40 s).

---

## 3. Nature

### Foliage wind in the vertex shader

Move leaves on the GPU, in the vertex shader, by a weight per vertex: 0 at the trunk and base, 1 at the tips. Squaring the weight keeps bases still and tips moving. Sum two or three sines of different frequencies, scale the sum by a slow gust envelope, and give each leaf or branch its own phase.

Design points, from the reference project's forest (amplitude 0.075 m at full weight, on crowns roughly 5–13 m across built from 1.7–2.7 m foliage cards):
- **Gusts travel.** Compute the envelope from the dot product of the object's world position with the wind direction minus time, so a gust crosses the scene instead of hitting every tree at once. The reference's envelope was `0.65 + 0.35 · sin(0.23 t + 0.05 x)`, a wave travelling along x (period about 27 s), on top of a per-vertex phase; the snippet below generalises it to any wind direction.
- **Lean downwind as well as oscillating.** A constant mean push (about half the gust) gives the lean that real trees have.
- **Fast layer small, slow layer larger.** Bending is slow (0.1–0.5 Hz for big branches); flutter on small leaves is faster (1–4 Hz) and much smaller in amplitude (typical values).
- **Instancing and merged geometry:** `transformed` in `begin_vertex` is in object space, and the instance matrix is applied afterwards (`project_vertex.glsl.js:12`). Take the gust phase from the vertex's world position (with the instance matrix applied when instancing), so merged forests and instanced trees both get a gust that varies across the scene. Keep instances unrotated about y, or accept that the push rotates with each instance.
- **Shadows:** the depth pass uses a different material, so swaying foliage casts the shadow of its rest pose unless you give the mesh a `customDepthMaterial` with the same displacement (Object3D.js:347; used by WebGLShadowMap.js:433). The reference rendered a static shadow map once and did not move shadows; at 7.5 cm of sway that is invisible, at a metre it is not.

This hook follows the pattern the reference project ran. The snippet itself was reworked for this file and **not compiled in this session**: the anchors (`#include <common>`, `#include <begin_vertex>`) and the names `transformed`, `position`, `modelMatrix` and `instanceMatrix` were checked against three r186 source (`begin_vertex.glsl.js`, `project_vertex.glsl.js:12`, `WebGLProgram.js:599–611`). Verify it on your build.

```ts
const uTime = { value: 0 };                    // seconds, set once per frame; share it across every foliage material

function addWind(mat: THREE.MeshStandardMaterial, key: string): void {
  const prev = mat.onBeforeCompile.bind(mat);                      // chain: another injection may already be installed
  mat.onBeforeCompile = (shader, renderer) => {
    prev(shader, renderer);
    shader.uniforms.uTime = uTime;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>
        uniform float uTime;
        attribute vec2 aWind;                                      // x = bend weight 0 (base) .. 1 (tip), y = phase 0..2pi per leaf or branch`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        {
          #ifdef USE_INSTANCING
            vec3 wp = (modelMatrix * instanceMatrix * vec4(position, 1.0)).xyz;   // world position of this vertex
          #else
            vec3 wp = (modelMatrix * vec4(position, 1.0)).xyz;
          #endif
          const vec2 WIND_DIR = vec2(0.8, 0.6);                    // unit vector in world xz: where the wind blows toward
          float gust = 0.65 + 0.35 * sin(dot(wp.xz, WIND_DIR) * 0.08 - uTime * 0.35);   // 0.08 rad/m: a wavelength of about 78 m; match it to your scene
          float sway = sin(uTime * 0.9 + aWind.y) * 0.65 + sin(uTime * 2.3 + aWind.y * 1.7) * 0.25;
          float push = (sway + 0.5) * gust * 0.075 * aWind.x * aWind.x;                  // 0.075 m at full weight
          transformed.xz += WIND_DIR * push;
          transformed.y -= abs(push) * 0.35;                       // a bending branch dips a little: its length stays constant
        }`);
  };
  const k = mat.customProgramCacheKey.bind(mat);
  mat.customProgramCacheKey = () => `${k()}|wind|${key}`;          // extend the key or programs collide
}
```

Hanging strands (moss, vines) take the same weight but increase toward the free end, with a lower frequency, like a pendulum.

### Water

- **Laminar flow:** a smooth, glassy surface with long streaks that follow the flow direction, a speed that matches the slope, and reflections and refraction that bend smoothly. Tiled noise sliding at constant speed over geometry reads as plastic.
- **Falling sheets:** a sheet in free fall accelerates, so scroll the pattern as `pattern(z, t − age)`, where `age` is the integrated travel time since release. That gives physically correct acceleration, a slow crawl on ledges, and no visible tiling. Real gravity drops 36 m in `√(2 · 36 / 9.81)` = 2.7 s; the reference scaled gravity to 3.4 m/s² so the same fall took 4.6 s and read clearly. Choose the time on purpose.
- **Aeration and foam:** water gets whiter the farther it falls and at impact, and widens into spray where it lands. Add foam at the landing, a mist layer at the base, and darker wet rock where water and spray touch (a wetness field sampled by the rock material).
- **Ripples:** rings expanding from an impact, with amplitude decaying as the ring grows, fading in about a second. Pools should not be glass-flat when something falls into them.
- **Fish and surface life** (the reference pond): one fish mesh instanced up to 12 times, each following a slow Lissajous path on the CPU, with body undulation and tail beat in the vertex shader.

### Air, light and particles

**Particles must agree with the light.** Dust is visible only where it is lit: inside a sun shaft, near a lit window, in a lamp's cone. Dust in shadow is invisible, and dust that stays bright in the dark is a fault. Implement it by multiplying the particle's brightness by the same lighting mask as the shaft, and fade everything out when the key is off.

- **Sunbeams:** cylindrical billboards along the light direction, anchored at the light's source (the sky plane), additive, fading as you look straight down the beam (`1 − facing²`) and when close to the camera (the reference faded out over 1.5–9 m). Brightness follows the key's strength and colour: warm at golden hour, a cool faint beam under a moon, dimmer when a cloud crosses the sun.
- **Dust motes:** 200–2000 points, drifting at 1–5 cm/s with a small random wobble, at most about 2 px across, brightness by the light mask (working numbers, not from a reference). Seed them.
- **Mist:** a height fog with drifting noise evaluated per fragment inside each material (no transparent layers, so no sorting trouble), two noise scales drifting in different directions. Its colour follows the light level: full at noon, warm at golden hour, a faint cool veil at night.
- **Creatures:** small and few. The reference had 70 butterflies in one draw call: two wing quads each, a slow looping path from sines of unrelated frequencies, flapping in the vertex shader, hidden at night. Match wingbeat to the animal (large birds about 2–4 Hz, small birds 10–20 Hz, butterflies about 5–12 Hz; approximate); a wing that flaps too slowly looks sluggish. Distant birds can be a few pixels along a straight path with a gentle altitude wave.
- **Fireflies:** soft additive points that pulse, `pow(max(0, sin(...)), 6)` at 0.9–2.3 rad/s with each one's own phase, only visible when night is on.
- **Glow that comes with the dark:** bioluminescent patches are small caps and specks (5–15 cm) in clusters, not painted areas, low on roots and rocks, pulsing about 20%.

---

## 4. Mechanical motion

Nothing starts or stops instantly. A mover has a **speed profile**, and it is the biggest single factor in whether a machine looks heavy and real.

**Trapezoid:** accelerate, cruise, decelerate. Closed form, so it is exact at any frame rate and can be scrubbed or paused. It was run in Node for long, short (triangular) and boundary trips: it ends at exactly `dist`, peaks at the expected speed, is monotonic and has acceleration `±a`.

```ts
/** Distance covered t seconds after a trip of `dist` m starts: accelerate at `a`, cruise at `vmax`, decelerate at `a`. Short trips become a triangle. */
function trapezoid(t: number, dist: number, vmax: number, a: number): number {
  if (dist <= 0 || t <= 0) return 0;
  const vPeak = Math.min(vmax, Math.sqrt(a * dist));         // triangle when dist < vmax^2 / a
  const tAcc = vPeak / a, dAcc = 0.5 * a * tAcc * tAcc;
  const tCruise = (dist - 2 * dAcc) / vPeak, total = 2 * tAcc + tCruise;
  if (t >= total) return dist;
  if (t < tAcc) return 0.5 * a * t * t;
  if (t < tAcc + tCruise) return dAcc + vPeak * (t - tAcc);
  const r = total - t;                                         // time remaining: the mirror image of the start
  return dist - 0.5 * a * r * r;
}
// A 70 m trip at vmax 3 m/s and a = 0.6 m/s²: 5 s up to speed, 18.3 s cruise, 5 s down, 28.3 s in all.
```

Other profiles:
- **Smoothstep or smootherstep** for short moves, doors and lights: `MathUtils.smootherstep(x, min, max)` (MathUtils.js:187) has zero velocity and acceleration at both ends. Note the argument order: the value first, unlike GLSL.
- **A speed governor** `v = min(vmax, √(2 · a · remaining))` (what the reference's disc used, with a floor speed `minSpeed`), when the target can change mid-trip and a closed form no longer applies. Ramp the speed up at `a` toward the governor's value.
- **Jerk-limited braking** for trains (acceleration itself ramps), as the reference timetable did.

Numbers the reference used: the 70 m lift disc 3 m/s with 0.6 m/s²; escalators 0.2 m/s idle and 0.65 m/s active with 0.5 m/s² ramp; gate leaves 0.35 s; train doors 1.5 s.

**Things announce themselves.** A heavy thing arrives with a precursor, and the precursor is what makes it feel real.
- In the reference station a wave of light ran down the tunnel toward the mouth 4 s before each train's nose arrived (36 m/s along rings 6 m apart, with a 2 s afterglow); a weaker wake followed a departing train (peak 40%).
- Screen doors opened 0.3 s after the train doors began and finished closing 0.3 s before them, which is 20% of the 1.5 s door animation, remapped from the train's own door signal with no change to the timetable.
- Gates part before you reach them (section 5). A sound or light that leads a heavy thing by 2–5 s works in any medium.

**Anticipation and settling.** Small counter-moves help: a door that drifts a few millimetres the wrong way before opening, a lamp that overshoots by 5% and settles, a brake that squeals at the end. Keep them under 5% of the main move.

**Weight.** Heavy things accelerate slowly, move steadily and settle with damping; light things respond faster and flutter. A visible contact shadow that travels with the object, a low sound on start, and a small shake on landing all add weight.

**State machines for movers.** Write movers as pure logic with no three.js, one `update(dt, player)` method, and a cached floor region the player can stand on. Test them in Node. The reference's disc (a 70 m lift platform) in table form:

| State | Event | Next | Note |
|---|---|---|---|
| docked at an end | a rider has been on the platform for 2 s, and the mover is armed | travelling to the other end | resets the timer |
| docked at an end | the player waits near the other end's gate, not on the platform | travels there empty | the call |
| travelling | remaining distance is zero | docked | `armed` is true only if the player is off the platform |
| docked | the rider steps off | armed again | prevents ping-pong: a rider who arrived must step off and on to ride back |

The platform publishes its displacement for the frame (`carry`) so riders move with it, and connector regions open only while docked. Visible state and collision change on the same event (`construction.md`, section 10).

**Many identical movers.** Escalator steps in the reference were one instanced mesh whose steps rode the unit's real path (flat run, transition arc, 30° incline) in the vertex shader, with the phase shared in one `Float32Array`. One phase, one path, one draw call, no popping where steps wrap.

---

## 5. Reactivity

The world noticing the player is one of the cheapest ways to make a place feel alive, and the easiest to overdo. The rules:

- **Reactions precede arrival.** A gate opens before you reach it. Work the trigger distance out: walking speed × (open time + a 0.5 s margin) + the player's radius. For a 0.35 s gate and a 1.4 m/s walker with a 0.35 m radius, 1.4 × 0.85 + 0.35 = 1.5 m.
- **Subtle and smooth.** The reference's sensing halo lifts nearby floors and walls by a barely perceptible 5% of a warm tint within 4 m of the player, followed with a 0.5 s smoothing constant, and is zero outside the area it belongs to. The point was "the building noticing you", not a spotlight. Escalators idled at 0.2 m/s and rose to 0.65 m/s when someone came within 8 m.
- **Smoothing is exponential and frame-rate independent:** `MathUtils.damp(x, y, lambda, dt)` (MathUtils.js:134), with `lambda = 1 / tau`. Use a fast attack (about 0.15 s) and a slow release (0.5–2 s), so a reaction appears quickly and fades gently.
- **Switch it off in fixed-camera presets** (the reference halo was disabled there) so screenshots are reproducible and the player's absence does not leave a stray glow.
- **A reaction is never the only carrier of information.** A viewer who does not notice it still understands the scene.

---

## 6. Three clocks, and reproducible frames

Give each class of motion the clock it needs, and never mix them inside one calculation.

| Clock | Drives | Why |
|---|---|---|
| **Real time** | anything the player interacts with or that must stay in sync with navigation: gates, platform movers, escalator step phase, look-around | it must keep working at a low time scale, or the gate freezes while the player is inside it |
| **Simulation time** | scheduled things and everything driven by them: vehicles, screen doors, light waves, arrival ripples | scaled by a `timescale` so a schedule can be slowed to inspect or sped up to test |
| **Film time** | cinematic shot motion: camera springs and blends, beat timing | simulation time stretched by any automatic slow motion, so beats and shots are speed-independent and frame-rate independent |

An incident from the reference project: gate animation froze at a low `?timescale` because it ran on simulation time. After that, every interactive visual ran on real time. The same project's local wall clock drove one thing only: a running clock on a map wall.

**Implementation notes (checked against r186):**
- Use `THREE.Timer`, not `Clock`. `Clock` is deprecated since r183 and warns on use (Clock.js:6, 61). `timer.update(timestamp)` once per frame; `getDelta()` and `getElapsed()` return the scaled values and can be read many times per frame; `setTimescale(s)` scales the delta (Timer.js:115, 156–170); `connect(document)` zeroes the delta while the tab is hidden and resets on return (Timer.js:43, 180), so a hidden tab does not produce one huge step.
- **Clamp `dt`** (the reference clamped at 0.05 s) so a stall does not teleport a mover.
- **Fixed-step physics** at a constant rate (120 Hz in the reference's physics film): time scaling changes how many steps run, never the step size; cap the sub-steps per frame; render interpolation between the last two states.
- Expose `?timescale=` (0.1 to inspect a mechanism, 10 to check a schedule) and a way to **freeze at a given time**, `?t=12.5`, that sets every clock and stops them.

**Deterministic frames.** A screenshot must be a pure function of the build, the time and a seed. Use a seeded PRNG for every random choice (a `mulberry32`-style generator or `MathUtils.seededRandom`), take the seed from the URL, and never call `Math.random()` in anything that is drawn. Sound can use it (nobody screenshots a footstep). Choose phases deliberately: the reference offset its 45 s ceiling cycle by 4 s so presets open on a wave crest instead of whatever the first frame happened to be.

---

## 7. Day, night and weather without changing the lights

**Why the light count must not change.** In three the number and kind of lights are part of each material's program key (`numDirLights` in `WebGLPrograms.js:341, 477`, and the program-change check in `WebGLRenderer.js:2424–2446`), so adding, removing or swapping lights recompiles shaders, and a recompile mid-view is a visible freeze (the reference measured one at 684 ms). Fog on or off is also in the key (`WebGLPrograms.js:315`). Colour, intensity and direction are uniforms and change freely.

So build one fixed light rig, and drive it. The reference kept exactly one shadow-casting directional light plus a hemisphere fill identical in every act, and at night the moon *took over the same directional light*.

**One scalar drives everything.** A transition position `s` in [0, 1] eases toward a target at 1 / `transitionSec` per second in real time. From `s` a pure function derives a single state object that every system reads (sky, light, fog, mist, exposure, glows, creatures, sunbeams). It has no three.js import, so a Node test can sweep it. The reference values:

| Quantity | Noon | Golden hour (held at s = 0.45) | Night |
|---|---|---|---|
| Light elevation | 70° | 38° | moon at 58° |
| Light colour (linear rgb) | (1.0, 0.97, 0.92) | (1.0, 0.61, 0.30) at peak | (0.62, 0.74, 1.0) |
| Light gain | 1 | up to 1.15 | 0.085 |
| Ambient gain | 1 | 1.25 | 0.14 |
| Exposure gain | 1 | 1 | 1.55 (eye adaptation) |

Transition time 14 s; clouds dim the sun by up to 42% by day only.

**Swap the light source where both gains are near zero** (at `s = 0.67` in the reference), then refit the static shadow map once: the swap is invisible because nothing is lit by either. Re-render a static shadow map only then, never per frame.

**What changes besides the light.** Sky and stars, fog and mist colour (mist follows the light level), fixture emissives (lamps come on), glows and fireflies (weighted by the night value, and hidden entirely under a threshold), creatures (butterflies hide at night), sunbeams (faint and cool under a moon), and the direction of every shadow. Each reads the shared state; none keeps its own.

**Weather follows the same rule: parameters, never objects.** Cloud cover dims the key and softens shadows. Rain is a particle layer, plus wetter materials (lower roughness, darker albedo), plus denser fog. Lightning is a short emissive flash on an existing light's intensity. Do not add a light to a running scene. (Rain and lightning are general guidance; the reference project built day, golden hour, night and clouds.)

---

## 8. Sound

Sound is half of a place feeling alive, and silence breaks immersion quickly when the medium supports audio. This skill is visual first, so only the essentials:

- **Start on the first user gesture.** Browsers block audio before that.
- **Procedural or samples.** Procedural Web Audio costs no load size, varies every hit, and takes craft. Samples are richer, but have licences and size. The reference was entirely procedural. The reference brief also banned music, speech and chimes: that was a style decision, not a rule.
- **Room tone:** low-passed brown noise with slow breathing plus a very quiet drone, under everything. It is the audio equivalent of haze.
- **Reverb per space:** a `ConvolverNode` with a generated impulse response per space. The reference used about 5.5 s with a darkening tail for the hall, and 2.2 s with crisp upper-mids and early reflections 14–110 ms for a stone-and-glass cavern. A change of space should be audible as you cross it.
- **Footsteps per surface,** synthesised: a band-passed noise click, a low thump and a heel knock. The surface sets the click's high-pass cutoff (about 500 Hz for dull platform stone, 1.2–1.4 kHz for terrazzo and polished marble, 2.6 kHz for glass), the level (×0.62 platform, ×0.82 metro floor, ×1 hall), and the reverb send. Randomise pitch by 0.9–1.12 and alternate left and right pan. Trigger on the visible foot plant.
- **Distance and voice caps:** a `PannerNode` with the inverse distance model (reference distance 4–8 m, rolloff about 1.1–1.25), a low-pass that deepens with distance, and a fixed pool of positional voices (the reference capped at 12, fading any beyond about 40 m). The nearest sources get voices. three's `PositionalAudio` has the same controls (`setRefDistance`, `setRolloffFactor`, `setDistanceModel`, `setMaxDistance`, PositionalAudio.js:109–191); the reference used raw Web Audio nodes.
- **Tie it to the picture:** the rumble arrives with the light wave, the splash with the visible impact. Underwater, low-pass at about 600 Hz. Scale pitched sounds with the time scale, and low-pass ambience instead of pitching it.
- **You cannot hear.** Verify with measurements, render the graph offline (`OfflineAudioContext`), and check true peak at or below −1 dBFS, loudness arc by beat, spectral centroid rising with impact strength, no clicks, and node cleanup. Let the user judge by ear.

---

## 9. Symptom, cause, fix

| You see | Usual cause | Fix |
|---|---|---|
| Floaty | Constant speed, instant starts and stops, no contact shadow, no sound | Trapezoid or smootherstep profile; contact shadow that moves with it; a settle at the end |
| Robotic | Periodic with one period; linear interpolation; identical timing | Unrelated periods; per-object phase; eased profiles; ±10–20% timing variation |
| Jittery | Frame-dependent increments; noise sampled per frame; unsmoothed input | `dt`-based motion; `damp` smoothing; interpolate physics |
| Popping | Visibility toggled in view; LOD switch; light swap while lit; shader compile on first sight | Fade across a threshold, hysteresis; swap when contributions are zero; precompile at boot (`renderer.compileAsync`, WebGLRenderer.js:1515) |
| Everything moves at once | Same period and start for every system | Stagger; 2–4 independent systems in view; one attention-grabber |
| Nothing has weight | No ease, no secondary motion, no sound, no shadow | Section 4: profile, precursor, settle, contact shadow, low sound |
| Visible loop | Equal periods; short cycle | Unrelated periods, long cycles, per-object phase |
| Foliage sways in step | Same phase for every instance | World-position phase, travelling gust, per-instance seed |
| Shadow of a swaying tree does not move | Depth pass uses a different material | `customDepthMaterial` with the same displacement, or accept it for small sway |
| Dust glows in shadow, fireflies by day, beams with the sun off | Effects not tied to the light or to the state | Multiply by the light mask and the state value; hide below a threshold |
| Water looks like a sliding texture | Speed unrelated to slope; tiling noise | Age-based scroll, acceleration in a fall, aeration, foam at impact |
| Mechanism freezes at low timescale or hitches | Interactive visuals on simulation time | Real time for interactive visuals; clamp `dt` |
| A mover bounces its rider back | No re-arm rule | `armed` flag: the rider steps off before it departs again |
| Flicker or freeze when day changes to night | Light count changed; shadow map refit while lit | Fixed rig; swap sources at zero gain; refit once |
| Screenshot differs each run | Unseeded random; wall clock in a visual | Seeded PRNG from the URL; freeze time with `?t=` |
| The reaction feels creepy or obvious | Too strong, too fast to release | At most about 5%; fast attack, slow release |
| Place feels dead but the brief wanted calm | Sterile, not calm | Section 1 table: light, air, small variation, one slow caused thing |
