#!/bin/sh
# Take turns with heavy jobs. This PC has 16 GB RAM and one 8 GB GPU shared by several agents.
#   sh tools/turn.sh <command...>      runs <command> when one of the 2 slots is free (waits up to 8 min), then frees it.
# Use it for EVERY Chrome capture and EVERY Blender run. Keep each run under ~90 s so others get a turn.
D="${TMPDIR:-/tmp}/leeds-turns"; mkdir -p "$D"; n=0
while :; do for i in 1 2; do L="$D/$i"
  if [ -d "$L" ] && [ -n "$(find "$L" -maxdepth 0 -mmin +12 2>/dev/null)" ]; then rm -rf "$L"; fi
  if mkdir "$L" 2>/dev/null; then trap 'rm -rf "$L"' EXIT INT TERM; [ $n -gt 0 ] && echo "(waited ${n}s for a turn)"; "$@"; exit $?; fi
done; n=$((n+3)); [ $n -gt 480 ] && { echo "no free slot after 8 min"; exit 75; }; sleep 3; done
