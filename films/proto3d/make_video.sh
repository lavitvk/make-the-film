#!/bin/bash
# make_video.sh N : build timeline+audio, render picture in 4 chunks, mix, mux, check -> proto3d_qN.mp4
set -e; N=$1; cd "$(dirname "$0")"; mkdir -p work
python3 build.py $N
T=$(python3 -c "import json;print(json.load(open('timeline_q$N.json'))['total'])")
for i in 0 1 2 3; do a=$(python3 -c "print(round($T*$i/4*24)/24)"); b=$(python3 -c "print(round($T*($i+1)/4*24)/24)")
  Q=$N node render.js work/q${N}_p$i.mp4 24 1.5 $a $b > work/q${N}_p$i.log 2>&1 & done; wait
printf "file 'q${N}_p0.mp4'\nfile 'q${N}_p1.mp4'\nfile 'q${N}_p2.mp4'\nfile 'q${N}_p3.mp4'\n" > work/q${N}_list.txt
ffmpeg -v error -y -f concat -safe 0 -i work/q${N}_list.txt -c copy work/q${N}_pic.mp4
ffmpeg -v error -y -i voice/q$N/narration.wav -i voice/q$N/bed.wav -filter_complex "[0:a]asplit=2[n1][n2];[1:a][n2]sidechaincompress=threshold=0.02:ratio=6:attack=20:release=600[bd];[n1][bd]amix=inputs=2:normalize=0,loudnorm=I=-16:TP=-1.5:LRA=11,aresample=48000[a]" -map "[a]" -ac 2 work/q${N}_mix.wav
F=proto3d_q$N.mp4
ffmpeg -v error -y -i work/q${N}_pic.mp4 -i work/q${N}_mix.wav -map 0:v:0 -map 1:a:0 -c:v copy -c:a aac -b:a 192k -movflags +faststart $F
ffmpeg -v error -xerror -i $F -map 0:v:0 -map 0:a:0 -f null - && echo "$F DECODE_OK total=$T"
ffprobe -v error -show_entries stream=codec_name,duration,nb_frames -of compact $F
ffmpeg -hide_banner -nostats -i $F -map 0:a:0 -af ebur128=peak=true -f null - 2>&1 | grep -E "^\s+(I|Peak):"
