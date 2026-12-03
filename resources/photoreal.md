# Photorealism: when the brief says "make it real"

Read this when the user asks for photoreal, realistic, "like a real video", "like Unreal", or found-footage looks. It adds to the rest of the skill; nothing here relaxes the bar or the seeing protocol.

## Contents

1. What photoreal means, and the honest ceiling in a browser
2. Anatomy of a photoreal frame (two reference frames dissected)
3. Strategy: bake what doesn't move, fake what you can, spend real time on what moves
4. Light
5. Reflections and wetness
6. Surfaces: wear, grime, rust, decals, text
7. Geometry: incidental detail and imperfection
8. Atmosphere
9. The camera layer
10. Performance on a laptop
11. Reviewing for photorealism
12. Worked plan: a night commuter-train interior

---

## 1. What photoreal means

The test is simple and brutal: **could this frame pass as a still from a real camera?** A phone video, a camcorder, a film. Not "does it look good" and not "does it look expensive": does it look *recorded*?

Viewers decide this in a fraction of a second, from cues they can't name: how light falls off, whether surfaces have history, whether reflections match the room, whether the image carries a camera's fingerprints. A photoreal frame gets every cue right at once. One clean, perfect, evenly lit surface is enough to break it.

**The honest ceiling.** A browser on a laptop cannot path-trace a scene at 60 fps, and three.js has no real-time global illumination. You can still get very close, often indistinguishable in a still, by baking light offline, using a small number of carefully chosen real-time effects, and getting the camera layer right. What stays hard: large dynamic scenes with moving light, rough reflections of off-screen objects everywhere, dense vegetation at close range, and realistic humans without scanned and motion-captured assets (`assets.md`). Tell the user early which of these their brief needs.

## 2. Anatomy of a photoreal frame

Two real-time frames the user holds up as the bar, described so you can study them without the images.

**Frame A: an empty Japanese commuter train at night,** looking down the aisle.
- Cool fluorescent tubes in housings run along both sides of the ceiling.
- Rows of ring-shaped hanging straps hang from bars, and wire luggage racks sit above the windows.
- Long bench seats with dark green upholstery are separated by grey steel dividers.
- Advertisement cards hang from the ceiling, with a route map and a car-number plate by the doors.
- The windows are black, showing reflections and a few warm lights outside.
- A forgotten transparent umbrella leans on a seat.
- The floor is wet and dark, with long, streaky reflections of the tubes running down the aisle.
- The image has a wide-angle lens bend, noise in the darks, and a camcorder overlay: a red REC dot, a battery icon, a timecode, the date.

**Frame B: a flooded underground station platform at night, in rain.**
- In the foreground stands a station name sign in a real railway's conventions:
  - large kanji, with hiragana above and romaji below;
  - the neighbouring station's name and number;
  - a coloured line bar with an arrow.
- Rust runs down from its top edge and fixings, and paint peels from its face.
- Beside it, a junction box with a yellow warning label, conduits and cables.
- Warm sodium-orange lamps glow inside haze. A pale cold light shaft falls from above.
- Rain streaks catch the lamplight, and the floor is a mirror of puddles reflecting every lamp.
- The tracks are flooded, and mist lies on the water.
- A commuter car hangs, surreally, in mid-air, and it still reads as real.
- The same camcorder overlay, with "LOW LUX".

**The eight levers both frames pull:**

1. **Reference specificity.** Not "a train" but a particular kind of train: its straps, racks, seat dividers, fixtures and ad cards. Not "a sign" but a sign that follows a real railway's design rules. Generic objects never read as real, because nobody has ever photographed a generic object.
2. **Motivated light with falloff and mixed colour.** A few strong sources. Light pools, and darkness between them. Cool fluorescent against warm sodium. Bloom and halation around the brightest sources.
3. **Wetness and reflections.** Reflections that match the room, stretched into streaks on wet floors, with puddles, ripples and rain lit by the lamps.
4. **Wear and history.** Rust bleeding from edges and bolts, peeling paint, grime, scuffs. Nothing is new; everything has been used.
5. **Incidental detail density.** Screws, labels, cables, conduits, tactile paving, ladders, numbering, all at true scale and everywhere a real place has them.
6. **Atmosphere.** Haze that separates depth layers, halos around lamps, mist, light shafts.
7. **A camera.** Lens distortion, sensor noise in the darks, slightly soft optics, exposure that lets darks go dark and highlights bloom, and a device overlay. **Viewers forgive imperfections they attribute to a camera.** The camera layer is the strongest single realism multiplier, *when the scene underneath is right*.
8. **Story.** The umbrella. One object that implies a person and a moment.

Note that Frame B shows something impossible (a hanging train) and still reads as real. Photorealism is not about plausible content. It is about every cue in the image behaving like a recording.

## 3. Strategy

**Bake what doesn't move. Fake what you can. Spend real-time effects only on what moves or what the camera sells.**

| Element | Approach |
|---|---|
| Static architecture and props | Light baked offline (Blender Cycles) into lightmaps, or vertex colour for dense geometry (`assets.md` has the mechanics) |
| Specular highlights of light fixtures | Real-time area lights or a local environment capture, so highlights move correctly as the camera moves |
| Reflections on one hero floor or water plane | A planar reflection, blurred and distorted by roughness and ripples |
| Other reflections | Local environment captures per room or zone |
| Rain, mist, dust, flicker, passing lights | Real time, instanced, cheap |
| Contact shadows and small-scale occlusion | Baked AO, plus screen-space AO at half resolution |
| The camera | Post-processing, consistent with one chosen device |

## 4. Light

- **Baked global illumination is the biggest single lever for interiors and static sets.** Bounce light, colour bleeding, and soft occlusion in corners and under seats are what make a room look photographed. three.js has none of it in real time; bake it. Lightmaps use a second UV set; in recent three.js the map's UV channel is selected with `texture.channel` (verified in r187 `Texture.js`). Keep direct sunlight real-time only if it must cast moving shadows.
- **Area lights for strip and panel fixtures.** `RectAreaLight` gives the correct elongated highlight of a fluorescent tube or softbox on glossy surfaces. It needs `RectAreaLightUniformsLib.init()` with WebGLRenderer, works only with physically based materials, and casts **no shadows** (all verified in r187 source). Use it for the specular shape, and let baked light carry the occlusion.
- **Falloff.** Physically based lights decay with the square of distance: light pools under each lamp, with dark between them. Even, sourceless brightness is the most common photoreal killer.
- **Mixed colour temperature.** Choose the camera's white point, then let every other source be off-white relative to it:
  - high-pressure sodium street and tunnel lamps: about 2000–2200 K, deep orange;
  - warm LED and tungsten: 2700–3000 K;
  - cool fluorescent: 4000–5000 K, often slightly green on camera;
  - overcast daylight: around 6500 K and up, blue in shade.

  A single colour temperature everywhere reads as CG.
- **Let darks be dark.** Real night footage has deep blacks with noise in them, not lifted grey. Expose for the lights.
- **Bloom and halation** around bright sources and wet highlights, with a faint warm tint on sodium sources. Keep the bloom threshold above the brightest *surface* so only light sources and specular highlights bloom.

## 5. Reflections and wetness

### Reflection options

| Technique | Cost | Accuracy | Use for |
|---|---|---|---|
| One scene environment map | Cheap | Wrong position, wrong room | Exteriors far from geometry |
| Local cube captures per room or zone | Cheap at runtime | Correct room, wrong parallax | Interiors; swap per zone |
| Box-projected (parallax-corrected) cubes | Cheap at runtime | Good in box-shaped rooms | Corridors and rooms. No built-in in three r187; needs a shader patch |
| Planar reflection (`Reflector`, examples/jsm) | Renders the scene again for that plane | Exact, for one flat plane | A hero wet floor or water surface |
| Screen-space reflections (`SSRPass`; `SSRNode` for WebGPU) | Full-screen pass | Misses anything off screen | Broad glossy floors, at half resolution |

`Reflector` takes a custom `shader` option and exposes `getRenderTarget()` (verified in r187), so you can sample its reflection yourself: blur it by roughness, distort it by a ripple normal, and fade it by Fresnel. Its default shader is a perfect mirror, which is rarely what a real wet floor looks like.

### The wet-surface recipe

1. **Darken the albedo of porous materials** (concrete, asphalt, stone, fabric) noticeably when wet, roughly to half or two-thirds. Non-porous materials (glazed tile, metal, glass) barely darken.
2. **Lower roughness:** damp areas about 0.3–0.5; standing water and puddles 0.02–0.1.
3. **Puddle mask:** low-frequency noise biased to low points, corners and edges, never a uniform sheen. Puddle edges are slightly darker than the damp area around them.
4. **Streaks:** on wet ground, reflections of lights stretch into long vertical streaks toward the camera. Fake it by blurring the reflection much more vertically than horizontally, or by stretching specular highlights along the view direction.
5. **Ripples:** animated ring normals where rain lands, a slow drift on standing water.
6. **Rain:** instanced thin quads aligned with fall velocity, almost invisible except where they cross a light; brighten them in light cones. Add splash sprites on hard surfaces and drips from edges.
7. **Make every element agree:** wet floor, rain, lamp halos and mist all come from the same lights.

## 6. Surfaces: wear, grime, rust, decals, text

Clean surfaces are the loudest CG tell. Real surfaces record their history in predictable places, so build wear as **layers driven by masks**, not as random noise:

| Mask | Drives | Where it shows |
|---|---|---|
| Cavity / AO | Dirt, dust, grime | Corners, crevices, under lips, around fixings |
| Edges / curvature | Wear through paint to the material beneath; polish | Corners, handles, step edges, anything touched |
| Gravity | Rust runs, water stains, streaks | Below bolts, edges, vents and sills, running downward |
| Height | Damp line, splash grime, salt | The bottom 10–40 cm of walls and posts |
| Use | Polish, scuffs, wear paths | Floor routes, handrails, seat fronts, door edges |

How to build it:
- Bake the masks in Blender, or compute them from vertex colour on procedural geometry, or blend a second texture set in the shader (`shaders.md` has the `onBeforeCompile` pattern).
- **Roughness breakup** (smudges, fingerprints, wipe marks) is often the single biggest material realism gain, and it costs one greyscale texture.
- Use `DecalGeometry` (examples/jsm, verified in r187) for stickers, labels, stains, graffiti and warning signs projected onto surfaces. Give decal materials `polygonOffset` so they don't z-fight.
- Use texel density that holds up at the closest camera distance. Up close, a blurry texture reads as CG immediately.

**Text and signage** carry huge weight. Follow the real conventions of the place (layout, typefaces in the right style, line colours, numbering systems, bilingual order) and weather the text along with the sign. Render signs into canvas textures at a resolution that stays crisp at the nearest view, then age them with rust, fading and grime layers. Placeholder or generic text instantly breaks the frame.

## 7. Geometry: incidental detail and imperfection

- **Detail density where reality has it.** Make a list from photographs before building. For transport: straps, racks, grab poles, vents, rivets and screws, number plates, route maps, ad cards, tactile paving, cable trays, junction boxes, warning labels, lamp housings. For streets: kerbs, drains, manhole covers, bollards, poles, overhead wires, signage, litter.
- **Imperfection.** Nothing real is perfectly aligned:
  - rotate repeated props by 1–3°, offset them a little, vary them slightly;
  - give cables a catenary sag;
  - put dents in thin metal;
  - vary the wear between otherwise identical seats.

  Perfect repetition is a CG tell; repetition with variation is how real things look.
- **Bevel everything.** Every edge that would catch light in reality must catch light in the render (`construction.md`).
- **One story object** per view, placed with intent: the umbrella, a coffee cup, a newspaper, a cone.

## 8. Atmosphere

- Global fog matched to the darkest distance colour, plus **local volumes** where haze gathers (near lamps, over water, in light shafts).
- **Lamp halos:** soft billboards around light sources, faded by depth so they never intersect geometry with a hard edge.
- **Light cones and shafts:** soft additive meshes with Fresnel and depth fade, or a half-resolution ray-march through the shadow map (`light.md`) when shadows must carve the beam.
- **Particles:** dust, rain, mist and steam as soft particles that fade where they meet surfaces. Light them from the same sources as everything else.

## 9. The camera layer

Decide in the Look Brief **which device recorded this**: phone, camcorder, cinema camera, CCTV, dashcam, drone. Then make every effect consistent with it.

| Device | Lens and focus | Sensor | Typical signature |
|---|---|---|---|
| Phone | Wide, deep focus, mild distortion corrected | Noisy and smeared in low light, HDR look | Over-sharpening, crushed noise, bright skies |
| Camcorder / found footage | Wide, barrel distortion, deep focus | Heavy noise in low light, soft | Overlay (REC, timecode, battery), auto exposure hunting |
| Cinema camera | Chosen focal length, shallow depth of field | Clean, fine grain | Bokeh, controlled highlights, deliberate framing |
| CCTV | Very wide, strong distortion, fixed | Noisy, low dynamic range | High angle, timestamp, frame skips |

Effects available in the postprocessing library (verified in 6.39 typings):
- `LensDistortionEffect`: barrel distortion for wide lenses.
- `ChromaticAberrationEffect` with `radialModulation`: colour fringes at the frame edges only. Use tiny offsets, around 0.0005–0.002 in UV units.
- `VignetteEffect`.
- `NoiseEffect`: grain. Stronger in the darks is more convincing than uniform noise.
- `DepthOfFieldEffect`: cinema looks only. Small sensors have deep focus.
- `BloomEffect`: halation.
- `ToneMappingEffect`.

Add a small handheld shake for handheld devices. Use smooth noise at low amplitude, never a sine wave.

Two warnings:
- **The camera multiplies what's underneath.** Over a convincing scene, distortion, noise and an overlay make it read as recorded. Over a weak scene, they make it read as a filter. Get the scene right first, then add the camera.
- **Overlays such as REC dots and timecodes are a style choice,** not a realism default. Use them only when the brief wants found footage.

## 10. Performance on a laptop

Photoreal briefs push the budget hardest, so plan the spending:
- Bake all static light, so runtime shading stays cheap.
- Keep one or two real-time shadow casters at most. Make static shadow maps static.
- Use one planar reflection on the hero plane, or half-resolution screen-space reflections, never both everywhere.
- Run volumetrics and AO at half or quarter resolution.
- Put rain, mist and dust in one instanced draw call each.
- Cap the pixel ratio, use adaptive resolution with a floor, and always report fps together with its pixel ratio (`performance.md`).
- For a fixed beauty shot or a cinematic camera, accumulate frames while the camera holds still (jittered soft shadows or AO averaged over frames) to reach quality a single frame can't afford.
- If the project uses WebGPURenderer, the TSL display nodes in r187 include SSR, GTAO, TRAA and Bloom (`examples/jsm/tsl/display/`). Check browser support for your audience before choosing WebGPU.

## 11. Reviewing for photorealism

Add these to the seeing protocol (`seeing.md`):
- **Step 2 becomes "photo or render?"** Ask what a stranger would say in one second. Anything but "photo" or "video" is the top finding.
- **"Which camera took this?"** If you can't answer, the camera layer is missing or inconsistent.
- **Put a real photograph beside the frame.** If you can browse, search for a real photograph of the same kind of place ("commuter train interior at night", "flooded underground platform") and compare value structure, black level, highlight size and sharpness, the colour of each light source, texture scale, noise, and detail density.
- **Photoreal tells to hunt:** clean or new surfaces; perfect alignment and repetition; uniform roughness; light without falloff; one colour temperature everywhere; missing contact shadows; reflections that don't match the room; text that is too crisp or too clean; everything in focus with no noise in a dark scene; perfect symmetry; empty places with no trace of people.

## 12. Worked plan: a night commuter-train interior

How you would build Frame A, in order, with checks:

1. **References first.** Collect photographs of the specific train type the brief implies, by day and at night, plus close-ups of straps, racks, seat dividers, ads and floor. Write the material list and light list from the photographs. Use the real car's interior dimensions (look them up; don't guess).
2. **Blockout at real scale,** with the camera at eye height and a wide lens matching the chosen device. Shoot it and check the proportions against a photograph.
3. **Build the kit procedurally:**
   - instanced straps and grab bars;
   - wire racks as instanced rods;
   - seats as swept profiles with bevels;
   - fixture housings, doors with rubber seals, vents, screws.
4. **Bake light in Blender:** the tubes as emissive strips, with the windows black for night. Load the lightmaps. Add `RectAreaLight`s matched to the tubes for moving specular highlights on the poles, the floor and the window glass.
5. **Materials:**
   - moquette fabric with sheen and pile direction;
   - painted steel with edge wear;
   - a linoleum floor with roughness breakup;
   - stainless poles with smudges;
   - window glass reflecting the interior.
6. **Wet floor:** a puddle mask along the aisle and planar reflection blurred more vertically than horizontally, so the tube reflections streak toward the camera.
7. **Story and detail:** the umbrella, ad cards and a route map as canvas textures in the right design language, a car-number plate, stickers by the doors.
8. **Life (if the brief wants motion):** gentle car sway; a tube that flickers; warm lights sliding past the black windows; rain on the glass at stations.
9. **Camera:**
   - choose camcorder or phone;
   - barrel distortion, grain stronger in the darks, faint edge fringes, slight softness;
   - the overlay only if the brief is found footage.
10. **Review every round:** "photo or render?", "which camera?", a side-by-side with a real photograph, the photoreal tells. Expect several rounds on the floor and the materials.

Expected outcome: this is one of the most reachable photoreal subjects in a browser. It is a closed interior with static light, so nearly everything can be baked, and its realism comes mostly from specificity, wear and the camera, all of which this skill teaches. Budget most of the effort on references, materials and the floor.
