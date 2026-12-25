# Car model

    sh tools/car/all.sh                              # build in Blender, bake occlusion, pack -> assets/city/porsche.glb (about 30 s)
    python tools/car/atlas_paint.py                  # plates, badges, tyre lettering -> assets/city/porsche_atlas.webp
    sh tools/turn.sh node tools/car/view.mjs shots/car/final all 1600 900 js='P.set({head:1,tail:1})'
    # view.mjs flags: day, clay, zebra (surface flow), back (reversed faces in red); views o:side,o:top,o:front,o:rear with glb=... lay the shape over the drawings
    sh tools/turn.sh node tools/car/headon.mjs shots/car/headon high   # on the finished page: head-on at 3 to 60 m, the four driving views, rain on the lens
    sh tools/turn.sh node tools/car/seat.mjs label      # what a frame costs in the driver's seat, with and without a change of the instruments
    sh tools/turn.sh node tools/car/probe.mjs "<js>" # run code in the district page

`surf.py` one smooth base surface through measured sections. `kit.py` cuts panels out of it with real gaps and exact normals. `body.py` panels, `parts.py` lamps, glass, bumpers,
`wheels.py`, `interior.py`, `mats.py` colours (all opaque trim is one material with per-vertex colour, roughness, metalness), `bake.py`, `pack.mjs` (needs
`npm install --prefix shots/car/pack meshoptimizer` once), `page.js` look-dev scene. Keep reference pictures in docs/ref/car out of the shipped site.
