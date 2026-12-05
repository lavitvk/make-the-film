#!/bin/bash
# check_frames.sh N -> scratchpad sheet of frames decoded from pprom_qN.mp4 (start, chunk joins, mid-crossfades, end)
N=$1; F=pprom_q$N.mp4; S=/tmp/claude-0/s/847678059755/scratchpad
TS=$(python3 -c "
import json;tl=json.load(open('timeline_q$N.json'));T=tl['total'];s=tl['segs']
ts=[0.5,T/4,T/2,3*T/4]+[s[k]['start']+0.6 for k in (3,6,12)]+[s[k]['end_audio']-0.5 for k in (9,13)]+[T-2,T-0.4]
print(' '.join(f'{t:.2f}' for t in ts))")
i=0; for t in $TS; do ffmpeg -v error -y -ss $t -i $F -frames:v 1 -vf scale=640:-1 $S/f_$i.jpg; i=$((i+1)); done
ffmpeg -v error -y $(for j in $(seq 0 10); do echo -i $S/f_$j.jpg; done) -i $S/f_10.jpg -filter_complex "$(for j in $(seq 0 11); do echo -n "[$j:v]"; done)concat=n=12:v=1:a=0,tile=3x4" -frames:v 1 $S/d$N.jpg; echo $TS
