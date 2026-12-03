# Domains: what "world-class" means in each

The bar in `SKILL.md` section 2 is the same everywhere. What changes is which parts of it cost the most, what you build first, and how you prove the result. Find your domain, read its section, and also read the ones next to it if your project crosses over (a game with a cinematic intro, a website with a walkable room).

The walkable and cinematic sections come from two real reference projects: a walkable underground metro station built in three.js, and a cinematic physics showpiece (a glass marble through a foundry), both on three.js 0.186–0.187. The games and website sections rest on general practice plus API checks against the installed three.js; the reference projects did not build those. Their numbers are starting points to tune, and each says so.

| If the project is | Lead with | Also read |
|---|---|---|
| A station, building or town you walk through | Walkable worlds | Cinematic, for the signature moments |
| A product film, macro piece or physics toy | Cinematic showpieces | Website, if it ships as a page |
| Anything with a score, a fail state or a player verb | Games | Walkable, if it has a hub or levels you walk |
| A landing page, product viewer or scroll story | Website 3D | Cinematic, for the hero asset and the beat sheet |

Contents: 1 Walkable worlds · 2 Cinematic showpieces · 3 Games · 4 Website 3D

---

## 1. Walkable worlds (stations, buildings, towns)

### What quality means here

The visitor believes they are standing in a place. Scale reads at once, they can walk where the picture says they can and nowhere else, and the walk is a sequence of things happening to them, not a tour of textured rooms. The reference station was meant to produce, in order: curiosity, vertigo, a sense of travelling through time, one "wow" (riding down out of a dark round opening into a noon sky), then calm awe. Its rule: if a view does not produce its feeling, it is not done, however correct the geometry.

### Priorities, in order

1. **Navigation is the truth.** Where the player can walk is defined in code, once, and the visuals are built from the same numbers. Balustrades sit exactly at walkable edges; gates open exactly when the way is walkable.
2. **The journey.** Design the sequence of moments before the rooms: where the visitor is compressed, where they are released, what is hidden until a corner or a descent reveals it.
3. **Signature views as presets.** The 3 to 8 views that sell the place, each a composition with a focal point, each reachable by URL (`?cam=name`) and each a review target. The reference had 17, and wrote down for each what it must read as. A preset that shows the underside of a slab is a failed preset.
4. **Human scale.** Eye height 1.6–1.7 m. The reference checked handrails at 1.0 m, balustrades at 1.1 m, steps 1.0 m wide, doors and screen doors at their real heights, and rejected anything that broke the spell by being chunky or oversized: real luxury is slender (0.18 m blades, 10 mm glass, 12 mm gaps).
5. **Performance on the target laptop, hall included.** The floor was 45 fps everywhere, 50 in the new areas, on a fanless M2 MacBook Air with auto quality (that device, that scene; choose yours).
6. **Sound.** A space has an acoustic character, and emptiness can be chosen.

### Signature practices

- **One layout module.** Every coordinate and cross-module dimension lives in one dependency-free file (no three.js import) so Node tests can load it. Add invariants as you add geometry: clearances, chains of connected levels. Micro-detail values (a groove pitch, an inset) can stay as named constants in the builder file.
- **Arithmetic before geometry.** Before building anything that meets something else (a hall under a floor, a panel over a diagonal room, a cabin stopping flush at a floor edge), compute the corner coordinates and check them against the outline. In the reference, a hall was specified with its ceiling above the floor it was meant to sit under, because nobody checked the numbers.
- **Navigation as a union of regions with levels.** Each region has a shape, a ground height or ramp, optional holes, and optionally a condition (a door open only while docked) or a carry velocity (a mover). Decide what wins when two regions tie in height. Test the order, because it is where the bugs live:
  - a level region lying under the low end of an escalator or ramp wins the tie and traps the player at the lower level. The reference was bitten three times. Cut a hole in the level region under every escalator foot;
  - obstacles that do not name their level apply to every level, so hall furniture collided 46 m below in the station;
  - a mover that carries a rider and then immediately re-arms bounces them back. Disarm it after arrival until the rider steps off.
- **A collision option that needs no hand-authoring.** `Octree` and `Capsule` (`examples/jsm/math/`) give capsule-versus-mesh collision from loaded geometry, and `PointerLockControls` (`examples/jsm/controls/`) gives mouse-look. Hand-authored regions (the reference approach) are exact and deterministic when the world is built in code. Whichever you use, the capsule radius must exceed the camera's near-plane distance with margin, or the camera enters walls.
- **Real time versus simulation time.** Anything the player touches or that must stay in sync with navigation (gate leaves, movers, escalator step phase) runs on real time. Timetables and train-driven effects run on simulation time, which a `?timescale` debug flag can scale. The reference's gates froze at low timescale until this split was made.
- **Zones and streaming.** Group by zone and toggle renderables, never lights: hiding a light changes the light count and recompiles every shader. Switch with hysteresis (the reference used ±1 m at the switch height) and hide the swap, for example by fading the affected lights to zero across the band. Objects visible from two zones are a special class and need explicit treatment. `THREE.LOD.addLevel(object, distance, hysteresis)` exists for distance levels; `hysteresis` is a fraction of the distance (`LOD.js:116, 202`).
- **Draw calls.** Merge per material per zone and instance repeated parts (balusters, steps, door leaves). The reference's budget for its worst deep view was at most 220 draw calls and 2.0 M visible triangles on the M2 Air; treat it as an order of magnitude, not a target.
- **Precompile before the first view** with every group and variant visible; a first-sight compile froze the reference for 684 ms. Put it in the route test (below).
- **Sound of spaces.** Decide each space's character: reverb length, ambient bed, footstep surface. Fade the reverb across a transition and the change of place registers without any visual. `AudioListener` and `PositionalAudio` exist in core. Browsers block audio until a user gesture, so start the audio context on the first click. The reference station used synthesised Web Audio and chose silence on purpose, which made the empty halls read as a design decision.
- **Emptiness is allowed, sterility is not.** Few deliberate objects, but joints, reveals, light slots and wear where real places have them (`construction.md`, `life.md`).
- **Wayfinding without arrows.** Put the destination in view before it is reachable (a light, a lit opening, a large shape at the end of a sightline). Use a gradient of light and openness to pull the visitor toward the next place. Give each zone one landmark that is visible from the ways in. Signs are real objects at real heights with a reason to exist where they are. If two corridors look the same, one of them is wrong.
- **Reveals and thresholds.** A reveal needs compression first: a low or narrow passage, a bend, a stair, a descent. Then open the volume at once. Doorways, stair tops and the ends of escalators are where the camera is already turning its attention, so put the best composition just beyond them. The reference used the descent itself as a camera move: a ride through a void, with light rings ticking past, ended by emerging under a sky.
- **First view.** The spawn point is the first signature view. Compose it, light it and name it as carefully as any preset. A visitor who starts facing a wall or a corridor of repeating bays has been shown the weakest frame of the piece.
- **Movement feel (typical values; tune by walking).** A walking pace of about 1.4 m/s, a vertical field of view of about 45–60° at eye height (wider only where the space is too small to step back; `composition.md` §2), acceleration smoothed over a fraction of a second, and sliding along walls rather than stopping dead at them. Skip camera roll. Head bob is optional, and if present it should be slight; many people find it unpleasant. Stairs and escalators carry the camera at the speed of the mover, which is a chance to stage the view.

### Build order for this domain

1. The layout module and a greybox of the whole route at real scale, with navigation and the route test running before any art.
2. The signature-view presets and the first view, composed on the greybox.
3. Light, then materials under that light, then detail where the eye goes (`light.md`, `materials.md`, `construction.md`).
4. Movers, doors and gates, each with its both-directions test.
5. Sound and life. 6. Precompile, then performance passes on the target device.

### Common failures

- A fare line you could walk around: gates looked finished, but the walkable region around them was continuous.
- Trapped at the foot of an escalator; walking through hall props at another level; a mover that ping-pongs.
- Collision and picture disagree by a few centimetres, so the player floats above steps or clips through rails.
- Walls read as bathroom tile: joints at constant contrast at every distance (`materials.md`).
- Coplanar faces flicker at floor and sky planes; use offsets of at least 0.1 m at architectural scale.
- Pop-in and light changes at zone switches; a hitch at the first sight of a room.
- An fps number that only holds because auto quality dropped the pixel ratio below 1.0. Report fps with pixel ratio, calls and triangles, or it proves nothing.
- A harness screenshot's fps read 10–20 under load while the headed measurement was 45–60: do not use the shot script as a benchmark.

### Checks

- **Walk every route both ways.** Script it: waypoints for each route, forward and reversed.
- **Ride every mover in both directions**, up unit and down unit of each escalator, each lift, each ramp.
- **Edges hold.** Fuzz random positions and headings against each region boundary; nobody ends up outside the walkable set.
- **No frame over a threshold on the whole route** (the reference: 50 ms). Do not loosen the threshold when it fails; separate "the test's waypoint was wrong" from "the product has a bug", and never fix a product bug by editing the test.
- Shoot every preset; run the seeing protocol on each. Stand in every doorway and at the top of every stair and look for pop-in.
- Measure performance headed on the real device with nothing else loading the GPU, for all presets, at both a small and a large window.

---

## 2. Cinematic showpieces (product films, macro, physics toys)

### What quality means here

Each frame could be a still from a high-end product film: physically plausible materials, a restrained palette, motivated light, deep blacks that still hold detail, depth of field that matches the scale of the subject. The piece is also a timeline: beats land when they should, every time. The reference's anti-goals were flat or plasticky materials, visible low-resolution or tiling textures, banding, aliasing shimmer, default-looking lighting, floaty or jittery motion, stutter, and a stuck subject.

### Priorities, in order

1. **A beat sheet with target times** before any code: each beat a sentence and a duration, with a tolerance (the reference: ±15%). Pace it: a new idea every 20–30 s, no segment over 40 s, alternate tension and release, one hero shot and one signature sound per act.
2. **A shot list.** Per beat: lens, focus target, aperture or blur strength, rig (follow, orbit, fixed, dolly), damping. The camera is a spring-damped rig, never rigidly parented, never clipping geometry, and never loses the subject for more than half a second.
3. **The hero asset gets three times the effort**, and goes through more rounds than anything else. The reference glass marble took repeated director rounds.
4. **Determinism.** The same seed gives the same film. Everything else in this section depends on it.
5. **Light and post per shot.** Nothing stays on at a constant default; every effect has a per-shot strength.

### Templates to start from

A beat sheet row says what happens, how long it takes, and how you will know it did. Keep it in the repo and update it when a time changes.

| Beat | Target (s) | What the viewer sees | Camera | Hero state | Sound | Acceptance test |
|---|---|---|---|---|---|---|
| B1.2 | 10 ±15% | The subject slides along wet stone, its glow sliding with it | Follow, macro, shallow focus | Orange, cooling | Rolling on stone | Beat time in range for 30 seeds; frame review at start, middle, end |

A shot list entry, one per beat or sub-beat:

| Shot | Lens / FOV | Focus | Blur strength | Rig and damping | Light and post | Reads as |
|---|---|---|---|---|---|---|
| B2.2 reveal | Long, narrow field of view | Subject, auto-focus | Strong, small focus range | Fixed or slow orbit, heavy damping | Cool key, shaft of light, bloom only on hot highlights | Clear glass seen for the first time |

Fill every cell before building the beat. A cell you cannot fill is a decision you have not made.

### Signature practices

- **Scale is a cue you build.** The reference marble was a 5 cm object filmed in macro in a world where 1 unit is 10 cm (gravity scaled to 98.1 units/s² so the motion is identical to real, and the physics solver stays in a well-conditioned range). Macro reads from three things: a thin plane of focus, detail at millimetre scale (hairline scratches, bubbles, dust, a meniscus), and heavy, slightly slow motion. Keep textures and particles in true scale.
- **Deterministic playback.** Seed a PRNG; derive the subject's look and any small physical variation from the seed. Run physics at a fixed step (the reference: 120 Hz), multiply the step's `dt` by a time scale with a cap on sub-steps per frame (4), interpolate between the last two states when rendering, and let nothing in the simulation read the wall clock.
- **Film time versus real time.** Measure beat times in film time (simulation time including automatic slow motion), so they do not depend on frame rate. The reference eased to 0.15× over 250 ms on a held key and back over 400 ms, and applied an automatic 0.35× for 1.2 s of real time at one jump's apex. Two consequences: effects driven by simulation time must still look good at 0.15× (particles on sim time, one draw call each), and sound has to follow: pitched content slows with the clock, ambience low-passes instead. `THREE.Timer` has `setTimescale`, returns the same `getDelta()` however often you call it within one `update()`, and `connect(document)` avoids huge deltas after a hidden tab (`core/Timer.js`).
- **Cameras.** `PerspectiveCamera.setFocalLength` and `filmGauge` exist if you think in lens terms (`getEffectiveFOV` reports the result). Long lenses compress and isolate; wide lenses on a close subject distort. Depth of field in the postprocessing library is `DepthOfFieldEffect`: `focusDistance` and `focusRange` in world units, `bokehScale`, a `target` vector for auto-focus, and a half-resolution default; there is no f-stop, so "aperture" means the combination of `focusRange` and `bokehScale`. Set them per shot. three's own `BokehPass` has `focus`, `aperture` and `maxblur`.
- **The hero asset.** For the glass marble: a physically correct ball lens (the background inverted and magnified at the centre, crushed towards the rim, a dark band inside the bright edge), reflections taken from the real environment and sharp, an interior evaluated in object space so it turns with the object, and surface imperfections visible only in macro. Transmission renders the scene a second time, so the reference swapped to a non-transmissive material while the object was opaque and molten, with an identical look at the swap, and ran the transmission buffer at half resolution.
- **Camera motion.** Ease in and out of every move; a constant-speed linear dolly looks mechanical. Lead the subject (look slightly ahead of where it is going) and give it room in the frame in the direction of travel. Spring-damped rigs follow a fast subject without copying its jitter. Allow the viewer to look around only on top of the directed shot, within limits, and let it spring back (the reference allowed ±35° yaw and ±20° pitch, returning over about 1.2 s). Handheld wobble is a style choice: add it deliberately or not at all.
- **Slow motion as direction.** Ramp into and out of slow motion rather than switching. Pick moments where the slowdown shows something: an impact, an apex, a reveal. In slow motion every flaw lasts longer, so the hero's surface detail, motion blur and particle behaviour get checked at the slowed speed.
- **Light for a macro hero.** One motivated key, one rim to separate the subject from the background, and an environment fill kept barely above black when the mood is dark. When the subject is the light source (the reference's molten glass), its colour and intensity follow its temperature and it must bloom without clipping to flat white.
- **A "that's CG" list per frame.** The director's review notes are the model: "steam reads as a cotton-wool ring of sprites with a dark fringe; must billow, roll and thin as a lit volume", "caustics are a uniform high-contrast wallpaper; must be thin bright filaments on a mostly darker floor", "blurred squares and diamonds floating inside the glass are doubled reflections of rectangular lab lights", "the crucible reads as a coffee mug on a wire hanger". Observation, then the required result.
- **Acceptance by frame review.** Capture every beat plus the hero shots on every build, look at each, and write the review. Add three kinds of frames: several seeds side by side, a short run of consecutive frames through any fast event, and the slow-motion apex.
- **Performance for a film.** The reference's budget on the M2 Air was 60 fps with p95 frame time at or under 16.6 ms and no hitch over 33 ms across scene changes, measured after 5 minutes (thermal steady state). Resolution is capped (device pixel ratio 1.5) and stepped between 1.5 and 1.0 on a 1 s rolling average, never more than once per 2 s. When over budget, cut in this order: transmission buffer resolution, particle counts, shadow map size, DoF and bloom sample counts, textures on non-hero surfaces. Do not cut anything that changes the hero frames without telling the user.

### Build order for this domain

1. The beat sheet and shot list, then a greybox of the whole timeline running deterministically with the acceptance tests green.
2. The hero asset in a neutral test setting, reviewed at 100% crops until it passes.
3. The environment and light, with exposure set against the real hero.
4. Per-shot camera and post. 5. Effects and sound, tuned against the final light. 6. The thermal-soak performance run.

### Common failures

- A hero that is a flat disc or a plastic bead: hot objects need limb darkening and internal mottling; glass needs refraction.
- Materials built in a grey test room that fall apart under the final light; effects tuned against grey boxes that clip or vanish in the final lighting. Re-tune exposure-relative constants after the environment is final.
- Props with no provenance: a thin cup, a pole holding a mould. Real fabrication has thickness, joints and wear.
- Effects that bury the subject. The subject must stay readable at the peak of every effect.
- Timing that drifts with frame rate, or only works on one machine.
- A wide shot in which the set barely reads: it needs silhouettes, haze-separated depth layers, a sense of scale.
- Banding and moiré on fine interior structure (`shaders.md` sections 4 and 5).

### Checks

- A headless run of the whole piece across many seeds (the reference: 30): every run completes, with zero rescues, and every beat lands inside its tolerance.
- Determinism: the same seed twice agrees at every checkpoint within a small tolerance (the reference: 0.01 units).
- Memory: loop the piece ten times; heap and GPU texture and program counts are flat after the second loop. Share materials and shaders across loops, so a new loop never recompiles.
- A frame at every beat, reviewed with the seeing protocol. The three frames that decide the piece get 100% crops.
- Frame-time p95 and worst hitch on the real device after the thermal soak, not average fps.

---

## 3. Games

This section is general practice checked against the installed APIs. The reference projects were a world and a film, so numbers below are starting points to tune by feel, not measured facts.

### What quality means here

Within one second the player knows what they can do, what is dangerous, and what just happened. The game responds the instant they act, the frame time is steady, and the art looks like one hand made it. A stylised game can be as rigorous as a realistic one; "toon" does not excuse unreadable shapes or inconsistent light.

### Priorities, in order

1. **Readability over realism.** Silhouettes first, then value contrast, then hue. Interactive things, hazards and goals separate from the background by value before colour. Test with a grayscale and a squinted view, and at a quarter of the size. Ration saturated colour to what the player must notice.
2. **Frame pacing and input latency.** A hitch or late input is felt more than any visual flaw. Judge frame-time p95 and the worst frames, not average fps.
3. **Feedback.** Every action gets a response in visuals, sound and camera, scaled to its importance.
4. **One art direction.** Shape language, palette, texel density and light direction are decided once and enforced.
5. **Physics that feels right**, then **UI that does not fight the world.**

### Signature practices

- **A fixed-step simulation with interpolated rendering.** The reference showpiece's engine ran physics at 120 Hz with a sub-step cap and interpolation; the same structure suits games, and gives repeatable physics and input handling independent of frame rate. Clamp the frame `dt` so a stall does not become a leap. Drive the loop with `renderer.setAnimationLoop`, and `THREE.Timer` with `connect(document)` to avoid a giant `dt` after a tab returns.
- **No allocation in hot paths.** Reuse vectors, matrices and colours; plain loops, no `map` or spread per frame. Garbage-collection hitches are a frame-pacing bug. Compile all shaders and upload textures during the loading screen (`shaders.md` section 10).
- **Many things on screen.** `InstancedMesh` for repeated objects; `BatchedMesh` (r186/r187, `objects/BatchedMesh.js`) for many different geometries sharing a material; merged geometry for static scenery. Characters: clone skinned models with `SkeletonUtils.clone` (each instance needs its own skeleton), and drive animation with `AnimationMixer` (it has a `timeScale`, which also gives you hit-pause and slow motion for one character).
- **Feedback with restraint ("juice").** Typical starting points: a hit pause of a few frames (about 30–80 ms) on heavy impacts only; camera shake as a decaying burst sized to the event; particles spawned from the contact point and scaled by impulse (the reference scaled sparks by impulse and produced none once the object was cold); sound with per-hit variation and a minimum retrigger interval (the reference used 25 ms). The restraint is the craft: if everything pops, nothing does. Give effects a priority so the most important event of the second wins, and make the frame after a big event as clear as the frame before.
- **Stylised shading that still obeys light.**
  - `MeshToonMaterial` uses a `gradientMap` that must be non-colour data with `NearestFilter` for both filters (`MeshToonMaterial.js` doc). Its steps still come from a key light, so the lit and shadow side stay consistent across the level.
  - Outlines: three's example `OutlineEffect` (`examples/jsm/effects/`) draws an inverted hull by offsetting vertices along their normals; the postprocessing library's `OutlineEffect` outlines a selection (use `BlendFunction.ALPHA` for dark outlines, per its docs). Keep line thickness consistent in screen terms.
  - Painted or flat textures still need a value structure: a light direction implied in the paint, shadows that agree with the real light. Mixing PBR objects with flat-shaded ones is a choice to make once, not by accident.
  - Keep the art direction in a small shared material library and one environment, so a new asset cannot look foreign.
- **Physics feel.** Mass shows in acceleration and in how the camera reacts. Keep a table of friction and restitution per material pair in one place. Trimesh colliders built from the same generator as the visual mesh avoid a collider that differs from what is drawn. The reference's marble physics (Rapier 0.21.0 via `@dimforge/rapier3d-compat`; the following is the project's own record, not independently checked here) needed V-bottomed grooves with few wide facets plus the trimesh flags `FIX_INTERNAL_EDGES | ORIENTED` to stop braking and chatter, and used predictive soft CCD instead of hard CCD at about 13 units/s. Do not "tidy" such settings without re-running the physics tests. Typical genre conveniences, which the reference did not need: a few frames of input buffering and "coyote time" on jumps.
- **Input.** Read input once at the start of each simulation step, and use the same path for keyboard, gamepad and touch. For mouse-look use pointer lock (`PointerLockControls` in `examples/jsm/controls/`); always provide a way out and a pause. Touch controls need large targets and must not cover the action. Rebindable keys are cheap if the input layer is one module.
- **Camera.** A spring-damped follow camera with a little look-ahead, collision so it does not enter walls, and no motion that fights the player's input. Camera response to events (a small push on a hit, a pull-back at speed) is feedback too, so budget it with the rest.
- **The first thirty seconds.** Teach by level design, not text: a safe space to try the main verb, then a first small test of it. If a tutorial is needed, show the action, not a paragraph.
- **Starting points to tune** (general practice, not measured in the reference projects):

| Item | Starting value | Condition |
|---|---|---|
| Frame budget | 16.6 ms at 60 Hz, 8.3 ms at 120 Hz | Whole frame, CPU and GPU, worst frames matter most |
| Input to visible response | Within 2–3 frames | At the display's refresh rate |
| Hit pause | About 30–80 ms | Heavy hits only |
| Camera shake | Decays within about 0.3–0.6 s | Amplitude scaled to event size |
| Particle and sound variation | Randomised per event | Retrigger floor of about 25 ms for sounds |

- **Never leave the player stuck.** The reference had checkpoints at each beat and a rescue that fades the subject back to the last checkpoint with its recorded velocity if it falls below a speed for 2 s, leaves the bounds, or a beat overruns 2.5×, and the acceptance bar was that the rescue never fires. A soft-lock is a worse bug than a visual glitch.
- **UI that does not fight the world.** Prefer a minimal HUD, and diegetic information where it fits. Keep the interactive area clear. Text needs contrast over both the brightest and darkest parts of the scene it can overlap; a thin scrim is cheaper than rebalancing the scene. HTML overlays scale cleanly with device pixel ratio; mind pointer lock and keyboard focus.

### Build order for this domain

1. The core verb in a grey room: input, camera, physics, fixed step, a frame-time readout.
2. The readability pass in grayscale: silhouettes and value hierarchy, before colour and detail.
3. Feedback for the core verb. 4. Art direction fixed in a style sheet and a shared material library, then content.
5. Soft-lock and reliability tests. 6. Performance and latency on the slowest supported device.

### Common failures

- The player cannot tell the pickup from the scenery, or the hazard from the floor.
- Beautiful in screenshots, with a hitch every few seconds from allocation, shader compiles or texture uploads.
- Feedback inflation: screen shake and flashes on every event, so the important one is lost.
- Inconsistent assets from three different sources, with different texel density, roughness and light handling.
- Physics tuned at one frame rate; behaviour changes on a faster or slower display.
- A HUD that covers the action, or text unreadable against bright sky.

### Checks

- Play it for ten minutes without a debugger attached and note every moment you were confused, surprised by a hit, or felt a hitch.
- A frame-time graph over a long session on the target device: p95, worst frames, and drift after several minutes of heat.
- Latency: a button press to a visible response in under a few frames at the target display rate (measure it with a high-speed video of the screen, or at least by counting frames in a recording).
- Squint, grayscale and thumbnail checks on key frames; a colour-blindness simulation (browser developer tools include one; not verified here) on anything where colour carries meaning.
- A cold start on the slowest supported device. A reliability run that plays the game automatically for a long time with random inputs; none should stall.

---

## 4. Website 3D (hero sections, product viewers, scroll stories)

This section is general practice checked against the installed APIs; the reference projects are not websites. Budgets are starting points to set per project. React Three Fiber and drei are not installed in the reference projects, so every R3F or drei detail below is marked check installed version.

### What quality means here

The page is judged as a page: it loads quickly, text appears at once, nothing jumps, it works on a phone and with a screen reader, and the 3D makes the message stronger. If you removed the canvas, the page should still say what it means. A beautiful scene that delays the headline, drains a battery or traps scrolling is a bad website.

### Priorities, in order

1. **The 3D serves the page.** One idea per scene, in the brand's palette and tone, composed around the real layout: where the text sits, where the eye goes next.
2. **First paint and load budget.** A static poster appears immediately; the 3D arrives after, and only if the device can carry it.
3. **Mobile GPUs and batteries.** Assume a mid-range phone with a high pixel density and a thermal limit.
4. **Behaves like a web page**: native scrolling, no layout shift, reduced-motion respected, paused when not visible, accessible.

### Signature practices

- **Poster first, 3D second.** Render the poster from the same scene with the shot script, ship it as a normal image in the HTML, size the canvas container in CSS (`aspect-ratio` or fixed height) so mounting the canvas shifts nothing, and fade the canvas in over the poster when the first frame is ready. If WebGL is unavailable, fails or is too slow, the poster stays.
- **Load budget.** Starting point: well under 1–2 MB of compressed 3D payload before the first interaction on a mid-range phone on a mobile connection, and the rest deferred. Load the three.js code and scene with a dynamic `import()` when the section nears the viewport (`IntersectionObserver`), not in the main bundle. Compress geometry (meshopt or Draco) and textures (KTX2) and limit texture sizes (see `assets.md`). Prefer small environment maps (1k–2k) over 4k HDRIs.
- **Mobile and weak GPUs.** Pixel count rises with the square of the pixel ratio. A 390×844 CSS-pixel phone at pixel ratio 3 renders about 2.96 million pixels, at 1.5 about 0.74 million. Cap it (`renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))` is the common ceiling; use a lower cap on phones and let a governor step it down on a rolling average frame time, as the reference showpiece did). Drop expensive effects on small devices: ambient occlusion, depth of field, transmission, large shadow maps, high bloom resolution. `powerPreference: 'high-performance'` is a `WebGLRenderer` option, and so is `failIfMajorPerformanceCaveat`, which makes context creation fail on software rendering, a cue to show the poster. Measure after several minutes: fanless devices throttle.
- **Context loss.** Mobile browsers can drop the WebGL context. Listen for `webglcontextlost` and `webglcontextrestored` on the canvas (three adds its own listener, `WebGLRenderer.js:403`) and fall back to the poster rather than showing a black box.
- **Scroll-driven cameras.** Keep native scrolling. Make the canvas `position: sticky` (or fixed) and compute progress from scroll position in the section, read inside the animation frame callback, not in the scroll handler. Move the camera along a spline by that progress and smooth it (`THREE.MathUtils.damp`), so the camera eases instead of snapping to the wheel. If the scene is static between scroll updates, render on demand rather than every frame. Test with trackpad inertia, a mouse wheel, touch, and the keyboard.
- **`prefers-reduced-motion`.** Read `matchMedia('(prefers-reduced-motion: reduce)')` (a standard browser API) and respond to its changes. When it is set: no automatic camera moves, no continuous parallax or drifting loops, no scroll-jacking; show a still frame or step between states on user action. Movement the user triggers directly can stay, gentler. For anything that moves on its own for more than a few seconds, give a pause control (WCAG 2.2.2 covers this; check the current wording).
- **Pause when not seen.** Stop rendering when the canvas leaves the viewport (`IntersectionObserver`) with `renderer.setAnimationLoop(null)`, which cancels the frame request (`WebGLAnimation.js`); restart by setting the loop again. Stop on `visibilitychange` when the tab is hidden; `THREE.Timer.connect(document)` already prevents a huge `dt` on return. Mute or suspend audio. When the component unmounts, dispose geometries, materials and textures, call `renderer.dispose()`, and `renderer.forceContextLoss()` if the context will not be reused: browsers cap the number of live WebGL contexts per page (commonly around 16; check), so many small canvases will lose old ones. Prefer one canvas for many views.
- **Accessibility.** Real text, buttons and links live in the DOM, not drawn in the canvas, so keyboard, screen readers and search engines see them. Give the canvas `role="img"` and an `aria-label`, or `aria-hidden="true"` if purely decorative. Do not trap keyboard focus or scroll inside the canvas. Every 3D interaction needs a keyboard alternative. Text over the scene needs contrast at every camera position, so check the whole scroll range, and put a scrim behind it if needed. Nothing may flash more than three times in a second (the WCAG flash threshold; check the current criterion).
- **React Three Fiber and drei.** If the project uses them, read their installed versions and docs first, because their APIs follow React's and three's versions. Commonly used, all check installed version: `<Canvas dpr={[1, 2]}>` and its frame-loop mode `"demand"`, `useGLTF` (with Draco and meshopt support), `Preload`, `Environment`, `ScrollControls`, `PerformanceMonitor`, `AdaptiveDpr`, `View` (several views on one canvas). They wrap the same three.js, so the budgets, the disposal rules and the checks below still apply, and R3F does not remove the need to read the source of the version you installed.
- **3D, video or image sequence?** If the viewer cannot change anything (no rotation, no configuration, no camera that responds to them), a pre-rendered video or image sequence is cheaper, loads faster, and always looks the way you rendered it. 3D earns its cost when the viewer can turn, configure or enter something, or when the camera must respond to scroll or pointer. State the reason before building it.
- **Pointer response.** A slight camera or object tilt that follows the pointer, smoothed with damping, adds life at little cost. Do not require a pointer: on touch, use device-independent alternatives (a slow idle motion, drag to rotate with `touch-action` set so vertical scrolling still works). Keep the response small.
- **A scroll story is a beat sheet.** Write the sections as beats with what the camera shows in each, the way a cinematic piece does (section 2), and make the text and the 3D change together. Each scroll step should add one idea.
- **Structure.** Headings, copy and calls to action are in the HTML in reading order, whatever the canvas shows. Search engines and assistive technology read the DOM, not the canvas.

### Build order for this domain

1. The page without the 3D: copy, layout, poster image slot, load and layout-shift budgets.
2. The scene on a desktop with the final camera framing against the real layout.
3. Compression, lazy loading, the poster and the fallbacks. 4. Mobile quality tiers and the pause rules.
5. Scroll behaviour, reduced motion and accessibility. 6. Real-device runs.

### Common failures

- A hero model of 10–20 MB, or a 4k HDRI and uncompressed PNG textures.
- A blank space, then the canvas popping in and pushing the layout down.
- Scroll jank from reading layout in scroll handlers, or from hijacking the wheel.
- The animation loop running in a hidden tab or off-screen, draining the battery.
- Pixel ratio 3 on a phone with the desktop effect stack.
- Text unreadable at one point of the scroll; a canvas that swallows touch scrolling on mobile.
- It looked great on the developer's desktop and never tested on a phone.

### Checks

- Lighthouse and the browser's performance panel with CPU and network throttling for a mobile profile: Largest Contentful Paint, layout shift, blocking time.
- The network panel: bytes of 3D loaded before first interaction, and nothing heavy before the poster.
- A real mid-range Android phone and a recent iPhone, on cellular, for several minutes: frame time, heat, battery.
- Emulate reduced motion in the developer tools and walk the page. Disable JavaScript: the poster and the text should remain.
- Hide the tab and scroll the canvas off-screen: GPU and CPU use should fall to near zero (check the browser's task manager).
- Resize, rotate the phone, tab through the page with the keyboard, and run a screen reader over it once.
