# Assets: imported models and textures, compression, baked light, licences

Read this when a scene needs something code cannot make well (a character, an organic prop, scanned surfaces, real global illumination), or when you load, compress, license or integrate files. Facts about three.js were read from r186.1 and r187.0 source (`examples/jsm/loaders` and neighbours). Tools outside three.js are marked external and were not run in this draft unless a line says so.

Neighbouring files: texture authoring, world-scale UVs, texel-density tables and memory arithmetic are in `materials.md` section 5; colour-space tagging is in `pipeline.md`; why a photoreal brief needs baked light, wear, wetness and camera emulation is in `photoreal.md` (this file covers only the mechanics of baking and loading).

Contents: 1 Procedural or imported · 2 Sources and licences · 3 Fetch by script, credits by script · 4 The glTF pipeline · 5 Integrating an import · 6 Baked light from Blender · 7 Blender connection and generation tools · 8 Symptom table

---

## 1. Procedural or imported?

| Thing | Better in code | Better imported |
|---|---|---|
| Architecture, shells, stairs, rails, columns, signage, mechanical parts, repeated kit | Exact dimensions, joints and reveals you control, UVs in metres, a handful of draw calls, kilobytes of download | |
| Parametric repetition (bays, steps, balusters, louvres) | Change one number and everything follows | |
| Characters, animals, clothing | | Modelling, rigging and animation are a craft code does not reach in reasonable time |
| Organic hero props (upholstery, trees, rocks, food) | Possible with a modelling tool's workflow (the reference built a sofa and a maple by Blender script, and both read real at room distance); not with primitives | Usually the faster route to a convincing one |
| Surfaces (stone, wood, plaster, worn metal) | The geometry | Scanned PBR texture sets on that geometry: the hybrid the reference station used |
| Light for a scene | A procedural sky | An HDRI |

Realistic ceilings:

- **Code-built** reaches architectural fidelity (the reference station was built this way) and stops at organic forms. A tree or sofa assembled from primitives reads as a toy.
- **Imported** is limited by the asset, by your budget (download, triangles, texture memory) and by how well you integrate it (section 5). A free prop gives the scale: Poly Haven's listing shows `ArmChair_01` at 5,626 polygons with 4k textures. Dense scan libraries cost far more than a web budget allows (not verified here); read polycount on the asset page before choosing.

### The honest comparison with an Unreal Engine 5 frame

A frame like a backlit samurai village (scanned buildings and props, a motion-captured character, Lumen-style global illumination, falling petals) is not out of reach in mood, and is out of reach in some specifics. Tell the user which is which.

- **Transfers fully, because it is code and taste:** atmosphere (haze and fog in depth layers, light direction and colour temperature, rim and back light), composition and lens, the colour grade, life (petals are a particle system with a cause: wind, a tree, a rate), and sound. In my judgement (not a measurement) most of the visible gap between a typical three.js demo and such a frame sits here (`light.md`, `composition.md`, `life.md`).
- **Needs imported assets and budget:** scan-quality surfaces and props (libraries such as Quixel/Fab exist; check the current terms before relying on them), a skinned character with real animation clips, foliage with proper leaf cards. three.js loads and renders these. It will not make them.
- **Needs baked light or heavy techniques:** global illumination. In Unreal it is dynamic. In three.js your options are a bake from Blender (section 6), a probe grid (`LightProbeGridWebGL`, in `examples/jsm/lighting/`, baked from the scene by `bake(renderer, scene, options)`), or experimental WebGPU effects in the examples (`VXGINode`, whose own header says objects should stay static, and `SSGINode`). Each is static, screen-limited or costly. Direct lights plus an environment map do not produce bounce light, colour bleeding or soft contact shading.
- **Does not exist in three.js:** virtualised geometry. A search of r186 `src` and `examples/jsm` for Nanite-like terms (nanite, meshlet, virtual geometry) found only a `meshopt_clusterizer` library, which is a tool and not a renderer. The triangle budget is real. The reference station's metro views ran about 150–200 draw calls and about 1 M visible triangles at 54–60 fps on a fanless M2 MacBook Air (1440×900, pixel ratio 1.1–1.35, measured headed); its densest hall view reached about 3.2 M triangles and 320 draw calls and was the hardest view to keep fast. A UE5 scene can show far more geometry.
- **Captured scenes:** `examples/jsm/objects/GaussianSplat.js` renders 3D Gaussian splats, with loaders for PLY, SPLAT, KSPLAT and SPZ. Per its header it works only with `WebGPURenderer`. Splats are photographic, static and hard to relight.

A fair summary for the user: mood and composition can come close; surface fidelity at inspection distance and fully dynamic GI will not match without imported scans, baked light and a larger budget.

## 2. Sources and licences

| Source | Contents | Licence | Checked here |
|---|---|---|---|
| Poly Haven | HDRIs, PBR textures, models | CC0. The site's licence page says assets are CC0, credit is not required, and commercial use is allowed | Read on the drafting date; re-read before shipping |
| ambientCG | PBR materials | "Creative Commons CC0 1.0 Universal License", no credit required, per its docs licence page | Read on the drafting date; its API was not checked |
| Sketchfab | Models by many authors | Set per model; terms vary (some require attribution, some limit commercial use or redistribution) | Not verified; read each model's page |
| Poly Pizza | Low-poly models | Per model | Not verified; read each model's page |
| Quixel/Fab, BlenderKit, TurboSquid, engine marketplaces, AI generation services | Scans, models, generated models | Differ by source and change over time | Check the current terms; do not assume web use is covered |

Rules:

1. **Read the licence on each asset's own page at the time you download it.** A source's general policy is not enough where licences are per asset.
2. **A web page redistributes the file.** Every visitor downloads your glTF and textures. A licence that allows "use in a product" may still forbid shipping the raw files. Check redistribution, and whether modification and commercial use are allowed.
3. **Record every asset in a credits file** as you add it: name, author, source URL, licence, what it is used for, date, and anything you changed. Attribution licences (such as CC-BY) require the credit to be shown to users; put it where they can see it.
4. **Generated assets** come with the generator's terms. Record the tool, date and prompt.
5. **Keep a note of why you chose it** and what you rejected. The reference manifest records which alternatives were rejected and why (one was "too orange/plain", and for travertine it notes that no such set exists on Poly Haven), which saves the next person a search.

## 3. Fetch by script, credits by script

Download assets with a script driven by a manifest, and have the script write the credits file. Files are then reproducible, checksums catch corruption, and the credits cannot drift from what is on disk. The reference project's manifest holds, per material: the Poly Haven asset id, a resolution, `metersPerTile` (taken from the API's `dimensions`, in millimetres) and a note. Verified against the live Poly Haven API on the drafting date: `GET https://api.polyhaven.com/types` returns `["hdris","textures","models"]`; `/info/<id>` returns `authors`, `dimensions`, `categories`, `tags` and more; `/files/<id>` lists maps per resolution with `url`, `md5` and `size`; `/assets?t=models&c=<category>` lists assets with dimensions, polycount, texel density and maximum resolution. For models, `/files/<id>` offers `gltf` (1k, 2k, 4k; each has the `.gltf`, an `include` map of companion texture files and a `.bin`), `blend`, `usd` and `fbx`, and normal maps in both `nor_gl` and `nor_dx`.

```js
// Condensed from the reference project's fetch script. Helpers (getJSON, md5, md5OfFile, dest, writeFile) omitted. Syntax-checked; the shell had no network access, so not re-run against the live API in this draft.
const MAPS = [['Diffuse', 'diff'], ['nor_gl', 'nor'], ['arm', 'arm']];   // sRGB colour, OpenGL normal, packed AO (R) / roughness (G) / metalness (B)
for (const [name, spec] of Object.entries(manifest.textures)) {
  const [files, info] = await Promise.all([getJSON(`https://api.polyhaven.com/files/${spec.asset}`), getJSON(`https://api.polyhaven.com/info/${spec.asset}`)]);
  for (const [key, suffix] of MAPS) {
    const entry = files[key]?.[spec.res]?.jpg;
    if (!entry) throw new Error(`${spec.asset}: no ${key} at ${spec.res}`);
    const have = await md5OfFile(dest(name, suffix));                           // null when absent
    if (have === entry.md5) continue;                                           // cached and intact
    const buf = Buffer.from(await (await fetch(entry.url)).arrayBuffer());
    if (md5(buf) !== entry.md5) throw new Error(`${name}/${suffix}: md5 mismatch`);
    await writeFile(dest(name, suffix), buf);
  }
  credits.push({ name, asset: spec.asset, authors: Object.keys(info.authors ?? {}).join(', '), res: spec.res, tile: spec.metersPerTile, note: spec.note });
}
// then write a CREDITS.md table from `credits` (Use | Asset (linked) | Author | Licence | Res | Tile | Note)
```

Use the URLs the API returns, not URLs you assemble from a pattern. Keep a human-readable asset list as well (file, asset, used for, source, licence, physical size), as the macro reference project did.

## 4. The glTF pipeline

**Loader setup.** `GLTFLoader` takes optional decoders through `setDRACOLoader`, `setKTX2Loader` and `setMeshoptDecoder` (`GLTFLoader.js` ~349–377). It supports, among others, `KHR_draco_mesh_compression`, `EXT_meshopt_compression`, `KHR_texture_basisu`, `KHR_mesh_quantization`, `KHR_texture_transform`, `KHR_lights_punctual`, `EXT_mesh_gpu_instancing`, `EXT_texture_webp` and `EXT_texture_avif`, and several `KHR_materials_*` extensions including `unlit`, `clearcoat`, `transmission`, `volume`, `sheen`, `ior`, `anisotropy`, `iridescence` and `emissive_strength` (the list is at ~631–652). A file that uses KTX2 textures throws unless `setKTX2Loader` was called first, and a meshopt-compressed file throws unless `setMeshoptDecoder` was (~1479 and ~1622).

```ts
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import { KTX2Loader } from 'three/examples/jsm/loaders/KTX2Loader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';

export function makeGltfLoader(renderer: THREE.WebGLRenderer, base = '/') {
  const draco = new DRACOLoader().setDecoderPath(`${base}draco/`);
  const ktx2 = new KTX2Loader().setTranscoderPath(`${base}basis/`).detectSupport(renderer);
  const loader = new GLTFLoader().setDRACOLoader(draco).setKTX2Loader(ktx2).setMeshoptDecoder(MeshoptDecoder);
  return { loader, dispose: () => { draco.dispose(); ktx2.dispose(); } };   // dispose after the last load
}
```

(Type-checked against `@types/three` 0.186.0.) In r186 and r187 both loaders default to the decoder files inside the three package, resolved with `new URL(…, import.meta.url)` (`DRACOLoader.js` top, `KTX2Loader.js` ~290). Whether that resolves after bundling is a thing to test in a production build, not only the dev server. Otherwise copy `examples/jsm/libs/draco/` (it ships default and `gltf/` builds; its README says either works with `DRACOLoader`) and `libs/basis/` into your static folder and call `setDecoderPath` and `setTranscoderPath`. The reference project did this with `basis/` and built the URL from `import.meta.env.BASE_URL`, because it was hosted under a sub-path. Create one `DRACOLoader` and reuse it (its own docs say so). `setDecoderConfig` is deprecated and slated for removal in r194. Use `HDRLoader` for `.hdr` files; `RGBELoader` is a deprecated alias (since r180). `EXRLoader` and `UltraHDRLoader` exist too.

**Geometry compression.**

- Draco (`DRACOLoader`): its docs say compressed geometry "can be significantly smaller, at the cost of additional decoding time on the client device". It decodes in workers (`workerLimit` defaults to 4).
- Meshopt (`MeshoptDecoder`): also supports animation and morph data, and quantisation via `KHR_mesh_quantization`. Many web pipelines default to it because decoding is fast; this is general practice, not checked here. Try both on your model and measure download and decode time.
- Even without a compressor, `mergeVertices(geometry, tolerance)` (default `1e-4`), `estimateBytesUsed(geometry)` and `toCreasedNormals` in `BufferGeometryUtils` help find and fix bloat. The reference found one baked tree at 18.1 MB, inflated by per-corner colour data, and projected about 4 MB after welding and quantising.

**Texture compression (KTX2/Basis).** JPEG and PNG shrink the file but decode to uncompressed RGBA8 on the GPU. KTX2 textures stay GPU-compressed. Arithmetic for a 2048×2048 map: RGBA8 is 16 MiB (about 21 MiB with mips); a 1-byte-per-texel format such as ASTC 4×4 is 4 MiB (about 5.3 MiB with mips). `KTX2Loader.detectSupport(renderer)` checks which formats the device supports (ASTC, BPTC, ETC2, S3TC, PVRTC) and the transcoder converts the Basis data to one of them. The loader reads the colour space from the file's own header (`parseColorSpace`, `KTX2Loader.js` ~1251), so sRGB versus linear is decided when you encode; confirm `texture.colorSpace` after loading. Basis comes in a smaller, lower-quality mode and a larger, higher-quality one (external tool documentation; not verified here).

For HDR data (lightmaps), `KTX2Loader` supports UASTC HDR 4×4. If the device supports ASTC HDR, no transcoder is needed. Otherwise the transcoder runs, and the result can be a much larger uncompressed half-float texture (the reference measured the risk: 2048² at 1 byte per texel is 4 MiB, at 8 bytes per texel (RGBA16F) it is 32 MiB). Read `texture.format` and `texture.type` after load and report the real format.

**External tools** (not installed or not run here unless noted): `gltf-transform` (CLI and library for pruning, deduplicating, resizing, compressing glTF), `gltf-pipeline` (named in three's `DRACOLoader` docs as a way to produce Draco glTF), `toktx` from KTX-Software, and `basisu`. The reference project ran `basisu` for lightmaps: `basisu -hdr -uastc_level 3 -output_file out.ktx2 in.exr` for HDR and `basisu -uastc -uastc_level 3 -linear -output_file out.ktx2 in.png` for LDR (2.50 on that machine), then `basisu -info` and a check that the output reports `UASTC_HDR_4x4`. Confirm flags with `basisu -help` for your version.

**Sizing and budget.** Size textures by how close the camera gets (`materials.md` section 5 has the arithmetic). Set a download budget before collecting assets: the reference train project targeted about 150 MB total for a 428 m train that people wait to load; a website hero (`domains.md` section 4) is orders of magnitude smaller. After loading anything, log its bounding-box size, triangle count, mesh count, texture formats and sizes, and compare with the budget. `renderer.info.memory` reports geometry and texture counts.

## 5. Integrating an import so it does not look pasted in

Pasted-in is the sum of small mismatches. Check each of these, in the final lighting, at the real viewing distance.

1. **Scale from the bounding box.** Imported and generated models arrive at arbitrary scale, so never trust the file. Measure with `Box3.setFromObject(root)` and `getSize`, compare with the real object (a seat at 0.45 m, a door at 2.1 m, a tree you can estimate), then scale uniformly (helper below). A skinned mesh's box is computed once, in whatever pose the skeleton has at that moment, so measure in a neutral pose. Poly Haven's listing gives dimensions, which is a cross-check, but check the units on the asset page before you rely on them.
2. **Ground it.** An object needs a contact line where it meets a surface. Seat it a few millimetres into the floor, and give it contact darkening: ambient occlusion matched to scene scale (`pipeline.md`), a baked contact patch, or a baked-light result (section 6). View it from the side at 100% crop: a visible gap is the most common tell.
3. **Re-light, do not trust the asset's baked look.** Many models, especially scans and generated ones, have shadows and highlights painted into the albedo (commonly; not verified for every source). Swap in `MeshBasicMaterial({ map })` to see the albedo alone. If it carries light, it fights your light: de-light it, choose another asset, or reduce its influence. Albedo should read as a flat colour with no direction in it.
4. **Match the materials to the scene.** Compare albedo values with neighbours; match roughness range; use the scene's environment (`scene.environment`) rather than an asset-specific `envMap`; reconcile `envMapIntensity`. Colour textures are sRGB and data maps are not (`pipeline.md`); `GLTFLoader` tags what it loads, but textures you create or replace by hand need tagging. Normal maps must be OpenGL-convention (Poly Haven provides both `nor_gl` and `nor_dx`).
5. **Consistent texel density.** Neighbouring objects should show about the same number of texels per metre at the same viewing distance. A 4k chair beside a 512 px wall, or a crisp scan beside blurry plaster, is read as a pasted-in object. Choose resolutions from the nearest viewing distance of each (`materials.md`). Tiled surfaces use world-scale UVs.
6. **Re-tint to the palette.** A saturated or period-wrong material from another vocabulary breaks coherence (`SKILL.md` section 2). Change the colour, or the asset.
7. **Level of detail.** `THREE.LOD` with `addLevel(object, distance, hysteresis)` (`hysteresis` is a fraction of the distance), simplified meshes made offline, and `InstancedMesh` or `BatchedMesh` for many copies.
8. **Animated characters.** Clone with `SkeletonUtils.clone` (each instance needs its own skeleton), play clips with `AnimationMixer`, and retarget clips from another rig with `SkeletonUtils.retargetClip`. Motion-capture libraries have their own licences (section 2).
9. **Review.** Put it beside native objects in the final light at the real distance, in grayscale and at 100% crop, and run the seeing protocol (`seeing.md`).

A helper for item 1 (type-checked against `@types/three` 0.186.0):

```ts
/** Scale to a real height, stand on y = 0, centre on x/z. Apply the scale to a wrapper so skinned meshes keep their own transforms. */
export function fitToHeight(root: THREE.Object3D, heightMetres: number): THREE.Group {
  const box = new THREE.Box3().setFromObject(root), size = box.getSize(new THREE.Vector3());
  const wrapper = new THREE.Group();
  root.position.set(-(box.min.x + box.max.x) / 2, -box.min.y, -(box.min.z + box.max.z) / 2);
  wrapper.add(root);
  wrapper.scale.setScalar(heightMetres / size.y);
  return wrapper;
}
```

## 6. Baked light from Blender

Real-time lights plus an environment map give direct light and a nearly uniform ambient. They do not give bounce light, colour bleeding or soft area shadowing. For static spaces these can be computed offline in Blender (Cycles), stored in lightmaps or per-vertex values, and drawn at almost no runtime cost. When a photoreal brief needs this, and what else such a brief needs, is in `photoreal.md`. This section is the mechanics, taken from the reference project's evaluation (a 14 m slice of a two-deck interior with a scripted sofa and maple). Blender was 5.2.1 LTS and Basis Universal 2.50 there; flag names may differ in your versions.

### The pipeline

1. **Export from three.js.** Code-built geometry is exported with `GLTFExporter` (in `examples/jsm/exporters`) from a page driven by a script. Each mesh's `userData` (it becomes glTF node extras) carries its material name and bake mode (`lightmap` or `vertex`). Nearby geometry that should cast shadows but not be baked is exported separately as a context file.
2. **Headless Blender.** `blender -b --factory-startup --python bake.py -- <args>`, with `--python-exit-code 1` so a script error exits non-zero. Coordinates convert between three.js (Y up) and Blender (Z up); the reference converted every anchor with `(x, y, z) → (x, -z, y)`.
3. **Bake materials.** Light-only irradiance is baked, so albedo never enters the result and the runtime multiplies it back in. For the bake, each material becomes a stand-in: albedo kept, metal and transmission removed (a diffuse bake of metal is black), cutouts opaque to the bake ray but still casting shadow. Glass is transparent to bounce and shadow rays (a Light Path "is camera ray" mix) and is excluded from the atlas, otherwise the interior goes dark. Look nodes up by type, not name.
4. **Weld, then unwrap.** Weld vertices, add a second UV map named `lightmap`, run Smart UV Project at real-world scale so texel density is uniform, then `uv.pack_islands` with a margin equal to the bake margin (8 px in the reference) across every object into one shared atlas. Blender's Lightmap Pack operator was tried first; with several objects it packs each into its own 0–1 space and gives every face an equal cell. Keep the original UVs first and the lightmap second, so the glTF has `TEXCOORD_0` and `TEXCOORD_1`.
5. **Bake.** `bpy.ops.object.bake(type='DIFFUSE', pass_filter={'DIRECT', 'INDIRECT'})` (no Colour pass). Targets: `IMAGE_TEXTURES` into a float atlas with `margin_type='EXTEND'` for architecture, `VERTEX_COLORS` for trim, hardware, glass and soft assets. The reference used no adaptive sampling, 256 samples for the atlas, double that for vertex colours (they are not denoised), an indirect sample clamp of 10 against fireflies, and no direct clamp.
6. **Denoise and save.** Denoise the atlas (the reference used the compositor's Denoise node on a one-pixel-per-texel scene), save as half-float EXR. Check the raw atlas for NaN (the reference logs the count) and abort on NaN in the vertex data.
7. **Export baked geometry.** For vertex-baked meshes, the glTF exporter only writes colour attributes that a material reads, so export with a temporary material that reads the colour attribute; it then appears as `COLOR_0`. Check the value range afterwards: exporters may clamp or quantise high values, which flattens bright pools.
8. **Encode.** `basisu` turns the EXR into a UASTC HDR 4×4 KTX2 (flags above).
9. **Gate the outputs.** Stage everything and copy to the public folder only after every check passes. Check names, triangle counts, bounds and extras identical before and after the Blender round trip (Blender renames duplicates `.001`, re-triangulates and can drop extras), and that every expected output exists. On failure exit non-zero and leave the shipped files untouched. Record wall time and peak memory.

Measured in the reference (Cycles on Metal GPU, M-series laptop with 8 GB): 2048² atlas, 603 s, 2.1 GB peak, a 3.1 MB UASTC HDR KTX2 (4 MB on the GPU with native ASTC HDR), texels about 1.5 cm, 55% of the atlas covered, islands at least 8 px apart; a sofa of 33.9 k triangles (3.9 MB baked) and a maple of 120.9 k (18.1 MB baked before welding). Two notes from it: Blender 5.2.1 needed `CYCLES_METAL_DISABLE_BINARY_ARCHIVES=1` to bake on Metal, and the atlas's V orientation had to be verified against the bake.

### The runtime side

- **Materials ignore scene lights, so nothing is lit twice.** Clone the library material and, in `onBeforeCompile`, replace `#include <lights_fragment_begin>` with `THREE.ShaderChunk.lights_fragment_begin` with every light block removed (point, spot, sun, directional, rect-area, hemisphere, light probes and ambient, each with its balanced `#endif`), keeping `irradiance` declared as zero so `lights_fragment_maps` and `lights_fragment_end` still compile. Environment reflections are kept. Use the throwing helpers from `shaders.md` section 2 and a Node test, because the block list changes between three versions (r186 already has a sun-light block that older tutorials do not show).
- **Lightmap atlas.** Set `material.lightMap`, `lightMapIntensity` and `texture.channel = 1` so it uses the second UV set (`WebGLPrograms.js` reads `lightMap.channel`). The reference set `flipY = false` (after checking the atlas's V orientation against the bake), a linear colour space, no mipmaps and linear filtering. The texel is added to `irradiance` in `lights_fragment_maps.glsl.js`.
- **Vertex irradiance.** Rename `COLOR_0` to a custom attribute (the glTF loader's `color` attribute would multiply into the base colour), pass it as a varying, and add it to `irradiance` after the `lights_fragment_maps` include. Set `vertexColors = false` on those materials.
- **Units.** Cycles' Diffuse pass without colour returns the radiance of a white Lambertian surface, which is irradiance divided by π. three adds the lightmap texel into `irradiance` and the Lambert BRDF divides by π again, so the physical conversion is a factor of π. The reference then set the final scale by eye under its own exposure, tone mapper and grade (4.2, about π × 1.34). Derive your own; do not copy the number.
- **One exposure knob, and a small white balance.** The reference exposed everything through a single multiplier and a near-identity RGB balance of `[0.8, 1.08, 1.18]`, applied to lightmaps in the shader and to vertex data at load. Its lesson: fix colour in the bake's own lights first, using per-light-group test bakes and mean irradiance per material, and use the runtime tint only for the residual. Warm albedos bleed strongly. Even a greyish sky dome gave warm plaster a red-to-blue ratio of 1.18, so everything drifted orange until the sky became the main, cool-neutral light and sun, lamps and cove light stayed as warm accents.
- **Validate manifests defensively.** A development server may answer a missing file with `200` and the index page; parse and check required fields.
- **Report the real GPU format** of the loaded lightmap (the reference's `describeTexture` maps `texture.format` and `texture.type` to a name and a size estimate).

### When baking is worth it

Worth it: static interiors and hero rooms, final lighting, fixed or constrained camera routes, a download budget that fits the measured megabytes per square metre. The reference projected about 115 MB at 1.5 cm everywhere for a 428 m train, and about 70–80 MB with 1.5 cm on detailed near surfaces and 2.5 cm on large plain ones, with an overnight bake of five to six hours; a district re-bake took 20–40 minutes. Not worth it: dynamic time of day or moving lights, open worlds, early iteration (a re-bake costs minutes to hours, so bake last, after light is final), and pages with a tight load budget. Cheaper steps first: an ambient-occlusion bake, `LightProbeGridWebGL`, an environment captured from the scene, and carefully placed fill. Moving objects in a baked room (doors, vehicles) stay on real-time light or a probe and need care at the seam. Keep a live-lit view for A/B comparison against the baked one.

## 7. Blender connection and generation tools (if your environment has them)

Some environments connect to a running Blender, to asset libraries, or to 3D generators. Use them with the same standards as hand-made work.

- **Start by reading state**: Blender version, which libraries and generators are enabled, and what is in the scene.
- **Scripts run in someone else's Blender.** Look shader nodes up by type, since node names are localised. Never hard-code enum identifiers; read them. Material colour belongs on shader node inputs, not `diffuse_color`. Look at what you made, repeatedly.
- **Library imports** (Poly Haven, Sketchfab, Poly Pizza through such a connector) still need the licence check on the source page (section 2).
- **Generated models** (text or image to model): one object at a time, never a whole scene or a ground. Generation can take minutes and cost credits, so ask before spending the user's. The model arrives at arbitrary scale and orientation: size it from its reported bounding box and stand it on the ground (section 5). Review it from every side, not only the view it was made for: expect messy topology, baked-in lighting, holes, double-sided thin parts and textures that fall apart from other angles. Decimate or retopologise to budget, re-bake textures if needed, and record the tool, date and prompt in the credits.
- **Images and video generation** only when the user asks for them; they cost money or generation quota.
- `LightProbeGridWebGL` and other in-engine routes do not need Blender at all; try them before a bake.

## 8. Symptom, cause, fix

| You see | Usual cause | Fix |
|---|---|---|
| The asset looks pasted in | Mismatched light, albedo, texel density or contact | Section 5, items in order: re-light, match materials and density, ground it |
| Wrong size: giant or tiny, or a clipped camera | Arbitrary scale, a pivot that is not at the base | `Box3` measure, `fitToHeight`; set the origin to the base centre |
| Floating, no contact | No contact shading, an offset origin | Seat it a few mm, add AO or baked contact darkening; check from the side at 100% |
| Imported metal looks black | No environment, or a baked-light material that dropped IBL | Provide `scene.environment`; keep environment reflections in baked materials |
| Everything glows or looks self-lit | Vertex colours or emissive carrying baked light; an unlit material | Inspect `vertexColors`, emissive maps and `KHR_materials_unlit`; remove or re-purpose |
| Lighting looks inside-out or wrong on bumps | DirectX-convention normal map, or colour-space tags wrong on data maps | Use `nor_gl`; leave data maps untagged |
| Textures too dark or washed out | Colour map not sRGB, or a data map tagged sRGB | `pipeline.md` colour-space table; check `texture.colorSpace` after KTX2 loads |
| A load error mentioning `setKTX2Loader` or `setMeshoptDecoder` | The loader was not given the decoder before load | Set both on `GLTFLoader` first |
| Draco or KTX2 loads fail in production only | Default decoder URLs did not survive bundling or hosting under a sub-path | Copy decoders to static files; `setDecoderPath` and `setTranscoderPath` from the base URL |
| A multi-megabyte model or texture set | Uncompressed geometry; PNG or 4k textures on small objects | Meshopt or Draco, KTX2, resolutions from viewing distance, `mergeVertices` |
| A large lightmap in VRAM on some machines | No native HDR ASTC; silent fallback to half-float | Read `texture.format` and `type`; budget for the fallback or ship another format |
| A crisp object beside soft ones | Texel density mismatch | Choose resolution per nearest viewing distance; one px/m target per zone |
| Baked scene looks washed out | Scene lights still active on baked materials | Strip every light block; test the chunk edit in Node |
| Baked surfaces black | No `uv1` or `channel = 1`; wrong `flipY`; vertex attribute missing | Check the second UV set and `texture.channel`; check `COLOR_0` exists on every baked mesh |
| Seams or leaks in lightmaps | Island margin smaller than the bake margin; mipmaps on | Margin at least equal to bake margin; no mipmaps on the atlas; weld before unwrap |
| Whole scene tinted orange or green | Albedo bleed and warm lights in the bake | Per-light test bakes; rebalance bake lights first, runtime tint last |
| Pop when switching LOD | No hysteresis, visible differences between levels | `addLevel` with hysteresis; match silhouettes and materials across levels |
| Cloned characters move in lockstep or share bones | Plain `clone()` of skinned meshes | `SkeletonUtils.clone`, one `AnimationMixer` per instance |
