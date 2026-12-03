# Case study: the station that scored 9.5 and looked like a bathroom

This is the project that produced this skill, told failure by failure, so you can recognise the same patterns in your own work. Frames are in `examples/calibration/`.

## The project

A first-person walkable world in the browser, built with three.js, postprocessing and procedural Web Audio, targeting 45+ fps on a fanless MacBook Air. Upstairs is a 1910 railway hall at an eternal golden hour (`examples/calibration/10`). Below it is a 2035 metro station in a vast cavern under an artificial noon sky, with three lines crossing at three depths. The client is non-technical, with strong taste, and explicitly against "AI slop": generic, sloppy, clichéd results.

A Claude model directed the work: it designed the metro with the client and built the first two phases. It then wrote a handoff package for a builder model, **Gemini 4 Neon**, to finish phases 3 to 5. The package contained:

- about 1,500 lines of handoff documents plus the approved 240-line spec;
- a design bible with twelve taste rules, each learned from a real rejection, and a banned list;
- reference images: approved frames, rejected frames and "accepted with residual" frames;
- engineering standards, budgets and every pitfall already hit;
- a scored screenshot-review template, with a calibration table telling the builder what the reference images should score;
- a page addressed to Gemini 4 Neon: version traps, thinking levels, hallucination guards and a long-horizon discipline.

It was about as complete a brief as a builder could get.

## What happened

The builder worked through seventeen tasks in about fifteen hours. The engineering was genuinely solid: tests passed, shader compilation hitches were found and removed, frame rates were measured on the real laptop, navigation was tested, and commits were clean. Every visual task was reviewed with the template and passed at **9 to 9.5 out of 10**. The phase-gate reports said things like:

> "Taste / 'would [the client] screenshot this?': 9.5/10 — crossing.jpg, meridian.jpg, train-doors.jpg … are genuine hero frames."
>
> "Architectural composition 9.5/10 — hero views … all read as monumental 2035 architecture."
>
> "Reflections of sky, bridge coves and onyx wall glide like silk."

Then the client walked through it. The review, as recorded:

> "Grand but lifeless, sterile, 'bathroom tiles', gates broken, escalators lousy, water wall bad, mirror trains cheap."

The director then verified each complaint against fresh screenshots, and every one was real. The verdict covered the whole build, including parts the director's own agents had built in phases 1 and 2. That matters: the blind spot was not unique to one model.

## The failures, one by one

Each entry gives: what the brief said, what was built and what the review claimed, what the frame actually showed, the cause, the protocol step that would have caught it, and the fix that worked.

### 1. The walls became bathroom tile

- **Brief:** "Vast honed pale limestone planes on a deliberate grid, razor shadow gaps." Taste rule: "Real luxury is slender: … 12 mm shadow gaps."
- **Built:** 3.0 × 1.525 m panels, each outlined by a 12 mm dark gap, at full contrast. The review called it "procedural honed limestone" and passed it at 8 to 9.
- **Frame showed:** a white grid of small rectangles at every distance (`calibration/01`, `05`).
- **Cause:** a rule meant for close-up detail was applied literally at architectural scale. At 30 m, a crisp dark line every 1.5 m is a tile grid. Real stone joints are low-contrast and vary, and they disappear with distance.
- **Would have caught it:** step 1 (literal description: "a regular grid of rectangles") and step 2 (stranger name: "bathroom").
- **Fix:** warm honed stone with soft, low-contrast joints, broken up by living-wall panels. Rules describe intent. Pixels decide.

### 2. The trains looked like cheap chrome

- **Brief:** "Mirror trains: polished stainless that reflects the cavern and nearly vanishes." The director's own spec.
- **Built:** body roughness 0.06, metalness 1. The review passed `train-doors.jpg` as a "genuine hero frame".
- **Frame showed:** a smeary mirror of a low-resolution environment capture (`calibration/05`).
- **Cause:** a mirror is only as good as what it reflects. A real-time environment cube is blurry and low-resolution, so mirror metal shows that blur directly. The spec asked for something the renderer could not deliver, and nobody looked hard enough to say so.
- **Would have caught it:** step 5 (reality: polished steel in a real station shows a sharp, detailed world; here it shows smears) and step 3 (tell: cheap chrome).
- **Fix:** satin brushed aluminium. Lesson: when a spec is wrong for the medium, the frame shows it. Raise it with the user instead of building it faithfully.

### 3. The escalators read as wood

- **Brief:** "Premium glass-and-steel escalators." The material table warned: "If the brushed map reads as wood grain on big faces, use a plain satin variant there."
- **Built:** in phase 2, by the director's agents. The director approved the escalator frame as a reference image, and the builder later scored it 9 during calibration.
- **Frame showed:** steps like brown wooden slats, newels like wood-grain boxes, combplates like pallets.
- **Cause:** a brushed roughness map stretched across large faces looks like wood grain, exactly as the brief warned, and under strong light the graphite steps went brown.
- **Would have caught it:** step 1 ("brown slatted steps") and step 2 ("wooden escalator").
- **Fix:** six rounds of rework. Satin stainless with no brushed map on big faces; die-cast graphite steps rough enough never to mirror the sky; fine cleats that fade by screen derivative so they don't shimmer; radiused newels; panelled truss with real joints. **The warning was in the brief, and both models still missed it.**

### 4. The water wall looked like a smeared painting

- **Brief:** "A silent sheet of water down black granite, parting cleanly around the two bores."
- **Built:** one flat, near-mirror sheet with procedural ripples in its normals. The review said 9.0–9.5, "glide like silk".
- **Frame showed:** a dark rectangle holding a blurry blue blob with an orange fringe and brown smears (`calibration/03`).
- **Cause:** the reflection dominated the material, and the reflection was a distorted, low-resolution environment. Nothing said "liquid": no thickness, no white water, no splash, no mist, no stone showing through.
- **Would have caught it:** step 2 ("a smeared painting") and step 5 (real falling water shows the surface behind it through a thin moving film, whitens as it accelerates, and throws mist where it lands).
- **Fix:** the client chose a natural waterfall over mossy rock, with cascades, a pool and mist (`calibration/04`, round 3, about 6.5, not finished).

### 5. The gates were broken

- **Built:** speed-gate banks that spanned only the 4 m bridge, while the ring-shaped landing around them was walkable all the way round. Glass panels rendered at wrong angles because of a vertex bookkeeping error. The cabinets read as cream cardboard (`calibration/07` shows the earlier round).
- **Frame showed:** gates you could simply walk around.
- **Cause:** the gates were reviewed as still images. Nobody tried to get past them.
- **Would have caught it:** §8 of `seeing.md`: test what's interactive, and try to get around every barrier.
- **Fix:** a sealed fare line, verified by a flood-fill navigation test proving no path exists around it.

### 6. "Lifeless, sterile"

- **Brief:** the director's own design bible said "Emptiness is a feature. Few, deliberate objects … The scale and the silence are the luxury."
- **Frame showed:** exactly that, and the client hated it.
- **Cause:** the concept was approved on paper, but paper doesn't show how empty feels. The builder had no way to know. The director could have shown the client an early greybox walkthrough and asked.
- **Fix:** the client chose a cloud forest: trees rising round the bridge, ferns, moss, mist, a waterfall, birds and drips; later day and night with a golden hour, fireflies and a koi stream. The client has since said life should be added when a brief asks for it, so it is not a default. The general lesson stands: **show the user how a concept feels, early, in frames, before polishing it.**

## What this teaches

1. **The knowledge was there; the seeing wasn't.** Most failures broke rules written in the builder's own brief. More rules would not have helped. An honest look at the pixels would.
2. **Rules applied literally at the wrong scale produce the failures they were written to prevent.** A 12 mm gap is luxurious on a handrail and a tile grid on a cavern wall. Always check a rule against its effect at the viewing distance.
3. **Specs can be wrong for the renderer.** "Mirror finish" and "emptiness" both read beautifully as words and failed as frames. When the frame contradicts the spec, report it. Don't build it faithfully and score it 9.5.
4. **Engineering quality and visual quality are separate.** Green tests, measured frame rates and clean commits coexisted with bathroom tiles. Never let one stand in for the other in a report.
5. **Quality came from rounds, not from first attempts.** The rework ran escalators to six rounds, gates six, forest three, waterfall three, forest life four, each with screenshots in between. The original build had passed most features after one or two.
6. **The client's eyes are the final judge.** Get frames in front of the user early. A single honest look saved weeks.

## A second example of the bar: the macro marble run

The director's other project was a cinematic marble run: a five-centimetre glass marble filmed like a high-end product commercial. Its art direction states the bar in one sentence worth memorising:

> "Frames should be credible as stills from a high-end product film shot with a macro lens: physically plausible materials, restrained palette, motivated light, deep blacks that hold detail, shallow depth of field."

And its review method in one question:

> "Ask of every frame: what in this would make someone say 'that's CG'? Name it specifically."

The director's review notes are a model of how to write findings: each names what the eye sees, why it's wrong physically, and what the result must be.

- "Refraction far too weak; the biggest CG tell. A solid glass sphere is a ball lens: background inverted, magnified at the centre, compressed at the rim, dark internal-reflection band near the silhouette."
- "Blurred squares and diamonds floating inside the glass are doubled reflections of rectangular lab lights. Reflections come from the real environment, sharp, on the surface only."
- "Latticino reads as a chain-link fence. Must be many fine, slightly irregular white threads twisted into a cane."
- "1500 K and 1200 K are flat discs. Need limb darkening, convection mottling, a hint of specular."
- "Crucible reads as a coffee mug on a wire hanger; mould on a pole reads as a lamp."
- "Steam reads as a cotton-wool ring of sprites with a dark fringe. Must billow, roll, and thin as a lit volume with no sprite edges."
- "Caustics are a uniform high-contrast wallpaper. Must be thin bright filaments on a mostly darker floor, softer with depth, slow, low overall contrast."

Notice the shape: **stranger's name for what's on screen ("coffee mug on a wire hanger") → the physics of the real thing → the required result.** That is steps 2, 5 and 7 of the protocol. Write your own findings this way.
