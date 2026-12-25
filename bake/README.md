# Baked light

Path-traces the static scene in Blender Cycles and writes the result to `assets/bake/`, which `src/lightmap.js` loads.

```
node bake/bake.mjs --quality draft     # look development
node bake/bake.mjs --quality final     # release
```

Run it after **any** geometry change, with the source in the state you will ship. It honours `OWN` (see `build.mjs`):
with `OWN` set, everyone else's files come from git HEAD. Needs Chrome, and Blender 4.5 on your PATH (as `blender`)
or set with the `CHROME` and `BLENDER` environment variables.

## What happens

1. `export.mjs` runs in the headless page. It sends world-space triangles, the albedo and emission of each face (textures are
   averaged over the face), the page's lights, and the places people can stand.
2. `layout.mjs` joins coplanar triangles into charts. Charts at least 5 texels long go in the lightmap atlas; small and
   curved triangles get per-vertex light. Texels are finest near the camera path and coarser with distance. Faces that always
   point away from it get very few. The finest texel size is searched for so that everything fits the atlas.
3. `bake.py` runs in Blender. Every texel, vertex sample and probe is a tiny "sensor" triangle that owns one pixel of a bake
   image, so Blender does no UV work. A first quick pass finds points buried inside other geometry; they are not traced and
   are filled from their neighbours. Lost light paths are removed and the atlas is denoised (OIDN, on the GPU if it can).
4. `bake.mjs` packs it all: log-encoded WebP atlas pages, an order-matched stream per mesh, and half-float probes.

What is stored is irradiance / PI: a white surface under a stored value of 1 displays as 1 before exposure.

## Materials are recognised by their three.js settings, not their names

| Material | Treated as |
|---|---|
| `MeshStandardMaterial` | receives light; diffuse, plus emission if it has any |
| ... with `transparent` (posters, gilding) | receives light, blocks none |
| ... with `alphaTest` | lets light through by average coverage |
| `MeshBasicMaterial` | emits what it displays (the kit's painted shading is divided out) |
| ... `transparent` with a map | sign: emits, blocks nothing |
| ... `transparent` without a map | tinted glass |
| `ShaderMaterial` | ignored (shop glass) |

Glowing fittings (`MeshBasicMaterial`, displayed brightness over 2) become real lights:

- **Closed shapes** become globes, all at least `globe` bright, times the mesh's `userData.dim` if it has one (the side
  arcades use it: their globes hang close together). Those over 20 are treated as street lanterns, with a downward beam.
- **Flat discs under 0.06 m2 and brighter than 8** become spotlights that shine along their normal, whatever their size.
- Tiny globes and instanced bulbs are merged into clusters.
- A light in `U.uLP` is added only if it is directional or has no modelled fitting nearby.

## Changing the look

Edit `LOOK` at the top of `bake.mjs`: sky colours, `lampBoost` (lanterns and globes), `spot` (shop spots), `uplight`, `bulbs`,
`emit` (large glowing surfaces). To try a value without editing:

```
node bake/bake.mjs --keep --reuse --look '{"spot":80}'          # reuse the last exported geometry
node bake/bake.mjs --keep --reuse --test --look '{"bulbs":0}'   # paving only, a few seconds, writes no assets
```

To measure noise at one place (world x,y,z and a radius, about 15 s). It traces the wall texels there twice and prints the difference:

```
node bake/bake.mjs --reuse --keep --test --at "-5.58,4.29,-34.66,2.5" --spp 192
```

`--keep` keeps the work folder (`%TEMP%/leeds-bake`, or `--work <dir>`), which `--reuse` needs.

## Light probes

The probe grid that lights people and unmatched meshes has one volume for the street and one per arcade (four in all; `NVOL` in
`src/lightmap.js`). The arcades come from `PASSAGES()`; their grid sizes are in `BOX` in `bake.mjs`. Volumes blend over 1.6 m at
each entrance. Older files with two volumes still load.

## When geometry changes without a re-bake

Each mesh is checked against the bake by vertex count and position fingerprint. A mesh that no longer matches is named in a console
warning and lit from the probe grid instead: right colour and level, no fine shadows. If no mesh matches, or a file is missing, the page
uses its old unbaked light. `?nobake` forces that.

## Timings and size

Measured on an RTX 5070 laptop (OptiX) with 1.84 million triangles, including export, about 1.6 million vertex samples and 46,000 probes.

| Quality | Texels | Samples per texel | Total time | Download |
|---|---|---|---|---|
| draft | 1 page of 4096², 10.7 M | 32 | about 3 min | 9.4 MB |
| final | 2 pages of 4096², 23.8 M | 192 | about 18.5 min | 10.3 MB |

Draft shows some mottling on dark woodwork and narrow mouldings; that is noise and is gone in final. `--spp N` sets the samples per
texel, which take most of the final time.

## Known limits

- The page's `low` mode (phones) builds different geometry, so most of its meshes use the probe fallback. Paving keeps its lightmap.
- People and other moving things receive baked light but cast none of their shadows into it.

## Phones

Phones load smaller copies: `assets/bake-m`, `bake-city-m`, `tex-m` and `life-m`. After every bake, or a change to a source picture, run

```
node tools/phonematch.mjs && node tools/phoneassets.mjs
node tools/phonemem.mjs --city          # what the page then asks of a phone
```
