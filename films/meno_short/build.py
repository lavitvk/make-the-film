# timeline.json (beats, line starts, word timings) + narration.wav + bed.wav
import json, wave, re, numpy as np
B = json.load(open('beats.json')); SR = 44100
def load(i):
    w = wave.open(f'voice/line{i}.wav'); assert w.getframerate() == SR, w.getframerate()
    return np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(np.float32)/32768
def trim(a):  # trim leading/trailing near-silence so word timing lines up
    idx = np.where(np.abs(a) > 0.02)[0]
    if len(idx) == 0: return a, 0
    s, e = max(0, idx[0]-int(.03*SR)), min(len(a), idx[-1]+int(.08*SR)); return a[s:e], s/SR
LEAD, IN_BEAT, BEAT_GAP, TAIL = 0.9, 0.35, 0.75, 1.6
t, li, segs, clips, words = LEAD, 0, [], [], []
for bi, b in enumerate(B):
    if bi: t += BEAT_GAP
    start = 0.0 if bi == 0 else t - 0.45
    ls = []
    for j, text in enumerate(b['lines']):
        if j: t += IN_BEAT
        a, _ = trim(load(li)); clips.append((t, a)); ls.append(round(t, 3)); d = len(a)/SR
        toks = text.split(); wts = [len(re.sub(r'[^\w]', '', w))+2.2+(2.5 if re.search(r'[,.;:?]$', w) else 0) for w in toks]
        tot = sum(wts); acc = 0
        for w, wt in zip(toks, wts):
            words.append({'w': re.sub(r'[,.;:?]+$', '', w), 't': round(t + d*acc/tot, 3), 'e': round(t + d*(acc+wt)/tot, 3)}); acc += wt
        t += d; li += 1
    segs.append({'start': round(start, 3), 'scene': b['scene'], 'lines': ls})
total = round(t + TAIL, 3)
json.dump({'total': total, 'segs': segs, 'words': words}, open('timeline.json', 'w'))
n = int(total*SR)+1; nar = np.zeros(n, np.float32)
for s, a in clips: i = int(s*SR); nar[i:i+len(a)] += a
def save(name, x):
    x = np.clip(x, -1, 1); w = wave.open(name, 'wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((x*32767).astype(np.int16).tobytes()); w.close()
save('voice/narration.wav', nar)
tt = np.arange(n)/SR; bed = np.zeros(n, np.float32)
chords = [[261.63, 329.63, 392.0], [220.0, 261.63, 329.63], [174.61, 220.0, 261.63], [196.0, 246.94, 293.66]]; L = 6.0
for k in range(int(total//L)+2):
    c = chords[k % 4]; s = k*L-1; e = s+L+2; m = (tt >= s) & (tt < e); x = tt[m]
    env = np.clip((x-s)/1.5, 0, 1)*np.clip((e-x)/1.5, 0, 1)
    bed[m] += (env*sum(np.sin(2*np.pi*f*x)+.3*np.sin(2*np.pi*f*2*x)+.5*np.sin(2*np.pi*f/2*x) for f in c)).astype(np.float32)
pulse = (np.sin(2*np.pi*tt*1.6) > .97).astype(np.float32)  # soft tick
bed *= .05/np.max(np.abs(bed)); bed += .004*pulse*np.sin(2*np.pi*880*tt)
bed *= np.clip(tt/2, 0, 1)*np.clip((total-tt)/2, 0, 1); save('voice/bed.wav', bed)
print('total', total, 'lines', li, 'words', len(words))
