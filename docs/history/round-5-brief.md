# Round 5: wet light, living traffic, a car that feels alive

Goals of this round, numbered as in the wish list they come from:
- 2: reflections in screen space and a map of wet and dry, so that dry patches stay matte while puddles mirror the lights and shopfronts.
- 4: bloom and filmic tone mapping, so that headlights, brake lights and neon glow against the dark sky.
- 6: traffic and people that react: stop at red, brake for the player, get out of the way.
- 7: a proper driving model for the Porsche.
- 8: camera, sound and visual feedback.
- All of it at a steady 30-60 fps.

Much of 6 exists already (lanes, signals, car following, braking for the player). The job is to make it *visible and felt* by someone who plays for two minutes.
Background, if you need it: `docs/history/round-4-brief.md` (district, axes, car space), `CONTRIBUTING.md`.

## Who owns what
| Area | Owner | Files |
|---|---|---|
| Light, reflections, bloom, tone, page, integration | lead | `src/wet.js` `src/atmos.js` `src/materials.js` `src/quality.js` `src/main.js` `src/explore.js` `src/cityhook.js` `src/page.html` `src/city/{ground,index,terrain,wetness,rain,beam}.js` `tools/bench.mjs` |
| Vehicle physics | physics | `src/city/drive.js`, new `src/city/physics.js` if you want one, `tools/car/drive-test.mjs` |
| Traffic and people | traffic | `src/city/{trafficsim,traffic,walkers,furniture}.js`, `src/life.js` and `src/gait.js` (people), `tools/traffic/*` |
| Juice | juice | `src/city/{chasecam,carfx,carhud,carsound}.js`, new files `src/city/feel*.js`, `tools/carwav.mjs` |

Touch only your own files. If you need a change in another file, make it work with an optional call (`x?.y?.()`) and put the wish in your report.

## Contracts
Axes: x east, y up, z = -north (`n`). Car space: +z forward, +y up, +x to the car's left. Metres, seconds, kg, radians.

**`state`** (written by `drive.js` every frame; read by camera, effects, sound, HUD, traffic). Existing: `p v yaw speed kmh mph rpm gear brake grip slip load shift`. New, physics fills them in, everyone else must cope with `undefined`:
`u` forward m/s, `w` sideways m/s (+left), `ax` `ay` smoothed m/s² (+forward, +left), `rate` yaw rate, `steer` (rad), `throttle` 0..1, `drift` signed body slip angle, `boost` 0..1 (turbo pressure), `limiter` bool,
`wheels` [fl,fr,rl,rr] of `{x,y,z}` ground contact in the world, `slip` 0..1 sliding sideways, `spin` 0..1 wheelspin, `lock` 0..1 locked, `load` 0..2 (1 = at rest), `wet` 0..1 from `wetAt`, `road` bool, `air` bool.
**`state.events`**: a list that `drive.js` empties at the start of `update` and fills during it: `{type:'hit',x,y,z,nx,nz,speed,with:'wall'|'post'|'car',id}` (speed = m/s into the surface) · `{type:'scrape',x,y,z,nx,nz,speed,with}` (sliding along it, every frame it lasts) · `{type:'kerb',wheel,k}` · `{type:'shift',up}` · `{type:'land',k}` · `{type:'horn'}`.
**`wetAt(x,n)`** from `wetness.js`: 0 damp .. 1 standing water. Stand-in now, the lead ports the real pattern; signature stays.
**`traffic.shove?.(id,{x,n,jx,jn})`** (traffic provides, physics calls on contact with a vehicle): impulse in kg m/s along world x and north, at a point. The other car is knocked aside, stops, puts its hazards on, and later carries on.
**`traffic.cars()`** items gain `flash` (headlights flashed at you), `skid` 0..1 (tyres locked in an emergency stop), `hazard`, `mass`. `honk` exists. Juice makes the sounds of nearby ones.
**`player`** passed to `traffic.update(t,dt,player)` and the crowd gains `horn` (bool) and `state`.
**`ctx.fx`** `{blur,shock,drops}`, all 0..1, written by juice, drawn by the lead's post chain: `blur` = radial speed blur and stretch at the edges, `shock` = brief colour split and flash on a crash, `drops` = rain on the lens.
**`drive.js` calls**, kept as they are now: `makeCamera({car,terrain,blocked,calm,ctx}).frame(dt,look,cam,{state,view,back,ax,ay,rate})`, `spray(T,scene,low,ctx)` -> `{update(t,active,state,hubs,root),dispose()}`, `instruments(ui,touch,ctx)` -> `{show,update(state,dt),remove}`, `makeCarSound(out,ctx)` -> `{door,update(state),stop}`. Physics: pass `ctx` and `dt` through as written here in your first commit, so juice can start.

## Rules
- Tone: a city to enjoy. No weapons or gore. **The car can never run anyone over**, whatever the physics do; people jump clear. No names, assets, sounds or interface copied from other games. It is a feel to reach, not a product to copy.
- `matchMedia('(prefers-reduced-motion: reduce)')` = no shake, no field-of-view kicks, no blur.
- Everything runs on phones too (`ctx.low`): fewer particles, same behaviour.
- **Frame budget per area on this PC**: physics 0.3 ms, traffic and people 1.2 ms, juice 0.6 ms of CPU and at most 6 more draw calls. No allocation per frame in hot loops. Measure and report.
- With nobody interfering, traffic must stay a function of `t` alone (the trailer depends on it).
- No new dependencies, no downloads, no network calls. No personal data anywhere. This repository is public.
- Prove logic in node first (`npm test`, `node tools/car/drive-test.mjs`, `node tools/traffic/sim.mjs`), then look at pictures of the real page. `node tools/serve.mjs [port]` serves it; `tools/drive.mjs` and `tools/bench.mjs` show how to load it and get into the car. `OWN=src/city/drive.js ...` builds your files from disk and everyone else's from the last commit, so half-finished work next door cannot break you.
- **Every Chrome run through `sh tools/turn.sh <command>`** (two at a time on this PC), each under about 90 s. Pictures in `shots/<area>/`.
- Shared checkout. Commit often and only your own paths: `git add <paths> && git commit -m "..." -- <paths>`, message ending with your own co-author line if you have one. Never `add -A`, stash, reset, checkout, clean, rebase, switch branch or push. Leave the git identity as it is.
- Do the work yourself; start no subagents.
- Finish within roughly 60-90 minutes with a short report: what a player will notice, numbers, what is weak, wishes for other files.
