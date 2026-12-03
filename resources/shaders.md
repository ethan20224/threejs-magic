# Shaders, shader injection and post effects

Read this before you write GLSL, extend a built-in material, add a post effect, or chase shimmer, banding or black blocks. Everything about three.js here was read from the source of r186.1 and r187.0 unless a line says otherwise. Line numbers are r186.1; r187.0 moves them by a few lines. Your memory of these APIs is older than the code; the checks in section 3 take a minute and save hours.

Contents: 1 Shader or parameter · 2 Extending a built-in material · 3 Read the installed chunks · 4 Procedural patterns without moiré · 5 Banding and dither · 6 NaN and Inf · 7 Vertex-shader animation · 8 Many instances, one texture · 9 Emissive vertex colours · 10 Fragment cost · 11 Post effects · 12 WebGPU and TSL · 13 Symptom table

---

## 1. Shader or parameter?

Reach for parameters first: `roughness`, `metalness`, maps, `envMapIntensity`, `clearcoat`, `sheen`, `anisotropy`, `iridescence`. If a surface looks wrong, the cause is usually light or environment, which a shader will not fix.

Write a shader when a parameter cannot say it:

- A procedural pattern that must stay clean at every distance (anti-aliased, resolution independent).
- Motion along a path, wind, waves or scrolling that would otherwise cost CPU per vertex per frame.
- Many instances with individual state (section 8).
- A light term three does not have: analytic strip or ring lights, a sky with a sun disc.
- Several tints and some emitters in one draw call (section 9).
- A screen-space effect (section 11).

Each shader you add is code you must anti-alias, keep NaN-free, precompile and re-verify when three updates. Prefer extending a built-in material (it keeps lights, shadows, fog, env map and tone mapping) over `ShaderMaterial`. Use `ShaderMaterial` for self-contained things such as a sky, unlit emitters or a data-driven fixture, and set `fog: false` on it if you do not want scene fog.

`ShaderMaterial` and the built-in materials are converted to GLSL ES 3.00: `texture2D`, `varying`, `attribute` and `gl_FragColor` still work through defines (`WebGLProgram.js` ~800–830). `RawShaderMaterial` gets none of that, nor `modelMatrix`, `viewMatrix` and `cameraPosition`, which three declares for the others (`WebGLProgram.js` ~599–605 and ~770–772).

## 2. Extending a built-in material (`onBeforeCompile`)

How it works, from `src/renderers/WebGLRenderer.js` (`getProgram`, ~2200–2262), `webgl/WebGLPrograms.js` (`acquireProgram`, ~628) and `materials/Material.js` (~533–548):

- three calls `material.onBeforeCompile(shader, renderer)` once per material per program key. `shader` holds `vertexShader`, `fragmentShader` and `uniforms`. You edit the strings.
- Compiled programs are cached across all materials by a key string. `acquireProgram` returns the existing program when the key matches and discards the source your hook just produced.
- The default `customProgramCacheKey()` returns `this.onBeforeCompile.toString()`: the hook's source text, not its captured values. Two materials built by the same factory with different constants have identical text, so they get identical keys and one silently runs the other's shader. (Confirmed in Node on r186: keys compared equal for hooks that differed only in a baked-in number.)

So the pattern has three obligations: chain the previous hook, extend the key, and fail loudly when an anchor is missing.

```ts
import * as THREE from 'three';
type Shader = Parameters<THREE.Material['onBeforeCompile']>[0];

/** Replace `anchor` once. A bare String.replace does nothing when the anchor is absent, so the effect would just not exist. The function replacer keeps `$&`-style text in GLSL from being read as a replacement pattern. */
export function inject(src: string, anchor: string, glsl: string): string {
  if (!src.includes(anchor)) throw new Error(`shader anchor not found (three's chunk changed?): ${anchor}`);
  return src.replace(anchor, () => glsl);
}

/** Chain a patch onto a material, keeping earlier hooks and extending the cache key. */
export function extend(mat: THREE.Material, key: string, patch: (s: Shader, r: THREE.WebGLRenderer) => void): void {
  const prev = mat.onBeforeCompile.bind(mat);
  mat.onBeforeCompile = (s, r) => { prev(s, r); patch(s, r); };
  const prevKey = mat.customProgramCacheKey.bind(mat);
  mat.customProgramCacheKey = () => `${prevKey()}|${key}`;
}
```

(Type-checked against `@types/three` 0.186.0.) Usage: `extend(mat, 'pulse', (s) => { s.uniforms.uTime = uTime; s.fragmentShader = inject(s.fragmentShader, '#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += …;'); })`.

Rules that came from real incidents in the reference project:

- **Put everything that changes the injected text into the key.** A constant you format into the GLSL (`${n}`, a flag, a loop count) belongs in `key`. Uniform values do not; they can change freely.
- **Share uniforms by reference.** Assign one uniform object (`s.uniforms.uTime = uTime`) and update it once per frame; every material that compiled the hook sees it. Creating `{ value }` inside the hook gives each material its own copy you will forget to update.
- **Never inject into a material other code shares** (a material library, a clone source). The reference project leaked a zone's ring light into the hall that way. Clone first, then extend the clone. `Material.clone()` does not copy `onBeforeCompile` or `customProgramCacheKey` (verified in Node on r186: the clone's hook is a different function and its key is the default). If the clone should keep the source's hooks, chain them explicitly (`const prev = src.onBeforeCompile; …; prev.call(clone, s, r)`), as the reference's baked-light wrapper does.
- **Use world position through `modelMatrix`.** `(modelMatrix * vec4(transformed, 1.0)).xyz` in the vertex shader, passed as a varying. Never assume the object has an identity transform, and mind instancing: `instanceMatrix` is applied inside `project_vertex`, so for per-instance world position use `modelMatrix * instanceMatrix * vec4(transformed, 1.0)` when `USE_INSTANCING` is defined.
- **Changing a built-in chunk wholesale.** Take `THREE.ShaderChunk.<name>`, edit the string, substitute it for the `#include`. Do it through one helper that throws if the block you remove is missing, and unit-test it in Node: `import { ShaderChunk } from 'three'` works headless, so a test can assert the marker exists and that `#if`/`#endif` counts are unchanged. The reference project does exactly this for a block that strips directional lights from `lights_fragment_begin`, and another that strips every scene light for baked-lit materials. After a three upgrade, such a test fails in a second instead of the scene going black in a week.
- **Two hooks that rewrite the same chunk conflict.** The first to run inlines the chunk text, so the second finds no `#include` line. Decide which hook owns the chunk. In the reference project the baked-light wrapper strips first, and the older directional-light mask then deliberately finds nothing and leaves the text alone; that second hook has to test `includes` before patching, or a throwing `inject` will stop the compile.

## 3. Read the installed chunks, not your memory

Chunk contents and order change between releases. In r186 `lights_fragment_begin` already has separate blocks for point, spot, sun, directional, rect-area, hemisphere and light-probe lighting, which older tutorials do not show.

Do this before every injection:

1. Open `node_modules/three/src/renderers/shaders/ShaderLib/meshphysical.glsl.js` (or `meshstandard`, `meshbasic`…). It lists every `#include` in order. This tells you which variables exist at your anchor.
2. Open the chunk you plan to anchor on in `ShaderChunk/<name>.glsl.js`.
3. Confirm the anchor string exactly, including the `#include <…>` spelling.

Order in the r186 physical fragment shader, with what is in scope: `diffuseColor` and `totalEmissiveRadiance` are declared at the top of `main`; `color_fragment` (applies `vColor`) comes before `roughnessmap_fragment`, `normal_fragment_begin`, `normal_fragment_maps` and `emissivemap_fragment`; then `lights_fragment_begin`, `lights_fragment_maps`, `lights_fragment_end`; then `transmission_fragment`, `opaque_fragment`, `tonemapping_fragment`, `colorspace_fragment`, `fog_fragment` and finally `dithering_fragment`. Vertex side: `beginnormal_vertex` (declares `objectNormal`) runs well before `begin_vertex` (declares `transformed`) and `project_vertex`.

Commonly useful anchors: `#include <common>` (declare uniforms, varyings, helper functions), `#include <begin_vertex>` (displace `transformed`), `#include <beginnormal_vertex>` (adjust `objectNormal` to match a displacement), `#include <color_fragment>` (albedo), `#include <roughnessmap_fragment>` (`roughnessFactor`), `#include <normal_fragment_maps>` (`normal`), `#include <emissivemap_fragment>` (add to `totalEmissiveRadiance`), `#include <dithering_fragment>` (last stage, after tone mapping and encoding).

## 4. Procedural patterns without moiré

A procedural stripe, grid or groove is a function of position. When the pattern period approaches the size of a pixel, each pixel samples it at an arbitrary phase, and the result alternates as the camera moves: crawling lines, moiré, shimmer. Mipmaps fix this for textures. A procedural pattern has no mipmaps, so you must filter it yourself.

The rule: **know how many pattern periods fit in one pixel, and fade to the pattern's mean value as that number approaches one.** `fwidth(x)` gives the change of `x` across a pixel, so for a coordinate `q` counted in periods, `fwidth(q)` estimates that number (it is |dFdx| + |dFdy|, up to about 1.4 times the true footprint). Apply `fwidth` to the continuous coordinate before `fract`; the sawtooth itself has a jump that would give a huge derivative once per period.

The reference project's escalator cleats and comb plates use this, so fine grooves resolve to one calm tone at distance:

```glsl
// gq: coordinate in groove periods. band0/band1: edges of the groove in the |triangle wave|. aa0/aa1: fwidth range over which to fade.
float cleat(float gq) {
  float w  = fwidth(gq);                              // periods per pixel
  float gx = abs(fract(gq) - 0.5) * 2.0;              // triangle wave 0..1
  float sharp = smoothstep(band0, band1, gx);         // crisp groove
  float mean  = (1.0 - band1) + (band1 - band0) * 0.5;// average of `sharp` over one period
  return mix(sharp, mean, smoothstep(aa0, aa1, w));   // fade to the mean as w grows
}

// Box-filtered coverage of a band d in [0, len] for a pixel footprint of fwidth(d): a line with no stair-stepping at any size.
float band(float d, float len) {
  float w = max(fwidth(d), 1e-5);
  return clamp(d / w + 0.5, 0.0, 1.0) - clamp((d - len) / w + 0.5, 0.0, 1.0);
}
```

The reference used `band0` 0.55 and `band1` 0.78 on a 12 mm groove pitch, fading between `aa0` 0.2 and `aa1` 0.6 periods per pixel. Treat those as a starting point and judge by moving the camera, not by a still, because moiré only shows in motion or at a grazing angle. The mean value is the part people forget: fading to 0 or to 1 makes the surface visibly darker or lighter in the distance than up close.

Related rules:

- Fade *joints, seams and panel lines* with distance and screen derivative too. Dark joints at constant contrast at every distance are what reads as bathroom tile (SKILL.md section 5).
- Texture maps need mipmaps and anisotropy: `texture.anisotropy = renderer.capabilities.getMaxAnisotropy()` (the reference capped it at 8) for floors seen at a grazing angle.
- `fwidth`, `dFdx` and `dFdy` are plain GLSL ES 3.00; three's own bump and alpha-hash chunks use them. Derivatives are undefined inside non-uniform control flow, so compute them before any `if` that varies per pixel.

## 5. Banding and dither

An 8-bit output has 256 levels per channel. A slow, dark gradient (a sky, fog falloff, a vignette, a light pool on a wall) crosses only a few of them per hundred pixels, and each step becomes a visible contour. Raising the buffer to half float does not help: the banding happens at the final quantisation to the screen.

Fix it by adding noise of the order of one output level before quantisation, so contours break into grain that the eye integrates away. A triangular distribution of ±1/255 is the textbook amount; the reference sky used about half that.

- Cheapest: `material.dithering = true` (`Material.js:399`). It adds `#define DITHERING`, and `dithering_fragment` (the last chunk) applies it after tone mapping and colour encoding, which is the correct place.
- Triangular noise is better than uniform noise (no visible pattern). The reference sky shader builds it as the difference of two hashes of `gl_FragCoord.xy` and scales it by a strength of 0.5/255:

```glsl
float hash12(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
float n = hash12(gl_FragCoord.xy) - hash12(gl_FragCoord.xy + vec2(17.13, 41.71));  // triangular, -1..1
col += n * uDither;
```

- The amplitude has to be one output level at the end of the chain. If tone mapping and the grade run later in a post chain, a dither added inside the material is bent by the curve; tune it by looking at the dark gradient with the screen brightness and contrast pushed up. A film-grain effect placed last in the post chain (postprocessing has `NoiseEffect`) doubles as dither.
- Do not use a static noise texture for dither; it freezes in place when the camera is still. Hash `gl_FragCoord` (and optionally a frame counter) instead.

## 6. NaN and Inf

Common causes in shaders:

- `normalize(v)` with `v` of zero length; use `v * inversesqrt(max(dot(v, v), 1e-12))`.
- Division by a value that can be zero (a derivative, a length, `1/(1-x)` at `x = 1`); divide by `max(d, 1e-5)`.
- `pow(x, y)` with `x < 0`, or `x = 0` and `y <= 0`; use `pow(max(x, 1e-6), y)`.
- `sqrt` of a slightly negative number from rounding; `acos` and `asin` of values just outside [-1, 1]; `log(0)`.
- Zero screen derivatives feeding a normal perturbation: the reference project's black block came from `perturbNormal2Arb` on zero UV derivatives.
- Overflow: a half-float buffer tops out at 65504 (`DataUtils.js:152` warns above it), so a sun disc at 1e5 becomes Inf in a half-float target. Clamp emitter radiance to a sane maximum, such as a few hundred, before it reaches the framebuffer.
- Reading a float render target before anything wrote to it.

Why one bad pixel matters: bloom and denoisers blur and downsample. A NaN pixel contaminates every kernel and mip texel that touches it, and the next level up. In the reference project a single NaN became a black third of the screen. A NaN in any channel survives `mix(dst, src, 1.0)`, because `NaN * 0` is NaN, which is why the guard below must not use the default blend.

**The guard** is a safety net, not permission to produce NaN. It tests the exponent bits, because `isnan()` can be folded away by shader compilers:

```ts
import { BlendFunction, Effect } from 'postprocessing';
export class NanGuardEffect extends Effect {
  constructor() {
    super('NanGuardEffect', /* glsl */ `
      void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {
        ivec4 bits = floatBitsToInt(inputColor);
        bool bad = any(equal(bits & 0x7f800000, ivec4(0x7f800000)));
        outputColor = bad ? vec4(0.0, 0.0, 0.0, 1.0) : inputColor;
      }`, { blendFunction: BlendFunction.SRC });   // NORMAL would keep the NaN: see section 11
  }
}
```

Place it in its **own `EffectPass` directly after the `RenderPass`**, before anything that blurs. Effects such as bloom do their work in `update(renderer, inputBuffer)`, reading the previous pass's output (`index.d.ts:4270`; `BloomEffect.update` in `index.js` ~4335 passes `inputBuffer` to its luminance and mip-blur passes), so a guard in the same pass as bloom does not protect it.

**Hunting the source.** Render to a half-float target, read it back, scan for exponent bits `0x1f` (Inf or NaN), and raycast that pixel to find the object:

```ts
async function findNonFinite(renderer: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.PerspectiveCamera, w = 960, h = 540) {
  const rt = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType });
  renderer.setRenderTarget(rt); renderer.render(scene, camera); renderer.setRenderTarget(null);
  const px = new Uint16Array(w * h * 4);
  await renderer.readRenderTargetPixelsAsync(rt, 0, 0, w, h, px); rt.dispose();
  for (let i = 0; i < px.length; i++) {
    if (((px[i]! >> 10) & 0x1f) !== 0x1f) continue;
    const p = i >> 2, x = p % w, y = Math.floor(p / w);                       // readback rows run bottom-up, like NDC
    const ray = new THREE.Raycaster();
    ray.setFromCamera(new THREE.Vector2(((x + 0.5) / w) * 2 - 1, ((y + 0.5) / h) * 2 - 1), camera);
    return { x, y, object: ray.intersectObjects(scene.children, true)[0]?.object };
  }
  return null;
}
```

(Type-checked against `@types/three` 0.186.0. `readRenderTargetPixelsAsync` and the `Uint16Array` for a half-float target are the pattern three's own `KTX2Exporter` uses.) Tone mapping applies only when rendering to the screen (or an XR target; `WebGLPrograms.js:181`), so a render target holds raw radiance and this scan sees what the post chain will receive. If the hit object's material looks innocent, bisect: hide groups, or swap its material for `MeshBasicMaterial`, and scan again. Transparent surfaces can hide the culprit behind them; hide the front layer.

## 7. Animating in the vertex shader

Paths, wind and waves belong on the GPU when many vertices move by a rule. Four things go wrong:

- **Culling uses the rest pose.** `Frustum.intersectsObject` (`Frustum.js:146`) uses `geometry.boundingSphere`, computed from the *undisplaced* `position` attribute. A mesh displaced or placed by its shader pops out at the screen edges. Set `geometry.boundingSphere` (and `boundingBox`) by hand from the volume the animation can reach, padded. Do not set `frustumCulled = false`; that submits the mesh on every frame from every angle. The reference project builds the escalator steps' bounds from a `Box3` of the swept volume. For an `InstancedMesh`, call `computeBoundingSphere()` after writing matrices (`InstancedMesh.js:151`).
- **Normals do not follow.** Displacing `transformed` in `begin_vertex` leaves `objectNormal` alone. If the shape bends, rotate the normal too, in a patch at `beginnormal_vertex`, which runs earlier.
- **Shadows use another shader.** The shadow pass renders with a depth material, so a bending flag casts the shadow of the rest pose. Give the mesh a `customDepthMaterial` (`customDistanceMaterial` for point lights; `Object3D.js:347`, `WebGLShadowMap.js:433`) carrying the same displacement, or mark it as not casting.
- **Speed changes cause jumps.** `sin(time * speed)` jumps when `speed` changes. Integrate on the CPU (`phase += speed * dt`) and pass the phase. For things that must stay on a path, derive position from a path parameter: the reference escalator computes `s = mod(index * pitch + offset, cycle)` from a CPU-integrated `offset` and evaluates a piecewise path function (flat, arc, incline, arc, flat) in the shader. The reference waterfall stores each ribbon vertex's *travel time since release* as an attribute and scrolls streaks as `pattern(z, uTime - age)`, which gives correct acceleration down a fall and a slow crawl on ledges without any tiling.

Wind: sway amplitude grows with height above the root (roughly its square), the phase comes from world position so neighbours differ, and gusts are a slow noise on top. Keep animation time and interactive time in the right clock (see `domains.md`, section on cinematic time).

## 8. Many instances, one small texture

For hundreds of parts that each need a value (a light-ribs intensity wave, a lamp's level, a sign's state), do not use one uniform or one material per part. The reference project drives 684 light ribs with one `InstancedMesh`, one draw call and one small `DataTexture`:

```ts
const data = new Uint16Array(cols * rows);                                   // half-float bits
const tex = new THREE.DataTexture(data, cols, rows, THREE.RedFormat, THREE.HalfFloatType);   // Nearest filters by default
tex.generateMipmaps = false; tex.needsUpdate = true;
const set = (c: number, r: number, v: number) => { data[r * cols + c] = THREE.DataUtils.toHalfFloat(v); dirty = true; };
const commit = () => { if (dirty) { tex.needsUpdate = true; dirty = false; } };      // upload only when something changed
```

Each instance carries its `(row, col)` as an `InstancedBufferAttribute`; the shader reads `texture2D(uTex, vec2((col + 0.5) / cols, (row + 0.5) / rows)).r`. The half-pixel offset matters with nearest filtering; without it you sample on texel borders and get the neighbour. Values above 1 are fine for HDR emitters (up to 65504). Keep the texture small, and call `commit()` once per frame after the batch of writes.

Alternatives: uniform arrays for a few dozen `vec4` (the reference escalators pass per-unit data this way), and `InstancedBufferGeometry` with your own attributes plus `instanceCount` when you want to compute the transform in the shader instead of storing 16 floats per instance. `gl_InstanceID` is standard GLSL ES 3.00 but was not checked in this repo; the reference used an attribute.

## 9. Emissive vertex colours in one draw call

Merging a hundred small parts into one mesh per material is the main draw-call saver. To keep lit parts, tinted parts and emitters in one draw call, let vertex colour carry the emitter:

```ts
extend(mat, 'vertexGlow', (s) => {
  s.fragmentShader = inject(s.fragmentShader, '#include <emissivemap_fragment>', `#include <emissivemap_fragment>
  float vgGlow = step(1.2, max(vColor.r, max(vColor.g, vColor.b)));   // any channel above 1.2 means "emitter"
  totalEmissiveRadiance += vColor.rgb * vgGlow;                       // exactly that colour, HDR
  diffuseColor.rgb *= 1.0 - vgGlow;                                   // no albedo on an emitter`);
});
mat.vertexColors = true;
```

(`color_fragment` has already multiplied `diffuseColor` by `vColor`, a `vec4` in r186, which is why this anchor works.) Conditions and traps:

- The `color` attribute must be `Float32` for values above 1; normalised 8-bit colours cannot exceed 1.
- **Every geometry merged into a vertex-coloured material needs a `color` attribute.** A missing attribute reads as `(0, 0, 0, 1)`, so the part renders black. The reference project shipped black brass this way. `mergeGeometries` returns `null` and logs an error when attribute sets differ, so check its result.
- The threshold is applied to the *interpolated* colour. A triangle that mixes an emitter vertex with a normal vertex shows a gradient and a hard step across its face. Give emitter faces their own vertices.
- Emitters only glow in the picture if bloom's threshold sits below their value; keep them motivated by a real fixture (`light.md`).

## 10. Fragment cost

Fragment shading is where a 1440×900 or 4K frame spends its time, since the code runs per pixel per overdraw layer.

- **Evaluate the nearest few sources, not all.** The reference lights a space from 14 analytic rings but evaluates only the nearest pair per fragment, with constant loop bounds. A loop over every fixture is cheap in the editor and expensive on an M2 Air.
- **Constant loop bounds.** GLSL ES 3.00 allows non-constant bounds, but the reference project keeps them constant so the driver can unroll and the cost is predictable. three unrolls `#pragma unroll_loop_start` loops that match its pattern (`WebGLProgram.js:282`).
- **Early out on uniforms.** A branch on a uniform (`if (uGain > 0.001)`) is coherent across the draw and skips the work when the effect is off. The reference "sensing halo" does this.
- **Compute smooth things in the vertex shader** (fog-like gradients, per-vertex light terms) when the geometry is dense enough.
- **Count octaves.** A five-octave fbm evaluated twice per pixel (the reference sky's clouds) is a budget line, not a free detail. Gate it by where it can be visible, and measure.
- **Half-resolution effects** for blurry things: postprocessing's `DepthOfFieldEffect` defaults to `resolutionScale = 0.5`, and ambient occlusion and bloom tolerate it.
- **Avoid `MeshPhysicalMaterial` transmission for anything but a hero object.** It renders the opaque scene again into a buffer (`renderTransmissionPass`, `WebGLRenderer.js:2002`); `renderer.transmissionResolutionScale` (`:297`) shrinks that buffer. The cinematic reference project (a glass-marble showpiece) uses transmission for one marble only, swaps to a non-transmissive molten material while the glass is not yet visible, and renders the buffer at half resolution.
- **Precompile.** A shader compiling on first sight is a hitch: 684 ms was measured in the reference project. Compile at load with every variant visible (`renderer.compileAsync(scene, camera)` exists in r186/r187; `compile` too) and assert in a route test that no frame exceeds the budget.

## 11. Custom post effects (postprocessing library)

Verified against `postprocessing` 6.39.5, `build/types/index.d.ts` and `build/index.js`.

- `new Effect(name, fragmentShader, { blendFunction, uniforms: Map<string, Uniform>, defines, attributes, extensions, vertexShader })`. The fragment entry point is `void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor)`; with `attributes: EffectAttribute.DEPTH` it becomes `mainImage(const in vec4 inputColor, const in vec2 uv, const in float depth, out vec4 outputColor)`. `mainUv(inout vec2 uv)` exists for warping coordinates.
- **The constructor's default blend function is `SCREEN`** (`index.d.ts:4040`), not `NORMAL`. A grade or exposure effect that forgets to set `blendFunction` washes out. Set it every time.
- `BlendFunction.NORMAL` is `mix(dst, src, opacity)`. `BlendFunction.SRC` is `return src;` (`index.js` ~2412 and ~2433). At opacity 1, `NORMAL` computes `dst * 0 + src * 1`, and `NaN * 0` is `NaN`. For a pass-through replacement (the NaN guard) use `SRC`.
- Opacity is a uniform: `effect.blendMode.opacity.value`. Uniforms are `THREE.Uniform` objects in a `Map`; keep a typed getter and setter on your class instead of reaching into the map from call sites.
- `update(renderer, inputBuffer, deltaTime)` runs before the main fullscreen render; use it for per-frame uniforms or offscreen work.
- `new EffectComposer(renderer, { frameBufferType: THREE.HalfFloatType })` for HDR (the default is `UnsignedByteType`, `index.d.ts` ~4800). The reference chain, in order: render → NaN guard (own pass) → ambient occlusion → one pass with bloom, tone mapping, vignette and noise → anti-aliasing in its own last pass, because edge detection needs the final tone-mapped image. A colour grade that is meant to be display-referred goes after the tone mapper.
- Bloom's threshold is in scene radiance (the reference uses about 0.9–1.0). An exposure effect placed before bloom changes how much of the frame crosses that threshold; one placed after it scales the glow along with everything else. Pick on purpose, and re-tune the threshold whenever exposure moves.

## 12. WebGPU and TSL

What exists, checked in r186.1 and r187.0:

- `three/webgpu` and `three/tsl` are package exports (`package.json`). `WebGPURenderer` takes `forceWebGL`; without it, it runs WebGPU and falls back to a WebGL 2 backend with a console warning (`src/renderers/webgpu/WebGPURenderer.js`). Call `await renderer.init()` before the first render; `renderAsync` is deprecated since r181.
- Materials are node materials (`MeshStandardNodeMaterial` and others in `src/materials/nodes/`) with slots such as `colorNode`, `emissiveNode`, `roughnessNode`, `positionNode`, `opacityNode`, `fragmentNode`. Shaders are written in TSL (JavaScript building a node graph): `Fn`, `uniform`, `positionLocal`, `positionWorld`, `instanceIndex`, `instancedArray`, `storage`, `compute`, `fwidth`, `dFdx`, `time`, `mix`, `smoothstep`, `texture`, `Loop`, `If`, `screenUV`, `pass`.
- **`onBeforeCompile` and `customProgramCacheKey` are WebGLRenderer-only** (the doc comment in `Material.js` says so). Everything in sections 2–3 does not apply to node materials.
- Post-processing there is `RenderPipeline` (`PostProcessing` was renamed in r183; the old name is a deprecated wrapper). It "can only be used with `WebGPURenderer`". The `postprocessing` library used above is typed against `WebGLRenderer`. TSL effect nodes live in `examples/jsm/tsl/display/`: bloom, depth of field, GTAO, SSGI, SSR, SMAA, FXAA, outline, film, TRAA and more.
- Global illumination options ship in the examples (treat them as experimental, not core), in `examples/jsm/lighting/` and `tsl/display/`: `VXGINode` (voxel cone tracing; its header says objects should stay static), `LightProbeGrid` (WebGPU) and `LightProbeGridWebGL` (WebGLRenderer; baked from the scene with `bake(renderer, scene, options)`), and `SSGINode`.
- `examples/jsm/tsl/WebGLNodesHandler.js` lets `WebGLRenderer` build node materials. Its header lists limits (no VSM shadows, no MRT, no transmission, no WebGPU post stack). Read it before relying on it.

Decision: an existing WebGL project keeps WebGL and `onBeforeCompile`. Choose WebGPU and TSL for a new project that needs compute (GPU particles, simulation) or wants the node-based post stack, and accept faster API churn: `renderAsync` was deprecated in r181 and `PostProcessing` renamed in r183. Browser support for WebGPU was not checked here; the cinematic reference project chose WebGL2 because "a shared link must work in every current browser". Check support for your audience before committing. Before using any TSL name, grep `node_modules/three/src/nodes` for it; do not write it from memory.

## 13. Symptom, cause, fix

| You see | Usual cause | Fix |
|---|---|---|
| Injected effect has no visible effect | Anchor string absent, so `replace` did nothing; or wrong chunk | Use `inject` (throws); re-read the chunk and `ShaderLib` order |
| Two materials with different constants look identical | Default cache key is the hook's source text; equal text, equal key | Extend `customProgramCacheKey` with everything baked into the GLSL |
| An effect leaks into other objects (a zone's light in the hall) | Injected into a shared or library material | Clone, then extend the clone |
| Uniform changes do nothing | Each compile got its own `{ value }` object, or you update a different one | One shared uniform object, assigned by reference in the hook |
| Black blocks, growing with bloom | NaN or Inf pixel blurred into neighbours | Guard in its own pass with `SRC`; hunt with a half-float readback |
| NaN guard installed, black block remains | `NORMAL` blend, or the guard shares a pass with bloom | `BlendFunction.SRC`; separate `EffectPass` before bloom |
| Bright emitter turns into a white flicker or black hole | Half-float overflow past 65504, or a firefly | Clamp emitter radiance; clamp luminance before bloom |
| Crawling stripes or moiré at distance | Procedural pattern not filtered; no mipmaps | `fwidth` fade to the mean tone; mipmaps and anisotropy |
| Visible contours in sky, fog or vignette | 8-bit quantisation of a slow gradient | Triangular dither at the end of the chain; `material.dithering` |
| Mesh vanishes at the screen edge | Bounding sphere from the rest pose | Set `boundingSphere` from the animated volume |
| Shadow does not follow the animation | Depth pass uses its own material | `customDepthMaterial` with the same displacement |
| Bent or displaced surface lit flat or dark | `objectNormal` not updated | Patch `beginnormal_vertex` |
| Merged brass, trim or emitter renders black | A merged geometry has no `color` attribute | Add it to every part; check `mergeGeometries` for `null` |
| Effect washed out or tinted oddly | Constructor default blend is `SCREEN` | Set `blendFunction` explicitly |
| Freeze on first view | Program compiled on first sight | `compileAsync` at load with all variants visible |
| Works in WebGL, ignored under WebGPURenderer | `onBeforeCompile` does not apply to node materials | Rewrite as TSL nodes, or stay on WebGLRenderer |
