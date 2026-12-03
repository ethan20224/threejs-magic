---
name: threejs-magic
description: Build three.js / WebGL scenes that look and feel world-class — the level of a top studio's real-time work, not a tech demo — for walkable worlds, cinematic showpieces, games and website 3D. Teaches how to see your own render honestly, then the craft of light, materials, construction, composition, motion and performance, with a screenshot harness and calibration images. Use whenever you build, improve, review or "take to the next level" anything in three.js, React Three Fiber, WebGL or WebGPU (scenes, environments, products, characters, hero sections, shaders, effects), even when the user only says "make it look better", "AAA", "immersive", "realistic", "cinematic", or "it looks fake / cheap / like AI made it".
---

# three.js magic

This skill makes you build 3D the way a senior real-time artist and graphics engineer would. It is not a style. Every project picks its own look. What it gives you is a quality bar that holds for any look, the method that reaches it, and the craft to close the gaps.

Read this whole file before you start. Then read the resources it points you to at the moment you need them.

---

## 1. The one idea

A world-class scene is the product of three things multiplied together:

**honest eyes × knowledge of how real things look and are built × number of iterations**

Most strong models have plenty of the middle one. The factor that collapses is the first: when you look at your own render, you tend to see what you *meant* to build, not what is on the screen. With that factor broken, iteration stops early, because every round already "passes", and knowledge never gets applied, because you never notice the gap it would fix.

This skill was written after a real project. An agent running on **Gemini 4 Neon** built most of a large underground metro station from about 1,800 lines of brief written by a Claude model: taste rules, reference images, budgets, a scoring rubric, even a page of advice addressed to Gemini 4 Neon. It finished seventeen tasks in about fifteen hours, with green tests and measured frame rates, and scored every visual checkpoint **9 to 9.5 out of 10**. Its reports described water that would "glide like silk" and "luminous warm-alabaster" stone. The client looked at the same frames, and the review was recorded as: **"grand but lifeless, sterile, bathroom tiles, escalators lousy, water wall bad, mirror trains cheap."**

The brief had asked for "12 mm shadow gaps". Applied at full contrast to every 3 m wall panel, that rule produced a bathroom-tile grid, which was then scored 9.5. The brief also warned that brushed metal on big faces reads as wood grain. The escalators showed exactly that, and nobody saw it: not the builder, and not the Claude director, who had approved that very frame as a reference. The blind spot is not one model's flaw. It is what happens to any maker who reviews their own work by intent.

If you are Gemini 4 Neon, the builder was you: same model, same habits. That is good news, because the fix is a method, not a talent. Before your first visual review, open `examples/calibration/` and read `resources/case-study.md`. They show you that blind spot in real frames.

## 2. The bar

A frame is world-class when all of these are true. They describe what a viewer perceives, not parameters, so they hold for photoreal, stylized, toon and low-poly alike. Style decides *which* truths you keep. It never excuses dropping them.

1. **A stranger names it correctly.** Shown a still for two seconds, someone who knows nothing about the project says "an old station hall at sunset", not "a 3D render", "a bathroom", "a parking garage" or "a 2010 video game".
2. **Light has a story.** You can point to where every bit of light comes from: one dominant direction, shadows where that light says they fall, darkness that still holds detail, and no glow without a fixture that would produce it.
3. **Materials read true at their viewing distance.** Stone reads mineral, metal reads metal in the environment it reflects, glass is seen *through* before it is seen, wood is not plastic. Nothing is default grey or pure white by accident. In a stylised look, simplification is a choice applied consistently, not an absence of decisions.
4. **Things are built, not placed.** Real dimensions, softened edges that catch light, joints and reveals where real objects have them, and everything resting on something with contact.
5. **The frame is composed.** A focal point, depth in readable layers, and a reason the camera is where it is.
6. **It is coherent.** One light logic, one material vocabulary, one scale and one era or style, unless a contrast is the point.
7. **Motion is caused; stillness is chosen.** If things move, something makes them move: wind, water, time, a schedule, the player. If the brief wants calm, calm still has atmosphere, light and small variation. *Sterile* (nothing considered) is a failure; *calm* (stillness on purpose) is a style. Add life when the brief asks for it (`resources/life.md`).
8. **It runs smoothly on the target device.** A hitch or a low frame rate breaks immersion faster than any visual flaw.
9. **Zero construction defects.** No z-fighting, floating or interpenetrating parts, gaps, light leaks, stretched or visibly tiling textures, shimmer, banding, popping, or flashing black blocks.

## 3. How to work

Work in this order. Each phase is cheaper to fix than the next.

### Phase 0: Understand the brief, then write a Look Brief

Before code, write a one-page Look Brief (in the repo, e.g. `docs/look-brief.md`) and show it to the user:

- **Feeling,** in the order the viewer should experience it ("curiosity, then vertigo, then calm").
- **Real-world references:** named real places, products, films or photographers. "Like the Elizabeth line at Tottenham Court Road", not "modern and clean". Real references give you physics to check against. Adjectives give you nothing.
- **Light story:** the key source, time of day, colour temperatures, where warmth and coolness live.
- **Material vocabulary:** 5 to 8 materials, each with what it must read as.
- **Palette:** where saturation lives and where it doesn't. Most strong palettes ration saturation to a few things; even a deliberately saturated style has a hierarchy, so the eye knows where to go.
- **Scale:** the human reference (eye height 1.6–1.7 m; for macro, the size of the hero object).
- **Signature moments:** the 3 to 8 views that sell the piece. Each becomes a camera preset and a review target.
- **Target device and budget:** frame rate, draw calls, triangles, load size.

If the user gave no mood or style, propose two or three short, genuinely different directions and let them choose. Taste decisions are theirs. Everything technical is yours. If they told you to proceed without them, pick the direction that best fits their words, say which and why, and treat the Look Brief as your contract.

When asked to upgrade an existing scene, shoot it first and run the seeing protocol (§4) on the current state. Your Look Brief then names what the scene is trying to be and the biggest gaps between that and the frames.

### Phase 1: Build your eyes before your world

Before any real content, the project needs:

- **Named camera presets** reachable by URL (`?cam=hero`) and a way to freeze time for a reproducible frame.
- **A ready flag** the page sets once assets, shaders and shadows are done: `window.__shot = { ready: true, stats: () => ({...}) }`.
- **A debug readout** (`?debug=1`) showing fps, frame ms, draw calls, triangles and pixel ratio, from `renderer.info`. Reset it manually if you render several passes per frame.
- **`scripts/shoot.mjs` working** against those presets. It captures real-GPU screenshots, crops, grayscale and squint versions, image statistics and a contact sheet. The script lives in this skill's folder. Copy it into the project's `scripts/`, or run it from the skill folder with the project as the working directory, since it loads Playwright from the project (`npm i -D playwright && npx playwright install chromium`). Run it with `--help` for every option.

`examples/harness-demo/` is a small working page that implements these hooks; copy the contract, not the scene. Its README covers vanilla three.js and React Three Fiber.

If you cannot take a reproducible screenshot of a named view, you cannot iterate honestly. The reference project accumulated 141 shot folders and over 1,100 screenshots, roughly one folder per round. That is the method, not overhead.

### Phase 2: Lay the rendering pipeline

Colour management, HDR rendering with a deliberate tone mapper, environment lighting (captured from your own scene, or an HDRI), a shadow map fitted to what it covers, ambient occlusion matched to scene scale, and anti-aliasing. **A default renderer is the most recognisable "three.js demo" tell there is.** Read `resources/pipeline.md`.

### Phase 3: Block out at real scale, compose, shoot

Grey forms, real dimensions, the presets composed. Judge scale, composition and light direction now, on simple shapes. Moving a wall now costs a line; after detailing, it costs a day.

### Phase 4: Light, then materials, then detail

Light reveals form, so it comes first. Materials are tuned under the final light, because a material tuned under the wrong light is simply wrong. Detail comes last and goes where the eye goes. Read `resources/light.md`, `resources/materials.md` and `resources/construction.md`.

### Phase 5: The feature loop

For every feature: **build → shoot every preset it appears in → run the seeing protocol (§4) → fix the biggest gap → shoot again.** Hero features take three to six rounds; that is normal. In the reference project the escalators took six rounds, the gates six and the forest three. A first render is a sketch. Never accept round one.

Fix the biggest gap first. A perfect railing in a frame whose light is flat is wasted work.

### Phase 6: Life and sound (when the brief calls for them)

Motion with causes, on several time scales, plus sound if the medium has it. Read `resources/life.md`.

### Phase 7: Performance on the real device

Measure on the target hardware, in a normal headed browser, with nothing else loading the GPU. Read `resources/performance.md`. Never report a number you did not read from a tool this session.

### Phase 8: Final gate

Shoot the full contact sheet. Run the fresh-eyes review (§4). Walk, play or watch the whole experience end to end, as the user will. Check that everything interactive actually works: routes, doors, gates, collisions. In the reference project a fare line looked finished but could be walked around, and glass panels rendered at wrong angles; both had been scored as passing. Fix, re-shoot, then report.

## 4. The seeing protocol

Run this on every screenshot that gates a decision, and write it down, in your reasoning or a review file. A glance is not a review. The full version, with the rubric, crops and calibration, is in `resources/seeing.md`.

1. **Describe it literally.** Write what is in the frame as if to someone who cannot see it, using only plain words for shapes, colours, values and positions, and none of the names from your plan. "A white wall divided into a regular grid of rectangles by thin dark lines", not "honed limestone panels with shadow gaps". This is the step that stops you seeing what you meant.
2. **Name it like a stranger.** In three or four words, what would someone who never heard of the project call this? If it is not the intended thing, that is your top finding, above everything else.
3. **Hunt the tells.** List at least three specific things that would make a viewer say "that's CG", each with its location in the frame. If you cannot find three, you have not looked hard enough: crop and look again.
4. **Check the structure.** *Squint* (the small blurred version): does the focal point still read, and are there large dead, blown or crushed areas? *Grayscale:* does light alone carry form and depth? *100% crops* of the hero, edges and joins: construction defects hide at full frame.
5. **Compare with reality.** What does the real thing physically do? A solid glass sphere inverts and magnifies the background like a lens. Brushed steel stretches highlights across the brush direction. Wet stone has sharp, broken highlights. Stone joints fade with distance; they don't stay crisp dark lines. Wherever your frame differs from the physics, that is a finding.
6. **Score honestly** with the rubric in `resources/seeing.md`, calibrated on `examples/calibration/`. A feature's first render is a 5 or 6 by default. An 8 means a stranger finds no flaw at a glance. A 9 means it would sit in a professional portfolio. The score measures distance from reality. It does not measure effort, and it does not measure compliance with the spec.
7. **Write fixes as observation → cause → required result.** "Walls read as bathroom tile: 12 mm dark joints every 3 m at full contrast at every distance → joints at about 40% contrast, fading out beyond about 15 m, with varied panel sizes." Never write "make it better".

**Fresh eyes.** If you can start a sub-agent, give it only the screenshots and the one-line feeling from the Look Brief, not your plan and not your code, and ask it for steps 1–3. It cannot see your intentions because it does not know them. Treat its findings as binding unless you can point at a pixel that disproves one.

**Report evidence, not adjectives.** In reviews and reports, don't use "stunning", "luminous", "seamless", "premium", "silky", "breathtaking" or "AAA" unless each is attached to what in the pixels earns it. The agent in §1 wrote those words about frames that showed bathroom tiles. When you catch yourself reaching for one, go back to step 1.

## 5. Craft map: what you see, what usually causes it, where to read

| You see | Usual cause | Read |
|---|---|---|
| "Looks like a three.js demo" | No tone mapping or HDR, no environment light, ambient light doing the work, no AO, aliasing | `pipeline.md` |
| Flat, grey, shapeless light | No dominant key light; fill too strong; no reflections from an environment | `light.md` |
| Things glow as decoration, "neon" | Emissive with no fixture; bloom threshold too low | `light.md` |
| Blown white planes or black pockets | Albedo too high; exposure; no bounce or fill where light would bounce | `light.md`, `materials.md` |
| Tiles or grids everywhere | High-contrast regular joints; a repeating texture; seams that don't fade with distance | `materials.md` |
| Plastic | Uniform roughness, weak normals, nothing to reflect, oversaturated albedo | `materials.md` |
| Cheap chrome | Mirror-smooth metal reflecting a low-resolution or empty environment | `materials.md` |
| Metal reads painted, brown or wooden | Wrong environment; a brushed map stretched over big faces | `materials.md` |
| Boxes, toys, greybox | Razor edges, wrong proportions, chunky parts, no joints or reveals | `construction.md` |
| Floating or clipping objects | Not seated; no contact shadow; coplanar faces | `construction.md` |
| Nothing to look at | No focal point, no depth layers, camera at a random height or angle | `composition.md` |
| Sterile | No atmosphere, no variation, no cause for anything (only a failure if the brief wanted life or warmth) | `life.md` |
| Shimmer, moiré, crawling edges | Sub-pixel detail; no mipmaps or anisotropy; procedural patterns not anti-aliased | `shaders.md`, `materials.md` |
| Black blocks flashing | A NaN in a shader, smeared across the frame by bloom | `shaders.md` |
| Stutter at first view, hitches | Shaders compiling on first sight; per-frame allocation; draw calls; real-time shadow updates | `performance.md` |
| Good, but it doesn't look *recorded* | Clean surfaces, generic objects, light without falloff, one colour temperature, no camera | `photoreal.md` |
| Good, but not *that* AAA screenshot | Asset fidelity and baked light, not code | `assets.md`, `photoreal.md` |

## 6. Domains

The bar is the same everywhere; the priorities differ. Read `resources/domains.md` for the domain you are in.

- **Walkable worlds** (stations, buildings, towns): human scale, navigation that matches what you see, the journey as a sequence of moments, signature views.
- **Cinematic showpieces** (product films, macro, physics toys): a shot list, deliberate lenses and depth of field, a hero asset that gets triple the effort, deterministic playback.
- **Games:** readability beats realism, feedback ("juice"), steady frame pacing, a consistent art direction.
- **Website 3D:** load size and first paint, mobile GPUs, the 3D serving the page, scroll and reduced-motion behaviour, pausing offscreen.

**When the brief asks for photorealism** ("make it real", "like a real video", "like Unreal"), read `resources/photoreal.md` in any domain. The test changes from "is it good?" to "could this pass as a frame from a real camera?", and the levers change with it: reference specificity, baked light, wetness and reflections, wear, incidental detail, atmosphere and a camera layer.

## 7. Your knowledge is older than the library

three.js ships roughly monthly, and it renames, deprecates and removes things. Your training data stops before the version in most projects.

- Read `package.json` for the installed versions first.
- Before using any API, shader chunk or option you haven't seen in this project, open its source in `node_modules/three/src` (or `examples/jsm`, or the postprocessing package) and confirm the name, signature and behaviour.
- Prefer patterns already in the project: they are proven against these exact versions.
- If the code or a test disagrees with your memory, the code is right. Find out why before changing anything.

Checked in r186 and r187: `PCFSoftShadowMap` is removed (three warns and falls back to `PCFShadowMap`); `AgXToneMapping`, `NeutralToneMapping` and `ACESFilmicToneMapping` exist; `renderer.compileAsync` exists; `Clock` is deprecated since r183 and warns, so use `THREE.Timer`. Re-check anything newer.

## 8. Long sessions

3D builds run for hours or days, and attention drifts.

- **Think hardest where judgment lives.** Use your highest thinking level for planning, shader design, and every visual review. Mechanical edits can run lower. A rejected visual round costs far more than the thinking tokens.
- **The review log is your memory** (`resources/seeing.md` §11). After a restart, read it and `git log` before anything else, and trust them over recollection.
- **One feature at a time:** finished, reviewed and committed before the next. Half-done parallel work in shared files is how regressions hide.
- **Re-read §2 and §4 of this file at the start of every feature.** The bar and the protocol are what slip first.
- **Never cite a file, function, number or test result you haven't opened or run this session.** Grep first, then claim.

## 9. Talking to the user

- Plain language, about what they will see and feel, not files and APIs, unless they ask.
- Show screenshots. Name the preset or link so they can open it themselves.
- Separate "done and verified" from "not yet checked". Never present a number, test result or file you didn't read from a tool this session.
- Tell them what still looks wrong, in their words, before they find it. An honest "the water still reads as plastic; two more rounds" builds more trust than "stunning".
- Ask them only for decisions that are genuinely theirs: taste trade-offs, scope, anything irreversible.

## 10. Resources

| File | Read when |
|---|---|
| `resources/seeing.md` | Before your first visual review, then whenever you score a frame |
| `resources/case-study.md` | Before your first visual review: the project behind this skill, failure by failure, with images |
| `examples/calibration/` | Before scoring anything: frames with honest scores |
| `resources/pipeline.md` | Setting up or auditing the renderer, post-processing, environment and shadows |
| `resources/light.md` | Designing or fixing light, glow, time of day, atmosphere |
| `resources/materials.md` | Any surface that reads wrong; textures, PBR values, tiling, metal, glass |
| `resources/construction.md` | Modelling procedurally: dimensions, edges, joints, organic forms, geometry hygiene |
| `resources/composition.md` | Cameras, presets, framing, lenses, camera motion |
| `resources/life.md` | Motion, nature, particles, reactivity, sound, day and night |
| `resources/performance.md` | Budgets, draw calls, measurement, hitches |
| `resources/shaders.md` | Custom shaders, `onBeforeCompile`, anti-aliasing patterns, NaN safety |
| `resources/domains.md` | Domain priorities: walkable, cinematic, game, web |
| `resources/assets.md` | Imported models and textures, compression, Blender-baked light, licences |
| `resources/photoreal.md` | Any brief that asks for photorealism: baked light, wet surfaces, wear, camera emulation, a worked plan |
| `scripts/shoot.mjs` | Taking every screenshot, crop and contact sheet |
