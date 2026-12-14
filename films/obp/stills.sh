#!/bin/bash
# stills.sh N : one still 6.5 s into every beat -> $S/st_N.jpg (grid of 3D panels)
N=$1; S=/tmp/claude-0/s/847678059755/scratchpad; cd "$(dirname "$0")"
TS=$(python3 -c "
import json;d=json.load(open('timeline_q$N.json'));print(','.join(str(round(min(x['end_audio']-.3,x['start']+6.5),2)) for x in d['segs']))")
rm -f work/s${N}_*.jpg; Q=$N node render.js --stills $TS || exit 1
python3 - "$N" "$TS" "$S" <<'PY'
import sys; from PIL import Image
n,ts,S=sys.argv[1],sys.argv[2].split(','),sys.argv[3]
ims=[Image.open(f'work/s{n}_{t}.jpg').crop((585,22,1260,404)) for t in ts]
W,H=ims[0].size; g=Image.new('RGB',(W*4,H*((len(ims)+3)//4)))
for i,im in enumerate(ims): g.paste(im,((i%4)*W,(i//4)*H))
g.resize((g.width*2//3,g.height*2//3)).save(f'{S}/st_{n}.jpg',quality=85)
PY
