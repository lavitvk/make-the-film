# Menopause vertical short: one beat = one 3D scene + its narration lines
import json, re
BEATS = [
 ('pelvis', ["This is your pelvis, the bony bowl that holds your womb.",
             "On each side sits an ovary, and it holds every egg you will ever have."]),
 ('ovary',  ["Each egg sleeps inside a tiny sac, called a follicle.",
             "Growing follicles make oestrogen, the hormone that keeps your periods, bones and skin healthy."]),
 ('deplete',["But you lose about a thousand follicles every single month.",
             "By around fifty-one, they run out, and the ovary shrinks."]),
 ('axis',   ["Your brain notices the oestrogen falling, and shouts louder.",
             "Follicle stimulating hormone climbs high, but the empty ovary cannot answer."]),
 ('calendar',["No period for twelve months, in a woman over forty-five, means menopause.",
             "It is a clinical diagnosis. No blood test is needed."]),
 ('flush',  ["Low oestrogen narrows your brain's thermostat.",
             "So a tiny rise in body heat triggers a hot flush, and at night, drenching sweats."]),
 ('tissue', ["The vaginal lining loses its layers, and becomes thin and dry.",
             "That means painful sex, itching, and urinary symptoms."]),
 ('bone',   ["Oestrogen also guards your bones.",
             "Without it, bone is eaten faster than it is rebuilt. That is osteoporosis, with fractures of the hip, wrist and spine."]),
 ('bleed',  ["Now the danger sign. Any bleeding after menopause is a red flag.",
             "Check the lining with an ultrasound and a biopsy, to rule out endometrial cancer."]),
 ('treat',  ["For hot flushes, hormone replacement therapy works best.",
             "If she still has a womb, always add a progestogen, to protect the lining."]),
 ('tip',    ["Exam tip. Periods stopped before forty? Check follicle stimulating hormone twice.",
             "That is premature ovarian insufficiency, not normal menopause."]),
]
KEY = set('pelvis womb ovary egg follicle oestrogen thousand fifty-one shrinks brain louder hormone twelve forty-five menopause clinical thermostat hot flush sweats thin dry bones osteoporosis fractures danger red flag biopsy cancer hormone progestogen protect forty twice premature'.split())
bad = re.compile(r'[0-9<>/≥≤→%°·₂≈–~µ]|[A-Z]{2,}')
lines = [l for _, ls in BEATS for l in ls]
for l in lines:
    assert not bad.search(l), l
json.dump(lines, open('lines.json', 'w'), indent=0)
json.dump([{'scene': s, 'lines': ls} for s, ls in BEATS], open('beats.json', 'w'), indent=1)
json.dump(sorted(KEY), open('key.json', 'w'))
print(len(BEATS), 'beats', len(lines), 'lines')
