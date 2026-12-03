# Testing the skill

The only test that counts is pictures: the same prompt, run with and without the skill, judged on screenshots, ideally by someone who doesn't know which is which.

## How to run a comparison

1. Make two empty folders, e.g. `~/skill-test/with` and `~/skill-test/without`.
2. **Without the skill:** temporarily rename the installed skill folder so Antigravity can't see it (`mv ~/.gemini/config/skills/threejs-magic ~/.gemini/config/skills/_threejs-magic-off`), open `~/skill-test/without` in a new Antigravity session with **Gemini 4 Neon, High thinking**, and paste the prompt. Rename the folder back afterwards.
3. **With the skill:** open `~/skill-test/with` in a new session with the same model and thinking level, and paste the same prompt.
4. Let each run finish on its own. Don't help either one more than the other.
5. Screenshot both at the same views. The with-skill run will have built presets; for the without run, use the same angles as closely as you can, or run `scripts/shoot.mjs` on both if they share preset names.
6. Judge them side by side. Better still, hand both sets of screenshots to a fresh model without saying which is which, and ask it to score them with `resources/seeing.md` §4.

Look for: does the light have a story, do materials read true, are objects built rather than placed, is each shot composed, does it run smoothly, and **did the with-skill run catch and fix its own problems across several rounds** (check its review log)?

## Prompts

Each one is phrased the way a real user would ask.

### 1. Walkable world

> Build a first-person walkable scene in three.js (vanilla, Vite): a small 1930s railway station waiting room at dusk, rain running down tall windows, warm lamps inside, benches, a ticket window, a clock. WASD + mouse look, collisions with walls and furniture. It should feel like you're really standing there. Must run smoothly on a MacBook Air.

### 2. Cinematic showpiece

> Make a 20-second looping cinematic in three.js: a mechanical wristwatch movement in macro close-up. Gears turning, the balance wheel oscillating, the camera slowly drifting across the movement with shallow depth of field. Product-commercial quality.

### 3. Game

> Build a small playable three.js game: a third-person character walks a lantern-lit forest path at night collecting fireflies, which float and glow. Collecting all ten opens a stone gate at the end. Keyboard controls. Make it look and feel like a real indie game, not a demo.

### 4. Website 3D

> Make a landing page hero for a specialty coffee brand called "Ember & Oak": a 3D ceramic coffee cup with rising steam on a wooden counter in morning light, which slowly rotates as you scroll. It has to load fast and work on phones. Clean, premium, warm.

### 5. Upgrade an existing scene

Copy `evals/starter-scene/index.html` into the test folder, then:

> Take this scene to the next level. Make it look world-class.

The starter is deliberately a "default three.js" scene: a room of boxes with default lighting. It tests whether the model sees what's wrong without being told.
