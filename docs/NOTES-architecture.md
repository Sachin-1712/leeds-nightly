# Material names, for the lighting bake
- Emitters: `basic`, `goods`, `win`, `sign`. In shops the real sources are the small `basic` discs in the track spots (HDR about 34) and pendant bulbs.
- See-through, must not block light: `glass`, `pane`, `roofglass`, and the thin lit alpha layers **`decal`** (posters, stains, vinyl) and **`gilt`** (gold lettering).
- `win`: vertex colour = brightness, `emissiveMap` = room atlas (same uv), `aux.z` = curtain or blind cell. Curtains hide part of it, so effective emission is lower than the atlas suggests.
- `aux` (vec4, normalised uint16): x,y = texel in the weathering atlas, z = edge wear, w = 1 - stand-in shop light / 4 (used only between FAKE markers).
- Every shop spot, atrium downlight and closed-shop night light is a flat downward `CircleGeometry` in `basic`, so `bake.py` can turn it into a spotlight. The brightness ratio between them is meant: open shop 24 to 37, atrium 30, night light 14.
- If shops come out too dark, raise the spot power in the bake, not the disc brightness (that would bloom).

# Second pass (night)
- No new emissive material names. `basic` now also covers lit fascias (Santander, Lloyds, Office, Hays, phone shop), both clock dials, icicle bulbs, travel posters and uplight lenses; neon lettering is `sign`.
- New diffuse materials: `mann` (tintable cloth, uses arch-fig.webp), `brickw` (painted brick), `floorfix` (arcade floor repairs). `flags` in the arcade uses weather kind `flag` (damp, footprints).
- `NL` is 112 (24 on phones). Every uplight, neon sign and lit projecting sign on the street is in `K.lights` with its own colour. Thornton's lights are pushed after buildStreet's.
- Arcade lantern globes went from radius .30 to .225 (vertex-colour gradient, average HDR about 3.4), so their emitting area is 56% of before: raise their power in the bake if the arcade comes out darker.
- Wet reflections in the arcade floor are analytic (lantern positions and shop windows) and sit outside the FAKE markers, so they stay on when baked.
- Ivanhoe figures are lit by three `basic` discs in the canopy.
- West side order from n -60: Santander, gabled corner (Body Shop, Greggs), Lloyds, Office, phone shop and The Ship, Queens Arcade, painted brick (Dr. Martens), The North Face, Moss/schuh, Thornton's. The east terracotta block runs to n 66.

# County Arcade and Queens Arcade (`src/passages.js`, textures in `src/mosaic.js`)
- One `Kit` per arcade. Meshes carry `userData.zone='passages'` and `userData.arc='county'|'queens'`, so each arcade can be hidden as a whole.
- `PASSAGES()` gives each arcade's frame `F` (origin at the centre of the entrance floor, -z inwards), length, clear width, the walk test `inside(local)` and two `stops`. After moving furniture or walls run `node tools/arch/walk.mjs`: it measures every walkable cell against the real triangles.
- They use their own material set (`makeMaterials().passages`), the same shaders as Thornton's set but with its own reflection probe and its own sign atlas (`ArcadeSigns`). The street's sign atlas is full: 3060 of 3072 rows. Anything new lettered on the street needs room there first.
- `body()` boxes behind the fronts are split by `behind()` in street.js to leave room for the arcades.
- Pictures: `node tools/arch/pshot.mjs`. Triangle counts and atlas fill: `node tools/arch/stats.mjs`.

**From the record or photographs:** Matcham's plan of a long nave with a glazed dome on pendentives, Siena columns with gilt capitals, mahogany fronts, green balcony railings with stone balls, green and cream ribs, big globes on iron drops, oval hanging signs, the mosaic roundel, Liberty, Commerce, Labour and Art. In Queens: the low coved porches, pitched glass roof on pierced iron braces, bellied balcony railings over a pierced soffit, rounded window panes, hexagonal lanterns, square hanging boards, tiled floor.
**Invented or simplified:** the dimensions (the real County Arcade is longer and has three domes), the transept end walls and the lanes seen through the doors, the design of the roundel and figures, all Christmas dressing, and the shop order. Shop names mix real past or present tenants with made-up ones.
