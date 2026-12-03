# threejs-magic

An agent skill that makes an AI model build three.js scenes like a senior real-time artist and graphics engineer: walkable worlds, cinematic showpieces, games and website 3D.

It was written for **Gemini 4 Neon** (Google Antigravity), from a real project where that model built most of a 3D metro station, scored its own frames 9.5/10, and the client called them "bathroom tiles, lifeless, cheap". The skill fixes the cause: it teaches the model to **see its own render honestly**, then gives it the craft to close the gap. It works with any model that supports Agent Skills (`SKILL.md`), including Claude.

There is no house style. Every project chooses its own look. The skill sets a quality bar that holds for any look, and the method that reaches it.

## What's inside

| Path | What it is |
|---|---|
| `SKILL.md` | The core: the one idea, the quality bar, the 8-phase method, the seeing protocol, a symptom→fix map |
| `resources/seeing.md` | How to judge your own frame honestly: protocol, rubric, tells catalogue, fresh-eyes reviewer |
| `resources/case-study.md` | The project behind the skill, failure by failure |
| `examples/calibration/` | 11 real frames with honest scores, including three the builder scored 9.5 |
| `resources/pipeline.md` | Renderer, colour, tone mapping, environment, shadows, post-processing |
| `resources/light.md`, `materials.md` | Light design, and how material values look at real viewing distances |
| `resources/construction.md`, `composition.md`, `life.md` | Building like a manufacturer, framing shots, motion with causes |
| `resources/performance.md`, `shaders.md` | Budgets and measurement; custom shaders done safely |
| `resources/domains.md`, `assets.md` | Priorities per domain; imported models and baked light |
| `resources/photoreal.md` | When the brief says "make it real": the eight levers of a photoreal frame, wet surfaces, wear, camera emulation, a worked plan |
| `scripts/shoot.mjs` | The model's "eyes": real-GPU screenshots, crops, grayscale and squint views, image stats, contact sheets |
| `examples/harness-demo/` | A tiny scene showing the hooks the screenshot script expects |
| `evals/` | Prompts and a scene for testing the skill with and without it |

## Install

**Antigravity (app and CLI), for all projects:**

```bash
git clone https://github.com/ethan20224/threejs-magic.git ~/.gemini/config/skills/threejs-magic
```

Older Antigravity builds read `~/.gemini/antigravity/skills/` instead. Check under *Customizations* in the agent side panel that `threejs-magic` is listed.

**Antigravity, one project only:** clone into `<project>/.agents/skills/threejs-magic`.

**Claude Code:** clone into `~/.claude/skills/threejs-magic`.

**Update later:** `git -C ~/.gemini/config/skills/threejs-magic pull`

## Use

Just ask for the work. The skill's description makes the model pick it up for any three.js or 3D task. To be explicit:

> Use the threejs-magic skill to take this scene to the next level.

> Use the threejs-magic skill. Build a first-person walk through a rainy 1930s station waiting room at dusk.

For best results, give the model **High or Extra High thinking**.

The screenshot script needs Playwright in the project (the model will set this up, but this is the command):

```bash
npm i -D playwright && npx playwright install chromium
```

## What to expect

- **Reliably:** the level of the reference project's best views. Real light, materials that read true, built objects, composed shots, smooth on a laptop. The model reviews its own screenshots honestly and iterates instead of declaring victory on round one.
- **Photoreal when asked** (`resources/photoreal.md`): closed or static scenes (an interior, a station platform, a product) can get very close to recorded footage in a still, by baking light in Blender, layering wear, getting wet reflections right and adding a believable camera.
- **Closer to a AAA game screenshot** when you also give it real 3D models (see `resources/assets.md`). Mood, light, atmosphere and composition transfer to the browser. Scanned-asset detail, real-time global illumination over large dynamic worlds, and motion-captured characters are an engine-and-asset problem, not a skill problem.

## Testing it

See `evals/README.md`: four prompts across the four domains plus an "upgrade this scene" test, run with and without the skill, with screenshots compared side by side.
