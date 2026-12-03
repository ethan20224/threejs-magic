# harness-demo

A small, neutral three.js page (three 0.187.0 from jsDelivr, no build step) that implements the hooks `scripts/shoot.mjs` needs. Copy the contract into your project; do not copy the scene.

## The contract

| Hook | What the page does | Why the harness needs it |
|---|---|---|
| `?cam=<name>` | Applies a named camera preset. An unknown name logs `console.error` instead of silently showing a default view. | Every signature view is one URL, so every round shoots the same frames. |
| `window.__shot = { ready, stats }` | `ready` becomes `true` after shaders are compiled and a few real frames are drawn. `stats()` returns `{ fps, frameMs, calls, triangles, pixelRatio }` from `renderer.info`. | The harness waits for `ready` instead of guessing a delay, and records `stats()` next to each shot. |
| `?freeze=1` or `?t=12` | Freezes animation time (at 0, or at 12 s). | Same URL, same pixels, so before/after comparisons across rounds stay honest. (Crops, gray, squint and stats are always sliced from the one screenshot of the round.) |
| `?debug=1` | Shows fps, frame ms, draw calls, triangles and pixel ratio on screen. | A quick look while developing. Leave it off for review shots: the overlay is part of the image. |
| `?err=1` / `?err=2` | Demo only: throws an uncaught error / logs `console.error`. | Lets you see how the harness reports page errors. Delete in your project. |

`renderer.info.autoReset = false` plus a manual `renderer.info.reset()` at the top of each frame keeps the counts correct when you render more than one pass (shadows, post-processing, reflections). Snapshot the numbers right after the last pass, as the demo does.

`stats().fps` is a rolling average of requestAnimationFrame deltas. Treat it as a smoke signal, never as a benchmark; headless fps says little about a real device (`resources/performance.md`).

## Adapting it

**Vanilla three.js.** Move four things into your app, in this order:

1. A `PRESETS` map of `{ pos, target, fov }` and the `?cam=` lookup. Apply it after your controls are created, and set the controls' target too if you use OrbitControls.
2. One `getTime()` that every animation reads, returning the `?t=` value when frozen and the clock otherwise. Do not call `Date.now()` or `clock.getElapsedTime()` directly in scene code.
3. `window.__shot`, with `ready` set only after assets are loaded, `await renderer.compileAsync(scene, camera)` has finished, and at least three frames have been drawn.
4. The `renderer.info` reset and snapshot around your final `render()` or composer call.

**React Three Fiber.** The same four things, as one component inside `<Canvas>` and inside your `<Suspense>` boundary so it mounts after assets resolve. This sketch is not run in this repo, so check the export names against the installed `@react-three/fiber`:

```jsx
import { useEffect } from 'react';
import { useThree, addEffect, addAfterEffect } from '@react-three/fiber';

export function ShotHooks() {
  const { gl, scene, camera } = useThree();
  useEffect(() => {
    gl.info.autoReset = false;
    let snap = { calls: 0, triangles: 0 }, frames = 0, last = 0, dt = 16.7;
    window.__shot = { ready: false, stats: () => ({ fps: 1000 / dt, frameMs: dt, ...snap, pixelRatio: gl.getPixelRatio() }) };
    const offBefore = addEffect((t) => { if (last) dt = dt * 0.95 + (t - last) * 0.05; last = t; gl.info.reset(); });
    const offAfter = addAfterEffect(() => {
      snap = { calls: gl.info.render.calls, triangles: gl.info.render.triangles };
      if (++frames === 3) window.__shot.ready = true;
    });
    gl.compileAsync(scene, camera);
    return () => { offBefore(); offAfter(); delete window.__shot; };
  }, [gl, scene, camera]);
  return null;
}
```

Keep `<Canvas frameloop="always">` for shot URLs (with `frameloop="demand"` the frame counter never advances unless something invalidates). Read `?cam=` in a small component that moves the camera in `useLayoutEffect`, and drive animation from your own `getTime()` rather than `state.clock`.

## Run the harness against it

From a project folder that has playwright (`npm i -D playwright && npx playwright install chromium`):

```bash
python3 -m http.server 8765 --directory path/to/threejs-magic/examples/harness-demo &

node path/to/threejs-magic/scripts/shoot.mjs --url http://127.0.0.1:8765/ \
  --presets hero,wide,detail,top --extra freeze=1 \
  --stats --gray --squint --sheet --out shots/demo

# 100% crop at dpr 2: the crop PNG is 480x480 for a 240x240 CSS-pixel region
node path/to/threejs-magic/scripts/shoot.mjs --url http://127.0.0.1:8765/ --presets hero \
  --dpr 2 --crop sphere:600,250,240,240 --out shots/demo-crop

kill %1
```

The first lines of output show the WebGL renderer string. If it names SwiftShader, llvmpipe or "software", you are not on a real GPU: fix that before judging any frame. See `node scripts/shoot.mjs --help` for every option.
