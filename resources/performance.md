# Performance

A hitch or a low frame rate breaks immersion faster than any visual flaw, so performance is part of the picture, not a phase after it. This file covers how to set a budget, how to measure without fooling yourself, what costs what in three.js, how to remove hitches, and what to cut, in what order, when you are over.

Verification: APIs and behaviours named here were read in the installed source (three r186.1 and r187.0, postprocessing 6.39.x, n8ao 2.0.1) unless marked *unverified here*. Measured numbers are from two reference projects (a walkable station hall with a metro cavern below it, "the hall" and "the cavern"; a macro product film of a glass marble, "the film") on an M2-class laptop, headed Chromium. They show the shape of a budget and the size of effects. They are not targets for your project.

Contents: 1 Budgets · 2 Measuring honestly · 3 Draw calls · 4 Compile and pipeline-state hitches · 5 Costly features · 6 Per-frame JavaScript and memory · 7 LOD and culling · 8 Texture and target memory · 9 Web and mobile · 10 What to cut, in order · 11 Symptom table

---

## 1. Budgets come from the target device

Write the budget in the Look Brief, before building, from the device the work will really run on. A budget has to be a pass/fail line you can measure, with the measurement command next to it.

| Field | Why it is there |
|---|---|
| Device, browser, canvas size, pixel ratio floor | every other number depends on them |
| Frame rate floor, and the tail: p95 frame time, worst single frame | the average hides hitches; the tail is what the viewer feels |
| Draw calls and triangles for the worst view | proxies that explain a miss, found by measuring the worst preset |
| Texture and render-target memory | a memory overrun shows up as a crash or a slow first load |
| Load size and time to first interaction | for web delivery |

Two examples of the shape, from products with different needs:

| | Walkable hall and cavern | Macro film |
|---|---|---|
| Frame rate | at least 45 fps on every preset (hall included); cavern presets at least 50 fps | 60 fps |
| Pixel ratio | cavern passes only at a final pixel ratio of at least 1.0 | holds 1.5 |
| Tail | any frame on the whole route at most 50 ms | p95 at most 16.6 ms, no hitch over 33 ms including the cut between acts |
| Counts | worst cavern view at most 220 calls and 2.0 M triangles (measured 158 calls, 0.96 M) | at most 150 calls |
| Memory | GPU textures at most 450 MB (measured about 224 MB) | heap and texture counts flat after the second loop |

Keep the outcome budget (frame rate, tail, pixel ratio) binding and treat counts as proxies. In the hall, a draw-call cap was breached (31 calls against 22 for one group) and the breach was accepted until culling was written, because the frame-rate floor still held. The reverse would have been wrong: a count under its cap and a frame rate under its floor is a fail.

## 2. Measuring honestly

- **Headed browser, real GPU, the target device or the closest you have, a quiet machine.** Close other browsers and tabs, run no parallel tests or agents, stay on mains power. Wait out a warm-up (the reference harness waited 10 s) before sampling, and for anything meant to run for minutes, soak it (the film's check is a 5-minute loop): sustained load can lower clocks, and a 20-second sample will not show it (general knowledge, not measured here).
- **A frame rate without its pixel ratio proves nothing.** Adaptive resolution can pass a budget by blurring the image. The hall's controller steps the pixel ratio down whenever the average frame exceeds 20 ms; the ladder runs from 1.5 down to 0.85. So report fps and the final pixel ratio and tier together, and write the minimum ratio into the budget. "55 fps at ratio 0.85" fails a budget that says 1.0.
- **Record the tail, not just the mean.** Collect `requestAnimationFrame` timestamp deltas for a fixed window and report mean fps, p95 and max frame time. The reference harness does 10 s warm-up, 20 s sample, per preset, and prints average fps, p95 ms, max ms, draw calls, triangles and the final quality rung. A single 177 ms hitch barely moves a mean.
- **A screenshot harness is not a measurement.** In the reference project the screenshot tool's fps readout read 10 to 20 fps under agent load where a headed measurement on a quiet machine said 45 to 60, off by about 3 times. Use the screenshot harness for pixels and a separate headed run for time.
- **Vsync hides headroom.** `requestAnimationFrame` is capped at the display rate, so a scene at the cap could be at 50% or 99% of its budget. To find headroom, raise the pixel ratio until frames start missing the budget: the ratio where it just holds is your margin (my technique, not from the reference). The reference controller treats "at the cap" as headroom and then bans a rung for 60 s or longer if it regresses soon after stepping up, which corrects over-optimism.
- **`renderer.info`.** Set `renderer.info.autoReset = false` when several passes render per frame (shadow, AO, post), call `renderer.info.reset()` once per frame before the composer, and read `info.render.calls` and `info.render.triangles` after it, so the numbers cover the whole frame. A frame in which the static shadow map re-renders counts more. `info.memory.geometries` and `info.memory.textures` should return to baseline after a scene is freed. `info.programs.length` must not grow after boot (§4).
- **Per-feature cost is an A/B, not a guess.** Use the same flags as the look-dev switchboard (`?ao=0`, `?q=low`) on the same preset and read the frame-time difference. N8AO's `enableDebugMode()` reads its own GPU time into `lastTime` through `EXT_disjoint_timer_query_webgl2` in Chromium (README); other passes need the A/B.
- **Never report a number you did not read this session.** Every figure in a report carries: device, browser, window size, pixel ratio, preset, warm-up and sample seconds, commit. If you cannot measure on the target (headless, shared, wrong device), write "not measured" and give the command to run. Do not substitute screenshot fps.

```
preset=crossing  1440x900 @ ratio 1.0 (final, tier auto)  warm 10 s, sample 20 s, headed, quiet
avg 58.2 fps   p95 17.4 ms   max 31.0 ms   calls 156   tris 0.91 M   programs 316 (unchanged since boot)
```

(Illustrative line, not a measurement.)

## 3. Draw-call economics

A draw call costs CPU time in three.js (per-object state, uniforms, matrices) and in the driver. A scene with thousands of calls is limited by the main thread while the GPU idles, which shows as low fps that does not improve when the pixel ratio drops.

**Merge per material, per feature.** `mergeGeometries(geometries, useGroups)` from `BufferGeometryUtils` joins geometries into one. All inputs must agree on indexed or not and on the attribute set, or it logs an error and returns `null`; check for `null`. The target is one mesh per material for a whole feature (a balustrade, a facade bay, a ceiling coffer grid).

- **Merge by what you can cull as a unit.** A merged mesh is culled by one bounding sphere. Merge a whole world into one mesh and it is always drawn. In the hall, the merged meshes of the cavern seen through the hall's oculus always intersected the hall's frustum and added 31 calls to hall views; the fix was culling by oculus visibility. Merge per zone or per room; keep anything that moves or toggles separately.
- **Vertex colours let one material cover many tints.** `material.vertexColors = true` and a `color` attribute on every geometry that uses it. A geometry without one renders **black**: WebGL's default for a missing attribute is (0, 0, 0, 1) (a merged brass gate rendered black in the reference project). Assert it at build time:

```ts
scene.traverse((o) => {
  const m = o as THREE.Mesh;
  if (!m.isMesh) return;
  for (const mat of Array.isArray(m.material) ? m.material : [m.material]) {
    if (mat.vertexColors && !m.geometry.getAttribute('color')) {
      console.error(`${m.name || m.uuid}: vertexColors material but no color attribute (renders black)`);
    }
  }
});
```

- **`InstancedMesh` for repeats** (balusters, steps, droplets, door leaves): one geometry, one material, one call. Write `setMatrixAt`, then `instanceMatrix.needsUpdate = true`; call `instanceMatrix.setUsage(THREE.DynamicDrawUsage)` if it changes per frame. Culling is whole-mesh by its bounding sphere, which three computes on demand: call `computeBoundingSphere()` again after moving instances (the source comment says so), or the group can vanish while on screen.
- **`BatchedMesh`** when the repeats are different geometries sharing one material: one multi-draw call with per-instance visibility (`setVisibleAt`) and frustum culling (`perObjectFrustumCulled`, default on). Constraints read in source: every geometry must have the same attributes and item sizes (it throws otherwise), and capacity (`maxInstanceCount`, `maxVertexCount`, `maxIndexCount`) is fixed at construction. Use `InstancedMesh` when there is one geometry.
- **Materials.** Fewer unique materials means fewer state changes and fewer programs. Cloned materials with identical parameters share a program (the reference's four train-material clone sets added no compile).
- **Static transforms.** For objects that never move, `updateMatrix()` once and set `matrixAutoUpdate = false`, so the scene graph stops recomputing them each frame. Merging static geometry into world space is the stronger version.

## 4. Compile and pipeline-state hitches

three builds a shader program the first time a material is drawn under a given combination of conditions. That compile happens in the middle of a frame, so the first sight of anything new freezes the picture (684 ms on first view in the reference project). Fix it at boot, behind a loading screen, and prove it with a number.

**What a program depends on** (read in `WebGLPrograms`): the material's own parameters (maps present, `vertexColors`, `fog`, `side` for transparent double-sided, flags), the lights state (the count of each light type and of shadow-casting lights), fog type, whether an environment is set, the shadow map type, and the **render target's colour space and tone mapping** (`renderer.getRenderTarget()` at the time). Change any of these later and affected materials recompile on their next draw.

**Rules that follow:**

1. After lights, fog, environment and shadows are configured, `await renderer.compileAsync(scene, camera)`. three's own doc says lighting and environment must be set up before calling it. It traverses every mesh, hidden ones included, but gathers only **visible** lights.
2. Bind the target you will really render into. With a composer, call `renderer.setRenderTarget(composer.inputBuffer)` around it, or every material compiles a second time on its first real frame. Both reference projects do this.
3. Anything that can appear later exists at boot: pooled trains, cabins, particles, UI meshes. Hidden but present is compiled; absent is not. Make pooled objects visible for the warm-up draw.
4. **Never toggle a light's `visible`, add or remove lights, change `castShadow` or the shadow map type at run time.** Each changes the lights hash (`WebGLLights`), so every lit material recompiles. Fade `intensity` toward 0 instead (it still costs fragment time), toggle meshes rather than lights, and keep the same rig in every scene or act: the film requires identical light layouts across its acts for exactly this reason. Material flags, fog type and environment presence follow the same rule.
5. Upload textures early: `renderer.initTexture(texture)` does the decode and GPU upload. The film's `prepare` waits for pixels, compiles, then uploads one texture per task so a preload during the previous act never blocks a frame.
6. Render the whole chain once at boot, because the composer's passes (AO, SMAA, bloom) compile and allocate on first use too.
7. **Warm the GPU pipeline states, not just the programs.** On Chromium with ANGLE on Metal, `compileAsync` finishes while GPU pipeline-state objects are still built lazily at first draw. The cavern's airlock crossing frame took 177.3 ms with all 316 programs compiled; rendering each zone once at boot, with `frustumCulled` off so off-camera meshes draw, cut it to 24.0 ms, with the program count unchanged (316 before and after, zero compiles at run time). Measured once on one machine; confirm on yours.

```ts
export async function warmUp(
  renderer: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.Camera, composer: EffectComposer,
  views: Array<() => void>, // each one puts camera, zone and pooled objects into a state the user can reach
): Promise<number> {
  const saved = renderer.getRenderTarget();
  renderer.setRenderTarget(composer.inputBuffer); // programs are keyed by the target's colour space and tone mapping
  await renderer.compileAsync(scene, camera);
  renderer.setRenderTarget(saved);

  const textures = new Set<THREE.Texture>();
  scene.traverse((o) => {
    const mat = (o as THREE.Mesh).material as THREE.Material | THREE.Material[] | undefined;
    if (!mat) return;
    for (const m of Array.isArray(mat) ? mat : [mat]) {
      for (const v of Object.values(m)) if (v instanceof THREE.Texture) textures.add(v);
    }
  });
  for (const t of textures) {
    renderer.initTexture(t); // decode and GPU upload now, not on first sight
    await new Promise<void>((r) => setTimeout(r, 0)); // one texture per task, so a frame due in between still runs
  }

  const culled: THREE.Object3D[] = [];
  scene.traverse((o) => { if ((o as THREE.Mesh).isMesh && o.frustumCulled) { o.frustumCulled = false; culled.push(o); } });
  for (const view of views) { view(); renderer.shadowMap.needsUpdate = true; composer.render(0); } // behind the loading cover
  for (const o of culled) o.frustumCulled = true;
  return renderer.info.programs?.length ?? 0; // compare after the whole route: it must not grow
}
```

Type-checked against the installed typings, not run in a browser by the author.

**Prove it.** Record `renderer.info.programs.length` after boot and again after walking or playing the whole route; they must match. Assert in the route test that no frame exceeds a stated limit (the hall: 50 ms, never loosened). Cap how often anything reallocates the chain: a pixel-ratio change resizes every render target (my inference from `composer.setSize`), so the reference controllers change it at most once per 2 s (film, in 0.25 steps) or once per 10 s when stepping up (hall). N8AO recompiles its shaders when its sample counts change, so set them once at start (README).

## 5. Costly features

| Feature | Why it costs | Cheaper option, and when to cut |
|---|---|---|
| Transmission (`MeshPhysicalMaterial.transmission`) | before drawing transmissive objects, three re-renders every opaque object into a transmission target (an extra full pass), plus a back-face draw for double-sided transmissive objects | `renderer.transmissionResolutionScale` (default 1) lowers the target's size and was the first rung of the film's cut list. The hall forbids transmission outright; its glass is an ordinary transparent material with `depthWrite: false`, an explicit `renderOrder`, and `FrontSide` where that looks right |
| Large `DoubleSide` transparent surfaces | drawn twice (back faces, then front), and two programs compile | `FrontSide`, or `forceSinglePass = true` where the result looks the same |
| Shadow map re-rendered every frame | every caster is drawn again from the light each frame | static map (pipeline.md §6); exclude movers from it; for a moving hero, one small fitted map (the film re-fits a 2048² map around the marble each frame) |
| Several shadow-casting lights | one depth pass each, plus a sampler and program variants; a point light renders 6 faces; VSM adds blur passes and two RG half-float targets | one key; the rest `castShadow = false` |
| Full-resolution AO | at pixel ratio 1.5 the reference measured 42 fps full-res against 52 with `halfRes` (n8ao README: about 1 ms for the depth-aware upsample) | `halfRes: true`, fewer samples, AO off on the lowest tier |
| Pixel ratio above need | cost scales with pixel count: a ratio of 1.5 draws 56% of the pixels of 2.0, a ratio of 1.0 draws 25% | cap it (§9), step it adaptively within a floor |
| Many dynamic lights | forward shading loops over every light for every lit fragment: cost grows with lights times pixels | emissive geometry, cove slots, baked light, or evaluate only the nearest few analytically in the material (the cavern's "void light": nearest pair, constant loop bounds) |
| Planar reflection (`Reflector`) | renders the scene a second time | the hall's quality ladder drops it at its lower rungs |
| Bloom mip levels, depth-of-field samples and resolution | extra full and partial passes | fewer `levels`; `DepthOfFieldEffect` defaults to `resolutionScale` 0.5; both are on the film's cut list |
| Volumetrics | a march per pixel | march at half resolution and composite with depth, as the hall does |
| Soft particles and large alpha sprites | overdraw: cost is screen area covered, not particle count | fewer, smaller, or additive points; tens of thousands of small points can still be one draw call |
| Runtime environment capture or `PMREMGenerator` calls | a series of full draws | at boot or at coarse steps, never per frame |
| Synchronous readbacks (`readRenderTargetPixels`, `LightProbeGenerator`) | stall the pipeline | boot-time or debug-time only |

## 6. Per-frame JavaScript and memory

- **Zero allocation in update loops.** No `new Vector3`, `new Matrix4`, `new Color`, arrays, closures, `map`, `filter` or spread in code that runs every frame. Keep module-level scratch objects and typed arrays and write into them. Allocation shows up as periodic spikes in the tail (p95 and max) rather than in the mean. Libraries allocate too: the film's physics query calls allocate per call and were logged as a known weakness.
- **Partial uploads.** For a dynamic `BufferAttribute`, `setUsage(THREE.DynamicDrawUsage)`, write only what changed, then `attribute.addUpdateRange(start, count)` and `needsUpdate = true`. `start` and `count` are in array elements (components), not vertices; three merges the ranges, uploads with `bufferSubData`, and clears them.
- **Correct bounding spheres instead of `frustumCulled = false`.** An animated or procedurally displaced mesh that pops out of view has a stale bounding sphere. Set `geometry.boundingSphere` to the volume it can actually occupy. Turning culling off makes the mesh draw when it is behind you.
- **Clamp the simulation step, not the measurement.** The reference loop advances the simulation in steps of at most 0.05 s but feeds the quality controller the raw, unclamped frame time, and ignores frames over 250 ms in its averages (tab switches and compile hitches are not load).
- **Dispose what you replace**: geometries, materials, textures and render targets. `info.memory.geometries` and `info.memory.textures` returning to baseline after a scene change is the check; the film requires heap and texture counts flat after the second loop.
- **Separate real time from simulation time.** Interactive visuals on real time, simulated things on simulation time. A gate animation driven by simulation time froze when the timescale was set low.

## 7. LOD and culling

- **three culls per object by bounding sphere and has no occlusion culling.** A large room behind a wall is still drawn if its sphere is in the frustum. Cull by hand: toggle `visible` on whole zones or rooms, and toggle **renderables, never lights** (§4). The cavern's controller does exactly that and checks that no toggled group contains a light.
- **`THREE.LOD`** with `addLevel(object, distance, hysteresis)`; the renderer updates it automatically when `autoUpdate` is true. Hysteresis stops levels flickering at the threshold distance.
- **Far stand-ins.** The reference swaps low-detail impostors for whole zones seen from far away (the cavern as seen from the hall), and limits trains to 10 calls and 60 k triangles up close, with LOD beyond 120 m and at most four present.
- **Triangles matter less than calls and overdraw** on a modern GPU, but they are not free: the cavern's budget was 2.0 M triangles in view. Spend them where the eye goes (construction.md).

## 8. Texture and render-target memory

- **Estimate** a texture as `width × height × 4 bytes × 4/3` (the mip chain adds a third): 1k is 5.3 MiB, 2k is 21.3 MiB, 4k is 85.3 MiB. File size is irrelevant: JPEG and PNG decode to RGBA8 on the GPU. The reference's debug readout sums this over loaded textures against a budget.
- **Compressed GPU textures** (KTX2 via `KTX2Loader`, which exists in the addons) skip the decode and typically hold about a quarter of the memory of RGBA8 for 8-bit-per-texel formats (general knowledge, not measured here). Worth it for web delivery.
- **Spend resolution on the hero.** Hero surfaces get 2k or 4k, everything else 1k (non-hero texture size is on the film's cut list). Pack data maps into channels (AO, roughness, metalness as one map) to save samplers and memory. Anisotropy at `min(8, renderer.capabilities.getMaxAnisotropy())` for floors seen at grazing angles (the hall's choice).
- **Render targets are texture memory too.** One RGBA16F buffer at 2880 × 1620 is about 36 MB, and the composer holds an input and an output buffer plus AO, bloom's mip chain and depth. Shadow maps cost `texels²`-scale memory each (a 4096² map is 16.8 M texels), and a second shadow-casting light pays the same again.

## 9. Web and mobile

- **Cap the pixel ratio.** Cost grows with its square. Both reference projects cap at 1.5 (the hall ranges 0.85 to 1.5, the film 1.0 to 1.5), and the film drops the cap to 1.25 on a coarse pointer (`matchMedia('(pointer: coarse)')`), the quick test for phones and tablets.
- **Choose the cheaper chain on small devices:** drop AO, volumetrics and depth of field first; keep tone mapping; shrink or drop the shadow map; no transmission; fewer bloom levels. Half-float render targets need extension support on some devices: check capabilities and have an 8-bit fallback chain (unverified here).
- **Renderer options.** `powerPreference: 'high-performance'` is a valid `WebGLRenderer` option (it asks for the faster GPU on dual-GPU laptops). Keep `alpha: false` (three's default) unless the page needs a transparent canvas; React Three Fiber's default renderer sets `alpha: true`, so override it through `gl`.
- **Load size.** Compress textures, lazy-load heavy modules (the reference imports its loaders dynamically so they stay out of the main bundle), and show real progress while compiling and warming.
- **Stop rendering what nobody sees.** Pause the loop when the canvas is offscreen (`IntersectionObserver`) or the tab is hidden (`document.hidden`); in React Three Fiber, `frameloop="demand"` exists for mostly static scenes (verified in fiber 9.8.1). Respect `prefers-reduced-motion` for camera and scene motion.
- **Test in Safari** as well as Chromium. The film's handoff lists Safari frame rate as never verified.

## 10. What to cut, in order

First measure what is expensive (A/B flags, §2). The costly item is often not the suspected one.

1. **Free wins, no visible change:** merge and instance, static shadow map, compile and warm at boot, remove per-frame allocation, fix bounding spheres, `matrixAutoUpdate = false` on statics, `FrontSide` or `forceSinglePass` on transparents, dispose leaks, cull hidden zones.
2. **Cuts that are hard to see:** AO to half resolution, transmission resolution scale, volumetric march resolution, bloom levels, depth-of-field resolution and samples, particle counts away from the hero, shadow map size where cm per texel still meets its target, texture sizes on non-hero surfaces, LOD distances. The film's ordered list is: transmission buffer resolution, particle counts, shadow map resolution, bloom and depth-of-field samples, non-hero texture sizes.
3. **Adaptive pixel ratio** within the budget's floor and cap, with the final ratio reported. Never let it fall below the floor to "pass".
4. **Cuts that change how a frame looks:** removing AO, depth of field, volumetrics or reflections, reducing the shadow-casting set, simplifying materials on hero objects, lowering the fixed pixel ratio below the floor.

**The rule.** Protect the hero frames: the signature views from the Look Brief keep their cost, and savings come from everywhere else (lower tiers away from them, or per-shot effect settings). Before any change in step 4, and before any step-2 cut that is visible on a hero frame, tell the user: show before and after screenshots of the affected preset, the milliseconds saved, and let them decide. The film's handoff says the same: do not cut anything that changes the look of the three priority frames without telling the project owner. A budget met by quietly degrading the hero is not met.

## 11. Symptom, cause, fix

| You see | Usual cause | Fix |
|---|---|---|
| Freeze when something first appears or a zone is first entered | program compile or pipeline-state build on first draw; texture upload | warm-up (§4); `initTexture`; build pools at boot |
| Hitch whenever a light or flag toggles | light count or shadow-caster count changed, so every lit program recompiles | fade intensity; toggle meshes, not lights; one rig throughout |
| Everything compiles again on the first real frame | compiled against the canvas, not the composer's input target | `setRenderTarget(composer.inputBuffer)` around `compileAsync` |
| Still a hitch after `compileAsync` on macOS | pipeline states built lazily | render each view once at boot, culling off |
| Low fps that does not improve with lower pixel ratio | CPU bound: too many calls or JS per frame | merge, instance, cull, remove allocation |
| Low fps that improves with lower pixel ratio | fill bound: post chain, overdraw, transmission | half-res AO, fewer passes, resolution scales |
| fps looks fine, the picture is soft | the adaptive controller lowered the pixel ratio | report ratio with fps; fail below the floor |
| Periodic spikes every few seconds | garbage collection from per-frame allocation | scratch objects, typed arrays |
| Frame time creeps up over minutes | leaks, or thermal throttling | `info.memory` baseline; dispose; soak test |
| Stutter on resize or on a pixel-ratio step | render targets reallocated | rate-limit and quantise the steps |
| Shadow-heavy frames are slow | shadow map re-rendered each frame | static map, `needsUpdate` on change |
| Merged geometry black | `vertexColors` material, geometry without a `color` attribute | assert at build; add the attribute |
| Merged mesh draws even when nothing is visible | its bounding sphere always intersects the frustum | merge per zone; cull zones |
| Animated mesh or instances vanish while on screen | stale bounding sphere | set `boundingSphere` or call `computeBoundingSphere()` |
| A big transparent surface is twice as slow as expected | `DoubleSide` and `transparent`: two draws | `FrontSide` or `forceSinglePass` |
| Glass makes the whole scene slow | transmission pass | lower `transmissionResolutionScale`, or fake the glass |
| AO costs a lot when glass is present | `transparencyAware` auto-enabled | set it `false` explicitly |
| Out-of-memory, or a slow first load | large uncompressed textures, many full-size targets | budget MiB, KTX2, 1k for non-hero |
| Phone is hot and slow | pixel ratio, post chain, shadows | coarse-pointer tier, cheaper chain (§9) |
