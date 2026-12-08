#!/bin/bash
cd "$(dirname "$0")"
for N in "$@"; do
  need=$(python3 -c "import json;print(len(json.load(open('lines_q$N.json'))))")
  while [ $(ls voice/q$N/line*.wav 2>/dev/null | wc -l) -lt $need ]; do sleep 15; done; sleep 5
  ./make_video.sh $N 2>&1 | grep -E "DECODE_OK|I:|Peak:|rror"
done
