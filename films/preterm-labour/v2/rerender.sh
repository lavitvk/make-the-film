#!/bin/bash
# rerender.sh : re-render the picture only (4 chunks) and remux with the delivered film's existing audio
set -e; cd "$(dirname "$0")"; mkdir -p work
T=$(python3 -c "import json;print(json.load(open('timeline.json'))['total'])")
for i in 0 1 2 3; do a=$(python3 -c "print(round($T*$i/4*24)/24)"); b=$(python3 -c "print(round($T*($i+1)/4*24)/24)")
  node render2.js work/rr_p$i.mp4 24 1.5 $a $b > work/rr_p$i.log 2>&1 & done; wait
printf "file 'rr_p0.mp4'\nfile 'rr_p1.mp4'\nfile 'rr_p2.mp4'\nfile 'rr_p3.mp4'\n" > work/rr_list.txt
ffmpeg -v error -y -f concat -safe 0 -i work/rr_list.txt -c copy work/rr_pic.mp4
F=preterm-labour-illustrated.mp4; cp $F work/old_$F
ffmpeg -v error -y -i work/rr_pic.mp4 -i work/old_$F -map 0:v:0 -map 1:a:0 -c copy -movflags +faststart $F
ffmpeg -v error -xerror -i $F -f null - && echo "$F DECODE_OK total=$T"
ffprobe -v error -show_entries stream=codec_name,duration -of compact $F
