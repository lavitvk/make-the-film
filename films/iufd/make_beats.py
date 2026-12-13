# spec.py -> beats_q{n}.json + lines_q{n}.json (stem-on-screen MCQ films)
import json, re, sys
from spec import Q
TOPIC = 'Fetal Death'
STOPIC = 'Fetal death'
NUM = 'one two three four five six seven eight nine ten'.split()
CAMS = [[1.0,1.08,0,-20,0,-8],[1.08,1.0,-20,0,-8,0],[1.02,1.1,0,-24,0,-10],[1.1,1.02,-24,-6,-10,0]]
def parse(stem):
    segs = []
    for si, s in enumerate(stem):
        for part in re.split(r'(\[[^\]]+\]\(p\d+\))', s + ' '):
            if not part: continue
            m = re.match(r'\[([^\]]+)\]\((p\d+)\)', part)
            segs.append([m.group(1), m.group(2), si] if m else [part, None, si])
    return segs
for q in Q:
    n = q['n']; B = []
    def beat(img, ov, lines):
        B.append(dict(img=img, cam=CAMS[len(B) % 4], ov=ov, lines=lines))
    first = q['clues'][0][1]
    beat(first, {'type': 'title', 'sub': q['topic']}, [f"{STOPIC}. Question {NUM[n-1]}. {q.get('stopic', q['topic'])}."])
    beat(first, {'type': 'read'}, q['read'])
    so = q.get('sopts', q['opts'])
    beat(first, {'type': 'opts'}, [f"{'ABCD'[i]}. {o}." for i, o in enumerate(so)])
    for i, (pid, img, lbl, big, sub, lines) in enumerate(q['clues']):
        beat(img, {'type': 'phrase', 'p': pid, 'lbl': lbl, 'big': big, 'sub': sub}, lines)
    c = q['concept']; w = q.get('why')
    if w and w[0] != c[0]:  # a 'why' tied to an earlier clue comes before the concept
        beat(w[1], {'type': 'phrase', 'p': w[0], 'lbl': w[2], 'big': w[3], 'sub': w[4]}, w[5])
    beat(c[1], {'type': 'concept', 'p': c[0], 'title': c[2], 'rows': c[3], 'hi': c[4]}, c[5])
    if w and w[0] == c[0]:
        beat(w[1], {'type': 'phrase', 'p': w[0], 'lbl': w[2], 'big': w[3], 'sub': w[4]}, w[5])
    a = q['answer']
    beat(a[1], {'type': 'answer', 'rings': a[0], 'big': f"{'ABCD'[q['ok']]} · {q['opts'][q['ok']]}", 'sub': a[2]}, a[3])
    m = q.get('mgmt')
    if m:
        beat(m[0], {'type': 'mgmt', 'title': 'Workup · Diagnosis · Treatment', 'rows': m[1]}, m[2])
    for o, img, pid, big, sub, lines in q['wrong']:
        beat(img, {'type': 'wrong', 'o': o, 'p': pid, 'big': big, 'sub': sub}, lines)
    r = q['rule']
    beat(r[2], {'type': 'rule', 'items': r[0], 'note': r[1]}, r[3])
    nxt = f"Next: question {NUM[n]}." if n < len(Q) else "That completes fetal death. Remember: only real time ultrasound confirms fetal death; offer every woman a Kleihauer test before birth; induce with mifepristone then misoprostol, aiming for vaginal birth; with sepsis, give I V antibiotics and deliver now; a retained fetus risks clotting failure, so check fibrinogen; one previous caesarean means lower dose misoprostol; cabergoline once suppresses milk if blood pressure is normal; always send the placenta, even when post-mortem is declined; antiphospholipid syndrome after a stillbirth needs aspirin plus heparin; and the next pregnancy needs consultant care, growth scans, and birth by thirty-nine weeks."
    beat(r[2], {'type': 'outro', 'big': 'Next' if n < len(Q) else 'Topic complete',
                'acc': f"Q{n+1} · {Q[n]['topic']}" if n < len(Q) else 'Confirm by scan · Kleihauer for all · mifepristone → misoprostol'}, [nxt])
    B[0].update(stem=parse(q['stem']), opts=q['opts'], ok=q['ok'], topic=TOPIC, n=n)
    json.dump(B, open(f'beats_q{n}.json', 'w'), ensure_ascii=False, indent=0)
    L = [l for b in B for l in b['lines']]
    json.dump(L, open(f'lines_q{n}.json', 'w'), ensure_ascii=False, indent=0)
    bad = [l for l in L if re.search(r'[0-9]|[A-Z]{2,}|[<>/≥≤→%°·₂≈–~µ]', l)]
    pids = {s[1] for s in B[0]['stem'] if s[1]}
    used = {b['ov'].get('p') for b in B if b['ov'].get('p')} | set(a[0])
    print(n, len(B), 'beats', len(L), 'lines', sum(len(x.split()) for x in L), 'words', 'BAD:' if bad else '', bad, 'missing pids:' if used - pids else '', used - pids)
