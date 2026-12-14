#!/bin/bash
# build timeline+audio, render picture in 4 chunks, mix, mux -> menopause_short.mp4
set -e; cd "$(dirname "$0")"; mkdir -p work
python3 build.py
T=$(python3 -c "import json;print(json.load(open('timeline.json'))['total'])")
for i in 0 1 2 3; do a=$(python3 -c "print(round($T*$i/4*24)/24)"); b=$(python3 -c "print(round($T*($i+1)/4*24)/24)")
  node render.js work/p$i.mp4 24 1.5 $a $b > work/p$i.log 2>&1 & done; wait
printf "file 'p0.mp4'\nfile 'p1.mp4'\nfile 'p2.mp4'\nfile 'p3.mp4'\n" > work/list.txt
ffmpeg -v error -y -f concat -safe 0 -i work/list.txt -c copy work/pic.mp4
ffmpeg -v error -y -i voice/narration.wav -i voice/bed.wav -filter_complex "[0:a]asplit=2[n1][n2];[1:a][n2]sidechaincompress=threshold=0.02:ratio=6:attack=20:release=600[bd];[n1][bd]amix=inputs=2:normalize=0,loudnorm=I=-14:TP=-1.5:LRA=11,aresample=48000[a]" -map "[a]" -ac 2 work/mix.wav
F=menopause_short.mp4
ffmpeg -v error -y -i work/pic.mp4 -i work/mix.wav -map 0:v:0 -map 1:a:0 -c:v copy -c:a aac -b:a 192k -movflags +faststart $F
ffmpeg -v error -xerror -i $F -map 0:v:0 -map 0:a:0 -f null - && echo "$F DECODE_OK total=$T"
ffprobe -v error -show_entries stream=codec_name,width,height,duration -of compact $F
