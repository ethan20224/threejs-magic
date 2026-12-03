# Construction: build like a manufacturer, not like a primitive

Read this when you model anything procedurally: architecture, furniture, machines, vehicles, plants, rock. The principle is one sentence. A viewer decides "built" or "placed" from four cues, in this order: **size** (is it the size the real thing is), **edges** (do they catch light), **joints** (is it made of parts the way it would be made), **seating** (does it rest on something). Most "greybox" and "toy" verdicts trace to one of these four.

In the reference project (a metro station built from a detailed brief) the escalator newels were chunky boxes with wood-grain faces and were scored 9 out of 10, the director had rejected gate piers as wide dark blocks, the wall panels were 3.0 × 1.525 m with dark 12 mm joints at constant contrast (the client's word was "bathroom tiles"), and a fare line looked finished, was scored as passing, and could be walked around. Each is a failure of one cue below.

## Contents

1. [Real dimensions first](#1-real-dimensions-first)
2. [Edges: radius, chamfer, reveal](#2-edges-radius-chamfer-reveal)
3. [Joints and stock sizes](#3-joints-and-stock-sizes)
4. [Thin versus chunky, and segment counts](#4-thin-versus-chunky-and-segment-counts)
5. [Detail hierarchy and detail from logic](#5-detail-hierarchy-and-detail-from-logic)
6. [Seating, contact and coplanar faces](#6-seating-contact-and-coplanar-faces)
7. [Arithmetic before geometry](#7-arithmetic-before-geometry)
8. [Procedural techniques](#8-procedural-techniques)
9. [Organic forms](#9-organic-forms)
10. [Interactive objects: the picture must agree with the collision](#10-interactive-objects-the-picture-must-agree-with-the-collision)
11. [Geometry hygiene](#11-geometry-hygiene)
12. [Symptom, cause, fix](#12-symptom-cause-fix)

---

## 1. Real dimensions first

Work in metres, one unit equals one metre, for anything a person could stand in or hold. Viewers read scale before they read material: everyone knows how tall a door is, so one wrong door makes every other object in the frame wrong. Pick a value inside each range, write it as a named constant, and never retype it as a literal in a builder.

Basis column: **code** = a building code or standard figure (US IBC/IRC, EN 115 for escalators) as reported by public summaries, not the code text; check the edition your client is under. **meas** = measured from a named real product. **typ** = typical practice, varies by country and product, so treat it as a range. **ref** = the value the reference project used.

| Object | Value | Basis |
|---|---|---|
| Standing eye height, adult | 1.55–1.75 m; use 1.6–1.7 | typ; ref 1.7 |
| Seated eye height | 1.1–1.2 m | typ |
| Comfortable walking pace | 1.2–1.5 m/s | typ |
| Shoulder width / one person's lane | 0.45–0.55 m / 0.75–0.9 m | typ |
| Interior door leaf | 2.0–2.1 m high, 0.8–0.9 m wide; double door 1.5–1.8 m | typ |
| Corridor, single-file / two people passing | about 1.0 m / 1.5 m or more | typ |
| Sill height, window | 0.8–0.95 m | typ |
| Stair riser | residential max 0.197 m (7¾ in); commercial max 0.178 m (7 in); comfortable 0.15–0.18 m | code, typ |
| Stair tread (going) | residential min 0.254 m (10 in); commercial min 0.279 m (11 in); comfortable 0.28–0.33 m | code, typ |
| Stair comfort rule | 2 × riser + tread = 0.60–0.65 m (both code limits above land at 0.635 and 0.648) | typ |
| Escalator | 30° incline (35° allowed in some editions for short rises at 0.5 m/s or less); step width 0.6 / 0.8 / 1.0 m; step depth 0.4 m (min 0.38); nominal speeds 0.5 / 0.65 / 0.75 m/s | code for incline, width and depth; speeds are manufacturer options |
| Escalator step geometry | 0.4 m pitch along a 30° slope gives a 0.2 m riser and a 0.346 m horizontal run | ref (arithmetic) |
| Handrail height | 0.865–0.965 m (34–38 in) above the nosing, US; 0.9–1.0 m, UK; ref 1.0 m | code |
| Handrail section | graspable round about 32–50 mm across; reference used a 60 mm tube, which reads slightly heavy | typ |
| Guard / balustrade height | 0.9–1.1 m: US commercial 1.07 m (42 in), residential 0.91 m (36 in); UK galleries and balconies commonly 1.1 m; ref 1.1 m | code, typ |
| Baluster gap | clear gap must stop a 100 mm sphere (US: 4 in) | code |
| Ceiling height | residential 2.4–2.7 m; office 2.7–3.0 m; retail, lobby, platform 3.5–5 m | typ |
| Dining table top | 0.72–0.76 m (accessible dining surfaces are 0.71–0.865 m) | typ, code |
| Chair seat / bar stool seat | 0.43–0.46 m / 0.65–0.75 m | typ |
| Kitchen counter / bar / service counter | 0.90–0.92 m / 1.05–1.10 m / 0.86–1.1 m | typ |
| Bench | seat 0.43–0.46 m, depth 0.40–0.45 m, length 1.5–1.8 m | typ |
| Bollard | 0.9–1.1 m high, 0.15–0.30 m diameter | typ |
| Car (sedan or hatchback) | 4.2–4.9 m long, 1.78–1.95 m wide without mirrors, 1.40–1.50 m high; SUV 1.6–1.8 m high; tyre outer diameter 0.63–0.70 m | typ |
| Metro car | 18.4–20 m long, 2.8–3.0 m wide, about 3.7 m high, floor 1.1–1.15 m above rail. NYC R160: 18.35 × 2.98 × 3.67 m, floor 1.146 m. Toei 10-000: 20 × 2.8 m | meas |
| Rail gauge, standard | 1.435 m | meas |
| Mainline coach | about 24–26 m long, 2.8–3.0 m wide, 3.9–4.3 m high | typ |
| Street lamp | pedestrian scale 3.7–4.3 m mounting height (12–14 ft); roadway 9–15 m. Spacing comes from a lighting calculation per site; one freeway example is 12 m poles every 67 m | typ |
| Tree trunk | diameter measured at breast height (1.3 m). Young 0.05–0.15 m; mature broadleaf 0.3–0.9 m; veteran 1–2 m or more | typ |
| Tree proportion | height ÷ trunk diameter (both in metres) is roughly 40–80 for healthy forest trees; above about 100 the tree is near toppling. A 25 m tree: trunk 0.3–0.6 m | typ |
| Tree height | broadleaf 15–30 m; conifer to 40 m or more | typ |
| Broadleaf leaf / fern frond | 5–15 cm / 0.5–2 m | typ |

Two checks catch most scale errors before any shading. Put a 1.7 m capsule in the scene and look from its eye. Then compare the tallest and the smallest object you built against this table.

## 2. Edges: radius, chamfer, reveal

A real object never has a perfectly sharp edge. Milling, rolling, casting, sanding and wear all leave a radius of a millimetre or more, and that radius catches light as a thin bright line that tells the eye where one face ends and the next begins. A perfectly sharp CG edge has no highlight: two flat shades meet at a hairline, and the edge also aliases into stair-steps. That is the largest single reason a box reads as "CG".

**Typical real edge treatments** (typ):

| Part | Edge |
|---|---|
| Machined aluminium or stainless parts, consumer product housings | 0.5–3 mm radius |
| Sheet-metal bends | inside radius about equal to the sheet thickness, 1.5–3 mm |
| Glass | arrissed (about 1 mm); a polished flat edge reads as a pale green or white line |
| Stone and precast panels | eased 1–3 mm; chamfered 5–10 mm on precast |
| Timber furniture | rounded over 2–6 mm |
| Stair nosing | 5–10 mm radius |
| Fabricated steel box sections and plate | 5–10 mm corner radius |
| Rods, handrail ends | full round (radius = half the diameter) |

**Size the edge by what the camera can resolve.** Pixels per metre at distance *d* are `H / (2 · d · tan(vfov / 2))`, with *H* the viewport height in pixels. For 1080 px and a 60° vertical field of view:

| Distance | px per metre | 3 mm edge | 12 mm gap | 30 mm rod | Radius that spans 2 px |
|---|---|---|---|---|---|
| 1 m | 935 | 2.8 px | 11 px | 28 px | 2 mm |
| 2 m | 468 | 1.4 px | 5.6 px | 14 px | 4 mm |
| 5 m | 187 | 0.56 px | 2.2 px | 5.6 px | 11 mm |
| 10 m | 94 | 0.28 px | 1.1 px | 2.8 px | 21 mm |
| 20 m | 47 | 0.14 px | 0.56 px | 1.4 px | 43 mm |

Read it like this. An edge narrower than about 1 px adds nothing and may shimmer. At the distances where the camera dwells, grow the radius toward 2 px so the highlight survives anti-aliasing and bloom. As a working limit, enlarge up to roughly 3–4 times real size on background parts and stay near real size on hero parts that the camera approaches. Beyond that the part starts to look soft and toy-like.

**Tools, and what each costs** (checked against three r186 source):

- `RoundedBoxGeometry(width, height, depth, segments = 2, radius = 0.1)` from `three/addons/geometries/RoundedBoxGeometry.js`. It builds `2 · segments + 1` subdivisions per axis and clamps the radius to half the shortest side. The result is non-indexed: 108 triangles at `segments = 1`, 300 at 2, 588 at 3 (arithmetic from the subdivision count). Fine for hero parts. For hundreds of parts use `segments = 1`, or build a chamfered box (6 faces, 12 edge strips and 8 corner triangles come to 44 triangles).
- **A chamfer is a 45° bevel, and it is often enough.** A chamfered edge catches one clean highlight and is cheaper than a round. A radius needs 3–4 steps before its highlight stops looking like a facet.
- `ExtrudeGeometry` with `bevelEnabled`. Two traps. The defaults are `bevelThickness = 0.2` and `bevelSize = bevelThickness − 0.1`, so a metres-scale scene silently gets a 20 cm bevel; always set the options. And the bevel adds to the outer size: the outline grows by `bevelSize` all round and the depth grows by `bevelThickness` at each end. Shrink the shape by that amount if the final size matters. Bevels are disabled when you extrude along `extrudePath` (ExtrudeGeometry.js:111).
- **A swept profile** (section 8) when the part is long: rails, skirtings, handrails, girders, cornices. Put the chamfer in the 2D profile and every length of the part has it.
- **Normals decide whether the edge looks crisp.** Averaged normals across a 90° edge make a soft shading gradient and no highlight line. For programmatic geometry use `toCreasedNormals(geometry, creaseAngle)` from BufferGeometryUtils (it splits vertices where the angle exceeds the crease), or build flat-shaded faces per profile edge.

**Reveals and shadow gaps.** Where real parts meet (wall and ceiling, panel and floor, door leaf and frame) the maker leaves an 8–15 mm recessed groove, because tolerances make an exact butt joint impossible and a recess hides the misalignment. In a render it does three jobs: it separates two planes, it adds a true shadow line, and it makes a surface look like it floats just off its support. Model it as a recess in the geometry, with a darker material inside if you like. A dark line painted on a flat texture gives none of the three. How strong the gap reads, and how it should fade with distance, is covered in section 3.

## 3. Joints and stock sizes

Real surfaces are assembled from stock: sheets, tiles, boards, bricks. The stock size sets the joint pitch, and the viewer knows roughly what that pitch should be. Choose a pitch from the table, then place joints where an installer would, never at arbitrary divisions.

| Stock | Typical size | Joint |
|---|---|---|
| Plasterboard (drywall) | 1.2 × 2.4 m, up to 3.0 m | taped and filled, so a plastered wall shows no joints at all |
| Plywood, OSB | 1.22 × 2.44 m | rarely visible; on fair-faced concrete the formwork panel joints and tie holes (every 0.6–1.2 m) show |
| Floor tile, stone or porcelain | 0.3 × 0.3, 0.6 × 0.6, 0.6 × 1.2 m; large-format slabs 1.2 × 2.4 m, up to 1.6 × 3.2 m | grout 2–3 mm, about 2 mm for large formats |
| Facade stone or porcelain panel | about 0.6–1.5 m wide, up to about 3 m tall | open joint 6–10 mm |
| Float glass | stock sheets to about 3.2 × 6 m; typical panes 1.2–2.5 m wide | framed; balustrade glass 12–21 mm laminated, shopfront 10–12 mm |
| Stainless or aluminium sheet | 1.0 × 2.0, 1.25 × 2.5, 1.5 × 3.0 m | bends inside radius about equal to thickness |
| Brick | UK 215 × 102.5 × 65 mm; US modular about 194 × 92 × 57 mm | mortar 10 mm, courses stagger by half a brick |
| Concrete block | 440 × 215 × 100–215 mm | mortar 10 mm |
| Timber board | floor boards 90–190 mm wide; decking 140 mm with 5–8 mm gaps; cladding 100–150 mm | tongue-and-groove or open gap |
| Curtain wall | module 1.2–1.5 m wide; mullion face 50–60 mm | storey height 3.6–4.2 m |

Rules that make joints read as real instead of as a texture:

- **Contrast fades with distance and varies in tone.** Constant-contrast dark lines on a regular grid are the signature of bathroom tile. The reference project's walls were 3.0 × 1.525 m panels with 12 mm dark joints (backing at 22% brightness) and they read as a white tile grid at every distance. A fix of the right shape is joints at about 40% contrast, fading out beyond roughly 15 m, in varied panel sizes, with some walls plain; the reference project's next pass replaced the grid with honed stone broken by living-wall and timber-slat panels.
- **Joints sit on logic.** They line up with door heads, column lines, light slots and floor patterns. Edges end in a cut piece, not a perfect division. Real walls end in a partial panel.
- **Not everything has joints.** Plaster, poured concrete floors, glass walls and welded steel are continuous. Bring joints only where the material has them.
- **Joints need the edge treatment of section 2**, a small chamfer on each panel, or they read as lines drawn on a plane.

## 4. Thin versus chunky, and segment counts

Thin and precise reads expensive; chunky reads cheap or toy-like. The reference project's director rejected gate piers as wide dark blocks, speed gates as cream cabinets and boxy newels, and set slender targets such as 0.18 m blades, 30 mm rods, 10 mm glass and 12 mm gaps. Real structure is slender because steel, glass and aluminium are strong, so a heavy section announces that someone modelled a box and moved on.

Start from real sections, then check the proportion:

- Handrail 38–50 mm, glass panel 10–12 mm, steel hanger or rod 10–30 mm, cable 6–10 mm, door-frame face 40–60 mm.
- Structural depth against span (typ): steel beam about span ÷ 20, concrete slab about span ÷ 25–30, timber joist about span ÷ 20. A 10 m steel beam is about 0.5 m deep, not 1.5 m.
- Members step down in size: primary structure, then secondary members about half as heavy, then tertiary fittings about half again. A frame where everything has the same thickness reads as a diagram.

**Thin things alias.** A 30 mm rod is 14 px wide at 2 m and 1.4 px at 20 m (table in section 2). Below about 1.5 px it crawls or sparkles. For things that must be visible at distance, widen them to at least 1.5 px at the farthest distance the camera sees them, or fade them with distance haze, or swap to a thicker low-detail version. Do not thicken the near version.

**Silhouette segment counts.** Smooth shading hides faceting inside a surface, but the silhouette is always the polygon. For a circle of screen radius *R* pixels and a half-pixel tolerance, the segments needed around the full circle are about `N ≈ π · √R`:

| Screen radius R | 10 px | 25 | 50 | 100 | 200 | 400 | 800 |
|---|---|---|---|---|---|---|---|
| Segments around the circle | 10 | 16 | 23 | 32 | 45 | 63 | 89 |

Example: a 0.15 m radius column at 5 m on 1080 p and 60° vertical is about 28 px in radius and needs about 17 segments. Use screen size to choose the level of detail, not distance alone. The reference project's body mesh sampled curves by angle step, with three levels at π/40, π/16 and π/7 per step (80, 32 and 14 segments around a full circle, matching silhouettes of about 650, 100 and 20 px), and it dropped detail classes (gaskets, reveal lines, small returns) as the level fell, instead of only decimating triangles.

## 5. Detail hierarchy and detail from logic

Detail is allocated in three tiers. Name the tier before you add anything.

| Tier | Seen at | Examples | Where it goes |
|---|---|---|---|
| Primary | the squint test (a blurred thumbnail) | overall mass, silhouette, large openings, big shadows | everywhere, first |
| Secondary | normal viewing distance | panel layout, mullions, door and window reveals, rails, stair flights, the major joints | everywhere the camera goes |
| Tertiary | when the camera comes close | edge radii, fasteners, grain, small joints, wear, labels | only where the eye dwells: the hero object, handrails and handles at hand height, the nearest few metres of the main path, floor-to-wall junctions |

Spend tertiary detail per preset, not per scene. If no preset gets within 3 m of an object, its fasteners are waste. If a preset dwells on an object, give it triple the effort of its neighbours.

**Detail comes from logic, never from greebles.** Every feature must answer "what does this do, and who made it for that reason?" Things real objects have:

| Feature | Why it exists | How to build it |
|---|---|---|
| Joint | stock size, thermal movement, construction sequence | recessed groove or a small step between panels |
| Reveal / shadow gap | hides tolerance, separates materials | recess of 8–15 mm |
| Light slot | a light is there | a recess with an emissive strip inside; the light must exist (see `light.md`) |
| Chamfer / radius | safety, wear, manufacturing | profile edge |
| Drain, weep, vent | water and air must leave | small slot at the low point or in the head |
| Fastener, cover plate | the part has to be held on | a cover plate at each joint, 2 mm reveal; no loose bolts |
| Thickness change | load path | taper toward the free end of a cantilever |

Random panels, vents or "tech" boxes with no function read as greebles, and the viewer feels them as noise. Test: can you say what each added feature does? If not, delete it.

**Photoreal briefs need more than this section gives.** Logic-driven detail makes a thing believable as built. A brief that asks for photographic realism also needs deliberate imperfection and a high density of incidental detail (wear, stains, clutter, things added over time), which is a different budget and a different discipline. Read `photoreal.md` for that before you scale detail up.

**Variation between identical parts.** Real repeated parts differ a little: 1–3% scale, a slightly different tint, a different wear mark. Use `InstancedMesh.setColorAt` for a 2–5% value variation, or a per-instance seed read in the shader. Identical copies at identical brightness read as a pattern.

## 6. Seating, contact and coplanar faces

**Nothing floats and nothing interpenetrates visibly.** Every part rests on, is fixed to, or hangs from something, and the junction has a detail: a base plate, a plinth, a skirting, a collar, a shadow gap. Hidden joins overlap by 5–50 mm (a post runs into the floor); visible junctions have a deliberate seam. Exactly touching faces leave hairline cracks that sparkle (T-junctions), so overlap hidden joins and do not butt them.

**Contact shadows.** A part resting on a surface needs a dark contact line where they meet. Ambient occlusion matched to scene scale provides it (`pipeline.md`); a baked darkening in vertex colours near the base also works. An object without one reads as pasted on. Check the base of every object in the 100% crop.

**Coplanar faces flicker.** The depth buffer has finite resolution, and the nearer the two surfaces are in depth the more often the wrong one wins. For a standard 24-bit perspective depth buffer the smallest resolvable depth step at distance *z* is about `z² / (near · 2²⁴)` (assuming 24 bits and a far plane much larger than near; confirm your render target):

| near | z = 10 m | 50 m | 100 m | 200 m | 500 m |
|---|---|---|---|---|---|
| 0.1 | 0.06 mm | 1.5 mm | 6 mm | 24 mm | 150 mm |
| 1.0 | 0.006 mm | 0.15 mm | 0.6 mm | 2.4 mm | 15 mm |

Slanted surfaces need several times that offset. A new `PerspectiveCamera` defaults to `near = 0.1`, `far = 2000` (PerspectiveCamera.js:33), and after one deck z-fought the sky plane the reference project wrote the rule down as never coplanar, offset at least 0.1 m at that scale (views in that scene ran to 100 m or more). In order of effect:

1. **Raise the near plane** as far as the scene allows. Moving it from 0.1 to 1.0 gains ten times the precision for free. Check that handrails and hands are not clipped.
2. **Never place two surfaces at the same depth.** Separate by at least several times the table value for the farthest distance either is seen.
3. **For decals, inlays and overlays on a surface**, set `material.polygonOffset = true` with negative `polygonOffsetFactor` and `polygonOffsetUnits` to pull toward the camera (Material.js:375–391; sign is standard GL). Or cut the recess into the host geometry, which is the more robust fix.
4. **Transparent overlays**: `depthWrite = false` and an explicit `renderOrder`.
5. `WebGLRenderer` also accepts `logarithmicDepthBuffer` and `reversedDepthBuffer` (the latter needs the `EXT_clip_control` extension; WebGLRenderer.js:83, 3699–3701). Reach for them only when the near and far ratio is truly huge, and measure the cost.

## 7. Arithmetic before geometry

Before building anything that meets something else, compute where it meets. Do the sums on paper (or in a test) and write the numbers down. The reference project's notes record two geometry errors found late (a diagonal glass strip that overran the floor edges, and a hall whose ceiling sat above the floor it was meant to sit under) and draw one lesson: geometry is checked with arithmetic, not intuition.

Worked example, a stair between floors 3.0 m apart:

- 18 risers: 3.0 ÷ 18 = 0.1667 m each.
- Treads are one fewer than risers: 17 × 0.28 m = 4.76 m of run.
- Comfort check: 2 × 0.1667 + 0.28 = 0.613 m, inside 0.60–0.65.
- Code check (commercial): riser 0.1667 ≤ 0.178; tread 0.28 ≥ 0.279.
- Headroom: at every nosing, the vertical distance to anything above is at least 2.1 m.
- An escalator that descends 3.3 m at 30° covers 3.3 ÷ tan 30° = 5.72 m of horizontal run, and every region that lies under that footprint is affected.

**One source of truth.** Put every dimension that two builders depend on into one dependency-free layout module: no three.js import, plain numbers and small pure functions. Builders, camera presets, navigation and tests all import it. Node can then run the tests without a GPU. Micro-detail values that nothing else depends on (chamfer size, groove pitch) can live as a named constants block at the top of the builder.

**Invariant tests** catch drift. Add one whenever geometry must clear something:

```ts
import assert from 'node:assert/strict';
import { STAIR, FLOOR_Y, OBSTACLES, distance } from './layout';   // illustrative names; no three.js inside layout.ts

const rise = STAIR.floorToFloor / STAIR.risers;
assert.ok(rise <= 0.178 && STAIR.tread >= 0.279, 'commercial stair limits');
assert.ok(2 * rise + STAIR.tread > 0.6 && 2 * rise + STAIR.tread < 0.65, 'comfort rule');
assert.ok(Math.abs(STAIR.risers * rise + FLOOR_Y.lower - FLOOR_Y.upper) < 1e-9);   // the top step meets the floor above
for (const o of OBSTACLES) assert.ok(distance(o, STAIR.footprint) > 0.6, `${o.id} too close to the stair`);
```

Useful invariants: clearance between two volumes, a chain of parts that must add up (rise to landing), containment (a crown inside the room), walkable width at least 0.9 m, and "every route is walkable both ways" (section 10).

## 8. Procedural techniques

**Pick the generator by the part's shape** (all names checked against three r186):

| Shape | Generator |
|---|---|
| Round, turned (columns, balusters, vases, droplets) | `LatheGeometry(points, segments)`; points are `Vector2` (radius, height); the reference teardrop is 8 profile points × 10 segments, 140 triangles (counted in Node) |
| Flat outline with holes, with depth | `ExtrudeGeometry(shape, options)`; `Shape.holes` for openings; `ShapeUtils.triangulateShape(contour, holes)` for caps |
| Long, constant section along a path | a sweep (below). `TubeGeometry(path, tubularSegments, radius, radialSegments)` fits a round section of constant radius. Its frames (`computeFrenetFrames`, TubeGeometry.js:66) are rotation-minimising and do not flip, but their starting roll comes from the tangent, not from world up (Curve.js:338–420), so a non-round section such as a rail or bar can end up rolled; use an explicit up vector as in the sweep below |
| Smooth path | `CatmullRomCurve3(points, closed, curveType, tension)`; `getPointAt(u)` is by arc length, `getSpacedPoints(n)` is even in length |

**A sweep helper.** Most moulding, rail and girder work reduces to one function: a closed 2D profile moved along a path. This version gives each profile edge its own flat normal (crisp chamfers), derives the winding from the intended normal so a mistaken profile direction cannot flip faces, and writes UVs in metres. It was run in Node against three r186: a straight path with a counter-clockwise profile, and a quarter-circle path with a clockwise one, gave the expected triangle count, outward normals and no NaN. It has no end caps and averages the tangent at path vertices, so a sharp corner pinches the profile: build corners as separate straight pieces or give them an arc of at least eight samples.

```ts
type P2 = readonly [number, number];

/** Sweep a closed profile (x = right of travel, y = up, metres) along a polyline. UVs are metres: u along the path, v around the profile. */
function sweepProfile(profile: readonly P2[], path: readonly THREE.Vector3[], up = new THREE.Vector3(0, 1, 0)): THREE.BufferGeometry {
  const area = profile.reduce((s, [x0, y0], i) => { const [x1, y1] = profile[(i + 1) % profile.length]!; return s + x0 * y1 - x1 * y0; }, 0);
  const prof = area < 0 ? [...profile].reverse() : profile;                       // make it counter-clockwise
  const n = prof.length, pos: number[] = [], nor: number[] = [], uv: number[] = [];
  const frames = path.map((p, i) => {
    const t = path[Math.min(i + 1, path.length - 1)]!.clone().sub(path[Math.max(i - 1, 0)]!).normalize();
    const s = new THREE.Vector3().crossVectors(t, up).normalize();                // right of travel
    const b = new THREE.Vector3().crossVectors(s, t).normalize();                 // up, perpendicular to t
    return { p, s, b };
  });
  const at = (k: number, [x, y]: P2) => frames[k]!.p.clone().addScaledVector(frames[k]!.s, x).addScaledVector(frames[k]!.b, y);
  let u0 = 0;
  for (let k = 0; k + 1 < frames.length; k++) {
    const u1 = u0 + path[k]!.distanceTo(path[k + 1]!);
    let v0 = 0;
    for (let i = 0; i < n; i++) {
      const a = prof[i]!, c = prof[(i + 1) % n]!, len = Math.hypot(c[0] - a[0], c[1] - a[1]), v1 = v0 + len;
      const q = [at(k, a), at(k, c), at(k + 1, c), at(k + 1, a)];
      const out = frames[k]!.s.clone().multiplyScalar((c[1] - a[1]) / len).addScaledVector(frames[k]!.b, -(c[0] - a[0]) / len);
      const face = new THREE.Vector3().crossVectors(q[1]!.clone().sub(q[0]!), q[3]!.clone().sub(q[0]!));
      const order = face.dot(out) >= 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2];  // winding follows the intended normal
      const uvs = [[u0, v0], [u0, v1], [u1, v1], [u1, v0]];
      for (const j of order) { pos.push(q[j]!.x, q[j]!.y, q[j]!.z); nor.push(out.x, out.y, out.z); uv.push(...uvs[j]!); }
      v0 = v1;
    }
    u0 = u1;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  return g;
}

/** Bar w × h, centred on x, sitting on y = 0, long edges chamfered by c. Counter-clockwise. */
const chamferedBar = (w: number, h: number, c: number): P2[] => {
  const x = w / 2;
  return [[-x + c, 0], [x - c, 0], [x, c], [x, h - c], [x - c, h], [-x + c, h], [-x, h - c], [-x, c]];
};
// A 60 × 40 mm skirting with 3 mm chamfers along a wall:  sweepProfile(chamferedBar(0.06, 0.04, 0.003), wallPath)
```

**Analytic UVs on curves.** Projecting a texture from the world axes stretches it on anything curved or sloped. Instead take `u` as distance along the path and `v` as distance around the profile, both in metres (as above), then set `texture.repeat` to `1 / tileMetres` with `RepeatWrapping`. A texture authored for 1 m tiles then reads at real scale on a part of any length. The reference project used world-box UVs on flat geometry and analytic UVs on every curved surface.

**Merge per material.** One draw call per material per feature. `mergeGeometries(geometries, useGroups = false)` (BufferGeometryUtils.js:133) returns `null` and logs an error if the geometries differ in attribute set or in being indexed (lines 146–170). Normalise first: same attributes everywhere, all indexed or none.

- If the material uses `vertexColors`, every merged part needs a `color` attribute or it renders black. This happened in the reference project (a brass gate, black on screen).
- Vertex colours are the cheap way to carry many tints in one draw call.

**Instance repeated parts.** `new InstancedMesh(geometry, material, count)`; `setMatrixAt(i, matrix)` and `setColorAt(i, color)`, then flag `instanceMatrix.needsUpdate = true`. After moving instances call `computeBoundingSphere()` (InstancedMesh.js:146–151: the docs say you may need to recompute it when an instance is transformed), otherwise culling may use stale bounds and parts pop at the frame edge. Use it for balusters, hangers, steps, leaves, droplets. `BatchedMesh` (addGeometry, addInstance) exists for several different geometries sharing one material; check its current API in the source before using it.

**Determinism.** Seed every random choice (a small `mulberry32`-style generator, or `MathUtils.seededRandom(seed)`, MathUtils.js:242). A scene must build to the same geometry every time, or a screenshot cannot be compared with the last one.

## 9. Organic forms

Natural objects fail in one of two ways: too regular (a grid of identical trees, a perfect sphere with noise) or too blobby (a smooth lump with nothing to break its outline). The fixes are the same: break the silhouette, vary the density in layers, vary every instance, and tie everything to the ground.

### Trees

Trunk: a tube along a curved spine with a radius function `r(s, θ)`, where `s` runs 0–1 up the trunk. The reference project's recipe:

- Taper: `r = trunkR · (1.05 − 0.62 s)`, so the top is about 40% of the base.
- Buttress flare: over the lowest 16% of the height, multiply by `1 + 2.3 · f² · (0.25 + 0.75 · lobe)` with `f = 1 − s / 0.16` and `lobe = max(0, cos(5θ + φ))³`. The base ends up 1.6–3.3 times the trunk radius, with five roots.
- Build it as a custom tube with parallel-transported frames and a radius that varies with both `s` and `θ`, which `TubeGeometry` (constant radius) cannot do.
- Colour by vertex: bark to moss, weighted by the compass side the moss grows on, noise, and less moss higher up. 14 radial segments and 16 rings per trunk.
- Branches in two generations: main branches leave the trunk between 50% and 80% of its length at an elevation of 0.2–0.85 rad, reaching 0.7–1.0 of the crown radius, each with two sub-branches. Add 2–3 lower limbs at about 35–55% of the height so tall trunks do not read as poles.
- Trunk against height follows section 1: for a 25 m tree the trunk is 0.3–0.6 m across, not 1.5 m.

Foliage: **cards, not spheres.** Crossed quads textured from an atlas, with `alphaTest` (the reference used 0.42), `side = DoubleSide`, and normals pointing outward from the crown centre rather than the card's own normal, so the crown lights as one volume instead of a pile of flat sheets. Paint leaves at real size relative to the card: with a 2 m card and 5–15 cm leaves, a leaf is 2.5–7.5% of the card width, so a few hundred leaves per card, darker and denser toward the middle and lighter at the rim. (The reference project's atlas painted leaves at about 10–19% of the cell width, well above real leaf size at card scale; this is the first thing to check if foliage reads as big leaves.) For smoother cut edges set `material.alphaToCoverage = true`; the three docs say it needs an MSAA-enabled context (Material.js:403–409), so check that your post chain actually renders foliage into a multisampled target. For wind see `life.md`.

Avoid the lollipop crown:

- Cards extend beyond the crown shell here and there, and the crown has gaps where sky shows through.
- Density thins at the rim and is dense at the core. In the reference living walls density tapers over the last 2.5 m and fronds droop below the edge.
- Value varies: darker inside, lighter on top (a per-card tint from height within the crown).
- Hanging and clinging things add breakup: moss strands, vines, epiphytes in branch forks, 2–3 sizes of clump.
- Asymmetry: lean the crown toward open light; vary heights; no two trees share a seed.
- Ground contact: buttress roots, fern ring, litter. A trunk rising straight out of flat ground reads as a pole.

### Rock

- Start from `IcosahedronGeometry(radius, detail)`; the triangle count is 20 × (detail + 1)², so detail 3 is 320, detail 5 is 720 (counted in Node). Displace each vertex along its direction by noise in two octaves; the reference ran detail 2 (180 triangles) for small ground boulders. The reference used ±22% at a frequency of about 2 per radius, squashed vertically to 0.55–0.85, and sunk 25% of its height into the ground. A rock that sits on the ground has a hidden bottom; a rock with a visible round base looks placed.
- Colour by facing: up-facing surfaces take moss, the rest stay grey. `moss = clamp(up · 1.4 + 0.15)` was the reference mix.
- For cliffs and ledges build a height field in two parameters with strata: bands 2.6–5.4 m thick, each leaning out to a lip and returning through a sloped ledge, band boundaries warped by noise and kept at least 0.9 m apart. Lips, undercuts and crevices are what make a rock face read at distance; a smooth noisy plane never does.
- Texture with a triplanar sample in world space to avoid stretching on steep faces. three's built-in triplanar helper exists only in the node (TSL) system (`src/nodes/utils/TriplanarTextures.js:26`); with `WebGLRenderer` and standard materials you write it in `onBeforeCompile` (the reference project did).
- Fuse overlapping organic parts (roots on a wall, pebbles in a bank) as a smooth maximum of height fields on one grid, not as intersecting tubes. The junctions come out filleted, as they are in nature.

### Terrain and water bodies

- Terrain: a height-field grid, noise in a few octaves, grid pitch about 0.7 m where walkable and the camera is close (the reference used 0.7 m), vertex colour for tint and moss, normals from the field's gradient. Flatten walkable areas and keep the path clear.
- Water: a body of water is a plane with a shader (life.md) sitting at a precise level inside a basin that you model. Foam and wetness belong at the contact line, so give the shoreline geometry. Keep trunks out of the water: the reference rule was root flare may reach the bank, never the water (centre clearance `0.5 + 1.3 · trunkRadius`).

### Scatter with clearance rules

1. Place in a pure layout module (no three.js) so tests can import it.
2. Use dart throwing with a minimum spacing (5.6 m between canopy trees, 7.5 m under a bridge in the reference), jitter on a grid for ground plants, and clustering for ferns and boulders. Vary sizes by 2×.
3. **Validate before accepting.** Test every crown against the clearance volumes (walls, tracks, trains, truss, walkways, water) and shrink it in 0.3 m steps down to a floor size before dropping the tree. The reference had one function `crownFits` and ran the shrink loop against it.
4. **Keep the random stream stable.** Consume random numbers in the same order whatever the rules decide, and remove or trim plants after placement. Then adding a rule removes a few plants and the rest of the forest stays where it was, which keeps screenshots comparable.
5. Add an invariant test for the rules, so a later edit to the layout cannot put a trunk in the walkway.

## 10. Interactive objects: the picture must agree with the collision

Whatever the player can touch, walk through or ride must agree exactly with what is drawn. The cautionary tale: a fare line looked finished, with gates, glass and cabinets, but the walkable area around it was not closed, so you walked around it. A second, in the same project: a level region lying under the low end of an escalator won the height tie and trapped the rider at the bottom, in three places.

- **Navigation is the truth.** Derive the visible rail, wall or glass from the same data as the walkable region, or the reverse, from one source in the layout module. Place balustrades exactly at the edge of the walkable area, with the player's radius subtracted.
- **Barriers must close.** A barrier (fare line, fence, rope) is only visible geometry until the walkable region has the same gap closed. Build the closure into the data once, and the picture and the collision follow.
- **Openings agree in both states.** A door or gate opens its collision when the leaf is visibly open enough to pass (at docking, for lifts and discs) and closes when it is visibly closed. If they disagree, the player clips through a half-open leaf.
- **Never let a collider be larger than its picture** (an invisible wall), and never smaller (walk-through geometry), unless the difference is below the player's radius margin (the reference used 0.35 m for the player).
- **Moving platforms** (escalators, lifts, discs) expose a floor region that carries the rider by the platform's displacement each frame, plus connector regions open only while docked.
- **Test every route both ways.** Walk each route in both directions, ride every escalator's up and down units, assert that edges hold, and fuzz random points near boundaries. Treat a product bug as a product bug; do not edit the test to pass.

## 11. Geometry hygiene

**Winding and normals.**
- Front faces are counter-clockwise from the outside. Check from the inside of a closed shape; `DoubleSide` hides missing or inverted faces, doubles the cost of large transparent surfaces, and makes the shader flip the normal on back faces (`normal_fragment_begin.glsl.js:14–18`), which is wrong when your stored normals are already authored for both sides, as with crown-centred foliage normals (the reference project overrode the flip in the shader for that reason). Use it for foliage, where it is deliberate. For flat vegetation or grass with `transparent` set, `forceSinglePass = true` avoids the two-pass cost (Material.js:431).
- **Mirroring.** A mirrored `Mesh` (negative scale) is handled by the renderer, which flips the front face when `matrixWorld.determinantAffine() < 0` (WebGLRenderer.js:1200). Baked mirroring is not: `BufferGeometry.applyMatrix4` transforms positions and normals only (BufferGeometry.js:376). Swap two vertices of every triangle after a baked mirror, or mirror at the object.
- Smooth normals across a hard edge give a dull highlight-less gradient; split them (`toCreasedNormals`, or flat per face). Shared vertices for smooth surfaces keep long reflections continuous, which is why the reference project's curved body used analytic normals from the profile.

**No hidden or sliver faces.**
- Delete faces you can never see: the undersides of boxes on a floor, the insides of joined parts. They cost triangles and cause coplanar flicker.
- Skip degenerate triangles. In the sweep above, a zero-length path segment would make a zero vector that normalises to NaN. A NaN vertex or normal is invisible geometry or, worse, a black block smeared by bloom (the reference project's NaN incident). Guard every `normalize()` in builders against zero length.
- Avoid T-junctions between meshes (a vertex of one mesh on the middle of an edge of another); they leave sparkling cracks. Overlap hidden joins or share vertices.

**Attributes.** All merged parts need the same attributes (section 8). Textures: albedo in sRGB, data maps (normal, roughness, ARM) not, mipmaps on, anisotropy raised for floors seen at grazing angles (`materials.md`).

**Cost.** Set correct bounding spheres on instanced and animated meshes rather than disabling culling. Dispose geometries and materials of anything you remove. Do not allocate in per-frame code.

## 12. Symptom, cause, fix

| You see | Usual cause | Fix |
|---|---|---|
| Looks like a toy or a greybox | Razor-sharp edges, no highlight; chunky sections; no joints | Chamfer or round edges sized by the px table; slender real sections; joints and reveals as geometry |
| White grid, "bathroom tile" | Small or mid-size panels, high-contrast joints at constant strength at every distance | Real stock sizes; joint contrast about 40%, fading with distance; varied panels; some surfaces continuous |
| Heavy, cheap railing, newel or gate | Section sizes far above real (blocks for posts, boxes for newels) | Real sections (handrail 38–50 mm, glass 10–12 mm, rods 10–30 mm); steps down in member size |
| Metal on a big face reads as wood | Brushed map stretched over a large flat face | Plain satin material on large faces; brushed grain only on small parts (`materials.md`) |
| Object floats | No base, no contact shadow, gap under it | Plinth or base plate, bury hidden joins 5–50 mm, AO or baked contact darkening |
| Flicker or shimmer where two surfaces meet | Coplanar or nearly coplanar faces; near plane too small | Raise `near`; separate surfaces by several times the depth step; `polygonOffset` for decals; recess inlays |
| Sparkling cracks between meshes | T-junctions, butt joints | Overlap hidden joins; share vertices |
| Round parts show corners at the edge | Too few segments for screen size | `N ≈ π √R`; LOD by screen radius or by angle step |
| Round parts shade lumpy | Mixed or inconsistent normals | Analytic normals from the profile, or `toCreasedNormals` |
| Wire, cable or rail crawls or sparkles | Narrower than about 1.5 px | Widen at the far distance, fade it into haze, or use a thicker LOD |
| Texture stretched on curves or ramps | Box-projected UVs | Analytic UVs in metres (u along, v around), `repeat = 1 / tileMetres` |
| Mirrored half renders dark or inside-out | Winding flipped by a baked mirror | Swap two vertices per triangle, or mirror with the object's scale |
| Part invisible, or black blocks flash | NaN from a zero-length segment; vertex-colour material with no `color` attribute | Guard `normalize()`; add `color` to every merged part |
| Trees look like lollipops or blobs | One round crown, uniform density, no gaps, no lower limbs | Cards past the crown shell, gaps, layered density, value variation, lower limbs, asymmetric lean |
| Foliage looks like paper cards | Each card lit with its own normal | Crown-centred normals; two crossed cards; `alphaTest` |
| Rocks look like potatoes, or pasted on | One noise octave, round base, uniform colour | Two octaves, squash, sink 25%, colour by up-facing, strata for cliffs, triplanar texture |
| Forest looks planted on a grid | Regular spacing, one size, one seed | Dart throwing with jitter and clustering; size spread 2×; per-instance seeds |
| Player walks through a visible barrier, or is blocked by nothing | Visual and navigation built separately | One source of truth; close the walkable region; test routes both ways |
| Stairs, ramps or a floor do not meet | Dimensions never added up | Section 7 arithmetic; invariant tests |
| Draw calls climb with repeated parts | One mesh per part | One `InstancedMesh` per part type; merge per material |
| Instanced parts pop at the screen edge | Stale bounding sphere | `computeBoundingSphere()` after changing instance transforms |
