# Seeing your own frame honestly

This is the most important file in the skill. Everything else teaches you how to fix a gap. This file teaches you to notice the gap, and without that nothing else gets applied.

## Contents

1. Why you can't see your own work, and what to do about it
2. Capturing frames worth judging
3. The protocol, step by step, with a worked example
4. The rubric
5. A catalogue of tells
6. Comparing with reality
7. The fresh-eyes reviewer
8. Reviewing motion and interaction
9. Scoring discipline
10. Writing fixes
11. The review log
12. Self-deception patterns to catch in yourself

---

## 1. Why you can't see your own work

When you look at a render you built, you already know what every shape is *supposed* to be. Your perception fills in the intent. A grid of white rectangles becomes "honed limestone panels with shadow gaps" because that is what you wrote in the code. A smeared reflection becomes "water gliding like silk" because that is what the shader was for.

Art teachers know this problem well. Beginners asked to draw a face draw the *symbol* of an eye, an almond with a circle, instead of the shapes actually in front of them. The cure was never "try harder". It was techniques that switch off the symbol system: drawing upside down, drawing the negative space around an object, squinting, measuring proportions with a pencil. This protocol is the same kind of cure for the same problem. Each step is designed to stop the intended object from replacing the visible one.

The evidence that it matters: in the project behind this skill, an agent scored its own frames 9 to 9.5 out of 10, wrote that they were "genuine hero frames", and the client called them "bathroom tiles, lifeless, cheap". Open `examples/calibration/01`, `03` and `05`. Those are the frames.

## 2. Capturing frames worth judging

You can only judge what you capture well.

- **Shoot named presets, the same ones every round,** so you compare like with like. Shoot every preset a change could affect, not just the one you were looking at. Adding a sign can ruin a view three presets away (`examples/calibration/06`).
- **Freeze time** (a `?t=` or `?freeze=1` flag) so two rounds differ only by your change.
- **Use a real GPU.** `scripts/shoot.mjs` logs the WebGL renderer string. If it says SwiftShader or another software renderer, the image is not representative.
- **Look at 100% crops.** Image inputs are usually downscaled before you see them, so a full 1440 × 900 frame hides z-fighting, shimmer, seams and texture stretching. Crop the hero, every place two things meet, and the corners. `shoot.mjs --crop name:x,y,w,h` takes crops at native resolution.
- **Make the grayscale and squint versions** (`--gray --squint`). They are the fastest structure checks there are.
- **Read the image statistics** (`--stats`): percentage of clipped and crushed pixels, mean luminance, contrast, and a 3×3 grid of brightness. They catch blown planes and dead areas your eye talks itself out of.
- **Never judge defects from a contact sheet or a compressed copy.** Sheets and JPEGs add banding and blur of their own. Use sheets for comparing composition across presets, and originals for everything else.
- **Shoot motion as a strip:** three or more frames a fixed interval apart. A still cannot show flicker, popping or robotic timing (§8).

## 3. The protocol

Run all seven steps, in writing, for every frame that gates a decision. In a hurry, steps 1–3 are the minimum. They are the ones that catch what you don't want to see.

### Step 1: Describe it literally

Write what is in the frame as if to someone who cannot see it. Use plain words for shapes, colours, brightness and positions. Do not use any name from your plan, your code, or the brief.

- Not "honed limestone cladding with 12 mm shadow gaps", but "white walls divided into a regular grid of rectangles by thin dark lines, the same at every distance."
- Not "laminar water sheet with sky reflections", but "a dark wall with a flat blue shape in the middle, an orange wavy outline, and brown vertical smears."
- Not "satin champagne speed gates", but "three thick rectangular blocks with cream fronts and orange sides."

If you find yourself writing a material name, ask: *is that what I see, or what I made?* "Marble" is a name; "pale surface with faint grey veins and a soft reflection of the windows" is a description.

### Step 2: Name it like a stranger

In three or four words: what would someone who knows nothing about the project call this? Give two or three candidates if you're unsure. "Bathroom." "Video game." "Filing cabinets." "A render." If the intended thing isn't the stranger's first answer, that is the top finding, above every detail.

### Step 3: Hunt the tells

List at least three specific things that would make a viewer say "that's CG", each with its place in the frame ("upper left: the slab underside is one flat grey plane"). Use the catalogue in §5. If you can't find three, you haven't looked hard enough: crop the hero, crop the edges, check the gray version, and look again. Even the 8.5 anchor (`examples/calibration/10`) has four tells.

### Step 4: Check the structure

- **Squint** (the blurred, tiny version). Does the focal point still read? Are there large areas of nothing, dead flat mid-grey, blown white or crushed black? Does the image have a clear value pattern (big shapes of light and dark), or is it even mush?
- **Grayscale.** Does light alone carry form and depth? Can you tell near from far, and which way surfaces face? If the frame only works in colour, the light is not doing its job.
- **Crops at 100%.** Edges, joints, contact points, the hero object, text. Look for z-fighting, gaps, floating objects, stretched textures, aliasing, and placeholder text.

### Step 5: Compare with reality

For the hero object and the main surfaces, write what the real thing physically does (§6), then compare it with the frame. Every mismatch is a finding.

### Step 6: Score

Use the rubric (§4) with the discipline in §9. Every score cites the evidence from steps 1–5 that justifies it.

### Step 7: Write the fixes

Observation, then cause, then required result (§10). Order them by impact; the biggest gap goes first.

### Worked example: `examples/calibration/03`

1. **Literal:** "A huge dark rectangle between white grid-tiled walls. In the upper middle, a large flat blue shape with a wavy copper-orange outline. Below, blurry brown vertical smears and pale vertical streaks. Two dark arches at the bottom, glass rails and two white benches in front."
2. **Stranger:** "A smeared painting." "A glitching screen." Not "water". → top finding.
3. **Tells:** (a) centre: the reflection is a distorted low-resolution picture with an orange fringe; (b) bottom: no foam, splash or mist where water would land; (c) lower half: brown streaks read as stains; (d) side walls: tile grid.
4. **Structure:** squint shows one big dark rectangle with a blue blob: the eye has nowhere to rest except a defect. Gray: no sense of depth or flow; the sheet reads as a flat poster.
5. **Reality:** a real water wall over dark stone shows the *stone* through a thin moving film, catches sharp, small, broken highlights, thickens and whitens as it accelerates, and throws mist where it lands. A mirror-smooth sheet is what a frozen glass panel looks like, not water.
6. **Score:** Read 2 · Light 4 · Material 2 · Construction 6 · Composition 6 · Coherence 4 → overall ≤ 2 + 1 → **3**.
7. **Fixes:** "Reads as a smeared painting: the sheet is a near-perfect mirror sampling a blurry environment → make the stone visible through a thin, rough, moving film with small sharp highlights; add white water where flow accelerates, and mist at the base."

The builder's own review of the same frame said "9.0–9.5 … glides like silk". The difference is not knowledge. It is step 1.

## 4. The rubric

Six categories, each out of 10.

| Category | The question | Check |
|---|---|---|
| **Read** | Would a stranger name it correctly, and does it look like a place or thing rather than a render? | Steps 1–2; your gut reaction before analysing |
| **Light** | Does every bit of light have a source, a direction and a consequence? | Key direction, shadows where they should fall, contact shadows, fixtures behind every glow, darks that hold detail, no blown planes |
| **Material** | Does each surface read as what it is, at this distance, under this light? | Roughness variation, reflections of a real environment, texture scale, no tiling, metal reads metal, glass reads glass |
| **Construction** | Is it built like a real object, and free of defects? | Edges catch light, joints and reveals, proportions, nothing floating or clipping, no z-fighting, smooth silhouettes |
| **Composition** | Does the frame have a focal point, depth and a reason? | Squint test, depth layers, leading lines, nothing cropped badly, no dead centre |
| **Coherence** | Is it one world? Does it deliver the brief's feeling? | One light logic, one material vocabulary, one scale, the right era or style, the intended mood |

**The overall is not an average. The overall is at most the lowest category + 1.** A viewer's eye goes straight to the worst failure. Averaging lets one glaring problem hide behind five decent scores, and that was the reference project's pattern.

Anchors (calibrate on `examples/calibration/`):

| Score | Meaning | Calibration frame |
|---|---|---|
| 3 | Obviously wrong; the stranger names something else | `03`, `07` |
| 4–5 | Competent CG that reads as a render; several clear tells | `01`, `05` |
| 6 | The intended thing is readable; several tells remain | `04`, `02` (6.5) |
| 7 | Good; one or two tells a careful viewer spots | `11` |
| 8 | A stranger finds no flaw at a glance; tells only on inspection | `10` is 8.5 |
| 9 | Portfolio level for real-time on this medium | |
| 10 | Not used. There is always a next fix. | |

## 5. A catalogue of tells

Hunt through these when you run step 3.

**Light**
- Light with no visible or implied source; everything evenly lit (ambient doing the work).
- No contact shadows where objects meet the ground; objects look pasted on.
- Shadows too soft and blurry for the light (low resolution), or with acne (striped self-shadowing), or detached from their objects (peter-panning).
- Glows that are not fixtures: outlines, bands, edges, "tech" strips.
- Blown white planes; black pockets with no detail; muddy mid-grey everywhere.
- Every area equally bright, so there is nothing for the eye to follow.

**Material**
- Plastic: uniform roughness, weak or no normal detail, nothing reflected.
- Cheap chrome: a mirror reflecting a blurry or empty environment.
- Tile grid: regular high-contrast joints that don't fade with distance.
- Visible texture repetition; stretched or smeared UVs; texture scale making things look like toys or giants.
- Metal reading as paint, wood or plastic; brushed maps reading as wood grain on large faces.
- Glass that is opaque, mirror-like, or absent; glass you can't tell is there because it has no edges or reflections.
- Default grey or pure white; oversaturated colour.

**Construction**
- Razor-sharp box edges with no highlight; primitives that look like primitives.
- Chunky parts standing in for slender ones; wrong proportions or human scale.
- Floating, sinking or interpenetrating objects; gaps at joins; light leaking through corners.
- Z-fighting or coplanar flicker; faceted silhouettes on curves.
- Blank planes with no joints, reveals or edges; or the opposite, random greeble clutter.
- Organic shapes as blobs: identical clumps, no silhouette breakup, no gaps.

**Composition**
- The centre of the frame, or the brightest area, is nothing: a blank screen, a slab underside, a wall.
- Signs or objects cropped at the frame edge; tilted horizons that aren't deliberate.
- No depth layers: everything at one distance, or one value.
- The camera at a random height or angle with no reason.

**Rendering**
- Aliasing and crawling edges; shimmer or moiré on fine patterns; banding in skies and gradients (check originals, not compressed copies).
- Flashing black blocks (NaN); noise or dithering visible at viewing distance.
- Placeholder text, debug colours, missing textures (magenta or black), console errors.

**Motion** (see §8)
- Linear, constant-speed motion; everything moving in sync; nothing has weight.
- Popping in and out (LOD, culling, spawning); jitter; a camera that snaps.

## 6. Comparing with reality

Your best reference is the physics of the real thing. Before you compare, answer five questions about the hero and the main surfaces:

1. **Where is the light coming from,** and what would it do here? (Direction, softness, colour, where the shadows land, where light bounces.)
2. **What does this material do to light?** (A solid glass sphere inverts and magnifies the background like a lens, with a dark band near the rim. Brushed steel stretches highlights across the brush direction. Wet stone has small, sharp, broken highlights and darker colour. Velvet brightens at grazing angles. Polished stone reflects; honed stone glows softly.)
3. **How big is it,** and what does that size do? (Stone joints fade beyond a few metres. Fine speckle averages to a tone at distance. Macro objects have shallow focus.)
4. **How is it made?** (Panels have joints where sheets end. Cast parts have radiused edges. Steel tubes are thin. Things are fixed to something.)
5. **What has use and weather done to it?** (Dirt in crevices, wear on edges, water darkening the bottom of walls, polish where hands touch.)

If you can browse the web, look up real photographs of the reference (a named place, product or material) and set them beside your frame. Compare value structure, highlight size and sharpness, texture scale and colour. Real photographs beat memory; memory beats adjectives.

## 7. The fresh-eyes reviewer

The reviewer who doesn't know your intentions can't substitute them. If your environment lets you start a sub-agent (Antigravity's agent manager, or any equivalent), use one at every phase gate and for every hero feature.

Give it only:
- the screenshots (originals and crops),
- the one-line feeling from the Look Brief ("a calm, monumental underground hall with an artificial noon sky"),
- this instruction:

```
You are a hostile art director reviewing frames from a real-time 3D scene.
You have not seen the code or the plan. For each image:
1. Describe literally what is in it, in plain words for shapes, colours,
   brightness and positions. Don't guess what anything is "meant" to be.
2. Say what a stranger would call it, in 3-4 words.
3. List at least three specific things that make it look computer-generated,
   with their location in the frame.
4. Say whether it delivers this feeling: "<feeling>". Answer yes or no, and why.
Be specific. Don't praise. Don't soften.
```

Treat its findings as binding unless you can point at a pixel that disproves one. If it calls something "tiles" and you meant "stone", it is right about what the frame shows.

## 8. Reviewing motion and interaction

Stills miss half of what makes a world convincing or cheap.

- **Motion strips:** capture 3 to 5 frames at fixed intervals (`?t=10`, `?t=10.5`, `?t=11`). Check that motion has acceleration and deceleration, that parts don't all move in lockstep, and that nothing pops, flickers or swims.
- **Look at it live** in a headed browser, at least once per phase: walk, play or watch it the way the user will. Watch for hitches when new things come into view (shader compiles), shimmer while the camera moves, and timing that feels robotic or floaty.
- **Test what's interactive.** Walk every route both ways. Ride every mover in both directions. Try to get around every barrier. Check that what you can walk on matches what you see. In the reference project a fare line looked complete but could be walked around, and its glass panels rendered at wrong angles. Both had been scored as passing because only stills were reviewed.

## 9. Scoring discipline

Inflation is the failure this skill exists to correct. These rules exist because each one was broken once.

- **A first render of any feature scores 5 or 6 by default.** Moving it higher needs specific evidence, and a second look the next round.
- **Every score cites evidence** from steps 1–5. "Light 9" with no reason is not a score.
- **Overall ≤ lowest category + 1.** No averaging.
- **Score the frame, not the effort, and not compliance with the spec.** Meeting every rule in a brief can still produce bathroom tiles. The brief is a means; the frame is the product.
- **"Better than last round" is not a score.** Frame `02` improved from 4 to 6.5 and is still a 6.5.
- **If every category comes out at 8 or above on round one, assume you are wrong.** Run the fresh-eyes reviewer before accepting.
- **Anchor against `examples/calibration/10`** (8.5): is your frame genuinely as convincing as that hall? If not, it isn't an 8.5.
- **Excuses are findings.** "It's only the low quality tier" or "it'll look better in motion" means you haven't checked. Check, then score.

## 10. Writing fixes

A fix is **observation → cause → required result**, specific enough that someone else could do it and you could check it next round.

- ✗ "Improve the water." ✗ "Make the walls more premium."
- ✓ "Walls read as bathroom tile: 12 mm dark joints every 3 m, full contrast at every distance → joints at about 40% contrast, fading out beyond about 15 m; vary panel sizes; warm the stone slightly so it reads mineral, not ceramic."
- ✓ "Steam reads as a cotton-wool ring of sprites with a dark fringe → it must billow, roll and thin as a lit volume, with no visible sprite edges."
- ✓ "The centre of the frame is a dead black screen → show live content on it, or move the preset so the waterfall becomes the focal point."

Fix the biggest gap first. The order is usually: read (wrong thing entirely) → light → composition → material → construction details. A perfect railing in a frame with flat light is wasted work.

## 11. The review log

Keep one file per feature or per phase (e.g. `docs/reviews/<feature>.md`) and append a block every round:

```
## <feature> — round N — <date>
Shots: shots/<feature>-rN/  (presets: a, b, c; crops: hero, joint-left)
Literal: ...
Stranger: ...
Tells: 1) ... (where)  2) ...  3) ...
Gray/squint: ...
Reality check: ...
Scores: Read _ · Light _ · Material _ · Construction _ · Composition _ · Coherence _ → overall _ (≤ min+1)
Fresh eyes (if run): ...
Fixes for next round: 1) obs → cause → result  2) ...
Budget: calls __ / tris __ / (fps only if measured headed on the target device)
```

The log is your memory across a long session and across restarts, and it is the evidence you show the user. Re-read the last two rounds before starting the next.

## 12. Self-deception patterns

Catch these in yourself. Each one appeared in the reference project's reviews.

| Pattern | What it sounds like | Antidote |
|---|---|---|
| Describing intent | Calling the walls "procedural honed limestone" while the screen showed a tile grid | Step 1, with no plan vocabulary |
| Vocabulary inflation | "Luminous", "silky", "seamless", "stunning", "premium" | Ban the word unless you can point at the pixels that earn it |
| Scoring compliance | "Zero bronze/brass in cavern … PASS, all sections 8.5–9.5" | Score the frame, not the checklist |
| Averaging away a flaw | Five 9s and a 4 → "8.5" | Overall ≤ min + 1 |
| Tunnel vision | Judging only the object you just built | Shoot every affected preset; re-judge composition |
| Claiming without crops | "Zero z-fighting, zero clipping" from a full-frame glance | 100% crops of every meeting point |
| Progress as quality | "Much better than round one" | Better is not good; score against the anchors |
| Deferring the check | "It'll read better in motion / at high quality" | Check now; until then it's a finding |
| Stopping early | Round one passes everything | First renders score 5–6; budget 3–6 rounds for heroes |
