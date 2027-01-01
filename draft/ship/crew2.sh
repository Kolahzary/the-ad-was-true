#!/bin/bash
cd "$(dirname "$0")"; job() { ./b.sh bed.py $PWD/pics $1 $2 > out/b2-$1-$3.txt 2>&1; }
for q in "s 4,5" "c 4,5" "s 0,1,2,3" "g 4,5" "b 4,5" "c 2" "g 2" "b 2" "f 4,5" "m 4,5" "f 2" "m 2"; do while [ $(jobs -r | wc -l) -ge 2 ]; do sleep 2; done; set -- $q; job $1 $2 ${2%%,*} & done; wait; cat out/b2-*.txt
