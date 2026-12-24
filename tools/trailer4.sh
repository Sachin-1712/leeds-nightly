#!/bin/sh
# sh tools/trailer4.sh : renders the driving trailer in parts (skips parts already done). Briggate shots first, then The Headrow's.
r(){ [ -s "$1" ] || node tools/video.mjs "$1.part.mp4" $2 $3 30 8 && [ -s "$1" ] || mv "$1.part.mp4" "$1"; }
( r shots/seg/a1.mp4 0 150; r shots/seg/a2.mp4 288 402; r shots/seg/a3.mp4 930 1068; export CITY=1; r shots/seg/b1.mp4 0 270; r shots/seg/b2.mp4 270 474 ) &
( export CITY=1; r shots/seg/b3.mp4 474 756; r shots/seg/b4.mp4 756 996; r shots/seg/b5.mp4 996 1251; r shots/seg/b6.mp4 1251 1479 ) &
wait; ls -la shots/seg
