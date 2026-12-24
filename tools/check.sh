# draft|final bake (skip with "none"), then trailer stills into $2
set -e; [ "$1" = none ] || { node bake/bake.mjs --quality $1 > bake-$1.log 2>&1; tail -1 bake-$1.log; }
node tools/shot.mjs $2 iphone 900 1200; node tools/shot.mjs $2 c3,c9,c13,c17,c21.5,c28,c33,c36,c42,c47,c52,c57 1280 720
echo done
