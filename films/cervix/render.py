# Silent chalk-on-black MCQ slides (style of the user's Schistosoma mansoni reference): render.py spec -> cervix_qN.mp4
import sys, os, re, subprocess, numpy as np
from PIL import Image, ImageDraw, ImageFont
W, H, X0, TW = 1920, 1080, 80, 1760
FONT = '/usr/share/fonts/truetype/liberation/LiberationSerif-Regular.ttf'
WHITE, GREY, BLUE, YEL, GRN, RED, LAB = (232,232,232), (150,180,200), (110,160,215), (222,214,140), (140,205,140), (230,120,140), (130,175,215)
F = {}
def font(s):
    if s not in F: F[s] = ImageFont.truetype(FONT, s)
    return F[s]
def tw(t, s): return font(s).getlength(t)
def wrap_segs(segs, size, width):
    # segs: [(text, hl)] -> lines of [(word, hl)]
    words = []
    for t, hl in segs:
        lead = re.match(r'\s*', t).group()
        if lead and words: words[-1] = (words[-1][0] + lead, words[-1][1])
        for w in re.findall(r'\S+\s*', t): words.append((w, hl))
    lines, cur, cw = [], [], 0
    for w, hl in words:
        ww = tw(w.rstrip(), size)
        if cur and cw + ww > width: lines.append(cur); cur, cw = [], 0
        cur.append((w, hl)); cw += tw(w, size)
    if cur: lines.append(cur)
    return lines
# ---- blocks: each returns (height, draw(d, y))
def para(segs, size=92, lh=1.42, col=WHITE):
    if isinstance(segs, str): segs = [(segs, False)]
    L = wrap_segs(segs, size, TW); h = int(len(L)*size*lh)
    def draw(d, y):
        for i, line in enumerate(L):
            x, yy = X0, y + i*size*lh
            runs = []
            for w, hl in line:
                if runs and runs[-1][1] == hl: runs[-1][0] += w
                else: runs.append([w, hl])
            for k, (t, hl) in enumerate(runs):
                tt = t if k < len(runs)-1 else t.rstrip()
                d.text((x, yy), tt, font=font(size), fill=YEL if hl else col)
                if hl:
                    bw = tw(t.rstrip(), size)
                    d.rectangle([x-4, yy+size*0.02, x+bw+4, yy+size*1.12], outline=YEL, width=2)
                x += tw(t, size)
    return h, draw
def title(t, sub):
    def draw(d, y):
        d.text((W/2, y), t, font=font(160), fill=WHITE, anchor='ma')
        d.text((W/2, y+200), sub, font=font(64), fill=GREY, anchor='ma')
    return 290, draw
def box(t, size=84, col=WHITE, bcol=(170,170,170), pad=26):
    L = wrap_segs([(t, False)], size, TW-2*pad); h = int(len(L)*size*1.25 + 2*pad*0.8)
    def draw(d, y):
        d.rectangle([X0, y, X0+TW, y+h], outline=bcol, width=3)
        for i, line in enumerate(L):
            d.text((X0+pad, y+pad*0.6+i*size*1.25), ''.join(w for w, _ in line).rstrip(), font=font(size), fill=col)
    return h, draw
def opt(letter, t, size=80):
    h = int(size*1.55)
    def draw(d, y):
        d.rectangle([X0, y, X0+TW, y+h], outline=(200,200,200), width=3)
        cx, cy, r = X0+48, y+h/2, size*0.33
        d.ellipse([cx-r, cy-r, cx+r, cy+r], outline=(220,220,220), width=3)
        d.text((cx, cy), letter, font=font(int(size*0.42)), fill=WHITE, anchor='mm')
        d.text((X0+100, cy), t, font=font(size), fill=WHITE, anchor='lm')
    return h, draw
def arrow(t, size=96, col=WHITE):
    def draw(d, y):
        d.text((X0, y+size*0.1), '→', font=font(int(size*0.8)), fill=BLUE)
        d.text((X0+size*0.9, y), t, font=font(size), fill=col)
    return int(size*1.35), draw
def combo(parts, size=96):
    def draw(d, y):
        x = X0
        for t, c in parts:
            d.text((x, y), t, font=font(size), fill=c); x += tw(t, size)
    return int(size*1.35), draw
def icon(d, cx, cy, r, ok, col):
    d.ellipse([cx-r, cy-r, cx+r, cy+r], outline=col, width=3)
    if ok: d.line([cx-r*.45, cy, cx-r*.1, cy+r*.4, cx+r*.5, cy-r*.4], fill=col, width=4)
    else:
        k = r*.4; d.line([cx-k, cy-k, cx+k, cy+k], fill=col, width=3); d.line([cx-k, cy+k, cx+k, cy-k], fill=col, width=3)
def wrong(letter, name, expl, ok=False, size=72):
    es = 46; L = wrap_segs([(expl, False)], es, TW-90)
    h = int(size*1.2 + len(L)*es*1.3 + 18)
    def draw(d, y):
        col = GRN if ok else RED
        icon(d, X0+26, y+size*0.58, 24, ok, col)
        d.text((X0+80, y), f'{letter}. {name}', font=font(size), fill=col)
        for i, line in enumerate(L):
            d.text((X0+80, y+size*1.2+i*es*1.3), ''.join(w for w, _ in line).rstrip(), font=font(es), fill=WHITE)
    return h, draw
def row(label, val, size=80, lcol=LAB, vcol=WHITE, sep=' '):
    h = int(size*1.55)
    def draw(d, y):
        d.text((X0, y), label, font=font(size), fill=lcol); x = X0 + tw(label, size)
        d.text((x, y), sep + val, font=font(size), fill=vcol)
        for xx in range(X0, X0+TW, 10): d.line([xx, y+size*1.3, xx+5, y+size*1.3], fill=(90,90,90), width=2)
    return h, draw
def rule(left, right, size=84):
    h = int(size*1.55)
    def draw(d, y):
        d.text((X0, y), left, font=font(size), fill=WHITE); x = X0 + tw(left + ' ', size)
        d.text((x, y+size*0.12), '→', font=font(int(size*0.75)), fill=BLUE); x += size*0.95
        d.text((x, y), right, font=font(size), fill=YEL)
        for xx in range(X0, X0+TW, 10): d.line([xx, y+size*1.3, xx+5, y+size*1.3], fill=(90,90,90), width=2)
    return h, draw
def gap(h): return h, (lambda d, y: None)
# ---- chalk texture
RNG = np.random.default_rng(7)
def chalk(img):
    a = np.asarray(img).astype(np.float32)
    n = RNG.random((H, W, 1)).astype(np.float32)
    g = np.clip(0.5 + 0.7*n, 0, 1)
    return Image.fromarray(np.clip(a*g, 0, 255).astype(np.uint8))
def slide(top, center, path):
    im = Image.new('RGB', (W, H), (0, 0, 0)); d = ImageDraw.Draw(im)
    y = 70
    for h, fn in top: fn(d, y); y += h
    ch = sum(h for h, _ in center); y = max(y + 40, (H - ch)/2) if top else (H - ch)/2
    for h, fn in center: fn(d, y); y += h
    chalk(im).save(path)
# ---- one question -> list of (png, seconds)
def build(q, n, out):
    os.makedirs('work', exist_ok=True); S = []
    def add(top, center, sec):
        p = f'work/q{n}_{len(S):02d}.png'; slide(top, center, p); S.append((p, sec))
    words = len(q['stem'].split())
    add([], [title(f'Question {n}', q['sub'])], 6)
    add([], [para(q['stem'])], max(12, round(words*0.45)))
    add([], [opt('ABCD'[i], o) for i, o in enumerate(q['opts'])], 8)
    add([para(q['stem'], 72)], [box(q['ask'])], 10)
    segs = []; rest = q['stem']
    for ph, *_ in q['clues']:
        i = rest.index(ph); segs += [(rest[:i], False), (ph, True)]; rest = rest[i+len(ph):]
    segs.append((rest, False))
    add([], [para(segs, 72)], 14)
    for ph, dec, mean in q['clues']:
        add([], [box(ph, 72, YEL, YEL, 16), gap(14), arrow(dec, 92), arrow(mean, 72, GREY)], 13)
    parts = []
    for i, (_, dec, _) in enumerate(q['clues']):
        if i: parts.append(('  +  ', BLUE))
        parts.append((q.get('short', [c[1] for c in q['clues']])[i], WHITE))
    add([], [para([(''.join(t for t, _ in parts), False)], 80) if tw(''.join(t for t, _ in parts), 80) > TW else combo(parts, 80), gap(10), arrow(q['opts'][q['ok']], 108, GRN)], 12)
    W_ = [i for i in range(4) if i != q['ok']]; done = []
    for i in W_:
        done.append(wrong('ABCD'[i], q['opts'][i], q['why'][i])); add([], list(done), 11)
    allw = [wrong('ABCD'[i], q['opts'][i], q['why'][i], i == q['ok']) for i in range(4)]
    add([], allw, 10)
    add([], [box(f"{'ABCD'[q['ok']]}. {q['opts'][q['ok']]}", 84, GRN, GRN, 20), gap(20)] + [row(l + ':', v) for l, v in q['mgmt']], 13)
    add([], [rule(l, r) for l, r in q['rule']], 14)
    with open(f'work/q{n}.txt', 'w') as f:
        for p, s in S: f.write(f"file '{os.path.basename(p)}'\nduration {s}\n")
        f.write(f"file '{os.path.basename(S[-1][0])}'\n")
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', f'work/q{n}.txt', '-vf', 'fps=24,format=yuv420p',
                    '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-tune', 'stillimage', '-movflags', '+faststart', out], check=True)
    return sum(s for _, s in S)
if __name__ == '__main__':
    from spec import Q
    for n in [int(x) for x in sys.argv[1:]] or range(1, len(Q)+1):
        t = build(Q[n-1], n, f'cervix_q{n}.mp4'); print(n, 'seconds', t)
