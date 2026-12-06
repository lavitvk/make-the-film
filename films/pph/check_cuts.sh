#!/bin/bash
# check_cuts.sh N [prefix] : mean brightness just before vs mid-crossfade at every same-image cut (a dip = blink)
N=$1; P=${2:-pph_q}; F=$P$N.mp4
python3 - "$N" "$F" <<'PY'
import json,subprocess,sys
n,f=sys.argv[1],sys.argv[2]; tl=json.load(open(f'timeline_q{n}.json')); B=json.load(open(f'beats_q{n}.json'))
def Y(t):
    o=subprocess.run(['ffmpeg','-v','error','-ss',f'{t:.3f}','-i',f,'-frames:v','1','-vf','scale=64:36,format=gray','-f','rawvideo','-'],capture_output=True).stdout
    return sum(o)/max(len(o),1)
worst=0
for k in range(1,len(B)):
    if B[k]['img']==(B[k-1].get('img2') or B[k-1]['img']):
        s=tl['segs'][k]['start']; a,b=Y(s-0.1),Y(s+0.55); worst=max(worst,a-b); print(f'cut {k} t={s:.1f} before={a:.0f} mid={b:.0f}')
print('max dip',round(worst,1))
PY
