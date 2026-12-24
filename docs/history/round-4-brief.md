# Leeds v4: The Headrow, a drivable Porsche 911 Carrera GTS, and traffic

Read `docs/BRIEF.md` first: its rules still hold (shared checkout, own files only, small commits of your own paths only, no push,
credits, privacy, no subagents, look hard at your screenshots). Differences and additions are below. "No car" in that brief is lifted:
the owner has asked for the car, **911 Carrera GTS, Slate Grey Neo**.

**Where this is going.** The owner wants the whole project to grow towards an open-world city game in the spirit of GTA 6, set in
Leeds city centre: walk, get into the Porsche, drive among traffic. Our own work only: no assets, names, music, logos or interface
copied from GTA. This round delivers one district done well, built so that more districts can be added the same way.
Tone: a city to enjoy. No weapons, no gore; people step out of the way and the car can never run anyone over.

**Bar.** Look at `shots/c/` `shots/arcs/` and `docs/ref/user-briggate-night*.jpg`: wet winter night, sodium and LED street light, Christmas
lights, real grime. The new street must look as good as Briggate next to it. It is night: headlights, brake lights, shop light and
wet tarmac carry the picture.

## The district
`src/city/terrain.js` is the single source of truth: roads, kerb line, ground height, traffic lanes. Read all of it. `shots/plan.png` is the plan
(1 m = 4 px; made by `node tools/plan.mjs shots/plan.svg && node tools/svg.mjs shots/plan.svg shots/plan.png`).
World = (x east, y up, z = -north). Everything stands on `groundAt(x,n).y`. Roads: The Headrow (east-west, 11 m, falls 10 m from west
to east), New Briggate, Harrison Street, Vicar Lane: a loop round one block. Briggate meets The Headrow at x -37, n 118.
`docs/data/headrow.json` has surveyed footprints `P`, ground `g` and roof heights `top` (30/70/95th percentile), shop names with positions, and
roads. Its heights are 1.9 m lower than world y: **world y = value + 1.9**. `docs/data/headrow.txt` is the same, readable.

The district is a separate download that loads only when someone heads there. **Never import Briggate's `street.js`, `props.js` etc. from
`src/city/`** (shared helpers `kit.js`, `parts.js`, `tex.js`, `materials.js`, `lightmap.js`, `quality.js` are fine), and never make `src/main.js` import
a city module statically.

## Modules
| Files | Owner | Contract |
|---|---|---|
| `city/terrain.js` `city/ground.js` `city/index.js` `city/dev.js`, light baking, `main.js`, `explore.js`, `build.mjs`, `tools/city.mjs` | lead | terrain, tarmac, paint, wet reflections, loading, integration |
| `city/north.js` | north | `export function buildNorth(K,S,E,LP)` static geometry |
| `city/south.js` | south | `export function buildSouth(K,S,E,LP)` static geometry |
| `city/furniture.js` `city/traffic.js` | traffic | `buildFurniture(K,S,E,LP)`; `makeTraffic(ctx)` moving vehicles, signals |
| `city/porsche.js` `assets/city/porsche*` `tools/car/` | car model | `loadPorsche(ctx)` |
| `city/drive.js` `city/carsound.js` | driving | `makeDrive(ctx)` physics, cameras, input, dashboard, sound |

### Builders (`north`, `south`, `furniture`)
Same signature and helpers as `src/street.js` and `src/parts.js` (read both; reuse `win`, `shop`, `body`, `fittings`, mouldings, `sign`, `mannequin`...). `K` is a `Kit`
(one mesh per material name; materials are the street set in `materials.js`), `S` a `Signs` atlas for this district, `E` the list of light spilling out
of shop windows, `LP` lamps: push `{p:Vector3,c:[r,g,b],I}` for street lamps, and fill `LP.solid` with `{x,z,r}` posts and `{poly:[[x,n],...]}` for walls.
`K.lights.push({p,c,I,d})` = spotlight. Deterministic: only `rnd()` from `kit.js`, no `Math.random` or dates. Light is baked by path tracing at the end from
emissive geometry (`basic`, `sign` above brightness 1) and lamps, so **every light source must be modelled as a glowing surface**.
`frame([x0,n0],[x1,n1],y,side)` in `kit.js` gives a wall frame; check its handedness and that walls face the street.

### Moving things
`ctx` = `{T,scene,R,cam,load,url,cfg,low,light,applySH,terrain,U}`. Call `applySH(material)` on every opaque material so that baked light reaches it. Return
`{update(t,dt,player), ...}`. `player` = `{p:Vector3,v:Vector3,yaw,inCar}`. `t` in seconds. Traffic must be deterministic in `t` when nobody interferes; the
trailer steps time. `scene.matrixWorldAutoUpdate` is false in the real page: call `updateMatrixWorld()` on what you move, or keep it on for your root.

### The car (`porsche.js` -> `drive.js`)
`loadPorsche(ctx)` resolves to `{root, wheels:{fl,fr,rl,rr}, steer, doors:{l,r}, set({brake,reverse,head,indicatorL,indicatorR,tail,interior}), eye:{driver:Vector3,passenger:Vector3},
dims, dash?, lod(distance)}`. Car space: **+z forward, +y up, +x to the car's left** (three.js right-handed), origin on the ground under the centre of the wheelbase. Wheels are
groups at the hub: `rotation.x` rolls, front groups `rotation.y` steers, `position.y` is suspension travel. `steer.rotation.z` turns the steering wheel. Doors hinge by `rotation.y`.
Right-hand drive (UK). Real dimensions of the 992.2 Carrera GTS coupe: length 4553, width 1852 (without mirrors), height 1296, wheelbase 2450 mm; track about 1587 front, 1557 rear;
tyres 245/35 R20 front, 315/30 R21 rear. T-Hybrid 3.6 flat six, 541 PS, 610 Nm, 8-speed PDK, 0-100 km/h 3.0 s, 312 km/h, about 1595 kg. Verify before relying on them.

## Budgets
Whole district together with Briggate still at 60 fps on High on the RTX 5070 laptop, and it must run on Low. Downloads: Porsche 6 MB, traffic 5 MB, buildings none beyond existing
textures (ask if you need one). Triangles: north 450k, south 450k, furniture 120k, Porsche 180k near / 15k far, each traffic vehicle 15k near / 2k far.

## Working together
- **Use `sh tools/turn.sh <command>` for every Chrome or Blender run.** Two at a time on this PC, no exceptions.
- Shots of the district: `OWN=src/city/north.js sh tools/turn.sh node tools/city.mjs shots/north tk,dortmund` (tool lands within the hour; views in the file; `at=x,n,h,x2,n2,h2` for any
  view). It opens `dev.html`: the district alone with quick stand-in light. Until it lands, work from the contracts.
- Reference photos: Wikimedia Commons and Geograph, for looking at only. Keep them in `docs/ref/headrow/` with a `SOURCES.md` line each; they are not shipped.
- Report within about 60-90 minutes of work: what is done, numbers, what is weak. Commit as you go so that others can use it.
