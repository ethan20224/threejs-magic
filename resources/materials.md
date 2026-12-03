# Materials

A material is not a set of parameters. It is what a viewer sees when that set meets a particular light, at a particular distance, next to particular neighbours. The reference station failed here: every material was set to a plausible value, and the client saw "bathroom tiles, escalators lousy, mirror trains cheap". Each of those was a response problem (what the surface reflects, how its detail behaves with distance), and none could have been fixed by changing a colour. This file gives you the translation from parameters to perception, physical anchors to check against, and a symptom table (§9).

Contents: 1 The principle · 2 Parameter → perception · 3 Physical reference values · 4 Roughness · 5 Textures · 6 Material families · 7 Wear and story · 8 Practical traps · 9 Symptom table

Numbers come from two real projects (the reference station and the macro project), the three.js r186/r187 source, and published reference data; sources are named where used. Frames from those projects are described in words; a scored set is in `examples/calibration/`.

---

## 1. The principle: judge a material where it is seen

Never judge a material in isolation or at an inspection distance you will not use. For every surface:
1. Crop the screenshot at the distance the player will actually see it. Describe it in plain words ("a flat cream panel, same value top to bottom, a dark-brown edge").
2. Name what a stranger would call it. If the answer is not the intended material, the response is wrong.
3. Ask what the real material does at that distance: how sharp its reflections are, whether its joints are visible, how big its grain is.
4. Change the response (roughness, metalness, environment, scale, variation), not just the colour. Change one thing, shoot again.

**Distance arithmetic.** At 1080p with a 60° vertical field of view one rendered pixel covers 1.07 mm × distance in metres (2·tan(30°)/1080). So:

| Distance | 1 px covers | Consequence |
|---|---|---|
| 1 m | 1.1 mm | grain of 1–2 mm is just resolved |
| 3 m | 3.2 mm | a 3 mm joint is 1 px; fine grain is gone |
| 10 m | 10.7 mm | a 12 mm joint is about 1 px |
| 25 m | 27 mm | joints, chips and brush lines are sub-pixel |

Anything finer than about 2 px must lose contrast with distance, or it becomes shimmer, a tile grid or a moiré. Textures do this by themselves through mipmaps. Geometry does not: a 12 mm dark gap stays a dark line at every distance. Fade it explicitly (§2 row 3).

**Fresnel decides when a surface mirrors.** A dielectric at F0 0.04 reflects 4% looking straight at it, 7% at 60° from the normal, 41% at 80° and 65% at 85° (Schlick, as in three's `F_Schlick`). For a camera 1.7 m high, floor 3 m away is at 60° (7% reflection), 10 m away at 80° (42%), 30 m away at 87° (76%). A polished floor therefore shows reflections in the middle distance, not at your feet. What it reflects there must be worth seeing (§5 of `light.md`).

---

## 2. Parameter → perception

The core table. Each row is a real incident or a standard failure; "Fix" gives the starting values.

| # | Setup | What the viewer sees | Why | Fix |
|---|---|---|---|---|
| 1 | `metalness 1`, `roughness ≤ 0.1`, environment captured at 256 px or from the wrong zone | A smeared or blocky copy of the surroundings, often brown; cheap chrome | Train body 0.06 / 1 (client: "mirror trains cheap"). A 256 px cube face spans 90° (2.84 px per degree); on screen a flat mirror shows each texel as about 6 px. In one rejected still the reflected vault is visibly built from large squares; in another the upstairs hall is reflected inside the cavern, so the body reads brown | Satin 0.25–0.4 (reference stainless 0.28, champagne 0.30) unless the environment is rich, ≥ 512 px and captured in the right zone. Polish only small trims |
| 2 | Brushed streak map (roughness or normal) on faces over about 0.3 m | Wood grain, planks | Steps "brown wood slats", newels "wood-grain boxes". The map was streaks about 4 mm wide (256 per 1 m tile) stretched along the face: fine on trim, a parallel-plank pattern across a large flat face, lit warm and reflecting a brown environment | Plain satin, no map, on large faces (escalator metal: 0.28). Brush only trim a few cm wide, or use `MeshPhysicalMaterial.anisotropy` with a low value |
| 3 | High-contrast, regular joints | Bathroom tile, white grid at every distance | 3.0 × 1.525 m panels with 12 mm gaps over a 0.22 backing: constant contrast, constant spacing. Real joints are low-contrast, vary, and vanish with distance | Joint at about 40% contrast, faded out beyond about 15 m (starting target), panel sizes and bond varied, per-panel tone ±3–5%. Typical construction values: tight stone joints a few mm, brick mortar about 10 mm |
| 4 | Albedo 0.9–1.0 under a strong sun | Plaster; blown planes with no texture | Near-white honed limestone "read as sterile bathroom tile" and was re-tinted warm (0xe9dcc6) | Albedo ≤ 0.6–0.75 under a sun of 7–8.5 (§3); warm the hue; keep texture contrast; count clipped pixels |
| 5 | Coarse, high-contrast speckle | Confetti, gravel | Rejected terrazzo (`examples/calibration/08`): black, white, grey and gold chips in similar proportions, each large enough to read individually from standing height, light pixels across the whole floor | Fine grain, low contrast (see terrazzo, §6). Approved version (`examples/calibration/09`): near-black floor with a sparse fine sparkle |
| 6 | One roughness value everywhere | CG, plastic | Nothing in the world is uniform: smudges, wear, damp | Vary roughness at three scales (§4); this is the main realism lever |
| 7 | Weak normals and nothing to reflect | Plastic; flat | Without micro-relief and a contrasty environment, a surface has no cue for its material | `normalScale` 0.3–1.0 by material (§5); an environment with bright and dark regions |
| 8 | Texture authored at the wrong scale | Toy, or giant | A 6 m tile of running-bond stone over 40 m panels read as 1910 brickwork in a 2035 hall | One repeat = real metres (§5). Prefer a procedural pale mineral map and take joints from geometry |
| 9 | A repeat you can find | Wallpaper | Same tile within one view | Macro variation, detail layers, bigger tiles for low-detail materials (§5) |
| 10 | Glass with high opacity, bright reflection | Opaque mirror (a rejected train front) | Reflection beats transmission; the lit interior never shows | Dark-tinted curved panel, moderate reflection, a lit interior behind (the approved train nose); reflect the right zone (§6) |
| 11 | Large flat metal face with a uniform environment above it | Reads as matte cream paint | Speed-gate cabinets accepted only with a residual: the flanks are one flat cream value top to bottom, with no highlight and no gradient. A flat panel reflects one smooth patch of the environment, which is indistinguishable from paint | Give the face something to vary: a bright ceiling and dark floor in the environment, roughness 0.2–0.35, bevelled edges that catch a highlight, seams, slight curvature, very low-frequency roughness variation |
| 12 | One flat reflective sheet standing in for water | Brown smeared plastic sheet | The water wall shipped after two normal-map strategies (noisy, then smooth laminar flutes with ±4° ripples, which the agent scored 9–9.5). The client still saw "a flat sheet with a brown smeared normal response" and chose a natural waterfall instead. Smoothing the normals was not the missing ingredient | Water reads through what is not the surface: the dark stone seen through it, white aeration, ledges that break the flow, mist and a pool where it lands (§6, water) |
| 13 | Albedo 0 or almost 0 | Crushed black, no detail | Nothing real is pure black | Keep darks at or above charcoal (0.02); 0.014 only as a deliberate tolerant lower bound (§3) |
| 14 | Emissive used to colour a surface | Glowing paint | A rejected jade train stripe | Non-emissive satin enamel; under the strong deep sun the reference floor inlays sat at values 0.34–0.36; `light.md` §3 |

---

## 3. Physical reference values

All "linear" values are for `new THREE.Color(r, g, b)` and for texture-free `color`. Hex values are sRGB, for `new THREE.Color(0x…)` (converted to linear for you; verified in `Color.js`).

**Albedo of real surfaces.** Sources: physicallybased.info API (CC0 database by Anton Palmqvist, fetched this session; values read as linear sRGB because the magnitudes only make sense that way and the site offers a linear/ACEScg toggle; no explicit sentence found); Wikipedia "Albedo" sample table (broadband solar albedo; its cited sources are Pon 1999 for asphalt, Markvart & Castañer 2003 for soil, grass, concrete, snow).

| Surface | Albedo (linear) | Source |
|---|---|---|
| Charcoal | 0.02 | physicallybased.info |
| Fresh asphalt | 0.04 | Wikipedia (Pon 1999) |
| Worn asphalt | 0.12 | Wikipedia (Pon 1999) |
| Bare soil | 0.17 | Wikipedia (Markvart & Castañer) |
| Brick | 0.26, 0.095, 0.061 | physicallybased.info |
| Dry sand | 0.44, 0.39, 0.23 | physicallybased.info (Wikipedia gives desert sand 0.40) |
| Concrete (new) | 0.51 (database); 0.55 (Wikipedia) | both |
| Snow, fresh | 0.85 (database); 0.80 (Wikipedia) | both |
| White marble | 0.83, 0.79, 0.75 | physicallybased.info |
| Skin, lightest to darkest of the six types listed | 0.85, 0.64, 0.55 to 0.09, 0.05, 0.02 | physicallybased.info |

Not listed because no source was fetched: white paint, wood. Grass is 0.25 in the Wikipedia table, but broadband albedo includes near-infrared that screens do not show; visible-light leaf albedo is far lower (about 0.05–0.15, general remote-sensing knowledge, not from the fetched tables). Foliage in a render should be dark.

Usable range for a texture's base colour (Filament documentation, fetched): sRGB 50–240 strict (linear 0.032–0.871), 30–240 tolerant (0.013–0.871). Nothing real is pure white or pure black. The reference terrazzo matrix #1f2024 is linear 0.0137, inside the tolerant band.

**Brightness check.** A lit diffuse surface outputs albedo × I × cosθ / π (`light.md` §1). Under the hall sun (8.5): albedo 0.87 gives 2.35; albedo 0.5 gives 1.35; albedo 0.18 gives 0.49. That is why strong suns want albedo ≤ 0.6–0.75, and why the reference scaled deep terrazzo by 0.54 under its 7.0 sun.

**Metal F0 (base colour of a metal).** In three, `color` is the metal's F0 when `metalness` is 1 (`lights_physical_fragment.glsl.js`: `specularColorBlended = mix(specularColor, diffuseColor.rgb, metalnessFactor)`). Source: physicallybased.info (measured-data database; linear); hex computed from the linear values.

| Metal | Linear F0 | sRGB hex | Reads as |
|---|---|---|---|
| Silver | 0.991, 0.985, 0.974 | #fefdfc | near-white, neutral |
| Aluminium | 0.916, 0.923, 0.924 | #f5f6f6 | bright, cool-neutral |
| Chromium | 0.654, 0.685, 0.701 | #d3d8da | darker, cool |
| Stainless steel | 0.669, 0.639, 0.598 | #d6d1cb | mid grey, a little warm |
| Iron | 0.530, 0.513, 0.494 | #c0bebb | dark grey |
| Titanium | 0.441, 0.400, 0.361 | #b1aaa2 | darker, warm grey |
| Nickel | 0.697, 0.641, 0.563 | #d9d1c6 | warm grey |
| Copper | 0.932, 0.623, 0.522 | #f7cfbf | salmon orange |
| Brass | 0.910, 0.778, 0.423 | #f5e4ae | yellow |
| Gold | 1.059, 0.773, 0.307 | #ffe496 | deep yellow |

Filament's table (sRGB hex, fetched) is in the same neighbourhood for most metals but not identical (it lists silver warmer: #f7f4e8; no chromium). Published tables differ by up to about 0.18 per channel in linear terms (copper's green and blue, silver's blue; computed from the two tables). For near-neutral metals the triple matters far less than roughness and what the surface reflects. Only copper, brass and gold are identified by hue. The reference stainless was 0xcdd2d5 (close to chromium), champagne anodised aluminium 0xcdbb98 at roughness 0.30, aged brass 0xc4953f (linear about 0.55, 0.30, 0.05, much darker than clean brass because it is aged, with a grunge roughness map of 0.55–1.0 of the scalar).

**Dielectric F0.** The default is 0.04 (IOR 1.5; `material.specularColor = vec3(0.04)` in Standard, `((ior−1)/(ior+1))²` in Physical). Filament's table (fetched): water 2% (IOR 1.33), fabric 4–5.6%, plastics and glass 4–5%, skin 2.8%, gemstones 5–16%. Do not push dielectrics to metal-like reflectance: a plastic with a bright reflection is the "plastic" read.

**Metalness is almost binary.** Use 0 or 1, with in-between values only where a map blends paint over metal (worn edges). Mid values over a whole surface read as dirty plastic.

---

## 4. Roughness

Three squares the value for GGX (`alpha = roughness²`, `lights_physical_pars_fragment.glsl.js`), floors it at 0.0525 in r186 and 0.045 in r187 (so `roughness: 0` is never a perfect mirror), and adds a "geometry roughness" from the normals' screen-space derivative, so tight bevels and curvature blur reflections a little (the reason a bevel highlight reads soft). The glTF-style maps read the G channel and multiply it by the scalar (`roughnessmap_fragment.glsl.js`).

| Roughness | What a reflection looks like | Typical materials |
|---|---|---|
| 0.05–0.12 | sharp, clear mirror image; needs a rich environment | glass, polished chrome, wet stone surface, still water |
| 0.12–0.25 | recognisable but softened shapes; sun and windows are clear | polished stone and terrazzo (reference 0.18–0.24), car paint with clearcoat |
| 0.25–0.4 | soft gradients and blurred highlights; shows the room's light and dark | satin metal (0.28), anodised aluminium (0.30), lacquered wood |
| 0.4–0.65 | broad, low sheen; highlight a wide glow | honed stone (0.5–0.66), brushed or aged metal, oiled wood |
| 0.65–0.9 | almost no reflection except at grazing angles | plaster, raw wood, concrete, rock, fabric |
| 0.9–1.0 | chalk-matte | dry soil, felt |

**Variation is the main realism lever.** Real surfaces carry several scales at once, and the eye uses roughness variation to read material and age:
- **Macro (0.5–3 m):** smudges, damp and dry patches, polished walking paths. Low-frequency fbm in the roughness map, ±0.1–0.2.
- **Meso (cm):** fingerprints, scratches, stains along edges; edges worn smoother on stone, brighter on painted metal.
- **Micro (mm):** grain, pores; handled by the normal map and mips.
- **Damp versus dry** (the macro project's basalt): patches of glossy and matte with soft boundaries, so a single light slides and breaks along a wall instead of making one blob. Puddles and layered wetness: `photoreal.md`.
- Because the roughness scalar multiplies the map, set the scalar to the largest roughness you want and let the map hold 0.3–1.0 of it. The reference aged brass used `roughness 0.42` with a deterministic fbm map spanning 0.55–1.0.

---

## 5. Textures

**Sources.** Poly Haven and ambientCG (both CC0, both named in the macro project's direction) ship PBR sets with real-world dimensions. The reference project stored Poly Haven's `dimensions` field as `metersPerTile` in a manifest, one entry per material, and used the sets as: `diff` (sRGB), `nor` (linear), `arm` (linear). Record licences in the project's asset file.

**World-scale UVs.** One texture repeat equals its real size in metres, set from the manifest, never by eye. Check by placing a known object beside it: a door 2.1 m, a brick 215 × 65 mm, a floor tile 0.3 m. The reference projected each triangle along its dominant normal axis so any prism got correctly scaled UVs:

```ts
// geo must be in world units. u,v = the two world axes most parallel to the face; one repeat = metersPerTile metres.
function applyWorldUVs(geo: THREE.BufferGeometry, metersPerTile: number): THREE.BufferGeometry {
  const g = geo.index ? geo.toNonIndexed() : geo, p = g.getAttribute('position');
  const uv = new Float32Array(p.count * 2), inv = 1 / metersPerTile;
  const v = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()], e = new THREE.Vector3(), n = new THREE.Vector3();
  for (let i = 0; i + 2 < p.count; i += 3) {
    v.forEach((q, k) => q.fromBufferAttribute(p, i + k));
    n.subVectors(v[2], v[1]).cross(e.subVectors(v[1], v[0]));
    const ax = Math.abs(n.x), ay = Math.abs(n.y), az = Math.abs(n.z);
    v.forEach((q, k) => {
      const [a, b] = ay >= ax && ay >= az ? [q.x, q.z] : ax >= az ? [q.z, q.y] : [q.x, q.y]; // floor, x-facing wall, z-facing wall
      uv.set([a * inv, b * inv], (i + k) * 2);
    });
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return g;
}
```

**Texel density.** Millimetres per texel = metres per tile ÷ resolution. A texture looks soft where one texel covers more than one screen pixel, i.e. closer than (mm per texel ÷ 1.07) metres at 1080p. From the reference manifest:

| Set | Tile | Res | mm / texel | Soft closer than |
|---|---|---|---|---|
| floor marble | 1.5 m | 2k | 0.73 | 0.7 m |
| column marble | 2.0 m | 1k | 1.95 | 1.8 m |
| platform stone | 2.24 m | 1k | 2.19 | 2.0 m |
| wall stone | 6.0 m | 1k | 5.86 | 5.5 m |

A 6 m tile at 1k is blurry at conversation distance. Add a detail layer (below) rather than enlarging every texture.

**Colour space, the rule that is easy to get wrong.** Albedo and anything that is colour: `texture.colorSpace = THREE.SRGBColorSpace`. Data (normal, roughness, metalness, AO, height, ARM): leave `NoColorSpace`, the default. The `MeshStandardMaterial` docs state this for each map. Wrong choices give washed-out or too-dark colours, and roughness that is too low or too high everywhere.

**ARM packing.** One texture holds ambient occlusion in R, roughness in G, metalness in B. three reads exactly those channels (`aomap_fragment`, `roughnessmap_fragment`, `metalnessmap_fragment`), so assign the same texture to `aoMap`, `roughnessMap` and `metalnessMap`. Three consequences: the scalars multiply the map (a `metalness` of 0 cancels a metal map; the reference assigned `metalnessMap` only to materials with metalness above 0); `aoMap` darkens only indirect light, so it will not put dirt in sunlit crevices (`light.md` §5); `aoMap` reads UV channel 0 unless you set `texture.channel`.

**Normal maps.** three expects the OpenGL convention (+Y up); a left-handed (DirectX) map needs `normalScale.y` negated (comment in `MeshStandardMaterial.js`). Typical `normalScale`, from the reference tuning: subtle stone 0.3–0.5 (honed limestone 0.3–0.35, columns 0.35, dark marble 0.4), polished marble 0.6, worn iron 0.8, rough stone and ballast 1.0–1.2. Strong normals shimmer first at grazing angles and in the distance; if they do, lower `normalScale` and check anisotropy and mipmaps (below).

**Anisotropic filtering and mipmaps.** `texture.anisotropy` defaults to 1, which smears floors at grazing angles. Set `Math.min(8, renderer.capabilities.getMaxAnisotropy())` on every material map (the reference used 8; 16 where the budget allows). Loaded and `CanvasTexture` images get mipmaps by default; a `DataTexture` does not (`generateMipmaps = false`, nearest filtering), so set `generateMipmaps = true` and `minFilter = THREE.LinearMipmapLinearFilter` yourself or it will shimmer at distance.

**Breaking up tiling.** Use several, cheapest first:
1. **Macro variation:** multiply albedo (±8–12%) and roughness (±0.1) by low-frequency noise in world space, period 5–20× the tile.
2. **Detail layer:** a second sample of the same or a finer map at about 7–10× frequency, blended over the first. This is also how you fix texel density (above).
3. **Bigger tiles for low-detail materials** (plaster, concrete) and smaller for high-detail (fabric: 0.336 m for bouclé in the reference manifest).
4. **Triplanar or box projection** for rock and terrain (the UV function above for hard surfaces).
5. **Stochastic or hex tiling:** blend 2–3 randomly offset samples; three times the texture fetches, so only for large floors and rock. It breaks textures with structure (brick, tile, boards), so do not use it there.
6. **Per-instance variation:** `InstancedMesh.setColorAt` for tint, UV offsets baked into geometry per object.

Macro variation as a patch on a standard material. The injection points are real (`project_vertex`, `map_fragment` and `roughnessmap_fragment` exist in three's chunk list, in that order in `meshphysical.glsl.js`, and `diffuseColor`, `roughnessFactor`, `transformed` are in scope there); the GLSL itself was not compiled this session, so test it:

```ts
mat.onBeforeCompile = (shader) => {
  shader.vertexShader = shader.vertexShader
    .replace('void main() {', 'varying vec3 vMacroW;\nvoid main() {')
    .replace('#include <project_vertex>', '#include <project_vertex>\n  vMacroW = (modelMatrix * vec4(transformed, 1.0)).xyz;');
  shader.fragmentShader = shader.fragmentShader
    .replace('void main() {', `varying vec3 vMacroW;
      float mHash(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
      float mNoise(vec3 p) {
        vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
        float a = mix(mHash(i), mHash(i + vec3(1,0,0)), f.x), b = mix(mHash(i + vec3(0,1,0)), mHash(i + vec3(1,1,0)), f.x);
        float c = mix(mHash(i + vec3(0,0,1)), mHash(i + vec3(1,0,1)), f.x), d = mix(mHash(i + vec3(0,1,1)), mHash(i + vec3(1,1,1)), f.x);
        return mix(mix(a, b, f.y), mix(c, d, f.y), f.z);
      }
      void main() {`)
    .replace('#include <map_fragment>', `#include <map_fragment>
      float macroN = mNoise(vMacroW / 12.0) * 2.0 - 1.0;       // -1..1, blotches about 12 m across
      diffuseColor.rgb *= 1.0 + 0.10 * macroN;                 // albedo ±10%`)
    .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
      roughnessFactor = clamp(roughnessFactor + 0.10 * macroN, 0.05, 1.0);`);
};
mat.customProgramCacheKey = () => 'macroVariation';           // see §8: the default key is the function's source text
```

**Procedural canvas textures.** A canvas with seeded noise is the best tool for pale stone, terrazzo, grunge and brushed maps, because you control scale and contrast exactly. Rules from the reference: a seeded PRNG (mulberry32), never `Math.random`, so every screenshot repeats; noise wrapped with the period so the tile shows no seam; 512 px for noise-like maps, 1024 for chips; set the colour space as above; build once and share. The reference's honed limestone was built from broad cloud (period 4–16), faint bedding, 64–128 cycles of fine grain and sparse pores, with an albedo spread of only about ±0.06 around 0.89 in sRGB space.

**Memory.** Uncompressed RGBA8 with mips costs width × height × 4 × 4/3 bytes: 1k 5.3 MiB, 2k 21.3 MiB, 4k 85.3 MiB per map. The reference ran 109 textures at about 224 MB estimated against a 450 MB limit. KTX2 compression cuts this about 4–8× (8 or 4 bits per pixel against 32); pipeline in `assets.md`.

---

## 6. Material families

**Stone.**
- *Honed* (limestone, travertine): roughness 0.5–0.66 with a variation of ±0.05 (reference 0.50–0.66), albedo warm and 0.6–0.8, mineral clouding at low contrast (a few percent), `normalScale` about 0.3. It should read as mineral and calm, never plastic or plaster. The reference moved the walls from near-white (0xfdfaf3) to warm honed (0xe9dcc6, about linear 0.81, 0.72, 0.56 before the map) after the client's "sterile". Joints are geometry or low-contrast; see row 3.
- *Polished* (marble, terrazzo floors): roughness 0.15–0.25 so sun pools and window shapes appear in the floor (§1 Fresnel). The reference's comment: "low roughness so the golden-hour environment shows in the floor". It needs an environment captured after the pools exist.
- *Rough* (rock, strata): roughness 0.8–1.0 and a strong normal (1.0–1.2). Dark rock sets are near-black; lift albedo above 1 in linear if the set is too dark for the light (the reference scaled strata by 2.3).

**Terrazzo.** Must read as fine, dark, polished stone with a sparkle (`examples/calibration/09`), not confetti (`08`). Reference recipe: matrix #1f2024 (linear 0.014); chips 4–30 mm across (median about 10 mm) from 11,000 polygons on a 1.5 m tile; chip palette weighted mostly toward graphite (#34373c to #666971), mid-grey light chips about 3%, white (#d9d7d1, linear 0.69) about 2%, brass (#b8955a) about 0.3%. Chip to matrix is about 50:1 in the whitest chips, which is why they must stay sparse. Roughness 0.18 void / 0.24 deep, deep albedo ×0.54 and environment intensity 0.62 under the 7.0 sun. From distance it should read as near-black with sparkle, not as visible chips.

**Concrete.** Albedo about 0.5 (§3) with roughness 0.6–0.9 varied at macro scale; the story is in joints, form-tie holes, stains that run down from ledges, and tonal blotches, not in a bump map.

**Metal.** The response is set by what it reflects (§2 rows 1, 2, 11).
- *Polished:* roughness 0.05–0.15 only with a rich, sharp environment, and only on small parts. Large polished panels need an environment with structure.
- *Satin:* 0.25–0.4. The safe default for large metal faces.
- *Brushed:* highlights stretch perpendicular to the brush direction. Use `anisotropy` (0–1) with `anisotropyRotation` on small parts, or a streak map on trim.
- *Painted:* `metalness 0`, albedo as the paint, roughness 0.3–0.5. For car paint add a clearcoat: the reference train paint was `color 0x0a0a0c`, `metalness 0.15`, `roughness 0.32`, `clearcoat 1`, `clearcoatRoughness 0.04`.
- *Aged or worn:* edges brighter (paint chipped to bare metal, or polished by handling), recesses darker with rust (rust is a dielectric: `metalness 0`, orange-brown albedo, roughness 0.8+). The macro project: forged iron with mill scale, brighter worn edges, rust in recesses.
- Metal reads as metal only against structure in the environment; in a uniform bright environment it reads grey paint. Capture each zone's environment and assign it to that zone's metals (`light.md` §5).

**Glass.**
- *Thin glass* (balustrades, doors, windows): `transparent: true`, `opacity` 0.05–0.2, `roughness` ≤ 0.05, `depthWrite: false`, an environment reflection, and an edge: opacity and tint rise at grazing angles by `pow(1 − |N·V|, 3)`; real float glass edges look green (iron content). Reference glass: opacity 0.1, roughness 0.03, edge tint (0.30, 0.62, 0.50) at 0.45 mix, reflection intensity 1.6 (applies when the material has its own `envMap`). Give it a `renderOrder` so transparent layers sort (reference: train glass 1, screen-door glass 2, glass floor 3). Double-sided transparents are drawn in two passes unless `forceSinglePass` is set (`Material.js`).
- *Seeing through it first.* The viewer's eye goes to what is behind. Keep reflection moderate and tint dark when you want the interior to read: a curved dark-tinted panel with a warm lit saloon behind it (the reference's approved train nose).
- *Solid glass* (marbles, bottles, lenses) needs refraction. A solid sphere is a ball lens: the background is inverted and magnified at the centre, compressed at the rim, with a dark band near the silhouette where light is turned back. The macro project's review: weak refraction is the biggest CG tell. The built-in `transmission` does one refraction at the surface and then offsets the lookup in the opaque scene by `thickness` along the refracted ray (`transmission_pars_fragment.glsl.js`); it does not invert like a ball lens, so analytic refraction is needed for a hero glass sphere. For lesser glass:

```ts
const solidGlass = new THREE.MeshPhysicalMaterial({
  transmission: 1, ior: 1.5, roughness: 0.02,
  thickness: pathLength,            // mesh-space distance through the object; 0 means thin-walled
  attenuationColor: tint, attenuationDistance: pathLength * 2, // colour density: more glass = more colour
});
renderer.transmissionResolutionScale = 0.5;  // the transmission pass renders at viewport size × this
```

- *Cost.* Transmission re-renders every opaque object into an extra half-float, multisampled (at least 4 samples), mipmapped target at viewport size × `transmissionResolutionScale` (`WebGLRenderer.js`). The target holds the opaque objects (plus the back faces of double-sided transmissive ones, in the code path without `WEBGL_multisampled_render_to_texture`), so transmissive objects do not refract each other's fronts. Use it for a few hero objects, never as the default glass.
- *When cheap transparency is enough:* flat panes 6–20 mm thick seen at an angle with little behind them. At that thickness refraction is invisible and the edge tint and reflection carry the read.
- Coloured glass with thickness-varying colour density (ribbons inside a marble) follows Beer–Lambert: transmittance = exp(−σ · thickness).
- Latticino needs many fine, slightly irregular threads, not a lattice; steam must be a lit volume, not sprites; caustics are thin bright filaments on a darker floor (the macro project's notes).

**Water.** Three different things:
- *Surface* (pool, lake): dark and transparent from above (F0 is 0.02, IOR 1.33), mirror-like at grazing angles by Fresnel; two scales of normals, depth absorption, a soft shoreline.
- *Sheet* (water wall over dark stone): the reference's history is the lesson. The wall was built twice (noisy normals, then smooth laminar flutes, scored 9–9.5 by the building agent), and the client still called it a flat sheet with a brown smeared response and replaced it with a natural waterfall over dark mossy ledges with white water, mist and a base pool. My reading, not a tested fix: a sheet of water that is only a reflective surface with perturbed normals does not read as water. What reads is the stone seen through it (darkened and glossy), thin white aeration streaks, something that breaks the flow (ledges), and where the water goes (a pool, mist). Keep sheet normals low-frequency and coherent, but do not expect them to carry the read.
- *Falling water and waterfall:* mostly white, opaque aeration and mist, not a reflective liquid; the base of a fall needs a pool, mist and wet rock around it.
- Wet surfaces are visibly darker and glossier than dry ones (rule of thumb, not from the projects: roughly half to two thirds of the dry albedo, and roughness lower by 0.2–0.4). Layered wetness, puddles and drips in depth: `photoreal.md`.

**Wood.** Directional grain, pores, plank boundaries. Roughness 0.4–0.6 oiled or lacquered, 0.8+ raw; the reference walnut sat at 0.85 with `normalScale` 0.5 ("honed, never polished"). Split large surfaces into boards with different UV offsets; plank width about 90–140 mm (typical flooring, not from the projects). Wood reads as plastic with uniform roughness, high saturation and no pores; and reads as metal grain if you reuse a streak map from metal.

**Fabric.** Roughness near 0.8–1 with `sheen`: `sheen: 1`, `sheenColor`, `sheenRoughness` about 0.45 (reference drapes: roughness 0.82, sheen colour 0xd9867a, `sheenRoughness 0.45`). A weave normal at fine scale (the reference bouclé repeats every 0.336 m).

**Foliage.** Cards with alpha: `alphaTest` about 0.4–0.5 (the reference used 0.42, `roughness 0.62`, `side: DoubleSide`, per-card tint in vertex colours). Leaves vanish at distance as mipmaps average alpha: enable `alphaToCoverage` (needs an MSAA context, per `Material.js`) or use `alphaHash`. Normals authored for both faces. Cheap subsurface: add a small warm emissive proportional to albedo (the reference added `albedo × (0.05, 0.065, 0.03)`) so undersides stay alive. A stronger version (a warm term that grows as the leaf faces away from the light) is a standard technique I did not find in either project. Visible leaf albedo is dark (§3).

**Emissive displays and backlit stone.**
- *Displays:* a dark glass body (non-emissive), emissive only where the text is, value about 1.5 (the reference screens), glass reflection on top so it reads as a screen. The dot-matrix doors used an emissive-only atlas with a non-emissive satin line bar.
- *Backlit stone (onyx):* albedo pale warm (0xf2ece0), roughness 0.22, the same vein map as albedo and as `emissiveMap` at intensity 1.2, so the veins glow brightest, the way light passes through paler or thinner layers of real onyx (a cheat, not a simulation). Slabs book-matched (mirrored pairs) at quarry-block size with per-pair tone variation, not wallpaper scale. A backlit wall also needs a plausible source behind it and lit edges. Keep the glow warm and modest so it does not bloom into a white sheet.

---

## 7. Wear and story

Every mark needs a cause visible in the scene; marks without a cause read as noise. Layering grime, rust, wear and decals in a full photoreal pipeline: `photoreal.md`. The basics:
- **Crevices and corners collect dirt:** darken albedo and raise roughness in recesses (AO-driven map or vertex colour; remember `aoMap` alone does not dirty sunlit crevices).
- **Edges wear:** painted edges chip to lighter bare metal; stone edges polish or chip lighter; metal edges brighten.
- **Water leaves a tide line and drips:** the macro project's basin has a tide line; the wheel is darkened on its lower half; streaks run down from ledges and drips.
- **Walking polishes:** lower roughness along the path people take; floors dull at the edges.
- **Contact:** a faint darkening where a wall meets a floor, and at the feet of objects, grounds them.
- **Age by material:** brass dulls and darkens (reference 0xc4953f against clean 0.91, 0.78, 0.42); iron rusts in recesses; verdigris on copper in crevices (macro project, copper under water).

---

## 8. Practical traps

- **Shared materials.** One `Material` instance used in two places changes both when you tweak either. In the reference, library materials shared with the hall were mutated for the metro twice (a void ring light leaked, and a void environment nearly re-skinned the hall floor). Clone first (`material.clone()`), name the clone, and build per-zone sets instead of mutating. `clone()` copies properties; the clone still points at the same `Texture` objects (so changing `texture.repeat` affects both), and `onBeforeCompile` hooks are not copied.
- **`customProgramCacheKey`.** Its default is the source text of `onBeforeCompile`; two patches with identical text but different captured values will share one program. Return a distinct key.
- **Vertex colours.** `vertexColors: true` with no `color` attribute on a `MeshStandardMaterial` renders black (the material declares no default value, and WebGL's default for an unset attribute is (0,0,0,1); the reference project hit this, lesson L5). `mergeGeometries` returns `null` if the parts disagree on attributes, so give every part a `color` attribute (white for "no tint") before merging.
- **`envMapIntensity` is ignored** unless the material has its own `envMap`; with `scene.environment` only, `scene.environmentIntensity` is used (`WebGLRenderer.js`).
- **`MeshPhysicalMaterial` features cost.** Each feature adds shader code per fragment and its own program variant: clearcoat (second specular lobe), sheen, iridescence, anisotropy, dispersion, and transmission (extra full scene pass, §6). Enable them on the objects that need them.
- **Changing a property that adds or removes a shader feature** (assigning a map where there was none, toggling `transparent` or `vertexColors`) needs `material.needsUpdate = true` and recompiles that program: do it at load, not mid-play.
- **Unlit emitters:** `MeshBasicMaterial` with a colour above 1; `toneMapped: false` if you want its exact value.
- **A material tuned in isolation is wrong.** Tune under the final light, in the zone's environment.

---

## 9. Symptom → cause → fix

| You see | Cause | Fix |
|---|---|---|
| Cheap chrome, blocky or brown reflections | mirror roughness with a small or wrong-zone environment | roughness 0.25–0.4, or ≥ 512 px zone-specific environment (§2 row 1) |
| Wood-grain on metal | streak map enlarged on a big face | plain satin; brushed only on trim (row 2) |
| Tile grid, bathroom look | high-contrast regular joints at every distance | 40% joint contrast, fade by 15 m, vary sizes (row 3) |
| Plaster, blown white | albedo above 0.75 under a strong sun | lower albedo, warm hue (row 4) |
| Confetti | coarse high-contrast speckle | fine, sparse, low-contrast chips (§6 terrazzo) |
| Plastic | uniform roughness, weak normals, saturated albedo | vary roughness at three scales; normalScale 0.3–1.0; desaturate |
| Toy or giant | texture scale not in real metres | world UVs and `metersPerTile` (§5) |
| Visible repeats | one tile across a large area | macro variation, detail layer, bigger tile (§5) |
| Glass is an opaque mirror | high opacity, strong reflection, wrong environment | dark tint, moderate reflection, lit interior; zone environment (row 10) |
| Metal reads as painted | flat face, uniform environment | give the face variation: environment contrast, roughness 0.2–0.35, bevels (row 11) |
| Surface looks soft or blurry close up | texel larger than a pixel | detail layer or larger texture (§5 texel density) |
| Floor smears at a distance | anisotropy 1 | `anisotropy = min(8, max)` |
| Shimmer, moiré on fine detail | no mipmaps; sub-pixel geometry; procedural pattern not filtered | mips on every map; fade joints and cleats by `fwidth` or distance (the reference faded escalator cleats by screen derivative) |
| Colours washed out or too dark | wrong `colorSpace` on a map, or sRGB values used as linear | albedo `SRGBColorSpace`, data maps default (§5) |
| Wall of one dead grey | unvarying albedo and roughness | macro variation ±8–12% and ±0.1 |
| Water reads brown, flat or like plastic | a single reflective sheet; normals doing all the work | show the stone through it, white aeration, ledges, mist and a pool (§6, §2 row 12) |
| Black merged mesh | `vertexColors` on, no `color` attribute | add colour attribute (white) to every part (§8) |
| One feature changes unrelated places | shared material mutated | clone and name per zone (§8) |
| Leaves vanish in the distance | mipmapped alpha shrinks coverage | `alphaToCoverage` with MSAA, or `alphaHash` |
| Hitch when a material first appears | feature or map change forces a compile | change at load; precompile (`performance.md`) |
