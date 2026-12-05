# Builds work/score.wav from work/events.json (same clock as the picture). numpy only.
import json, wave, numpy as np, sys, os
D=os.path.dirname(os.path.abspath(__file__))
ev=json.load(open(f'{D}/work/events.json')); T=ev['total']; SR=48000
N=int(T*SR); L=np.zeros(N); R=np.zeros(N)
t=np.arange(N)/SR
def add(sig,at,pan=0.0,g=1.0):
    i=int(at*SR); j=min(N,i+len(sig)); s=sig[:j-i]*g
    L[i:j]+=s*(1-max(0,pan)); R[i:j]+=s*(1+min(0,pan))
def env(n,a,d):  # attack/decay seconds
    x=np.arange(n)/SR; return np.minimum(1,x/max(a,1e-4))*np.exp(-x/d)
rng=np.random.default_rng(7)
def lp(x,k):  # simple one-pole low-pass, k in (0,1)
    y=np.empty_like(x); acc=0.0
    for i in range(len(x)): acc+=k*(x[i]-acc); y[i]=acc
    return y
# bed: soft low drone with slow breathing
bed=0.035*(np.sin(2*np.pi*55*t)+0.6*np.sin(2*np.pi*82.5*t)+0.3*np.sin(2*np.pi*110.3*t))*(0.75+0.25*np.sin(2*np.pi*t/9))
fade=np.minimum(1,np.minimum(t/2,(T-t)/3)); L+=bed*fade; R+=bed*fade
def tone(f,dur,a=0.005,d=0.3,harm=(1,0.3,0.1)):
    n=int(dur*SR); x=np.arange(n)/SR
    return sum(h*np.sin(2*np.pi*f*(k+1)*x) for k,h in enumerate(harm))*env(n,a,d)
noise=lp(rng.standard_normal(int(3*SR)),0.05)
for e in ev['events']:
    k=e['type']; at=e['t']
    if k=='whoosh':
        n=int(0.9*SR); x=np.arange(n)/SR; w=np.sin(np.pi*x/0.9)**2
        add(noise[:n]*w,at,0,0.22)
    elif k=='tick': add(tone(1320,0.25,0.002,0.05,(1,0.2)),at,0.3,0.10)
    elif k=='blip': add(tone(196,0.35,0.004,0.12,(1,0.4)),at,-0.2,0.16)
    elif k=='chime':
        for j,f in enumerate([523.25,659.25,783.99,1046.5]): add(tone(f,1.6,0.004,0.5),at+j*0.09,(j-1.5)*0.2,0.09)
    elif k=='bell': add(tone(880,2.5,0.003,0.9,(1,0.5,0.25,0.12)),at,0,0.07)
    elif k in ('swell','swellsoft'):
        n=int(2.4*SR); x=np.arange(n)/SR; w=np.sin(np.pi*x/2.4)
        s=noise[:n]*w*0.5+np.sin(2*np.pi*65*x)*w*0.6
        add(s,at,0,0.22 if k=='swell' else 0.08)
    elif k=='heart':
        b0,b1=e['bpm']; r0,r1=e['ramp']; x=at; end=at+e['dur']-0.5
        thump=np.sin(2*np.pi*58*np.arange(int(0.18*SR))/SR)*env(int(0.18*SR),0.004,0.04)
        while x<end:
            p=min(1,max(0,(x-r0)/(r1-r0))); bpm=b0+(b1-b0)*p
            add(thump,x,0,0.20); add(thump,x+0.12,0,0.12); x+=60/bpm
mix=np.stack([L,R],1)
peak=np.abs(mix).max(); mix=mix/peak*10**(-3/20)   # -3 dBFS sample peak; AAC can overshoot, measured later
w=wave.open(f'{D}/work/score.wav','wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
w.writeframes((mix*32767).astype('<i2').tobytes()); w.close()
print('score.wav', T, 's  raw peak', round(float(peak),3))
