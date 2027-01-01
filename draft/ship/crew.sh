#!/bin/bash
# crew.sh KINDS STATES : renders the crew, two at a time
cd "$(dirname "$0")"; for k in $1; do while [ $(jobs -r | wc -l) -ge 2 ]; do sleep 2; done; ./b.sh bed.py $PWD/pics $k $2 > out/bed-$k.txt 2>&1 & done; wait; cat out/bed-?.txt
