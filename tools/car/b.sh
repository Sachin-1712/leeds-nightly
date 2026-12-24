#!/bin/sh
# sh tools/car/b.sh script.py : run a Blender script in turn, quiet
sh tools/turn.sh ${BLENDER:-blender} -b --python "$@" </dev/null 2>&1 | grep -v "^$\|^Blender\|quit"
