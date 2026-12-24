# Leeds Briggate v2: shared brief

Goal: a walkable browser scene (three.js r180, WebGL2) of Briggate and Thornton's Arcade, Leeds, that reads as a **AAA game / Unreal cinematic**, not a clean CG model. The user's words: "more realistic like the video ... almost like a AAA video game".

**Look at these images before designing anything**
- `docs/ref/sheet.jpg`, `docs/ref/f0.15.jpg`, `f0.4.jpg`, `f0.65.jpg`: the user's reference (a foggy, Unreal-style horror game). Copy its *qualities*: volumetric haze, low-key contrast, real shadow and bounce light, layered grime and wear, scanned props, clutter, muted colour with one warm accent, filmic lens. Do not copy its subject or horror theme.
- `docs/ref/leeds-*.jpg`: the real street and arcade. Geometry must stay recognisably Leeds.
- `docs/ref/v1-*.jpg`: what we have. The user called it "okay". Its tells: flat even light with no cast shadows, saturated uniform orange brick, clean surfaces, toy-like shop contents, empty street, no atmosphere, thick simple trim.

**Art direction:** wet winter dusk just after rain, light drizzle, mist down the street, heavy slate-blue cloud. Deep shadow with pools of warm light from shop windows, lamps and Christmas lights. Muted, soot-stained brick and stone. Puddles, wet setts, litter, leaves. People with coats and umbrellas. Real, slightly tired city centre; not derelict.

## Architecture
Units are metres. World = (x east, y up, z = -north). The street rises north: `groundY(n)`. `src/kit.js` merges procedural geometry into one mesh per material; `src/main.js` integrates. Read `src/main.js` first.

| Module | Owner | Contract |
|---|---|---|
| `kit.js` `street.js` `parts.js` `arcade.js` `props.js` `tex.js` `materials.js` `surround.js` | architecture | geometry, shop contents, materials |
| `atmos.js` `wet.js` | atmosphere | `makeSky`, `makePost` -> `{composer,setSize,render(t,dt)}`, `makeGround` -> `{mesh,material,render()}` |
| `life.js`, `assets/life/`, `tools/life/` | life | `addLife(ctx)` -> `{meshes,update(t,dt)}` |
| `lightmap.js`, `bake/`, `assets/bake/` | lighting | `applyBake(ctx)` -> `{baked,sh(p)}`; `U.uBaked` = 1 when baked |
| `main.js` `page.html` `build.mjs` `tools/*.mjs` | lead | ask in your report if you need a change; a minimal hook you truly need is fine, keep it tiny and list it |

Edit only files you own. New files are fine inside your area.

## Rules
- **Shared checkout.** Four agents edit this same folder at once. Touch only files you own. Always set `OWN` to your path prefixes when building or shooting, e.g. `OWN=src/atmos.js,src/wet.js node tools/shot.mjs shots/atmos south,thornton,arcade`: your files come from disk, everyone else's from the last commit, so nobody's half-finished edit breaks you. Use your own `shots/<area>` folder. Leave dev servers closed.
- Commit often, only your own paths and only when they build: `git add <your paths> && git commit -m "..." -- <your paths>` (end messages with the attribution your own instructions give). If git reports a lock, wait a few seconds and retry. Never use `git add -A`, stash, reset, checkout, clean, rebase or branch switching, and do not push or publish anything. `node_modules` is already installed: do not reinstall or add packages without need (a new dev dependency is OK, say so).
- **Look at your images critically against the references** (views are listed in `tools/shot.mjs`; `t20` = second 20 of the tour). Iterate until you would believe it is a current-generation game. Screenshots are the test: a change that does not show in them is not done.
- Every standard material must go through `patch()` in `materials.js`: it calls `bakeHook(shader, material)` from `lightmap.js`, which is how baked light gets in. Keep the `/*FAKE*/.../*ENDFAKE*/` markers around the stand-in lighting.
- Everything time-based must be a deterministic function of `t` (offline video capture steps time).
- Performance: 60+ fps at 1600x900 on an RTX 5070 laptop in total for all modules, so budget about 3 ms for yours. `low` mode (phones) must still run; drop features there.
- Download budget: all of `assets/` must stay under **60 MB** in total, no file over 28 MB. Your share: architecture 14 MB, atmosphere 4 MB, life 22 MB, lighting 18 MB. Use WebP/JPEG, quantised + meshopt GLB. No runtime fetches from other hosts, no eval, no wasm fetched from a CDN (inline decoders are fine).
- Assets: only CC0/MIT/OFL or similar. Record each source and licence in `docs/CREDITS-<area>.md`. Send only a generic User-Agent; never send the user's name, email or project name to any service. Respect rate limits (HTTP 429: wait).
- Shared machine: one 8 GB GPU, 15 GB RAM. Run at most one Chrome capture or Blender job at a time, keep single commands to about a minute, close processes you start. Portable Blender 4.5 LTS (OptiX): `blender`, run with `-b ... </dev/null`. ffmpeg: `node_modules/ffmpeg-static/ffmpeg.exe`.
- No car: the user wants to be asked before any Porsche is added.
- Do the work yourself; start no subagents.
- Finish with a short report: what changed, what you verified (with numbers), hooks added outside your files, known weaknesses, asset MB.
