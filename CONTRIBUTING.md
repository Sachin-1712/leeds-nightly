# Helping to build Leeds

Pull requests of any size are welcome, including ones written with an AI. Please run it and look at the result before you send it.

For something big, such as a new street, open an issue first so that two people don't build the same one.

## Good places to start

- Correct a shopfront, sign or street detail you know is wrong
- Try it on your phone, or with a gamepad, and report what breaks
- Give the car mirrors that show the traffic
- A proper running animation for people who jump clear
- Something to do: taxi jobs, time trials, a day and night switch
- More of the city: the Corn Exchange, Call Lane

## Find your way around

| Where | What |
|---|---|
| `src/main.js` | Starts everything. Briggate and the arcades are in the files beside it |
| `src/explore.js` | Walking, map, photo mode |
| `src/life.js` | People |
| `src/cityhook.js` | Loads The Headrow when someone heads there |
| `src/city/terrain.js` | The Headrow's roads, ground heights and traffic lanes. Start here for that district |
| `src/city/north*.js`, `south.js` | Its buildings |
| `src/city/trafficsim.js` | Traffic rules |
| `src/city/drive.js`, `physics.js`, `porsche.js` | How the car drives, and how it looks |
| `src/city/{chasecam,carfx,carsound,carhud,feel}.js` | Camera, spray and sparks, sound, dial and score |
| `src/city/wetness.js`, `src/ssr.js` | Where the puddles are (for the eye and the tyres), and what they mirror |
| `bake/` | Baked light ([how it works](bake/README.md)) |
| `tools/` | Screenshots, tests, and the scripts that made the models |
| `tools/trailer/` | The trailer: shot list, film camera, music. `node tools/trailer/film.mjs look chase` previews a shot |

Units are metres: x is east, y is up, z is south. [`docs/history/round-4-brief.md`](docs/history/round-4-brief.md) explains how a district plugs in. It is one of the original briefs given to the AI agents, so ignore its notes about sharing a machine.

## Check your work

```sh
npm run build
npm test          # simulated hours of traffic, people jumping clear, and the car's handling (about 30 s)
```

Both run on every pull request. The screenshot tools in `tools/` need Google Chrome; set `CHROME` if it isn't found. They have only been used on Windows. `node tools/bench.mjs` gives frame rates, `node tools/hitch.mjs` finds what caused a stutter.

## Three things to know

1. **The light is baked.** If you move or add static geometry, its lighting goes out of date and the console says so. Rebaking needs Blender 4.5 and took about 35 minutes on an RTX 5070 laptop. If you can't, tick the box in the pull request and a maintainer can do it.
2. **Downloads matter.** A visit is about 40 MB, plus 15 MB for The Headrow. Keep new assets small and load new districts only when needed.
3. **Only use assets we may share.** Your own, CC0, MIT or similar, each listed in a `docs/CREDITS-*.md`. Don't commit reference photographs, brand logo files, or anything from another game.

The tone is a city to enjoy: no weapons or gore, and the car can't run anyone over.

Merging a pull request doesn't update the live site. The maintainer publishes it separately.

By contributing you agree to release your work under the [MIT licence](LICENSE).
