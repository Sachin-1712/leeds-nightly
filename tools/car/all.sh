#!/bin/sh
# sh tools/car/all.sh [quick] : build geometry, bake occlusion, pack
sh tools/car/b.sh tools/car/build.py -- $1 && node tools/car/pack.mjs shots/car/raw.json assets/city/porsche.glb
