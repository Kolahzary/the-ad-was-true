#!/bin/bash
# BLENDER=path BODIES=path/human_base_meshes_bundle.blend ./b.sh SCRIPT ARGS
# Both are free to download, see games/one-more-soldier/figures/README.md
cd "$(dirname "$(readlink -f "$0")")"; s=$1; shift
nice -n 12 "$BLENDER" -b --factory-startup --disable-autoexec "$BODIES" --python-exit-code 1 -P src/$s -- "$@" 2>&1 | grep -A6 "Traceback\|Error" | tail -12
