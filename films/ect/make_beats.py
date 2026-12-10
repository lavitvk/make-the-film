# spec.py -> beats_q{n}.json (picture/overlay plan + narration lines per beat)
import json, re
from spec import Q
NQ=len(Q)
ONES='zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split()
TENS='_ _ twenty thirty forty fifty sixty seventy eighty ninety'.split()
def w(n):
    n=int(n)
    if n<20: return ONES[n]
    if n<100: return TENS[n//10]+('' if n%10==0 else '-'+ONES[n%10])
    if n>=1000 and n%100==0 and n<10000 and n%1000: return w(n//100)+' hundred'
    if n>=1000: return w(n//1000)+' thousand'+('' if n%1000==0 else (' and ' if n%1000<100 else ' ')+w(n%1000))
    return ONES[n//100]+' hundred'+('' if n%100==0 else ' and '+w(n%100))
def speak(s):
    s=re.sub(r'<[^>]+>','',s)
    s=s.replace('…',',').replace('′',' minutes')
    s=re.sub(r'\b1 mg\b','1 milligram',s)
    s=re.sub(r'\b1 cm\b','1 centimetre',s)
    s=re.sub(r'(\d)\+(\d)',r'\1 plus \2',s)
    s=s.replace('0/5','zero fifths').replace('3b','three B')
    s=re.sub(r'(\d)/6\b',r'\1 out of 6',s).replace('+1','plus 1')
    s=re.sub(r'(\d+)/(\d+)',lambda m:m.group(1)+' over '+m.group(2),s)
    for a,b in [('angiotensin II','angiotensin two'),('/mL',' per millilitre'),('~','about '),('PAPP-A','pap A'),('β-hCG','beta H C G'),('hCG','H C G'),('E. coli','E coli'),('10⁵','one hundred thousand'),('Rh+','rhesus positive'),('Rh-','rhesus '),('µg','micrograms'),('DNA','D N A'),('ARBs','angiotensin receptor blockers'),('BMI','B M I'),('HbA1c','H b A one C'),('LMWH','low molecular weight heparin'),('NTD','neural tube defect'),('DOAC','D O A C'),('MMR','M M R'),('ACE','A C E'),('INR','I N R'),('PaCO₂','P a C O two'),('HCO₃','bicarbonate'),('SpO₂','oxygen saturation'),('µmol/L','micromoles per litre'),('mmol/L','millimoles per litre'),('g/dL','grams per decilitre'),('g/L','grams per litre'),('×','times'),('≈','about '),('%',' percent'),('↑',' up'),('↓',' down'),('→',', so'),('Graves’',"Graves'")]: s=s.replace(a,b)
    s=re.sub(r'(\d)/6\b',r'\1 out of 6',s)
    s=re.sub(r'\b([12]) h\b',r'\1 hour',s)
    for a,b in [('pH','P H'),('IUD','coil'),('IVF','I V F'),('Rh','rhesus'),('hCG','H C G'),('PMB','postmenopausal bleeding'),('PID','pelvic inflammatory disease'),('BV','bacterial vaginosis'),('CA-125','C A one two five'),('CA','C A'),('TVUS','transvaginal ultrasound'),('STI','sexually transmitted infection'),('HRT','H R T'),('SFH','fundal height'),('EFW','estimated fetal weight'),('AC','abdominal circumference'),('SGA','small for gestational age'),('FGR','fetal growth restriction'),('LGA','large for gestational age'),('UA','umbilical artery'),('MCA','middle cerebral artery'),('EDF','end-diastolic flow'),('CMV','C M V'),('CTG','C T G'),('MVP','deepest pool'),('ARM','amniotomy'),('RDS','respiratory distress syndrome'),('IVH','brain haemorrhage'),('MAS','meconium aspiration'),('EDD','due date'),('RR','breathing rate'),('qSOFA','quick sofa'),('ERPC','evacuation of retained products'),('MRSA','M R S A'),('GAS','group A strep'),('FBS','fetal blood sampling'),('CBT','C B T'),('LAM','lactational amenorrhoea'),('IUD','I U D'),('POP','progestogen-only pill'),('cm','centimetres'),('VBAC','V B A C'),('Hb','haemoglobin'),('CVS','C V S'),('NIPT','N I P T'),('Tdap','T dap'),('NRT','nicotine replacement'),('CRL','C R L'),('NT','nuchal translucency'),('IgG','I G G'),('CO','carbon monoxide'),('LMP','last menstrual period'),('UTI','urinary tract infection'),('fL','femtolitres'),('CKD','C K D'),('SLE','S L E'),('APS','A P S'),('SIDS','sudden infant death'),('UK','U K'),('US','U S'),('Rh','rhesus'),('MCV','M C V'),('BMI','B M I'),('TSH','T S H'),('T4','T four'),('GFR','G F R'),('OGTT','glucose tolerance test'),('GDM','gestational diabetes'),('hPL','H P L'),('VTE','V T E'),('CPR','C P R'),('ABG','blood gas'),('g','gram'),('PPH','P P H'),('mL','millilitres'),('IU','units'),('kg','kilograms'),('DIC','D I C'),('FFP','F F P'),('APTT','A P T T'),('PT','P T'),('AFE','amniotic fluid embolism'),
                ('TXA','tranexamic acid'),('IM','I M'),('IV','I V'),('BP','blood pressure'),('h','hours')]: s=re.sub(r'\b'+a+r'\b',b,s)
    for a,b in [('“',''),('”',''),('·',','),('°C',' degrees'),('/min',' per minute'),('CTG','C T G'),('PPROM','P PROM'),('GBS','G B S'),('NEC','N E C'),('QID','four times a day'),
                ('–',' to '),('≥','at least '),('&',' and '),('>','more than '),('<','less than '),('mg','milligrams'),(' h ',' hours '),(' wk',' weeks')]: s=s.replace(a,b)
    s=re.sub(r'(\d+)\.(\d)',lambda m:w(m.group(1))+' point '+' '.join(ONES[int(c)] for c in m.group(2)),s)
    s=re.sub(r'\d+',lambda m:w(m.group(0)),s)
    return re.sub(r'\s+',' ',s).strip()
CAMS=[[1.0,1.08,0,-40,0,-10],[1.08,1.0,-40,0,-10,0],[1.02,1.12,0,-50,0,-15],[1.1,1.02,-50,-10,-10,0]]
for q in Q:
    n=q['n']; B=[]; ci=[0]
    def beat(img,ov,lines,dim=0,**k):
        b=dict(img=img,cam=CAMS[ci[0]%4],ov=ov,lines=[speak(l) for l in lines],dim=dim,**k); ci[0]+=1; B.append(b)
    first=q['vig'][0][0][4:]
    beat(first,{'type':'title','n':n,'topic':q['topic']},[f"Ectopic pregnancy. Question {w(n)}. {q['topic']}."],dim=0.2,case=n)
    for img,items in q['vig']:
        beat(img[4:],{'type':'chips','items':[{'ic':c[0],'col':c[1],'txt':c[2],'l':i} for i,(_,c) in enumerate(items)]},[t for t,_ in items])
    L='ABCD'
    beat(q['img_q'],{'type':'options','q':q['q'],'opts':q['opts']},[q['q']]+[f"{L[i]}. {o}." for i,o in enumerate(q['opts'])],dim=0.6)
    a=q['ask']; beat(q['img_q'],{'type':'info','lbl':'Think first','big':a[1],'sub':a[2]},[a[0]],dim=0.35)
    cl=q['clues']; groups=[cl[i:i+3] for i in range(0,len(cl),3)]
    if len(groups)>1 and len(groups[-1])==1: groups[-2:]=[cl[:2],cl[2:4]] if len(cl)==4 else [cl[:3],cl[3:]]
    if len(cl)==4: groups=[cl[:2],cl[2:]]
    for gi,g in enumerate(groups):
        lines=[f"{c[0]}. {c[1]}." for c in g]
        if gi==0: lines[0]="Now focus on the clues. "+lines[0]
        beat(g[0][2],{'type':'clues','items':[[c[0],c[1],i] for i,c in enumerate(g)]},lines,dim=0.3)
    p=q['past']; beat(p[2],{'type':'info','lbl':'Past history','big':p[0],'sub':p[1]},[f"Past history: {p[0]}. {p[1]}."],dim=0.3)
    h=q['how']; beat(h[2],{'type':'info','lbl':h[0],'big':h[3],'sub':h[4]},[h[0],h[1]])
    o=q['organ']; beat(o[2],{'type':'info','lbl':'Organ involved','big':o[0][0].upper()+o[0][1:],'sub':'Key clue: '+o[1]},[f"Think of which organ is involved. Here, {o[0]} {o[3] if len(o)>3 else 'is'} involved. {o[1][0].upper()+o[1][1:]} is also an important clue."])
    m=q['mech']; beat(m[2],{'type':'info','lbl':'Underlying mechanism','big':m[0][0].upper()+m[0][1:],'sub':m[1]},[f"The underlying mechanism is {m[0]}. {m[1]}"])
    l=q['leads']; beat(l[4],{'type':'info','lbl':'It leads to','big':l[2],'sub':l[3],'acc':True},[f"It leads to {l[0]}.",l[1]])
    s=q['ans']; beat(s[2],{'type':'options','q':'Correct answer','opts':q['opts'],'ok':q['ok'],'reveal':True},[f"So, the correct answer is: {s[0]}. Which means, {s[1]}"],dim=0.6)
    for wi,(nm,why,line,img) in enumerate(q['wrong']):
        beat(img,{'type':'wrong1','name':nm,'why':why,'i':wi},[("Now, the other options. " if wi==0 else "")+line],dim=0.5)
    r=q['rule']; beat(r[4],{'type':'rule','items':[list(x) for x in r[0]],'res':r[1],'note':r[2]},[r[3]],dim=0.7)
    nxt=f"Next: question {w(n+1)}." if n<NQ else "That completes ectopic pregnancy. Remember: test for pregnancy, scan for location, resuscitate if unstable, and choose expectant, medical or surgical care by the criteria."
    beat(r[4],{'type':'outro','big':'Next' if n<NQ else 'Topic complete','acc':(f'Question {n+1} · {Q[n]["topic"]}' if n<NQ else 'Test · Scan · Stabilise · Treat')},[nxt],dim=0.5)
    json.dump(B,open(f'beats_q{n}.json','w'),ensure_ascii=False,indent=0)
    json.dump([l for b in B for l in b['lines']],open(f'lines_q{n}.json','w'),ensure_ascii=False,indent=0)
    print(n,len(B),'beats',sum(len(b['lines']) for b in B),'lines',sum(len(x.split()) for b in B for x in b['lines']),'words')
print(speak('“Hb 10.8” PaCO₂ 30 · HCO₃ 20 grade 2/6 75 g OGTT 1 h 10.4 > 77 µmol/L ↑ 50% T4')) #'“900 mL” · “pulse 118” 96/60 1200 mL 4.3 kg 3 h IV oxytocin 5 IU PT and APTT 1000 mL'))
