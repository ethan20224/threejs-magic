# Light

Light is the first thing a viewer reads. In the squint test (`seeing.md`) form, depth and mood come from where light falls, long before any texture is visible. The reference station's design bible put it in one line: "Light does the drama; materials stay restrained." The rig on paper was right (a shadow-casting deep sun, warm 3200 K coves, cool 4000 K slots) and the client still said "sterile". A rig that exists in the code is not a rig that reads in the picture: light only carries a scene when the surfaces it falls on look like real material and the places it does not reach still receive bounce. This file connects numbers to what appears on screen, and gives a symptom table (§10) for frames that read wrong.

Contents: 1 What the numbers mean · 2 Light as a story · 3 Every glow is a fixture · 4 Colour temperature · 5 Faking bounce and GI · 6 Atmosphere and coherence · 7 Time of day and night · 8 Product and macro light · 9 Many fixtures, few lights · 10 Symptom table

Values below come from two real projects (called "the reference project" and "the macro project"); checked against three.js r186/r187 source. Where a value is physics rather than a measured choice, it says so. Frames from those projects are described in words; a scored set is in `examples/calibration/`.

---

## 1. What the numbers mean in three.js

In r186 and r187 lights use physical units. These facts are read from the shader chunks (`lights_physical_pars_fragment`, `lights_pars_begin`, `envmap_physical_pars_fragment`, `common`) and make an intensity predictable:

| Source | Unit | A Lambertian surface facing it outputs (radiance, before exposure and tone mapping) |
|---|---|---|
| `DirectionalLight(I)` | irradiance, no unit stated | albedo × I × cosθ / π |
| `HemisphereLight(I)` / `AmbientLight(I)` | | about albedo × I / π, no cosθ. Hemisphere blends ground→sky colour by 0.5·dot(n, up)+0.5 |
| `scene.environment` (radiance L) | | albedo × L × `scene.environmentIntensity` (the shader multiplies by π, then the BRDF divides by π) |
| `PointLight(I)`, `SpotLight(I)` | candela, `decay` 2 | like a directional light of I/d² at distance d |
| `RectAreaLight(I)` | nits | radiance of the emitting rectangle; no shadows, only Standard/Physical materials, needs `RectAreaLightUniformsLib.init()` |

Consequences you can compute before you render:
- A directional light of intensity π lights a white card facing it to radiance 1.0. The reference sun of 8.5 puts 2.7 on albedo 1, 1.35 on an albedo-0.5 cream wall. The same project's deep sun of 7.0 puts 1.2 on albedo 0.54. Anything above about 1 after exposure compresses toward white, so a strong sun needs albedo at or below roughly 0.6–0.75 (`materials.md`) or planes blow out whatever their colour.
- Hemisphere 0.85 against sun 8.5 is 1 : 10 key to fill on a surface facing both. The 520 cd bounce spots described in §5 equal a directional light of 14 at 6 m, 3.6 at 12 m, 1.3 at 20 m: strong near the pool, gone a vault's height up.
- A sky of radiance 1.0 around a model lights it as much as a directional light of π. If you add a `LightProbe` made from the same capture, you count the diffuse twice. Treat environment, probe and hemisphere as one budget.
- Fog is applied after tone mapping and colour conversion in the built-in materials (`meshphysical.glsl.js`: `opaque_fragment`, `tonemapping_fragment`, `colorspace_fragment`, `fog_fragment`), and tone mapping runs in the material only when rendering straight to the canvas (`WebGLPrograms.js`). With an HDR post chain the fog colour is therefore linear HDR; without one it is the final display colour. Either way, fog colour is what the horizon looks like at that stage.
- Bloom thresholds in the `postprocessing` library act on luminance (Rec.709-style weights: green 0.72, red 0.21, blue 0.07), not on the largest channel. Pure blue (0,0,1) has luminance 0.07 and does not bloom. A pure blue emitter must reach about 14 before its luminance crosses a threshold of 1.0. A saturated emitter therefore has to be driven far above 1 to glow, and at that value tone mapping tends to push its core toward white while only the halo keeps the tint (my reading of the behaviour; check it on your tone mapper).
- The light count is part of the shader program key (`WebGLLights.js`, `WebGLPrograms.js`). Adding, removing or hiding a light mid-run makes lit materials compile new programs: a visible hitch. Fade intensity to 0 instead.

---

## 2. Light as a story

Every frame needs a key, and four supporting roles. In three they map to:

| Role | Job | Typical build |
|---|---|---|
| Key | the one dominant direction; sets shadows and mood | one shadow-casting `DirectionalLight` (sun), or a hot `SpotLight` |
| Fill | keeps shade readable, tints it | `HemisphereLight` (sky colour above, ground colour below) plus `scene.environment` |
| Bounce | light that rebounds off lit surfaces onto undersides and walls | environment capture, bounce lights at sun pools (§5), ground colour of the hemisphere |
| Rim | separates the subject from the background by an edge of light | a second directional or spot behind and above, no shadow; or an emissive strip behind the subject |
| Practicals | lamps, coves, windows, screens that are visibly in the scene | emissive geometry plus optional real lights (§3, §9) |

**One dominant direction.** Point at the key in the screenshot. Shadows must fall away from it, pools on the floor must match the windows or lamps that make them, and the lit side of every object must face it. If two objects disagree, or a window that is clearly sunlit throws no pool, the frame has no story; viewers feel it without naming it.

**Contrast ratio decides the mood.** Key to fill, measured as lit versus shaded luminance of the same material:

| Ratio (linear) | Reads as | Reference rigs |
|---|---|---|
| 1 : 1 to 2 : 1 | overcast, flat, clinical | |
| 4 : 1 | soft daylight, readable and calm | |
| 8 : 1 to 12 : 1 | strong sun, shadows with a shape | hall: sun 8.5, hemisphere 0.85 (10 : 1); deep metro: sun 7.0, hemisphere 0.6 (about 12 : 1) |
| 20 : 1 and up | night with practicals, chiaroscuro | the macro project's near-darkness act, by design (not measured) |

These are cinematography conventions for key:fill (2:1, 4:1, 8:1) extended to what the reference rigs used. Use them as starting points and judge the frame, not the ratio.

**Darkness that holds detail.** The darkest areas should still show texture and edges. Crushed pure-black pockets are a defect (`black unlit pockets` is on the reference project's banned list) and usually mean no bounce reached that area. The fix is never "raise ambient everywhere", which flattens the key. Add the missing bounce where it would physically come from (§5) or lift exposure and keep the ratio.

**Split tone.** Warm key against a cool fill is the cheapest depth tool. The reference hall: sun (1.0, 0.72, 0.42) against a hemisphere of sky 0x9fb8ec and ground 0x7a5a3c. Shade reads slightly blue, sunlit stone reads gold, and the two push apart. Ration it: two temperatures plus accents. The deep metro used warm 3200 K coves and 3500 K interiors against cool 4000 K+ architecture and a sky; every saturated colour beyond that was banned.

**Read your own frame for light** (squint and grayscale versions):
1. Where is the key? Can you point?
2. Is there a lit-to-shade ratio you can see with your eyes half-closed, or is the frame one grey?
3. Does form read in grayscale from light alone?
4. Darkest region: texture visible, or crushed?
5. Brightest region: how much of the frame is clipped? Blown walls and floors are a finding.
6. Is a warm/cool difference visible between lit and shaded areas?

Shadow quality is part of the story. Static sun shadows should be fitted to the volume they cover. The reference deep sun fitted a 4096² map to a 126 m prism, 3.08 cm per texel, target 6 cm or less on walls. Joint lines should come from geometry, not shadow-map texels. `PCFSoftShadowMap` is deprecated since r186 (`constants.js`): use `PCFShadowMap`, and tune `shadow.radius`, `bias` (the reference used -0.00012) and `normalBias` (0.04). Re-render a static map only when the light moves: `renderer.shadowMap.autoUpdate = false`, then set `needsUpdate = true`.

---

## 3. Every glow is a fixture

**What counts as a fixture:** a recessed slot, a cove under a deck edge, a strip in a channel, a ring, a lamp or chandelier, a display or sign, a window or sky opening, a lit interior seen through glass, a vehicle's head and tail lights, fire, hot metal, a candle. The test has three parts:
1. **Name it.** What physical object makes this light? ("A recessed 0.12 m slot with a diffuser, every 12 m.")
2. **Does it have a housing?** Real fixtures sit in something: a bezel, a recess, a reveal with a shadow edge. The reference rings were a 150 mm-wide stainless bezel around a 64 mm slot.
3. **Does it light its surroundings?** A real fixture has a hot core and a falloff onto nearby surfaces. A uniform-width bright stripe on a surface that does not pick up any of its light is decoration.

**Why decorative glow reads cheap.** It outlines or underlines a shape (silhouette decoration) instead of illuminating something; its brightness and width are uniform; its colour matches no light source (cyan, jade, magenta); nothing nearby receives its light. The reference rejected a continuous jade band along a train skirt, equally bright along its whole length, throwing nothing on the platform. The same train's thin white line around its glass nose was accepted because it is a headlight signature, a real fixture. A viewer reads the first as "sci-fi neon" and the second as "a train".

**If something glows and shouldn't:** first turn it off and squint. If it was carrying meaning, make it paint: non-emissive satin enamel, lowered in value and saturation until it reads as paint under the final light (the reference's line stripe). If it is a real fixture, give it a housing, falloff onto neighbours, and a colour from §4.

**HDR values and bloom** (reference settings):

| Thing | Value | Why |
|---|---|---|
| Light strips and rings | max channel 2.8 to 3.2 (`hdrFromKelvin(K, 3.0)`) | luminance 1.8 for 3500 K × 3.0; clears bloom threshold, reads as a hot core |
| Bloom | threshold 0.9 (hall) / 1.0 (metro), smoothing 0.15, intensity 0.7 / 0.55, radius 0.78, 7 mip levels | only fixtures, sun and bright sky bloom |
| Sky zenith | (0.05, 0.21, 0.84) × 1.38, luminance 0.31 | saturated blue stays far below the threshold, so tone mapping and bloom do not wash it to pale |
| Sun disc | gain 48; corona and aureole gains 0.85–0.95 | only the disc is far above the threshold; its glare stays at about 1 |
| Display text | emissive about 1.5 on a black body | readable, no halo smear |
| Backlit stone | emissive map × 1.2 | glows through veins, no white sheet |

An emissive material does not light other surfaces in three.js. Neighbours receive a fixture's light only from the environment capture, a real light, or an analytic term in their own shader (§5, §9).

Set the threshold between the brightest sunlit diffuse surface you want matte and the dimmest fixture. A threshold that is too low makes walls bloom ("everything glows"); one that is too high makes fixtures flat. HDR emitters need a material that ignores lights: `MeshBasicMaterial` with a colour above 1 (Color is not clamped), or `toneMapped: false` if you want exact output.

Putting emissive in the same draw call as lit geometry: a vertex whose colour is above 1.2 in any channel renders as an unlit emitter of exactly that colour. This lets one merged mesh carry both fixtures and housing (the reference project's vertex-glow pattern):

```glsl
// injected after #include <emissivemap_fragment>, with mat.vertexColors = true
float vgGlow = step(1.2, max(vColor.r, max(vColor.g, vColor.b)));
totalEmissiveRadiance += vColor.rgb * vgGlow;
diffuseColor.rgb *= 1.0 - vgGlow;
```

Add a distinct `customProgramCacheKey` when you patch a material (the default is the function's source text, `Material.js:544`), or two different patches can share one program.

---

## 4. Colour temperature

Common sources, with linear RGB (max channel = 1; assign with `new THREE.Color(r, g, b)`, which is linear) and the sRGB hex of the same colour (`new THREE.Color(0xffbf7a)` converts for you). Computed by integrating Planck's law against the CIE 1931 matching functions (Wyman–Sloan–Shirley analytic fit) and converting to linear sRGB. The 6500 K Planckian chromaticity reproduces the commonly cited x,y = 0.3135, 0.3237.

| Source | K | Linear RGB | sRGB hex |
|---|---|---|---|
| Candle flame | 1900 | 1.000, 0.242, 0.000 | #ff8700 |
| Dim incandescent, oil lamp | 2200 | 1.000, 0.313, 0.028 | #ff982f |
| Warm LED, incandescent bulb | 2700 | 1.000, 0.423, 0.100 | #ffae59 |
| Halogen, warm white | 3000 | 1.000, 0.484, 0.155 | #ffb96e |
| Studio tungsten, deep golden light | 3200 | 1.000, 0.522, 0.195 | #ffbf7a |
| Warm interior LED | 3500 | 1.000, 0.577, 0.261 | #ffc88c |
| Neutral LED, cool white | 4000 | 1.000, 0.659, 0.379 | #ffd4a6 |
| Morning/evening daylight | 5000 | 1.000, 0.795, 0.630 | #ffe7d0 |
| Photographic daylight | 5500 | 1.000, 0.852, 0.755 | #ffeee1 |
| Midday daylight, display white (D65) | 6500 | use 1, 1, 1 | #ffffff |
| Overcast sky, open shade | 7500 | 0.828, 0.842, 1.000 | #ebecff |
| Blue sky, deep shade | 10000 | 0.610, 0.695, 1.000 | #cdd9ff |

Notes:
- The 6500 K row is deliberately white: daylight (D65) sits slightly off the blackbody curve (Planck gives 1.0, 0.944, 0.993, a faint magenta), and your display white is D65. Any source below 6500 K reads warm on screen, even "5500 K daylight".
- The source-to-Kelvin pairing is textbook range, not measured here (candle about 1900, tungsten 2700–3200, daylight 5500–6500). The moon is a sun-lit rock and measures slightly warm, but film and games render it cool and bluish because dark-adapted vision shifts blue. The reference night used (0.62, 0.74, 1.0).
- Cheap runtime formula: Tanner Helland's blackbody fit, as used in the reference project (`hdrFromKelvin`). Its output is sRGB-encoded 0–255; skipping the conversion makes warm lights far too saturated and dark.

```ts
function lightFromKelvin(kelvin: number, peak = 1): THREE.Color {
  const t = kelvin / 100, cl = (v: number) => Math.min(255, Math.max(0, v)) / 255;
  const r = t <= 66 ? 255 : 329.698727446 * Math.pow(t - 60, -0.1332047592);
  const g = t <= 66 ? 99.4708025861 * Math.log(t) - 161.1195681661 : 288.1221695283 * Math.pow(t - 60, -0.0755148492);
  const b = t >= 66 ? 255 : t <= 19 ? 0 : 138.5177312231 * Math.log(t - 10) - 305.0447927307;
  const c = new THREE.Color().setRGB(cl(r), cl(g), cl(b), THREE.SRGBColorSpace); // -> linear
  return c.multiplyScalar(peak / Math.max(c.r, c.g, c.b));
}
```

It differs from the table by at most 0.046 per channel from 1900 to 5500 K, and by up to 0.06 near 6600 K (where it returns white). The author's stated validity range was not re-checked this session; it is a fit, not a standard.
- **A Kelvin number is a starting point, not the result.** The reference hall sun is commented "about 3200 K" but stored as (1.0, 0.72, 0.42), roughly 30–40% of the way from a literal 3200 K blackbody (1.0, 0.52, 0.20) toward white; it was tuned by eye. Start from the table, look at the lit surface in the screenshot, and pull toward white until lit stone reads as sunlit stone and not as orange paint.
- **Colour follows the story.** In the reference void the three eras were lit at 2700 K (stone), 4300 K (strata) and 5800 K (polished band), and the progression read unmistakably in one still. Use temperature to label places, not to decorate.

Hot bodies (the macro project's glass at 900 to 1500 K): colour and brightness both change, and brightness changes far faster. Planck × ȳ gives visible luminance relative to 1500 K of about 1.8% at 1200 K, 0.035% at 1000 K and 0.003% at 900 K (order of magnitude only; the analytic fit is less exact in deep red). Colours (linear, max 1): 1500 K (1.0, 0.145, 0), 1200 K (1.0, 0.073, 0), 900 K (1.0, 0.009, 0). A cooling curve that is linear in intensity reads as dimming, not cooling: compress the physical drop for readability, but keep it steep.

Contradiction to resolve in a brief: the macro project's direction calls 1500 K "white-yellow", but a 1500 K blackbody is orange (1.0, 0.145, 0). A yellow-white core is an overexposed orange: an HDR peak high enough that tone mapping desaturates the centre, with orange left toward the rim. Too high a peak gives one flat white disc, which is the "clipping" the same brief warns about. Keep the peak moderate and put limb darkening and convection mottling across the disc, so the value varies instead of saturating.

---

## 5. Faking bounce and GI in real time

three.js has no global illumination. A sun pool on the floor lights nothing else; vault undersides, column backs and the shade side of anything facing a bright surface get only the hemisphere and environment. Result: black pockets, a floor that "does not belong to" the walls, the sterile read. Use these, in this order of cost:

**1. Environment capture from the scene itself.** The best single investment. Render the scene into a cube target from a point inside the main space, prefilter it, and set it as `scene.environment`.
- Two passes: capture with no environment, assign, capture again so the second map contains the first bounce. The reference did exactly this with `CubeCamera` → `WebGLCubeRenderTarget` (HalfFloat) → `PMREMGenerator.fromCubemap`, and `scene.environmentIntensity` 1.1.
- Capture after the static shadow map exists, so the sun pools are in the capture. Hide things that must not reflect (dust, fog sprites) with a flag.
- Resolution: `PMREMGenerator.fromScene(scene, sigma, near, far, { size, position })` defaults to `size` 256, and the reference's `CubeCamera` target was 256. A 256-pixel cube face spans 90°, 2.84 px per degree. At 1080p with 60° vertical field of view the screen has 18 px per degree, so a flat mirror shows each environment texel as about 6 px (curved surfaces compress this): blocky, blurred reflections. This is one half of the "cheap mirror chrome" incident (`materials.md`). Either blur it with roughness (start at 0.25) or capture at 512 or more.
- Capture per zone (void, cavern, lounge) and assign each zone's maps to its materials, so a metal reflects the room it lives in. `material.envMapIntensity` only takes effect when that material has its own `envMap`; with `scene.environment` alone, the value used is `scene.environmentIntensity` (`WebGLRenderer.js`, the `material.envMap === null && scene.environment !== null` branch).
- Environment lighting is static and low-frequency. It will not move with a moving light.

**2. Light probe.** `LightProbeGenerator.fromCubeRenderTarget(renderer, rt)` returns a `LightProbe` whose spherical harmonics carry soft diffuse bounce. The target must be RGBA. Keep it dim (reference 0.8–0.9) because the prefiltered environment already carries diffuse light.

**3. Bounce lights placed at the sun pools.** The cheap trick that gave the hall its warm vault. A sun beam through each window lands on the floor in a pool; put a non-shadowing spot light at that pool pointing up, and the pool lights the vault and column undersides as a real sunlit floor would. The hall used three (one per window) at 520 cd; they cost almost nothing:

```ts
// Where does the beam through a window land on the floor? Walk the light direction down to y = 0.
const travel = SUN_DIR.clone().negate();                 // direction the light moves
const t = windowCentreY / -travel.y;                     // path length from window centre to the floor
const pool = new THREE.Vector3(wx + travel.x * t, 0.25, wz + travel.z * t);
const bounce = new THREE.SpotLight(0xffb866, 520, 60, 1.38, 1, 2); // colour, candela, range m, half-angle rad (79 deg), penumbra, decay
bounce.position.copy(pool);
bounce.target.position.set(pool.x, 30, pool.z);          // straight up; add both to the scene
bounce.castShadow = false;
```

Colour it as the lit floor would tint the light. The reference bounce colour 0xffb866 is linear (1.0, 0.48, 0.13), warmer and more saturated than the sun it came from (1.0, 0.72, 0.42): light that has bounced off warm stone has lost blue once already (physical reasoning, not measured). Keep their number constant for the life of the scene (§1). Use them for static suns with large pools.

**4. Ambient occlusion, baked and vertex.**
- `aoMap` (R channel, `aoMapIntensity`) multiplies indirect diffuse and indirect specular only (`aomap_fragment.glsl.js`). It never darkens direct sun. It darkens crevices that sit in shade, and does nothing to crevices in sun.
- A `color` attribute with `vertexColors: true` multiplies the albedo (`color_fragment.glsl.js`), so it darkens direct light too. Use it as mild dirt or contact darkening, not as AO.
- `lightMap` carries baked indirect (`lightMapIntensity`, UV channel set by `texture.channel`); the Blender bake route is in `assets.md`, and baked GI as a photoreal technique in `photoreal.md`.
- Screen-space AO in post: `pipeline.md`.
- Contact shadow for an object that has to sit on a surface without a real shadow-casting light: a `ShadowMaterial` plane under it, or a baked soft blob. A missing contact shadow is why objects "float" (`construction.md`).

**5. The cheapest bounce: the hemisphere ground colour.** `HemisphereLight.groundColor` is the colour the underside of everything receives. Set it to the lit floor's colour (the reference used 0x7a5a3c, warm brown, in a warm hall), not neutral grey.

**Check:** vault, soffit and column undersides should be visibly lighter than black and tinted by the biggest lit surface near them. If undersides are grey-blue in a golden room, the ground colour or bounce is missing.

---

## 6. Atmosphere and coherence

**Fog colour equals the horizon colour.** If fog is pale grey and the sky is gold, distant objects fade toward a different colour than the sky and a seam appears. The reference made fog colour, `scene.background` and the sky's horizon band one colour, HDR (components above 1 allowed), so far platforms dissolved into the sky.

`FogExp2` factor = 1 − exp(−(density × distance)²) (`fog_fragment.glsl.js`). Choose density from what you want to see:
- Density = 1 / d gives 63% fog at distance d. For 95% fog at d, density = 1.73 / d.
- Hall: 0.0048 gives 1% at 25 m, 6% at 50 m, 21% at 100 m, 60% at 200 m, 94% at 350 m. The reference chose this so platforms fully dissolve by about 350 m and no ground band shows at the horizon.
- Deep metro: 0.0012 gives 1% at 100 m, 6% at 200 m, 16% at 350 m. Indoors needs less.
- Set `material.fog = false` on sky domes and anything inside a different atmosphere (tunnel interiors).

**Haze for depth layers.** Each layer farther away should be lighter, lower in contrast and closer to the horizon colour (aerial perspective). A frame with foreground, midground, background at the same contrast reads flat even with perfect lighting. The macro project's brief for wide shots: "haze-separated depth layers, warm-black haze for depth".

**God rays: derive them from the same shadow map as the floor pools.** If shafts come from mesh cones or a radial screen blur, they will not line up with window mullions, the pools or the dust, and viewers see the fake. The reference ray-marched the sun's own static shadow map at half resolution: 26 steps, jittered with interleaved gradient noise, a Henyey–Greenstein phase function blended with isotropic scattering, density fading with height, composited depth-aware, added before bloom. Windows, columns and roof glazing carve the beams exactly where they carve the pools. Volumetric options, best to cheapest:
1. Shadow-map ray-march in post (above): correct alignment, one half-resolution pass.
2. Height fog plus a lit-dust layer (below): cheap, subtle, aligned.
3. Additive soft cones: only if hand-aligned and with soft fade at both ends; they look pasted on.

**Dust only where there is light.** ~30,000 points in one draw call; each mote samples the sun shadow map and glows only when in direct light. The air is visibly dusty only inside the shafts, so shafts, dust and floor pools agree. Size clamped to 1.7–6 px, slow drift, slow scintillation, deterministic seed (LCG), `AdditiveBlending`, `depthWrite: false`, hidden from the environment capture.

**Coherence rules.** One light logic: a thing visible in the shot should be lit by what is visible in the shot. If a fixture glows, it should appear in the environment capture and light its neighbours. If a window is bright, there is a pool. If the sky shows a sun disc, the key is in that direction. A sky that does not match the sun is the common giveaway.

---

## 7. Time of day and night

Elevation sets shadow length (length ÷ height = 1 / tan(elevation)), colour and contrast:

| Sun elevation | Shadow ÷ height | Reads as | Direct colour (textbook range) |
|---|---|---|---|
| 70° | 0.36 | noon, shadows tucked under objects | 5500–6500 K |
| 38° | 1.28 | afternoon | about 4500–5500 K |
| 14° | 4.0 | evening; the reference hall | about 3500–4000 K, pushed warmer for look |
| 5° | 11.4 | sunset, long dramatic shadows | 2000–3000 K |

Long shadows say "evening" more strongly than any colour grade. Golden hour in photography means the sun within roughly 6° of the horizon; the reference used 14° in the hall and 38° in the metro "golden" state because the look wanted warmth with readable light on the floor. Pick elevation from the look brief, then verify shadow length in the shot.

**Night is not dark blue everywhere.** It is a few motivated pools of light in darkness. The reference night state (its day/night controller): the directional light became a moon at gain 0.085 of the noon sun, colour (0.62, 0.74, 1.0); ambient and environment fell to 14% of day; exposure rose by 55% (eye adaptation) so dark surfaces still held detail; and the picture came from practicals: fireflies, glowing moss, warm station glow. Contrast goes up at night, saturation down, and the warm/cool split is strongest: cold moon, warm lamps. If a night frame is uniformly blue-grey, there are no motivated pools; add practicals and drop ambient. Mixed colour temperatures at night (several lamp types against the moon): `photoreal.md`.

**Transitions without changing light counts:**
- Use one directional light and re-aim it. Day → golden hour by moving elevation and colour; at the swap point the sun gain and moon gain are both 0 (`swapAt` 0.67), so the shadow-camera refit and colour jump are invisible, then the moon's gain rises.
- Never toggle `light.visible` or add/remove lights during a transition (§1: program recompile hitch). Fade intensity to 0.
- Drive everything else by shared uniforms: sky shader uniforms (golden, night, sun occlusion), `scene.environmentIntensity` or a swapped environment, fog colour, hemisphere colours, exposure gain.
- A static sun shadow map must be refit and re-rendered when the light direction moves: `shadowMap.needsUpdate = true`. During a 14 s transition, update every frame or every few; keep the shadow texel density constant by refitting the camera to the same bounding points.
- If the night state raises exposure, check that the sky's luminance is still under the bloom threshold after the gain (§3), or the sky washes to pale and the stars lose contrast.

---

## 8. Product and macro light

For glossy objects the viewer sees the lighting setup itself: a polished surface is a mirror of the lights. You light a product by designing what it reflects.

| Tool | What it does in the picture | Build in three |
|---|---|---|
| Large softbox | a long clean highlight that wraps the form; soft shadow edge | emissive rectangle in the environment scene; or `RectAreaLight` |
| Strip light | a thin highlight line on an edge, defines the contour | thin emissive rectangle, placed beside and behind the object |
| Black flag | deep dark edge that gives silhouette contrast; without black in the environment, glossy objects look flat and washed | black rectangle between lights in the environment scene |
| Gradient card | highlight with smooth falloff instead of a hard-edged blob | emissive plane with a gradient texture |
| White card | opens the shadow side without adding a new highlight | dim white plane in the environment |
| Rim | edge light behind and above; separates subject from background | cool directional behind, no shadow |

Build a studio environment as a small scene (emissive rectangles on black, flags, cards), prefilter it with `PMREMGenerator.fromScene`, and use it as `scene.environment`. `RoomEnvironment` exists in `three/examples/jsm/environments` as a quick start; it is a generic room, so replace it for hero shots. `RectAreaLight` gives real specular shapes but has no shadows and needs `RectAreaLightUniformsLib.init()` (header of `RectAreaLight.js`).

**The hero object as the light (near-darkness scenes).** The macro project's Act 1 brief: "near darkness; the marble is the light." What made it work:
- Image-based fill barely above black; a dim cool rim from high up as the shadow-casting key; warm furnace fill in the distance. Detail lives in the darks.
- The marble's light follows its temperature in colour and intensity (§4). A `PointLight` at the marble, coloured and scaled by temperature. 1500 K must bloom without clipping to flat white.
- Surfaces make a single light visible only through variation. The wet-black basalt had roughness varying between damp-glossy and dry-matte (starting values of mine: damp about 0.1–0.2, dry about 0.6–0.8), so the glow slides and breaks along the walls instead of forming one smooth blob. The director marked this "the signature image". Uniform roughness would have lit the walls as one soft gradient.
- Forged iron: brighter worn edges and mill scale catch the rim; rust sits in recesses (`materials.md`).
- Glass reflections come from the real scene environment, sharp, on the surface only. The review note on the glass marble: "blurred squares and diamonds floating inside the glass" were doubled reflections of rectangular lab lights. Reflect the scene's environment, not a rig of rectangular lab lights, and keep the reflection on the surface rather than repeated inside the volume.

World scale matters for macro. Candela falloff is computed in scene units: at 1 unit = 10 cm, distance in units is 10× distance in metres, so I/d² is 100× smaller than at metre scale and intensities tuned for metres come out about 100× too dim (derived from the formula, not measured).

---

## 9. Many fixtures without many lights

Real lights cost per fragment and change the shader key. Budget a handful (a sun, a hemisphere, a probe, a few bounce spots), and fake the rest.

| Technique | How | Gives | Does not give |
|---|---|---|---|
| Emissive mesh in the environment capture | fixtures are emissive geometry present when the cube is captured | soft bounce from every fixture for free | movement; fine detail (static, low resolution) |
| Analytic light in the material | the shader computes light from known ring/strip geometry | pools and falloff on nearby stone for hundreds of fixtures | shadows, specular, motion |
| `SpotLight.map` cookies | a texture masks a spot's colour; works only while `castShadow` is true (`SpotLight.js`) | window/blind/foliage patterns | cheapness: it costs a shadow map |
| `vertexGlow` | merged mesh carries emitters in vertex colour (§3) | one draw call for many emitters | falloff onto neighbours (add via analytic or env) |
| Instanced emitters | `InstancedMesh` + `setColorAt`, `MeshBasicMaterial` | thousands of identical lamps | per-lamp shadows |
| Nearest-N real lights | only the N lamps near the camera get real lights, fading intensity to 0 | local pools where it matters | a changing light count (keep N fixed, set intensity 0) |

**Analytic ring and strip light (the reference void).** The void's rings and cove strips were emissive meshes; their light on the rock came from a function in the material's fragment shader. Per fragment it finds the nearest point on the ring or segment and adds wrapped Lambert × 1 / (d² + softness). Because rings were spaced at a constant pitch, each fragment evaluated only the pair of rings around it (no search); strips more than 6 m away were skipped; and an optional wide, soft bounce term kept the rock from going pure black between rings. Added as emissive, so it multiplies albedo:

```glsl
vec3 L = nearestPointOnFixture - P;                 // ring: along the ring's circle; strip: clamp(t, 0, 1) on segment A->B
float d2 = dot(L, L);
vec3 Lh = L * inversesqrt(max(d2, 1e-6));
float lam = clamp((dot(N, Lh) + wrap) / (1.0 + wrap), 0.0, 1.0);   // wrap about 0.45: light bends around edges
float emit = 0.3 + 0.7 * clamp(dot(-Lh, fixtureFacing), 0.0, 1.0); // fixtures emit mostly forward
acc += fixtureColor * lam * emit / (d2 + softness);                 // softness about 0.3: no singularity at the fixture
// then, injected after emissivemap_fragment:
totalEmissiveRadiance += diffuseColor.rgb * acc;
```

Result in an approved still of the void: warm rings picking out each ledge and joint of the rock wall, bright lines with soft glow on the stone next to them, deep shadow between rings. The trade: no shadows, no specular, sources baked into the program (give the material a unique `customProgramCacheKey` tag), cheap for rhythmic geometry such as rings, coves and slots.

**Light the room from where the light is.** Rings, coves and slots should light the surface they sit against and the one opposite, not both equally. A cove under a deck edge lights the soffit and the wall above, not the floor.

---

## 10. Symptom → cause → fix

| You see | Cause | Fix |
|---|---|---|
| Flat, grey, shapeless light | no dominant direction; hemisphere or ambient too strong; no environment; key:fill under 3:1 | one shadow-casting key; fill at ≤ 1/8 of key; add environment; split tone warm key vs cool fill (§2) |
| No shadows or weak ones | shadow camera too big, `castShadow`/`receiveShadow` missing, bias too high, fill too bright, or static map never refreshed | fit the frustum to what it covers, set cast/receive, check `needsUpdate` after moving a light, lower hemisphere |
| Shadows stair-stepped or blobby | texel too coarse: map too small for the box | fit tightly (`left/right/top/bottom/near/far`), 4096², aim for ≤ 6 cm/texel on visible surfaces; `radius` 1–3 |
| Light leaking under walls, acne on surfaces | bias / normalBias wrong; coplanar faces | `normalBias` about 0.04, small negative `bias`; keep ≥ 0.1 m between near-coplanar surfaces at hall scale (reference lesson) |
| Blown white planes | albedo too high for the sun (§1 arithmetic), exposure, no tone mapping | albedo ≤ 0.6–0.75 under strong sun; lower sun or exposure; verify the tone mapper (`pipeline.md`) |
| Black pockets | no bounce reaches the area | environment capture; bounce lights at sun pools; hemisphere ground colour = floor colour; lift exposure not ambient |
| Everything glows | bloom threshold under the brightest lit diffuse surface; emissive on things that are not fixtures | threshold above lit stone and below fixtures; remove decorative emissive (§3) |
| Neon or sci-fi bands | glow with no fixture, uniform width, saturated colour | make it paint, or give it housing, falloff, §4 colour |
| Muddy, low-contrast midtones | fill too high; fog too dense or wrong colour; grade lifting blacks | lower hemisphere; fog density per §6; compare against the squint image |
| Wrong-feeling colour (orange paint, grey-blue gloom) | Kelvin colours used literally or saturated; sRGB values used as linear; both warm key and warm fill | desaturate 30–40% toward white (§4); `setRGB(..., SRGBColorSpace)` for 0–255 inputs; give the fill the opposite temperature |
| Sky and horizon do not meet | fog colour ≠ horizon colour | one HDR colour for fog, background, horizon band (§6) |
| Shafts, pools and dust do not line up | separate fake systems | all three read the same sun shadow map (§6) |
| Polished floor looks dull, no reflections | environment missing, empty or low-res; roughness too high; floor not reflecting what is lit | capture scene environment after sun pools exist; floor roughness 0.15–0.25; check the camera sees something bright in its reflection |
| Metal reads painted, grey or brown | environment uniform or from another zone | per-zone environment; contrast in what it reflects (`materials.md`) |
| Night is uniformly blue | no practicals; ambient too high | pools of warm light, ambient at about 14%, exposure up (§7) |
| Light pops or hitches when a lamp turns on | light count changed → shader recompile | keep the count constant; fade intensity |
| Frames flash black blocks | NaN passed to bloom | `shaders.md` |
| Colour bands in gradients (sky, fog) | 8-bit banding | dither: `material.dithering = true` on built-in materials (`Material.js`), a few LSB of noise in a custom sky shader or in the grade |
