# Build timeline.json + narration.wav + bed.wav from beats.json and voice/line{i}.wav
import json, wave, numpy as np
import sys; QN=sys.argv[1]; B = json.load(open(f'beats_q{QN}.json')); import re
SR = 44100
def load(i):
    w = wave.open(f'voice/q{QN}/line{i}.wav'); a = np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(np.float32)/32768; return a
LEAD, IN_BEAT, BEAT_GAP, CASE_GAP, TAIL = 1.2, 0.55, 1.15, 2.0, 3.0
t, li, segs, clips, words = LEAD, 0, [], [], []
for bi, b in enumerate(B):
    if bi: t += CASE_GAP if b['ov']['type'] in ('outro','rule','options') else BEAT_GAP
    start = t - 0.6 if bi else 0.0
    ls = []
    for j, _ in enumerate(b['lines']):
        if j: t += IN_BEAT
        a = load(li); idx = np.where(np.abs(a) > 0.02)[0]
        if len(idx): a = a[max(0, idx[0]-int(.03*SR)):min(len(a), idx[-1]+int(.08*SR))]
        clips.append((t, a)); ls.append(round(t, 3)); d = len(a)/SR
        toks = b['lines'][j].split(); wts = [len(re.sub(r'[^\w]', '', w))+2.2+(2.5 if re.search(r'[,.;:?]$', w) else 0) for w in toks]; tot = sum(wts); acc = 0
        for w, wt in zip(toks, wts):
            words.append({'w': re.sub(r'[,.;:?]+$', '', w), 't': round(t + d*acc/tot, 3), 'e': round(t + d*(acc+wt)/tot, 3), 'k': bi}); acc += wt
        t += d; li += 1
    segs.append({'start': round(start, 3), 'lines': ls, 'end_audio': round(t, 3)})
total = round(t + TAIL, 3)
json.dump({'total': total, 'segs': segs, 'words': words}, open(f'timeline_q{QN}.json', 'w'))
n = int(total*SR)+1; nar = np.zeros(n, np.float32)
for s, a in clips: i = int(s*SR); nar[i:i+len(a)] += a
def save(name, x):
    x = np.clip(x, -1, 1); w = wave.open(name, 'wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((x*32767).astype(np.int16).tobytes()); w.close()
save(f'voice/q{QN}/narration.wav', nar)
# soft pad bed: slow chord cycle, gentle tremolo, fades
tt = np.arange(n)/SR
chords = [[220.0, 261.63, 329.63], [174.61, 220.0, 261.63], [196.0, 246.94, 293.66], [164.81, 207.65, 246.94]]
bed = np.zeros(n, np.float32); L = 9.0
for k in range(int(total//L)+2):
    c = chords[k % 4]; s = k*L - 1.5; e = s + L + 3.0
    m = (tt >= s) & (tt < e); x = tt[m]
    env = np.clip((x-s)/2.5, 0, 1)*np.clip((e-x)/2.5, 0, 1)
    sig = sum(np.sin(2*np.pi*f*x) + 0.35*np.sin(2*np.pi*f*2.0*x+0.3) + 0.5*np.sin(2*np.pi*f/2*x) for f in c)
    bed[m] += (env*sig*(0.85+0.15*np.sin(2*np.pi*0.2*x))).astype(np.float32)
bed *= 0.05/np.max(np.abs(bed)); bed *= np.clip(tt/3, 0, 1)*np.clip((total-tt)/3, 0, 1)
save(f'voice/q{QN}/bed.wav', bed)
print('total', total, 'beats', len(segs), 'lines', li)
