#!/bin/bash
# verify.sh N : frame sheet (check_frames) + frames 0.4 s into the first 4 same-image cuts -> $S/vN.jpg
N=$1; S=/tmp/claude-0/s/847678059755/scratchpad; ./check_frames.sh $N >/dev/null
TS=$(python3 -c "
import json;tl=json.load(open('timeline_q$N.json'));B=json.load(open('beats_q$N.json'))
print(' '.join(f\"{tl['segs'][k]['start']+0.4:.2f}\" for k in range(1,len(B)) if B[k]['img']==B[k-1]['img'])[:200])" | cut -d' ' -f1-4)
i=0; for t in $TS; do ffmpeg -v error -y -ss $t -i pprom_q$N.mp4 -frames:v 1 -vf scale=480:-2 $S/c_$i.jpg; i=$((i+1)); done
ffmpeg -v error -y $(for j in 0 1 2 3; do echo -i $S/c_$j.jpg; done) -filter_complex "[0:v][1:v][2:v][3:v]concat=n=4:v=1:a=0,tile=4x1" -frames:v 1 $S/c.jpg
ffmpeg -v error -y -i $S/d$N.jpg -i $S/c.jpg -filter_complex "[0:v]scale=960:-2[a];[1:v]scale=960:-2[b];[a][b]vstack" $S/v$N.jpg
