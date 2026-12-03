# Rendering pipeline

The renderer, colour handling, post chain, environment light, shadows, ambient occlusion and fog that sit under every scene. Build them before you model anything: every later judgement about light and materials is made through this pipeline.

Verification: every API, constant and behaviour named here was read in the installed source (three r186.1 and r187.0, postprocessing 6.39.x, n8ao 2.0.1) unless it is marked *unverified here*. Numbers come with the conditions they worked under. They are starting points from one scene, not defaults. Re-derive them for yours, then let the pixels decide.

Two reference projects are cited by what they are: a walkable 1910 station hall with a deep metro cavern below it ("the hall", "the cavern"), and a macro product film of a glass marble on a run ("the film"). Their incidents are real; their values are examples.

Contents: 1 Default tell and baseline · 2 Colour · 3 Tone mapping and exposure · 4 Post chain · 5 Environment light · 6 Shadows · 7 AO and contact · 8 Fog · 9 Look-dev switchboard · 10 Reference implementation · 11 React Three Fiber · 12 Symptom table

---

## 1. Why the default renderer gives you away

`new WebGLRenderer()` in r186 gives you an 8-bit canvas that clamps every value at 1.0, no tone mapping, no antialiasing (`antialias` defaults to `false`), shadows off, no `scene.environment`, and `MeshStandardMaterial` defaults of roughness 1 and metalness 0. Add an ambient light and one directional light and you get the picture everyone recognises: whites clipped flat, bright saturated lights shifting hue as they overexpose, metals near black because they have nothing to reflect, objects that do not touch the floor, stair-stepped edges. Viewers cannot name the cause, but they name the result: "a three.js demo".

The baseline that removes the tell:

| Layer | Baseline | Why |
|---|---|---|
| Colour | colour maps tagged sRGB, data maps untagged, render in linear | lighting maths is only correct on linear values (§2) |
| Buffer | half-float HDR render target until tone mapping | the sun, lamps and sky are far above 1.0; an 8-bit buffer clips them before any curve or bloom sees them |
| Tone mapping | one mapper, applied once, in the chain; exposure as a camera control | a deliberate highlight roll-off instead of a clip (§3) |
| Light | one shadow-casting key, fill from the environment, no ambient light doing the work | one direction of light is what makes form readable |
| Reflection | `scene.environment` from a capture, an HDRI or `RoomEnvironment` | PBR surfaces are mostly reflection; with none, metal reads as dark plastic |
| Occlusion | AO sized to the scene, contact shadows under everything | things must visibly rest on things |
| Edges | SMAA after tone mapping | the composer bypasses canvas MSAA |
| Atmosphere | fog whose colour equals the horizon | distance dissolves into the sky instead of ending at a line |
| Finish | small grade, vignette, grain, dither | each one under the threshold of notice |

Order of operations, which §4 justifies stage by stage:

`scene (linear HDR) → NaN guard → AO → volumetrics → [depth of field] → bloom → exposure → tone map → grade → vignette → grain → SMAA → canvas (sRGB encode, dither)`

## 2. Colour management

three computes in linear light (`ColorManagement.workingColorSpace` is `LinearSRGBColorSpace`) and encodes to `renderer.outputColorSpace` (default `SRGBColorSpace`) in the last shader that draws to the canvas. You rarely set anything; you must tag inputs correctly.

| Input | Tag | Why |
|---|---|---|
| Base colour, emissive map, canvas or sprite textures | `texture.colorSpace = THREE.SRGBColorSpace` | the file holds display-encoded values; three decodes them to linear when sampling |
| Normal, roughness, metalness, AO, packed ARM/ORM, height, masks, noise | leave `NoColorSpace` (the `Texture` default; `TextureLoader` does not change it) | these are numbers, not colours; decoding them bends the data |
| `.hdr` environments via `HDRLoader` | none, it returns linear half-float | HDR data is already linear; `RGBELoader` is the old name, deprecated since r180 |

`GLTFLoader` tags glTF base colour and emissive maps sRGB itself. A texture you load by hand does not get that.

Colours in code: `new Color('#cc8033')` and `setHex` convert from sRGB to linear. `setRGB(r, g, b)` does not: it assumes linear unless you pass a colour space. A palette copied from a design tool and fed to `setRGB` comes out too bright and washed.

Why half-float: three's direct diffuse is `albedo / π × intensity × cos θ`, so a wall of albedo 0.8 under a key of intensity 8 at 45° lands at about 1.4 before sky, bounce or specular are added. In an 8-bit target that is 1.0, the sky and the sun become the same white, and bloom has nothing to threshold. `EffectComposer` takes `frameBufferType: HalfFloatType` (its default is 8-bit). Cost is memory: RGBA16F is 8 bytes per pixel, so about 36 MB per full-size buffer at 2880 × 1620. Environment captures need `HalfFloatType` too, or the sun in the capture clips.

Banding: the final canvas is 8 bits per channel, so dark gradients (fog, haze, vignette falloff) band. Set `pass.dithering = true` on the composer pass that renders to the screen: `EffectPass` forwards it to three's `DITHERING`, which adds the noise after the sRGB encode (by reading `EffectMaterial`; confirm on a dark gradient). Dither must be about one 8-bit step in encoded space. The sRGB curve has slope 12.92 near black, so noise added to linear values before the encode is up to 12 steps in deep shadow, which reads as grain rather than dither.

r186 also has a built-in HDR path: `new WebGLRenderer({ outputBufferType: THREE.HalfFloatType })` renders the scene into a half-float target (4x MSAA when `antialias` is true), runs any `renderer.setEffects([...])` passes (objects with three's `render(renderer, writeBuffer, readBuffer, dt)` interface), then applies `renderer.toneMapping` and the colour encode in a final pass. It is enough for a scene that needs only tone mapping and MSAA. The reference projects use the postprocessing library instead (AO, volumetrics, DoF), so this path is read in source and not exercised.

## 3. Tone mapping and exposure

**Tone map exactly once.** `renderer.toneMapping` only applies to draws whose target is the canvas or an XR target (`_currentRenderTarget === null` in `WebGLRenderer`, mirrored in `WebGLPrograms`). With a composer the scene is drawn into a half-float target, so the renderer setting does nothing for it; the tone-mapping effect does the work. Keep `renderer.toneMapping = NoToneMapping` in that setup so the intent is explicit and nothing drawn straight to the canvas is mapped a second time. Double mapping happens when two mappers are active: three's `OutputPass` reads `renderer.toneMapping` and `renderer.toneMappingExposure`, so it next to a `ToneMappingEffect` maps twice, and so does anything drawn to the canvas through the renderer while `renderer.toneMapping` is on. Crushed blacks with oversaturated colour is the symptom. Materials with `toneMapped = false` cannot opt out of a post-chain mapper; draw UI after the composer.

The mapper decides how highlights roll off and how saturated colours behave when bright. Choose by A/B on your hero frames (§9), not by name. Use the frame with the brightest saturated element in it.

| Mapper (`ToneMappingMode`) | What it does | Use when | Watch for |
|---|---|---|---|
| `NEUTRAL` (Khronos PBR Neutral) | passes colour through almost unchanged (a black-level offset of at most 0.04) until the brightest channel reaches 0.76 (`StartCompression = 0.8 - 0.04`), compresses above it, desaturates slightly (`Desaturation = 0.15`) | colours must read as authored: products, brand colours, configurators | little filmic character; the look must come from light and grade |
| `AGX` | Blender/Filament derivation; keeps bright saturated colours from skewing hue, low contrast by default | saturated emitters and hot objects must stay their own colour (a glowing 1500 K sphere, coloured signage); product film | looks flat until contrast is added in the grade |
| `ACES_FILMIC` | three's variant pre-scales by 1/0.6 for a brighter viewing environment; strong contrast and shoulder | a contrasty cinematic look, golden-hour interiors; the golden-hour hall used it | bright saturated colours slide toward white and shift hue (known behaviour, not measured here) |
| `LINEAR` | exposure only | the "none" baseline for A/B, to see what the mapper contributes | clips |

The ACES and AgX behaviour notes are known characteristics, not measured here; the A/B decides. `ToneMappingEffect` compiles three's own tone-mapping chunk, so these are the same functions as the renderer's. Its documented default mode is `ACES_FILMIC` in the typings but `AGX` in the 6.39.5 JavaScript; always pass `mode` explicitly.

**Exposure is a camera control, not a light control.** Lights keep physically sensible relative values; exposure maps scene-linear to the display. Set it per look or shot, animate it for time of day or for stepping into a darker room, and never rebalance light intensities to compensate for a wrong exposure. The tone-mapping effect has no exposure option, so the reference projects multiply scene-linear colour in a one-line effect placed just before the mapper (code in §10). `renderer.toneMappingExposure` reaches any program that declares the uniform (`WebGLRenderer` sets it per material), so it probably scales the effect too; untested here. Set exposure from the hero frame: read the harness image statistics (mean level, share of pixels at the top and bottom of the range) instead of copying a number from another scene.

Where exposure sits relative to bloom is a choice. Before bloom, exposure also decides what blooms, like a camera. After bloom (both reference projects), the bloom threshold stays in scene units and exposure changes only brightness, not which pixels glow. Know which you picked, because it changes what `?exp=` does in look-dev.

## 4. The post chain

| # | Stage | Space | Why it sits here |
|---|---|---|---|
| 1 | Scene render | linear HDR | everything downstream needs values above 1 |
| 2 | NaN guard | HDR | a single NaN pixel is spread by bloom's mip chain and by AO's denoise into a large black block (a third of the screen in the reference project). Fix the source shader as well; the guard is a safety net |
| 3 | AO | HDR | needs depth and normals; it is a surface property, so it comes before the lens effects |
| 4 | God rays, dust, volumetrics | HDR | composited before bloom so the brightest shafts can glow |
| 5 | Depth of field (cinematic) | HDR | blurring HDR keeps bright bokeh bright; blurring after the mapper would flatten it |
| 6 | Bloom | HDR | needs values above 1 to tell emitters from diffuse surfaces |
| 7 | Exposure, tone map | HDR to display | §3 |
| 8 | Grade: contrast, split tone, saturation, LUT | display-referred | grading before the mapper fights the mapper's own contrast and desaturation. `HueSaturationEffect`, `BrightnessContrastEffect` and `LUT3DEffect` exist in postprocessing, or write a short `Effect` |
| 9 | Vignette, light grain | display | cosmetic, on the finished picture; grain also hides banding. Heavier camera emulation: `photoreal.md` |
| 10 | SMAA | display (LDR) | edge detection compares neighbouring values. On unmapped HDR a bright edge differs by 20 while a dark edge differs by 0.02, so no threshold suits both. After tone mapping it sees what the eye sees |

**Effects merge, and merging reorders.** All effects in one `EffectPass` compile into one shader, in array order after a sort: `effects.sort((a, b) => b.attributes - a.attributes)`. `CONVOLUTION` effects (SMAA, chromatic aberration, bokeh) sort first, then `DEPTH` effects (depth of field, god rays, SSAO), then the rest. The typings add that a pass can hold at most one convolution effect. Consequence: SMAA placed in the same pass as the tone mapper runs before it. Give SMAA its own pass after the mapper, as the reference hall does. The other reference project runs SMAA first on the HDR input and does not say why; treat the LDR order as the default and A/B the other only if edges look wrong.

**Bloom.** Only genuinely bright things should glow, which means the threshold sits above the brightest diffuse surface you want to stay matte. Reference values: threshold 0.9, smoothing 0.15, intensity 0.7, `mipmapBlur`, `levels` 7 in a golden-hour hall where sky seen through windows and the sun should bloom; threshold 1.2, smoothing 0.2, intensity 0.4 (constructor defaults, tuned per shot) for a macro film where only a glowing marble should. Lower the threshold until diffuse walls glow and you have the "neon haze" tell. Glow needs a fixture: emissive values above the threshold, motivated by something that would emit. Check with `?bloom=0`: whatever vanishes is what bloom was adding, and each item should have a source.

**Grade, vignette, grain.** Stay under the threshold of notice: vignette (`offset` 0.32, `darkness` 0.45 in the hall; 0.35 and 0.25 in the film), grain at opacity 0.035 with `premultiply` so it scales with image brightness. Check each at 100% and with the switch off. If you can point at the vignette in the frame, it is too strong. Never use grade to cover a lighting problem: switch it off (`?grade=0`) and look at what is underneath.

Camera emulation (lens distortion, chromatic aberration, heavy grain, halation, lens dirt) is a separate job from this baseline finish. It fakes a photographed look, costs a pass or the pass's one convolution slot (a UV-transforming effect such as `LensDistortionEffect` cannot share a pass with a convolution effect; postprocessing throws when the pass is built), and is easy to overdo, so keep it out of the baseline and read `resources/photoreal.md` when the Look Brief calls for a photographed image.

## 5. Environment light

Physically based surfaces are mostly reflection. Without an environment, metals go dark and everything else loses the soft fill that makes volume. Ambient lights and hemisphere lights do not replace this.

| Source | Use when | Notes |
|---|---|---|
| HDRI: `HDRLoader`, then `mapping = EquirectangularReflectionMapping` (the renderer prefilters it to PMREM when it first needs it) or `PMREMGenerator.fromEquirectangular` | exteriors, sky-dominated scenes, a hero object in a believable place | the macro film uses 1k files, adequate for rough surfaces; mirror and glass show low resolution, so check a 100% crop. Match the HDRI's sun to your key, or turn it with `scene.environmentRotation` / `material.envMapRotation` |
| `RoomEnvironment`: `pmrem.fromScene(new RoomEnvironment()).texture` | product on a plain studio backdrop, quick neutral studio, blockout | soft and generic; a visible reflection shows boxes of light, so swap it before mirror surfaces matter |
| Captured from your own scene (`CubeCamera`, then `PMREMGenerator.fromCubemap`) | interiors and walkable worlds: reflections and fill must be the room's own | procedure below; code in §10 |

**Capture procedure.**
1. Render the static shadow map once first, so the sun pools exist in the capture.
2. Hide objects that must not appear in reflections (dust, impostors, shadow-only casters), for example `userData.noCapture`.
3. `WebGLCubeRenderTarget` with `HalfFloatType`, 256 per face in the reference (rough surfaces hide it), `CubeCamera` at eye height in the middle of the space. For hero mirror metal, raise the size until a 100% crop of the reflection shows no pixel steps; the cost is one-off.
4. Bounce 0 with `scene.environment = null`, convert, assign. Capture again with the first result active, convert, assign. Two passes is one bounce; surfaces reflect each other's light.
5. A room whose metals must reflect that room (polished wood, brass, glass) gets its own capture, assigned to those materials as `material.envMap`. A single global capture makes a lounge's brass reflect the hall.
6. Dispose the first-pass target. Re-capture only at coarse steps (day and night), never per frame.

**Intensity.** `scene.environmentIntensity` scales the environment. For a standard, physical, Lambert or Phong material without its own `envMap`, three overwrites `material.envMapIntensity` with `scene.environmentIntensity` on each draw (`WebGLRenderer.setProgram`), so per-material `envMapIntensity` does nothing unless that material also has its own `envMap`. This is the common reason a tweak "has no effect". Treat environment intensity as a look control (the hall used 1.1) and A/B it with `?env=0`.

**Diffuse probes.** `LightProbeGenerator.fromCubeRenderTarget(renderer, rt)` (async; needs an RGBA target) gives spherical harmonics for a `LightProbe`. three already takes diffuse from the PMREM environment, so a probe on top adds a second diffuse term; the hall dimmed it (0.9) and ran a `noprobe` experiment to see its contribution. For position-dependent diffuse (a sunlit nave beside a shaded aisle), r186 ships `LightProbeGridWebGL` (`three/addons/lighting/LightProbeGridWebGL.js`), a GPU-baked grid of probes with `bake(renderer, scene, { bounces })`; the renderer samples it for objects inside the volume. Read in source, not run. The number of grids is a program parameter, so add it before `compileAsync`.

A one-point capture assumes the environment is infinitely far: reflections do not shift as you walk, and large mirror floors look pasted on. Fine for rough surfaces; for a mirror floor use a planar reflection (`examples/jsm/objects/Reflector.js`).

## 6. Shadows

**One strong shadow-casting key.** Extra shadow-casting lights each cost a depth pass and add programs. Everything else casts nothing: fill from the environment and a hemisphere light, bounce lights with `castShadow = false`. Let only objects that shape the picture cast.

**Types.** `PCFSoftShadowMap` is removed: r186 and r187 warn and fall back (`WebGLShadowMap.js`), and constants.js marks it deprecated since r186. React Three Fiber's `shadows` boolean still selects it (§11).

| `shadowMap.type` | Behaviour in r186/r187 | Use when |
|---|---|---|
| `PCFShadowMap` (default) | hardware depth compare, 5 taps on a Vogel disk rotated per pixel by interleaved gradient noise; `shadow.radius` is the disk radius in texels | default; crisp patterned shadows (window grids). Large radius shows as noise in the penumbra |
| `VSMShadowMap` | depth and variance, blurred (`radius`, `blurSamples`); no point lights; every receiver also casts; light bleeding is reduced by a clamp in the shader | soft key shadows with few texels, as in the macro film, where PCF's rotated taps read as stipple without temporal AA |
| `BasicShadowMap` | unfiltered | hard stylized shadows, cheapest |

Neither PCF nor VSM has contact hardening: blur width is constant, while a real sun's penumbra grows with the distance between caster and receiver (about 0.0093 × that distance, from the sun's 0.53° disc). So shadow edges are sharp or soft everywhere, never both. AO and contact shadows (§7) supply the sharp contact; the map supplies the soft far shadow.

**Fit the frustum to what it must cover.** A directional light's shadow camera is orthographic, so texel size is uniform across it: `cm per texel = (right - left) / mapSize.x × 100` in metre scenes (the same for the height). Compute it and log it; it is the real quality metric, and a map size on its own tells you nothing.
1. Transform the points that matter (what the camera can see, plus every caster that throws a shadow into it) into light space and take their extents.
2. Set `left/right/top/bottom` and `near/far` to those extents plus a margin for off-screen casters. `fitKeyShadow` in §10 does this.
3. Pick the map size from the target. Decide the smallest shadow feature that must read (a 5 cm mullion) and aim for a texel about a third of it. Reference values: about 3.1 cm per texel on a 4096² map over a cross-shaped cavern, where the accepted target was ≤ 6 cm per texel including the walls (a 4 cm floor-only fit could not also cover them); 0.24 mm per texel for a 2048² map over a 5-unit frustum (1 unit = 10 cm, so 50 cm) around a 5 cm marble. The rule of thumb "a third of the feature" is mine, not a measured threshold.
4. Split texels by the light-space aspect. A long low world wants a wide map, not a square one. `mapSize` is silently clamped to the GPU's maximum texture size.
5. When one fit cannot reach the target density, cascades are the answer (`examples/jsm/csm/CSM.js` exists; one directional light per cascade, not used in the reference projects), or shrink what the key must cover and light the rest differently.
6. A moving fit shimmers unless its centre is snapped to texel steps in light space (the macro film snaps to `2 × half / mapSize`).

**Bias.** Both are in different units. `shadow.bias` is in normalised depth, which is linear for an orthographic shadow camera, so world offset is about `|bias| × (far - near)`. `shadow.normalBias` is in world units along the surface normal. Raise `normalBias` first, in steps of about one texel width (the hall: `normalBias` 0.04 m at about 3 cm per texel, `bias` -0.00012), and add a small negative `bias` only if acne remains. Too little: acne, striped moiré on lit surfaces at grazing angles. Too much: peter-panning, the shadow detached from the base of the object. Check the base of thin objects at 100%.

**Static maps.** A sun that does not move needs no per-frame shadow render. `renderer.shadowMap.autoUpdate = false`, then `renderer.shadowMap.needsUpdate = true` renders once on the next `render()` and resets itself. Re-trigger when a static caster changes (a door opens) or the light moves, rate-limited (the hall refits and re-renders at most five times a second, only after the light turned by more than 0.006 rad). Moving things are marked out of the map (`userData.noShadow`) and do not cast. Render the map before an environment capture so the capture sees real shadows.

## 7. AO and contact

`N8AOPostPass` (n8ao 2.0.1; it ships no types, so declare the surface you use) runs inside the composer. Radius is in world units. The README says one or two orders of magnitude below scene scale; too small and AO is an edge detector, too large and it becomes a grey haze. Decide it from the occlusion you want to see: how far from a corner or a column base should shading reach, in metres. 1.2 m (`distanceFalloff` 0.9, `intensity` 2.5) read as contact shading in corners, under cornices and around column bases of a human-scale hall. Check with `?ao=view` (`configuration.renderMode = 1`, AO only) at 100%: soft darkening where surfaces meet is right; outlines mean too small; large clouds mean too big; halos around silhouettes mean lower `distanceFalloff`.

- AO multiplies the lit image, so it also dirties sunlit and emissive areas. Check the brightest lit surface at 100% and lower `intensity` if it greys.
- `halfRes` is the main cost lever (README: usually 2 to 4 times faster, about 1 ms for the upsample, some fine detail lost). At pixel ratio 1.5 the reference measured 52 against 42 fps. Sample counts and `halfRes` changes recompile or reallocate AO targets; set them at start, not per frame.
- N8AO turns `transparencyAware` on by itself when it finds any `transparent` material, and then renders transparent objects twice more. Set it to `false` explicitly if AO should ignore glass, dust and beams; setting it disables the auto-detection.
- Contact for objects on a plain studio floor, where AO barely registers: a soft blob or blurred shadow plane under the object. Every object resting on something needs one.
- Other AO passes exist (`GTAOPass` in three's examples, `SSAOEffect` in postprocessing); not compared here.

## 8. Fog and atmosphere

`FogExp2` factor is `1 - exp(-(density × distance)²)` (`fog_fragment`). To dissolve to 95% at distance d, `density ≈ 1.73 / d`. The reference hall used 0.0048: 60% at 200 m, 94% at 350 m. Its brief said about 0.004, which left a visible ground band against the horizon; 0.0048 closed it. That is a pixel-led correction of a spec, which is the habit to copy.

- **Fog colour equals the horizon colour** of the sky behind it, in the same space. The material shader applies fog after tone mapping and encoding (`meshphysical`: `tonemapping_fragment`, `colorspace_fragment`, `fog_fragment`), so in a composer chain fog is mixed into the linear HDR buffer and its colour must equal the HDR value of the sky horizon, which may be above 1. The hall's fog colour is a shared HDR constant used for both fog and background.
- `Fog` (linear) is a hard start and end, for deliberate cut-offs. `FogExp2` reads as air.
- Custom `ShaderMaterial` and particle materials ignore scene fog unless they include the fog chunks. The hall's dust sets `fog: false` and fades itself with the same `exp(-(density × d)²)`.
- God rays and dust go in before bloom.

## 9. Look-dev switchboard

Make every pipeline decision a URL flag, so it can be A/B'd on a fixed camera preset with no code edit:

| Flag | Effect | The question it answers |
|---|---|---|
| `?exp=0.8` | exposure | is the level right for the hero frame? |
| `?tm=agx\|aces\|neutral\|none` | tone mapper | which curve keeps key colours and rolls off highlights? `none` shows what the mapper does for you |
| `?bloom=0` | bloom intensity | does anything glow without a fixture? |
| `?ao=0`, `?ao=view` | AO off, AO only | contact, or noise and halos? |
| `?env=0` | `scene.environment = null` | how much does the environment carry? Metals going dark means it carries them, correctly |
| `?probe=0` | probe intensity 0 | double-counted diffuse? |
| `?fog=0`, `?shadows=0` | fog off, shadows off | horizon band? what do shadows add? |
| `?grade=0`, `?vig=0`, `?grain=0` | finishing off | is finishing hiding a lighting problem? |

Parse them once at boot and apply them through the same setters the UI uses. Put the active flags in `window.__shot.stats()` so each screenshot records what produced it. For variables without a flag (one material's roughness), expose `window.__look` and let the harness `page.evaluate` a snippet before the shot.

**One variable per experiment.** The reference project's `shots/exp/` folder is the method: pairs such as `rough0.35.png` and `rough0.6.png`, `noprobe.png`, `shadow_noenv.png`.
1. Fixed preset, frozen time, same size and pixel ratio.
2. Change exactly one thing. If two interact, change A, shoot, change B, shoot, then combine.
3. Name the file `<variable><value>`. Keep the losing variants; they stop you running the test twice.
4. Compare 100% crops of the region the variable affects, plus the squint version.
5. Write one line: observation, decision.

Before you call the pipeline done, run the whole table once. A stage whose switch changes nothing at 100% is not working or is too weak to matter. That is a finding to fix, not a stage to defend.

## 10. Reference implementation

Vanilla TypeScript, postprocessing 6.39, n8ao 2.0.1. Type-checked against the installed typings; not run in a browser by the author. n8ao needs a local `declare module 'n8ao'` for the surface you use (`N8AOPostPass`, `configuration`).

```ts
import * as THREE from 'three';
import {
  BlendFunction, BloomEffect, Effect, EffectComposer, EffectPass, NoiseEffect, RenderPass,
  SMAAEffect, SMAAPreset, ToneMappingEffect, ToneMappingMode, VignetteEffect,
} from 'postprocessing';
import { N8AOPostPass } from 'n8ao';

export function createRenderer(canvas: HTMLCanvasElement): THREE.WebGLRenderer {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: false, // the composer draws into targets, so canvas MSAA would go unused; SMAA runs in the chain
    powerPreference: 'high-performance',
    stencil: false,
  });
  renderer.outputColorSpace = THREE.SRGBColorSpace; // the default, written down so an audit finds it
  renderer.toneMapping = THREE.NoToneMapping; // tone mapping happens once, in the chain below
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap; // PCFSoftShadowMap is removed (r186+)
  renderer.info.autoReset = false; // several passes per frame: call renderer.info.reset() once per frame yourself
  return renderer;
}

class ExposureEffect extends Effect {
  constructor(exposure = 1) {
    super('ExposureEffect', /* glsl */ `
      uniform float uExposure;
      void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {
        outputColor = vec4(inputColor.rgb * uExposure, inputColor.a);
      }`, {
      blendFunction: BlendFunction.NORMAL, // the Effect default is SCREEN, which would add the image on top of itself
      uniforms: new Map([['uExposure', new THREE.Uniform(exposure)]]),
    });
  }
  set exposure(v: number) { (this.uniforms.get('uExposure') as THREE.Uniform<number>).value = v; }
  get exposure(): number { return (this.uniforms.get('uExposure') as THREE.Uniform<number>).value; }
}

class NanGuardEffect extends Effect {
  constructor() {
    super('NanGuardEffect', /* glsl */ `
      void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {
        ivec4 bits = floatBitsToInt(inputColor);
        bool bad = any(equal(bits & 0x7f800000, ivec4(0x7f800000))); // exponent all ones: NaN or Inf
        outputColor = bad ? vec4(0.0, 0.0, 0.0, 1.0) : inputColor;
      }`, { blendFunction: BlendFunction.SRC }); // NORMAL computes mix(dst, src, 1.0), and NaN * 0 is still NaN
  }
}

export function createChain(renderer: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.PerspectiveCamera) {
  const composer = new EffectComposer(renderer, { frameBufferType: THREE.HalfFloatType, multisampling: 0 });
  composer.addPass(new RenderPass(scene, camera));
  composer.addPass(new EffectPass(camera, new NanGuardEffect()));

  const size = renderer.getDrawingBufferSize(new THREE.Vector2());
  const ao = new N8AOPostPass(scene, camera, size.x, size.y);
  Object.assign(ao.configuration, {
    aoRadius: 1.2, distanceFalloff: 0.9, intensity: 2.5, aoSamples: 12, denoiseSamples: 6, denoiseRadius: 10,
    halfRes: true,
    transparencyAware: false, // explicit: otherwise N8AO enables it when it finds any transparent material
  });
  composer.addPass(ao);

  const bloom = new BloomEffect({ mipmapBlur: true, luminanceThreshold: 0.9, luminanceSmoothing: 0.15, intensity: 0.7, radius: 0.78, levels: 7 });
  const exposure = new ExposureEffect(1);
  const toneMapping = new ToneMappingEffect({ mode: ToneMappingMode.AGX }); // always pass the mode
  const vignette = new VignetteEffect({ offset: 0.32, darkness: 0.45 });
  const grain = new NoiseEffect({ premultiply: true, blendFunction: BlendFunction.SCREEN });
  grain.blendMode.opacity.value = 0.035;
  // One pass, run in this order: none of these is CONVOLUTION or DEPTH, so the sort keeps the array order.
  // A grade effect goes between toneMapping and vignette.
  composer.addPass(new EffectPass(camera, bloom, exposure, toneMapping, vignette, grain));

  const smaa = new EffectPass(camera, new SMAAEffect({ preset: SMAAPreset.HIGH })); // own pass: it must see tone-mapped values
  smaa.dithering = true; // last pass: the dither lands after the sRGB encode
  composer.addPass(smaa);
  return { composer, ao, bloom, exposure, toneMapping };
}
// Resize: renderer.setPixelRatio(dpr); camera.aspect = w / h; camera.updateProjectionMatrix(); composer.setSize(w, h, true);
// Frame:  renderer.info.reset(); composer.render(dt);
```

```ts
import * as THREE from 'three';

/** Fit a directional light's shadow camera to world points (receivers AND casters). Returns texel size. */
export function fitKeyShadow(light: THREE.DirectionalLight, towardSun: THREE.Vector3, pts: THREE.Vector3[], unitsToCm = 100) {
  const centre = new THREE.Box3().setFromPoints(pts).getCenter(new THREE.Vector3());
  const z = towardSun.clone().normalize();
  const x = new THREE.Vector3(0, 1, 0).cross(z).normalize(); // degenerate if the sun is exactly overhead
  const y = z.clone().cross(x);
  const lo = new THREE.Vector3(Infinity, Infinity, Infinity), hi = new THREE.Vector3(-Infinity, -Infinity, -Infinity);
  const p = new THREE.Vector3();
  for (const q of pts) { p.copy(q).sub(centre); const l = new THREE.Vector3(p.dot(x), p.dot(y), p.dot(z)); lo.min(l); hi.max(l); }
  const eye = hi.z + 20; // margin so casters outside the fitted box still land inside the near plane
  light.target.position.copy(centre);
  light.position.copy(centre).addScaledVector(z, eye);
  light.target.updateMatrixWorld(); light.updateMatrixWorld();
  const cam = light.shadow.camera;
  cam.left = lo.x; cam.right = hi.x; cam.bottom = lo.y; cam.top = hi.y;
  cam.near = 1; cam.far = eye - lo.z + 20;
  cam.updateProjectionMatrix();
  const { x: mw, y: mh } = light.shadow.mapSize;
  return { cmPerTexelX: ((hi.x - lo.x) / mw) * unitsToCm, cmPerTexelY: ((hi.y - lo.y) / mh) * unitsToCm };
}

/** Two-bounce environment captured from inside the scene. HalfFloat keeps values above 1 (sun, sky). */
export function captureEnvironment(renderer: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.Camera, at: THREE.Vector3, size = 256): THREE.Texture {
  renderer.shadowMap.needsUpdate = true;
  renderer.render(scene, camera); // static shadow map exists before the capture, so sun pools are in it
  const hidden: THREE.Object3D[] = [];
  scene.traverse((o) => { if (o.userData.noCapture && o.visible) { o.visible = false; hidden.push(o); } });

  const rt = new THREE.WebGLCubeRenderTarget(size, { type: THREE.HalfFloatType, generateMipmaps: false, minFilter: THREE.LinearFilter });
  const cubeCam = new THREE.CubeCamera(0.2, 2000, rt);
  cubeCam.position.copy(at);
  scene.add(cubeCam);
  const pmrem = new THREE.PMREMGenerator(renderer);

  scene.environment = null; // bounce 0: direct light only
  cubeCam.update(renderer, scene);
  let env = pmrem.fromCubemap(rt.texture);
  scene.environment = env.texture; // bounce 1: surfaces now reflect, and take diffuse from, the first capture
  cubeCam.update(renderer, scene);
  env.dispose();
  env = pmrem.fromCubemap(rt.texture);
  scene.environment = env.texture;

  scene.remove(cubeCam); pmrem.dispose(); rt.dispose();
  for (const o of hidden) o.visible = true;
  return env.texture;
}
```

Flags: read `new URLSearchParams(location.search)` once and set `exposure.exposure`, `toneMapping.mode` (map `agx`, `aces`, `neutral`, `none` to `ToneMappingMode.AGX`, `ACES_FILMIC`, `NEUTRAL`, `LINEAR`), `bloom.intensity`, `ao.enabled` and `ao.configuration.renderMode = 1`. Changing the tone-mapping mode rebuilds that effect's program, which is fine in look-dev.

## 11. React Three Fiber

Check the installed versions first. Verified in `@react-three/fiber` 9.8.1 (in another project on this machine): `<Canvas>` defaults to `ACESFilmicToneMapping` unless the `flat` prop is set, and to sRGB output unless `linear` is set, so a bare `<Canvas>` is not a "no tone mapping" baseline. `shadows` as a boolean selects `PCFSoftShadowMap`, which warns and falls back in r186 and later; use `shadows="percentage"` (maps to `PCFShadowMap`) or `shadows="variance"`. The renderer it creates defaults to `antialias: true, alpha: true`; override through `gl`. `dpr` defaults to `[1, 2]` and `frameloop` to `'always'` (`'demand'` and `'never'` exist).

| Vanilla | R3F equivalent | Status |
|---|---|---|
| renderer options, no tone mapping when post does it | `<Canvas flat gl={{ antialias: false }} shadows="percentage" dpr={[1, 1.5]}>` | verified in fiber 9.8.1 |
| `EffectComposer` and effects | `@react-three/postprocessing`: `<EffectComposer>`, `<Bloom>`, `<ToneMapping>`, `<SMAA>`, `<N8AO>` | unverified here, check the installed version and the effect order it applies |
| `scene.environment` from an HDRI or a preset | drei `<Environment files / preset>` | unverified here |
| capture from your own scene | drei `<Environment>` with children renders them into the environment | unverified here |
| contact shadows | drei `<ContactShadows>` | unverified here |

Everything in §3 to §9 still applies: put the tone mapper in the effect chain once, keep SMAA after it, and keep the switchboard.

## 12. Symptom, cause, fix

| You see | Usual cause | Fix |
|---|---|---|
| Washed-out, flat, too bright textures | colour map not tagged `SRGBColorSpace`; palette fed to `setRGB` | tag colour maps; use hex or pass the colour space to `setRGB` |
| Odd shading, bumps wrong | a data map (normal, roughness) tagged sRGB, or a DirectX-convention normal map | leave data maps untagged; use OpenGL-convention normals (+Y up; Poly Haven files named `nor_gl`) |
| Whites clip flat, bright colours turn yellow or cyan | no tone mapper, or an 8-bit buffer | half-float composer, tone mapper in the chain |
| Crushed blacks, oversaturated | tone mapping applied twice | one mapper (§3) |
| Dull grey after tone mapping | mapper desaturation, low-contrast AgX, no grade | exposure, then contrast in the grade; A/B `?tm=` |
| Metals dark or brown | `scene.environment` null or a dim, flat environment | add a capture, HDRI or `RoomEnvironment`; `?env=0` shows the difference |
| Mirror metal looks cheap | low-resolution or empty capture | raise capture size, put real content in the environment |
| A room's metal reflects the wrong room | one global environment for several rooms | local capture assigned per material |
| `envMapIntensity` has no effect | material has no own `envMap`, so `scene.environmentIntensity` wins | use `scene.environmentIntensity`, or give the material its own `envMap` |
| Everything glows | bloom threshold below diffuse white, or no HDR buffer | raise the threshold; glow only from emissive fixtures |
| Black rectangle flashing or fixed | NaN spread by bloom or AO | NaN guard with `BlendFunction.SRC`, then find the shader that produces NaN |
| Banding in fog or dark gradients | 8-bit output, no dither | `pass.dithering = true` on the last pass |
| Jagged or crawling edges | canvas MSAA bypassed by the composer, no SMAA | SMAA in its own pass after the mapper |
| Stripes or moiré on lit surfaces | shadow acne: `normalBias` too small, or texel too coarse | raise `normalBias`, tighten the fit |
| Shadow detached from its object | peter-panning: bias too large | lower `normalBias` then `bias` |
| Blocky shadow edges | texel density low, frustum too large | fit the frustum; read cm per texel |
| Noisy shadow penumbra | PCF with a large `radius` | lower `radius` and raise resolution, or VSM |
| Shadows shimmer as the camera or target moves | frustum not snapped to texels | snap its centre in light space |
| Shadows missing in part of the scene | outside the frustum or clipped by near/far; caster not `castShadow` | refit including casters |
| Static shadow never updates | `autoUpdate` false and no `needsUpdate` | set `renderer.shadowMap.needsUpdate = true` |
| AO as outlines, haze or invisible | radius in the wrong units | set the radius from the occlusion you want in scene units; `?ao=view` |
| AO costs far more than expected with glass in the scene | `transparencyAware` auto-enabled | set it `false` explicitly |
| Ground band against the horizon | fog colour differs from sky horizon, or density too low | match colours in HDR space; raise density |
| Console: "PCFSoftShadowMap has been removed" | old shadow type constant | use `PCFShadowMap` |
| Hitch or freeze at first sight of an area | programs compile on first draw | `resources/performance.md` |
