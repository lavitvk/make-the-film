# Stem-on-screen MCQ film: the full stem + options stay on the left; each key phrase is ringed,
# an arrow runs to a picture on the right, and a card explains what the phrase means.
# Spoken lines are written in words; screen text uses digits.  -> beats_q1.json, lines_q1.json
import json
N = 1
TOPIC = 'Postpartum haemorrhage'
# stem segments: (text, phrase id or None, sentence index)
STEM = [
 ('A ', None, 0), ('32-year-old woman, para 4', 'p1', 0), (', ', None, 0), ('delivered a 4.3 kg baby', 'p2', 0),
 (' vaginally ', None, 0), ('20 minutes ago', 'p3', 0), (' after a ', None, 0),
 ('22-hour labour that needed oxytocin augmentation', 'p4', 0), ('. ', None, 0),
 ('The ', None, 1), ('placenta was delivered complete', 'p5', 1), ('. ', None, 1),
 ('She now has ', None, 2), ('heavy vaginal bleeding, estimated at 900 mL', 'p6', 2), ('. ', None, 2),
 ('Her ', None, 3), ('pulse is 118/min and blood pressure is 96/60 mmHg', 'p7', 3), ('. ', None, 3),
 ('On abdominal examination the ', None, 4), ('uterus is soft, boggy and felt above the umbilicus', 'p8', 4), ('. ', None, 4),
 ('What is the most ', None, 5), ('likely cause', 'p9', 5), (' of the bleeding?', None, 5),
]
OPTS = ['Uterine atony', 'Genital tract laceration', 'Retained placental tissue', 'Coagulopathy']
OK = 0
CAMS = [[1.0,1.08,0,-20,0,-8],[1.08,1.0,-20,0,-8,0],[1.02,1.1,0,-24,0,-10],[1.1,1.02,-24,-6,-10,0]]
B = []
def beat(img, ov, lines, **k):
    B.append(dict(img=img, cam=CAMS[len(B) % 4], ov=ov, lines=lines, **k))

beat('delivery_bleed', {'type': 'title', 'big': TOPIC, 'sub': 'Read the stem · decode every clue'},
     ['Postpartum haemorrhage. One question, step by step. Read the stem with me, then we will decode every clue.'])
beat('delivery_bleed', {'type': 'read'}, [
 'A thirty-two year old woman, para four, delivered a four point three kilogram baby vaginally twenty minutes ago, after a twenty-two hour labour that needed oxytocin augmentation.',
 'The placenta was delivered complete.',
 'She now has heavy vaginal bleeding, estimated at nine hundred millilitres.',
 'Her pulse is one hundred and eighteen per minute, and her blood pressure is ninety-six over sixty.',
 'On abdominal examination, the uterus is soft, boggy, and felt above the umbilicus.',
 'What is the most likely cause of the bleeding?'])
beat('delivery_bleed', {'type': 'opts'}, ['A. Uterine atony.', 'B. Genital tract laceration.', 'C. Retained placental tissue.', 'D. Coagulopathy.'])

P = [  # (phrase, image, label, big, sub, spoken lines)
 ('p1', 'para4', 'Clue 1 · Parity', 'Para 4 = many births', 'Each pregnancy stretches the uterine muscle → it contracts less well → risk of atony',
  ['Now let us decode the clues. Para four means she has given birth four times.',
   'Every pregnancy stretches the uterine muscle. After many births it contracts less well, so high parity is a risk factor for uterine atony.']),
 ('p2', 'big_baby', 'Clue 2 · Baby weight', '4.3 kg = big baby', 'Macrosomia over-stretches the uterus → over-stretched muscle contracts poorly',
  ['A four point three kilogram baby is a big baby. We call it macrosomia.',
   'A big baby over-stretches the uterus, and over-stretched muscle contracts poorly. Another risk factor for atony.']),
 ('p3', 'birth_clock', 'Clue 3 · Timing', '20 minutes = primary PPH', 'Bleeding within 24 hours of birth is primary PPH. In the first hours, think of a uterus that is not contracting',
  ['Twenty minutes ago tells us the timing.',
   'Bleeding within twenty-four hours of birth is primary postpartum haemorrhage. Early heavy bleeding usually means the uterus is not contracting.']),
 ('p4', 'long_labour', 'Clue 4 · Labour', 'Long labour + oxytocin = tired uterus', 'A 22-hour labour exhausts the muscle; long oxytocin use makes its receptors less responsive',
  ['A twenty-two hour labour is prolonged, and it needed oxytocin to keep it going.',
   'The uterine muscle is exhausted, and long oxytocin exposure makes its receptors less responsive. So after birth, the uterus may fail to contract.']),
 ('p5', 'placenta_dish', 'Clue 5 · Placenta', 'Complete = nothing left inside', 'The placenta was checked and is complete → retained tissue is unlikely',
  ['The placenta was delivered complete.',
   'Nothing is left inside the uterus, so retained placental tissue becomes unlikely. Keep this clue for later.']),
 ('p6', 'blood_measure', 'Clue 6 · Blood loss', '900 mL = PPH', 'PPH = blood loss of 500 mL or more after a vaginal birth',
  ['Heavy bleeding, estimated at nine hundred millilitres.',
   'After a vaginal birth, a blood loss of five hundred millilitres or more is postpartum haemorrhage. So this is a true P P H.']),
 ('p7', 'bp_patient', 'Clue 7 · Vital signs', 'Pulse 118 · BP 96/60 = shock', 'Fast pulse + low BP = she is losing circulating volume. Pulse higher than systolic BP is a danger sign',
  ['Pulse one hundred and eighteen, blood pressure ninety-six over sixty.',
   'A fast pulse with a low blood pressure means she is going into haemorrhagic shock. When the pulse is higher than the systolic pressure, treat it as an emergency.']),
 ('p8', 'boggy', 'Clue 8 · The key clue', 'Soft, boggy, high uterus = NOT contracted', 'A contracted uterus is firm and at or below the umbilicus. Soft and high = atony',
  ['This is the key clue. The uterus is soft, boggy, and above the umbilicus.',
   'After birth, a well contracted uterus feels firm, and sits at or below the umbilicus. A soft, high uterus is not contracting. That is uterine atony.']),
]
for pid, img, lbl, big, sub, lines in P:
    beat(img, {'type': 'phrase', 'p': pid, 'lbl': lbl, 'big': big, 'sub': sub}, lines)
beat('ligatures', {'type': 'phrase', 'p': 'p8', 'lbl': 'Why a soft uterus bleeds', 'big': 'Muscle = living ligatures',
     'sub': 'Contracted fibres squeeze the placental-bed vessels shut. Relaxed fibres leave them open → bleeding'},
     ['Why does a soft uterus bleed? After delivery, the uterine muscle fibres contract and squeeze the blood vessels of the placental bed shut, like living ligatures.',
      'If the muscle stays relaxed, those vessels stay open, and she keeps bleeding.'])
beat('four_ts', {'type': 'cause', 'p': 'p9', 'items': [['Tone', 'uterine atony', '~70%'], ['Trauma', 'tears, laceration', '~20%'],
     ['Tissue', 'retained placenta', '~10%'], ['Thrombin', 'clotting problem', '<1%']]},
     ['The question asks for the most likely cause. Remember the four Ts of postpartum haemorrhage.',
      'Tone, meaning uterine atony, causes about seventy percent of cases. Trauma about twenty percent. Tissue about ten percent. And thrombin, a clotting problem, less than one percent.'])
beat('boggy', {'type': 'answer', 'rings': ['p1', 'p2', 'p4', 'p8'], 'big': 'A · Uterine atony',
     'sub': 'Para 4 + big baby + long oxytocin labour + soft boggy uterus above the umbilicus → the uterus has failed to contract'},
     ['So the answer is A, uterine atony.',
      'High parity, a big baby, a long labour with oxytocin, and a soft, boggy uterus above the umbilicus, all point to a uterus that has failed to contract.'])
W = [
 (1, 'repair', 'p8', 'Trauma bleeds with a FIRM uterus', 'Tears bleed even when the uterus is well contracted. Here it is soft → trauma is not the main cause (still check for tears)',
  ['Now, why are the others wrong? B, genital tract laceration.',
   'A tear bleeds even when the uterus is firm and well contracted. Here the uterus is soft, so trauma is not the main cause. Still, always examine for tears.']),
 (2, 'placenta_dish', 'p5', 'The placenta was complete', 'No missing cotyledon or membranes → no retained tissue',
  ['C, retained placental tissue.', 'The stem tells us the placenta was delivered complete. Nothing was left behind, so this is unlikely.']),
 (3, 'oozing', None, 'No clue of a clotting problem', 'Expect oozing from drip sites, blood that will not clot, and a trigger such as abruption, pre-eclampsia or massive transfusion',
  ['D, coagulopathy.', 'It is rare. You would expect oozing from drip sites, blood that does not clot, and a trigger such as abruption, pre-eclampsia, or massive transfusion. Nothing in this stem suggests it.']),
]
for i, img, pid, big, sub, lines in W:
    beat(img, {'type': 'wrong', 'o': i, 'p': pid, 'big': big, 'sub': sub}, lines)
beat('massage', {'type': 'rule', 'items': [['Soft, boggy uterus', 'TONE', '#10b981'], ['Firm uterus, still bleeding', 'TRAUMA', '#f59e0b'],
     ['Placenta incomplete', 'TISSUE', '#8b5cf6'], ['Oozing, no clots', 'THROMBIN', '#ef4444']], 'note': 'Atony first step: rub up the uterus + give oxytocin'},
     ['Remember it like this. Soft, boggy uterus: tone. Firm uterus, but still bleeding: trauma. Placenta incomplete: tissue. Oozing blood that will not clot: thrombin.',
      'And for atony, the first step is to rub up the uterus and give oxytocin.'])
beat('firm_uterus', {'type': 'outro', 'big': 'Soft uterus after birth?', 'acc': 'Think TONE first'},
     ['That completes this question. A soft uterus after birth? Think tone first.'])

B[0]['stem'] = STEM; B[0]['opts'] = OPTS; B[0]['ok'] = OK; B[0]['topic'] = TOPIC
json.dump(B, open(f'beats_q{N}.json', 'w'), ensure_ascii=False, indent=0)
json.dump([l for b in B for l in b['lines']], open(f'lines_q{N}.json', 'w'), ensure_ascii=False, indent=0)
print(len(B), 'beats', sum(len(b['lines']) for b in B), 'lines', sum(len(x.split()) for b in B for x in b['lines']), 'words')
