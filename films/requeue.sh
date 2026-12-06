#!/bin/bash
# after PPH re-render: re-render PPROM 1-8, then preterm v2, with the same-image crossfade fix
cd "$(dirname "$0")"
while pgrep -f "pph/run_all.sh|./run_all.sh 1 2 3" >/dev/null; do sleep 20; done
for N in 1 2 3 4 5 6 7 8; do (cd pprom && ./make_video.sh $N 2>&1 | grep -E "DECODE_OK|I:|Peak:|rror"); done
preterm-labour/v2/rerender.sh 2>&1 | grep -E "DECODE_OK|rror"
echo ALL_REQUEUE_DONE
