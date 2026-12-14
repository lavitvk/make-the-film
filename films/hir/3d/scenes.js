// Procedural three.js medical scenes. Every scene is a pure function of local time `lt`
// (seconds since its beat started) so frame-by-frame rendering is deterministic.
import * as THREE from './three.module.min.js';

const C = { rose:0xe8798f, roseDk:0xb84a63, coral:0xf4a28c, cream:0xfbe9dc, navy:0x13214a, skin:0xf2c4a8,
  red:0xd9374b, blood:0xb3122e, teal:0x2dd4bf, gold:0xffd166, purple:0xa78bfa, blue:0x60a5fa, green:0x34d399 };
const cl=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)), sm=(a,b,x)=>{x=cl((x-a)/(b-a));return x*x*(3-2*x);};
const rnd=s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};
const hash=n=>{const x=Math.sin(n*127.1+311.7)*43758.5453;return x-Math.floor(x);};
const V=(x,y,z)=>new THREE.Vector3(x,y,z);

function std(color,o={}){return new THREE.MeshPhysicalMaterial(Object.assign({color,roughness:.45,metalness:0,clearcoat:.35,clearcoatRoughness:.4},o));}
function glass(color,op=.25,o={}){return new THREE.MeshPhysicalMaterial(Object.assign({color,roughness:.08,transparent:true,opacity:op,depthWrite:false,clearcoat:1},o));}
function glow(color,op=1){return new THREE.MeshBasicMaterial({color,transparent:true,opacity:op,depthWrite:false,blending:THREE.AdditiveBlending});}

// ---------- shared stage: background, lights, soft floor shadow
function bgTex(){const c=document.createElement('canvas');c.width=c.height=512;const g=c.getContext('2d');
  const r=g.createRadialGradient(256,210,20,256,256,380);r.addColorStop(0,'#2c4483');r.addColorStop(.55,'#172a5e');r.addColorStop(1,'#0b1430');
  g.fillStyle=r;g.fillRect(0,0,512,512);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t;}
function shadowTex(){const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d');
  const r=g.createRadialGradient(128,128,0,128,128,128);r.addColorStop(0,'rgba(0,0,0,.55)');r.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=r;g.fillRect(0,0,256,256);return new THREE.CanvasTexture(c);}
let BG=null, SH=null;
function stage(){
  const s=new THREE.Scene(); BG=BG||bgTex(); SH=SH||shadowTex(); s.background=BG;
  s.add(new THREE.HemisphereLight(0xfff1f4,0x1a2550,1.1));
  const d=new THREE.DirectionalLight(0xfff0e0,2.4); d.position.set(3,5,4); s.add(d);
  const r=new THREE.DirectionalLight(0x8fb4ff,1.6); r.position.set(-4,2,-3); s.add(r);
  const f=new THREE.DirectionalLight(0xffd6e0,.6); f.position.set(0,-2,5); s.add(f);
  return s;}
function floor(s,y,w=4,d=2.2){const m=new THREE.Mesh(new THREE.PlaneGeometry(w,d),new THREE.MeshBasicMaterial({map:SH,transparent:true,depthWrite:false}));m.rotation.x=-Math.PI/2;m.position.y=y;s.add(m);return m;}

// ---------- text label sprite with leader line
function label(text,{color='#ffffff',bg='rgba(11,20,48,.82)',border='#ffd166',size=.32}={}){
  const c=document.createElement('canvas'),g=c.getContext('2d'),fs=64; g.font=`800 ${fs}px Inter, sans-serif`;
  const w=Math.ceil(g.measureText(text).width)+64; c.width=w; c.height=104;
  g.font=`800 ${fs}px Inter, sans-serif`; g.fillStyle=bg; g.strokeStyle=border; g.lineWidth=6;
  g.beginPath(); g.roundRect(4,4,w-8,96,44); g.fill(); g.stroke(); g.fillStyle=color; g.textBaseline='middle'; g.fillText(text,32,56);
  const t=new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace; t.anisotropy=4;
  const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:t,transparent:true,depthTest:false,depthWrite:false}));
  sp.scale.set(size*w/104,size,1); sp.renderOrder=10; return sp;}
function tag(s,text,at,pos,opt={}){ // label at `pos` pointing to `at`
  if(!text) return {set(){}};
  const sp=label(text,opt); sp.position.copy(pos); s.add(sp);
  const geo=new THREE.BufferGeometry().setFromPoints([at.clone(),pos.clone()]);
  const ln=new THREE.Line(geo,new THREE.LineBasicMaterial({color:opt.border||0xffd166,transparent:true,depthTest:false})); ln.renderOrder=9; s.add(ln);
  const dot=new THREE.Mesh(new THREE.SphereGeometry(.045,12,8),new THREE.MeshBasicMaterial({color:opt.border||0xffd166,transparent:true,depthTest:false})); dot.position.copy(at); dot.renderOrder=9; s.add(dot);
  return {set(o){sp.material.opacity=o;ln.material.opacity=o;dot.material.opacity=o;sp.visible=ln.visible=dot.visible=o>0.01;}};}

// ---------- reusable models
function brain(){
  const g=new THREE.Group(), m=std(0xf0a7b4,{roughness:.6,clearcoat:.5});
  const geo=new THREE.SphereGeometry(1,160,120), p=geo.attributes.position, v=new THREE.Vector3();
  for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);const n=v.clone().normalize();
    const f=1+.055*Math.sin(9*n.x+2.1*Math.sin(7*n.y))*Math.sin(8*n.y+1.3)*Math.sin(10*n.z+.7)+.03*Math.sin(17*n.y+5*n.z);
    v.copy(n.multiplyScalar(f)); p.setXYZ(i,v.x,v.y,v.z);} geo.computeVertexNormals();
  for(const sx of [-1,1]){const h=new THREE.Mesh(geo,m); h.scale.set(.62,.78,1.05); h.position.x=sx*.36; g.add(h);}
  const cb=new THREE.Mesh(new THREE.SphereGeometry(.42,32,20),std(0xe58c9d,{roughness:.7})); cb.scale.set(1.3,.6,.8); cb.position.set(0,-.62,-.62); g.add(cb);
  const st=new THREE.Mesh(new THREE.CylinderGeometry(.13,.09,.7,16),std(0xe58c9d)); st.position.set(0,-.9,-.3); st.rotation.x=.35; g.add(st);
  return g;}
function sparks(parent,n=10,seed=7,R=1.05){ // lightning bolts over a brain, fire(intensity,lt)
  const r=rnd(seed), bolts=[], lights=[];
  for(let i=0;i<n;i++){const a=r()*Math.PI*2,b=(r()-.3)*1.2, dir=V(Math.cos(a)*Math.cos(b)*.7,Math.sin(b)*.8,Math.sin(a)*Math.cos(b));
    const pts=[]; let q=dir.clone().multiplyScalar(R*.55); for(let k=0;k<6;k++){pts.push(q.clone()); q=q.clone().add(dir.clone().multiplyScalar(.12)).add(V(r()-.5,r()-.5,r()-.5).multiplyScalar(.16));}
    const mesh=new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),24,.022,6),glow(0xfff3a3)); parent.add(mesh); bolts.push(mesh);
    const halo=new THREE.Mesh(new THREE.SphereGeometry(.16,12,8),glow(0xffd166,.6)); halo.position.copy(pts[5]); parent.add(halo); bolts.push(halo);}
  const L=new THREE.PointLight(0xfff0a0,0,6); L.position.set(0,.4,1.4); parent.add(L);
  return {fire(I,lt){for(let i=0;i<bolts.length;i++){const k=i>>1, on=hash(Math.floor(lt*9)*13+k)<I*.75; bolts[i].visible=on&&I>.02; bolts[i].material.opacity=(i%2?.55:1)*cl(I*1.4);}
    L.intensity=I*(4+3*Math.sin(lt*31));}};}
function uterus(){
  const g=new THREE.Group(), pts=[];
  const prof=[[0,-2.05],[.28,-2.05],[.34,-1.75],[.38,-1.4],[.7,-1.05],[1.12,-.6],[1.38,-.05],[1.44,.45],[1.36,.95],[1.1,1.38],[.7,1.66],[.3,1.78],[0,1.8]];
  for(const [x,y] of prof) pts.push(new THREE.Vector2(x,y));
  const cut=Math.PI*.62, out=new THREE.LatheGeometry(pts,96,cut*.5,Math.PI*2-cut);
  g.add(new THREE.Mesh(out,std(C.rose,{side:THREE.FrontSide,roughness:.55})));
  const inn=new THREE.Mesh(out,std(0x9c3a55,{side:THREE.BackSide,roughness:.7})); inn.scale.setScalar(.985); g.add(inn);
  const fl=new THREE.Mesh(new THREE.SphereGeometry(1.25,40,30),glass(0x9fd8ff,.16)); fl.scale.set(1,1.18,1); fl.position.y=.25; g.add(fl);
  const pl=new THREE.Mesh(new THREE.SphereGeometry(.62,32,20),std(0x8e1f3c,{roughness:.8})); pl.scale.set(1,.32,.85); pl.position.set(.35,1.38,-.35); pl.rotation.z=-.35; g.add(pl);
  return {g,placenta:pl.position.clone()};}
function fetus(){
  const g=new THREE.Group(), m=std(C.skin,{roughness:.5,clearcoat:.6});
  const head=new THREE.Mesh(new THREE.SphereGeometry(.42,40,30),m); head.position.set(0,-.55,0); g.add(head);
  const body=new THREE.Mesh(new THREE.SphereGeometry(.4,40,30),m); body.scale.set(.95,1.3,.9); body.position.set(.08,.2,.05); body.rotation.z=-.25; g.add(body);
  const limb=(x,y,z,rx,rz,len=.42)=>{const l=new THREE.Mesh(new THREE.CapsuleGeometry(.09,len,6,12),m);l.position.set(x,y,z);l.rotation.set(rx,0,rz);g.add(l);return l;};
  limb(-.25,-.05,.3,1.1,.5); limb(.25,-.1,.32,1.2,-.4);
  limb(.2,.68,.3,1.4,-.9,.5); limb(-.12,.66,.34,1.5,.8,.5);
  const eye=new THREE.Mesh(new THREE.SphereGeometry(.035,10,8),std(0x5a3340)); eye.position.set(-.18,-.58,.38); g.add(eye);
  return {g,belly:V(.05,.15,.38)};}
function cord(s,a,b,seed=3,rad=.06){const r=rnd(seed),pts=[];for(let i=0;i<=8;i++){const u=i/8,p=a.clone().lerp(b,u);p.add(V(Math.sin(u*9)*.18,(r()-.5)*.1,Math.cos(u*9)*.18*(1-u)));pts.push(p);}
  const m=new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),80,rad,10),std(0xc9d6f2,{roughness:.3,clearcoat:1}));s.add(m);return m;}
function gauge(){
  const g=new THREE.Group();
  const rim=new THREE.Mesh(new THREE.TorusGeometry(1,.08,16,64),std(0xdfe6f5,{metalness:.6,roughness:.25})); g.add(rim);
  const face=new THREE.Mesh(new THREE.CircleGeometry(1,64),std(0xfdf6ef,{roughness:.8})); face.position.z=-.02; g.add(face);
  const A0=Math.PI*1.25, SPAN=Math.PI*1.5, ang=v=>A0-SPAN*v/240;
  const arc=(v0,v1,col)=>{const r=new THREE.Mesh(new THREE.RingGeometry(.72,.88,48,1,ang(v1),ang(v0)-ang(v1)),new THREE.MeshBasicMaterial({color:col}));r.position.z=.005;g.add(r);};
  arc(0,140,0x34d399); arc(140,160,0xfbbf24); arc(160,240,0xef4444);
  for(let v=0;v<=240;v+=20){const t=new THREE.Mesh(new THREE.BoxGeometry(.03,.12,.01),new THREE.MeshBasicMaterial({color:0x13214a}));const a=ang(v);t.position.set(Math.cos(a)*.64,Math.sin(a)*.64,.01);t.rotation.z=a-Math.PI/2;g.add(t);}
  const nd=new THREE.Group(); const n=new THREE.Mesh(new THREE.BoxGeometry(.05,.8,.04),std(0x13214a)); n.position.y=.38; nd.add(n);
  const hub=new THREE.Mesh(new THREE.CylinderGeometry(.09,.09,.06,24),std(0x13214a)); hub.rotation.x=Math.PI/2; nd.add(hub); nd.position.z=.04; g.add(nd);
  return {g,set(v){nd.rotation.z=ang(v)-Math.PI/2;}};}
function kidney(){
  const geo=new THREE.SphereGeometry(1,48,32), p=geo.attributes.position, v=new THREE.Vector3();
  for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i); const dent=Math.exp(-((v.y*v.y)/.18))*Math.max(0,-v.x)*.45; v.x+=dent; p.setXYZ(i,v.x*.62,v.y,v.z*.42);} geo.computeVertexNormals();
  return new THREE.Mesh(geo,std(0xb5485a,{roughness:.5,clearcoat:.6}));}
function ivBag(){
  const g=new THREE.Group();
  const bag=new THREE.Mesh(new THREE.CapsuleGeometry(.42,.7,8,24),glass(0xe6f6ff,.35)); bag.scale.set(1,1,.38); g.add(bag);
  const fl=new THREE.Mesh(new THREE.CapsuleGeometry(.36,.45,8,24),glass(0x5eead4,.55)); fl.scale.set(1,1,.3); fl.position.y=-.12; g.add(fl);
  const port=new THREE.Mesh(new THREE.CylinderGeometry(.06,.06,.22,12),std(0xffffff)); port.position.y=-.86; g.add(port);
  const ch=new THREE.Mesh(new THREE.CylinderGeometry(.11,.11,.36,20),glass(0xffffff,.35)); ch.position.y=-1.16; g.add(ch);
  const hk=new THREE.Mesh(new THREE.TorusGeometry(.1,.025,8,20),std(0xdfe6f5,{metalness:.7})); hk.position.y=.98; g.add(hk);
  return g;}
function syringe(fill=0xfbbf24){
  const g=new THREE.Group();
  const bar=new THREE.Mesh(new THREE.CylinderGeometry(.2,.2,1.6,28,1,true),glass(0xffffff,.32,{side:THREE.DoubleSide})); g.add(bar);
  const liq=new THREE.Mesh(new THREE.CylinderGeometry(.17,.17,1,24),glass(fill,.75)); g.add(liq);
  const pl=new THREE.Group(); const rod=new THREE.Mesh(new THREE.CylinderGeometry(.05,.05,1.5,12),std(0xe5e7eb)); rod.position.y=.75; pl.add(rod);
  const tip=new THREE.Mesh(new THREE.CylinderGeometry(.18,.18,.08,24),std(0x1f2937)); pl.add(tip);
  const thumb=new THREE.Mesh(new THREE.CylinderGeometry(.3,.3,.05,24),std(0xe5e7eb)); thumb.position.y=1.5; pl.add(thumb); g.add(pl);
  const hub=new THREE.Mesh(new THREE.CylinderGeometry(.08,.14,.16,16),std(0x93c5fd)); hub.position.y=-.88; g.add(hub);
  const nd=new THREE.Mesh(new THREE.CylinderGeometry(.015,.015,.7,8),std(0xd1d5db,{metalness:.9,roughness:.2})); nd.position.y=-1.31; g.add(nd);
  return {g,set(u){ const len=1.5*(1-u)+.05; liq.scale.y=len; liq.position.y=-.8+len/2; pl.position.y=-.8+len;}};}
function baby(){const g=new THREE.Group(),m=std(C.skin,{clearcoat:.6});
  const h=new THREE.Mesh(new THREE.SphereGeometry(.3,32,24),m); h.position.y=.32; g.add(h);
  const b=new THREE.Mesh(new THREE.CapsuleGeometry(.24,.3,8,16),std(0xfcd5e0)); b.position.y=-.15; g.add(b); return g;}
function lungs(){const g=new THREE.Group(),m=std(0xf19aaa,{roughness:.6});
  for(const s of [-1,1]){const l=new THREE.Mesh(new THREE.SphereGeometry(.32,32,20),m); l.scale.set(.75,1.15,.6); l.position.x=s*.27; g.add(l);}
  const tr=new THREE.Mesh(new THREE.CylinderGeometry(.06,.06,.4,12),std(0xf4c7d0)); tr.position.y=.45; g.add(tr); return g;}
function heart(){const g=new THREE.Group(),m=std(0xe23b55,{clearcoat:.8});
  for(const s of [-1,1]){const l=new THREE.Mesh(new THREE.SphereGeometry(.24,32,20),m); l.position.set(s*.17,.1,0); g.add(l);}
  const c=new THREE.Mesh(new THREE.ConeGeometry(.36,.55,32),m); c.rotation.z=Math.PI; c.position.y=-.22; g.add(c); return g;}
function flowParticles(s,curve,n,color,size=.06,seed=1){const ps=[];for(let i=0;i<n;i++){const m=new THREE.Mesh(new THREE.SphereGeometry(size,12,8),glow(color,.95));s.add(m);ps.push(m);}
  return {set(lt,speed=.08,op=1){for(let i=0;i<n;i++){const u=((i/n)+lt*speed)%1;ps[i].position.copy(curve.getPointAt(u));ps[i].material.opacity=op*Math.min(1,u*8,(1-u)*8);}}};}
function camOrbit(cam,lt,{r=6,y=.4,a0=0,amp=.35,spd=.09,look=V(0,0,0)}={}){const a=a0+Math.sin(lt*spd)*amp;cam.position.set(Math.sin(a)*r,y+Math.sin(lt*spd*.7)*.15,Math.cos(a)*r);cam.lookAt(look);}
const fadeIn=(lt,t0,d=1)=>sm(t0,t0+d,lt);

// ---------- scenes ----------------------------------------------------------
const SCENES={
  // pregnant uterus, cut-away, fetus head-down
  pregnancy(a){const s=stage(),cam=new THREE.PerspectiveCamera(32,660/372,.1,100); floor(s,-2.2,5,3);
    const U=uterus(); s.add(U.g); const F=fetus(); F.g.position.set(-.05,.05,.05); s.add(F.g);
    cord(s,U.placenta.clone().add(V(-.1,-.15,.2)),F.belly.clone().add(F.g.position));
    const t1=tag(s,a[0]||'Fetus',V(-.1,.3,.45),V(-2.3,.8,.6)), t2=tag(s,'Placenta',U.placenta.clone().add(V(0,0,.3)),V(2.0,1.9,.4)), t3=tag(s,'Cervix',V(0,-1.95,.25),V(1.7,-1.6,.6));
    return {cam,s,update(lt){camOrbit(cam,lt,{r:8.4,y:.9,a0:.15,amp:.28,look:V(0,-.1,0)}); F.g.rotation.z=Math.sin(lt*.6)*.04; F.g.position.y=.05+Math.sin(lt*.9)*.02;
      t1.set(fadeIn(lt,.8)); t2.set(fadeIn(lt,1.8)); t3.set(fadeIn(lt,2.8));}};},
  // brain firing, EEG spikes
  seizure(a){const s=stage(),cam=new THREE.PerspectiveCamera(32,660/372,.1,100); floor(s,-1.25,4,2.4);
    const B=brain(); s.add(B); const sp=sparks(B,12,11);
    const eeg=[];const N=120;for(let i=0;i<N;i++)eeg.push(V(-2.6+5.2*i/(N-1),-1.55,.6));const geo=new THREE.BufferGeometry().setFromPoints(eeg);
    const line=new THREE.Line(geo,new THREE.LineBasicMaterial({color:0xffd166})); s.add(line);
    const t1=tag(s,a[0]||'Whole cortex firing',V(.3,.75,.6),V(1.5,1.4,.5));
    return {cam,s,update(lt){camOrbit(cam,lt,{r:6.6,y:.5,a0:.25,amp:.3,look:V(0,-.15,0)});
      B.rotation.y=Math.sin(lt*.25)*.4+Math.sin(lt*37)*.012; B.position.x=Math.sin(lt*43)*.012; sp.fire(1,lt);
      const p=geo.attributes.position; for(let i=0;i<N;i++){const x=i/N*14-lt*4; p.setY(i,-1.55+.28*Math.sin(x*5)*(.5+.5*Math.sin(x*1.3))+((hash(Math.floor(x*6))>.6)?.25:0)*Math.sign(Math.sin(x*11)));} p.needsUpdate=true;
      t1.set(fadeIn(lt,1));}};},
  // severe BP + proteinuria: gauge + kidney leaking protein
  bp(a){const s=stage(),cam=new THREE.PerspectiveCamera(32,660/372,.1,100); floor(s,-1.5,6,2.4);
    const G=gauge(); G.g.position.set(-1.35,.15,0); G.g.rotation.y=.25; s.add(G.g);
    const K=kidney(); K.position.set(1.3,.35,0); K.rotation.y=-.4; s.add(K);
    const ur=new THREE.CatmullRomCurve3([V(1.05,.2,.25),V(1,-.5,.3),V(1.2,-1.05,.3)]); s.add(new THREE.Mesh(new THREE.TubeGeometry(ur,40,.05,8),std(0xf3d1a0)));
    const cup=new THREE.Mesh(new THREE.CylinderGeometry(.32,.26,.5,28,1,true),glass(0xffffff,.3,{side:THREE.DoubleSide})); cup.position.set(1.2,-1.25,.3); s.add(cup);
    const pee=new THREE.Mesh(new THREE.CylinderGeometry(.29,.25,1,28),glass(0xfde047,.7)); pee.position.set(1.2,-1.45,.3); s.add(pee);
    const pr=flowParticles(s,ur,9,0xfde68a,.07);
    const t1=tag(s,a[0]||'168/112',V(-1.35,-.35,.2),V(-1.4,-1.25,.6),{border:'#ef4444'}), t2=tag(s,a[1]||'Protein leaks',V(1.3,.9,.3),V(1.9,1.5,.4));
    return {cam,s,update(lt){camOrbit(cam,lt,{r:7.2,y:.3,a0:0,amp:.22,look:V(0,-.1,0)});
      const v=lt<1?40:40+(168-40)*sm(1,3.2,lt)+Math.sin(lt*7)*2*sm(3,4,lt); G.set(v);
      pr.set(lt,.12); const f=sm(1.5,9,lt); pee.scale.y=.05+.3*f; pee.position.y=-1.48+.15*f; K.scale.setScalar(1+Math.sin(lt*6)*.015);
      t1.set(fadeIn(lt,2.6)); t2.set(fadeIn(lt,3.6));}};},
  // pathophysiology: placenta -> vessel spasm -> brain fits (+BP, protein)
  pathway(a){const s=stage(),cam=new THREE.PerspectiveCamera(32,660/372,.1,100); floor(s,-1.4,7,2.4);
    const pl=new THREE.Mesh(new THREE.SphereGeometry(.7,32,20),std(0x8e1f3c,{roughness:.8})); pl.scale.set(1,.35,1); pl.position.set(-2.4,-.6,0); s.add(pl);
    const B=brain(); B.scale.setScalar(.75); B.position.set(2.3,.35,0); s.add(B); const sp=sparks(B,10,5);
    const curve=new THREE.CatmullRomCurve3([V(-2.2,-.4,0),V(-1.2,.6,.2),V(0,-.1,.3),V(1.1,.9,.2),V(1.9,.4,0)]);
    const segs=[];for(let i=0;i<26;i++){const u=i/26,p=curve.getPointAt(u+1/52),tg=curve.getTangentAt(u+1/52);
      const m=new THREE.Mesh(new THREE.CylinderGeometry(.17,.17,curve.getLength()/26*1.02,20,1,true),glass(C.red,.45,{side:THREE.DoubleSide}));
      m.position.copy(p); m.quaternion.setFromUnitVectors(V(0,1,0),tg); s.add(m); segs.push(m);}
    const tox=flowParticles(s,curve,16,0xc4b5fd,.065);
    const t1=tag(s,'Placenta',V(-2.4,-.4,.3),V(-2.5,.9,.4)), t2=tag(s,'Vessel spasm',V(0,-.1,.4),V(-.2,-1.15,.6)), t3=tag(s,a[0]||'Brain → fit',V(2.3,.9,.3),V(1.2,1.7,.4));
    return {cam,s,update(lt){camOrbit(cam,lt,{r:8.6,y:.5,a0:0,amp:.18,look:V(0,0,0)});
      segs.forEach((m,i)=>{const sq=1-.45*Math.exp(-Math.pow((i-13)/4,2))*(.6+.4*Math.sin(lt*2.2)); m.scale.set(sq,1,sq);});
      tox.set(lt,.07); sp.fire(sm(3,5,lt),lt); B.rotation.y=-.5+Math.sin(lt*.3)*.2;
      t1.set(fadeIn(lt,.6)); t2.set(fadeIn(lt,1.8)); t3.set(fadeIn(lt,3.2));}};},
  // IV magnesium: drip -> vein -> brain calms
  magnesium(a){const s=stage(),cam=new THREE.PerspectiveCamera(32,660/372,.1,100); floor(s,-1.45,7,2.4);
    const bag=ivBag(); bag.position.set(-2.3,.85,0); s.add(bag);
    const arm=new THREE.Mesh(new THREE.CapsuleGeometry(.32,2.2,8,24),std(C.skin,{clearcoat:.4})); arm.rotation.z=Math.PI/2; arm.position.set(-.3,-1.05,.1); s.add(arm);
    const vein=new THREE.Mesh(new THREE.CylinderGeometry(.06,.06,2.2,12),std(0x6d7fd6)); vein.rotation.z=Math.PI/2; vein.position.set(-.3,-.78,.18); s.add(vein);
    const line=new THREE.CatmullRomCurve3([V(-2.3,-.5,0),V(-2.1,-1.1,.15),V(-1.6,-.6,.25),V(-1.2,-.8,.22)]); s.add(new THREE.Mesh(new THREE.TubeGeometry(line,60,.035,8),glass(0xffffff,.6)));
    const B=brain(); B.scale.setScalar(.72); B.position.set(1.85,.45,0); s.add(B); const sp=sparks(B,10,9);
    const ions=flowParticles(s,line,8,0x5eead4,.07); const toB=new THREE.CatmullRomCurve3([V(-1.2,-.78,.2),V(.6,-.7,.2),V(1.3,-.2,.3),V(1.7,.2,.3)]); const ions2=flowParticles(s,toB,10,0x5eead4,.06,3);
    const aura=new THREE.Mesh(new THREE.SphereGeometry(1.0,32,20),glow(0x2dd4bf,.0)); aura.position.copy(B.position); s.add(aura);
    const t1=tag(s,a[0]||'MgSO₄ IV',V(-2.3,1.1,.2),V(-1.1,1.7,.4),{border:'#2dd4bf'}), t2=tag(s,a[1]||'Mg²⁺ calms neurons',V(1.85,1,.4),V(.9,1.75,.4),{border:'#2dd4bf'});
    return {cam,s,update(lt){camOrbit(cam,lt,{r:8.4,y:.4,a0:0,amp:.2,look:V(0,0,0)});
      ions.set(lt,.11); ions2.set(lt,.09,sm(1,2.5,lt)); const I=1-sm(2.5,8,lt); sp.fire(I,lt); aura.material.opacity=.18*sm(3,8,lt)*(.8+.2*Math.sin(lt*2));
      B.rotation.y=-.4+Math.sin(lt*.3)*.25; t1.set(fadeIn(lt,.6)); t2.set(fadeIn(lt,4));}};},
  // 4 steps on pedestals, lit on cues
  steps(a,cues){const s=stage(),cam=new THREE.PerspectiveCamera(32,660/372,.1,100); floor(s,-1.0,9,2.6);
    const names=a.length?a:['Airway','MgSO₄','BP','Deliver'], objs=[lungs(),ivBag(),gauge().g,baby()], sc=[1.1,.7,.62,1.15], X=[-2.7,-.9,.9,2.7], rings=[];
    objs.forEach((o,i)=>{const pd=new THREE.Mesh(new THREE.CylinderGeometry(.62,.7,.25,40),std(0x2a3d78,{roughness:.4})); pd.position.set(X[i],-.9,0); s.add(pd);
      const rg=new THREE.Mesh(new THREE.TorusGeometry(.66,.04,10,48),glow(0x2dd4bf,0)); rg.rotation.x=Math.PI/2; rg.position.set(X[i],-.76,0); s.add(rg); rings.push(rg);
      o.scale.setScalar(sc[i]); o.position.set(X[i],i===1?.25:-.05,0); s.add(o);});
    const tg=names.map((n,i)=>tag(s,n,V(X[i],-.78,.6),V(X[i]*.92,-1.5,.9),{border:'#60a5fa'}));
    const c=(cues||[]).slice(1);
    return {cam,s,update(lt){let act=-1; c.forEach((t,i)=>{if(lt>=t-.2) act=i;}); const tx=act<0?0:X[act]*.55;
      cam.position.set(tx*.6+Math.sin(lt*.1)*.3,1.1,8.2); cam.lookAt(tx*.5,-.2,0);
      objs.forEach((o,i)=>{const on=i<=act, g=on?sm(c[i]-.2,c[i]+.6,lt):0; o.rotation.y=Math.sin(lt*.5+i)*.45; o.position.y=(i===1?.25:-.05)+(i===act?.12*Math.sin(lt*2):0);
        rings[i].material.opacity=g*(i===act?1:.45); tg[i].set(on?1:.35);});}};},
  // wrong drug: syringe works briefly, then fits come back
  syringe(a){const s=stage(),cam=new THREE.PerspectiveCamera(32,660/372,.1,100); floor(s,-1.3,7,2.4);
    const Sy=syringe(0xfbbf24); Sy.g.rotation.z=-Math.PI/2.2; Sy.g.scale.setScalar(1.25); Sy.g.position.set(-1.5,.1,0); s.add(Sy.g);
    const B=brain(); B.scale.setScalar(.8); B.position.set(1.6,.2,0); s.add(B); const sp=sparks(B,12,4);
    const t1=tag(s,a[0]||'Drug',V(-1.8,.35,.3),V(-2.2,1.35,.4),{border:'#fca5a5'}), t2=tag(s,a[1]||'Fits return',V(1.6,.95,.4),V(1.0,1.7,.4),{border:'#ef4444'});
    return {cam,s,update(lt){camOrbit(cam,lt,{r:7.6,y:.4,a0:0,amp:.2,look:V(0,0,0)}); Sy.set(sm(.5,3,lt));
      const I=1-.85*sm(2,3.5,lt)+.85*sm(5,7,lt); sp.fire(I,lt); B.rotation.y=-.4+Math.sin(lt*.3)*.2; t1.set(fadeIn(lt,.4)); t2.set(fadeIn(lt,5.5));}};},
  // BP drug: gauge falls but brain keeps firing
  bpOnly(a){const s=stage(),cam=new THREE.PerspectiveCamera(32,660/372,.1,100); floor(s,-1.3,7,2.4);
    const G=gauge(); G.g.position.set(-1.5,.2,0); G.g.rotation.y=.25; s.add(G.g);
    const B=brain(); B.scale.setScalar(.8); B.position.set(1.6,.2,0); s.add(B); const sp=sparks(B,12,8);
    const t1=tag(s,a[0]||'BP falls',V(-1.5,-.4,.3),V(-1.5,-1.35,.6),{border:'#34d399'}), t2=tag(s,a[1]||'Fit continues',V(1.6,.95,.4),V(1.0,1.7,.4),{border:'#ef4444'});
    return {cam,s,update(lt){camOrbit(cam,lt,{r:7.6,y:.4,a0:0,amp:.2,look:V(0,0,0)}); G.set(168-(168-135)*sm(1,4,lt)); sp.fire(1,lt);
      B.rotation.y=-.4+Math.sin(lt*.3)*.2; t1.set(fadeIn(lt,2.5)); t2.set(fadeIn(lt,4.5));}};},
  // summary: glowing ion
  ion(a){const s=stage(),cam=new THREE.PerspectiveCamera(32,660/372,.1,100); floor(s,-1.4,4,2.4);
    const core=new THREE.Mesh(new THREE.SphereGeometry(.75,48,32),std(0x2dd4bf,{emissive:0x0f766e,emissiveIntensity:.6,clearcoat:1,roughness:.2})); s.add(core);
    const halo=new THREE.Mesh(new THREE.SphereGeometry(1.05,32,20),glow(0x5eead4,.12)); s.add(halo);
    const orb=[];for(let i=0;i<3;i++){const r=new THREE.Mesh(new THREE.TorusGeometry(1.35+i*.25,.012,8,96),glow(0x99f6e4,.5)); r.rotation.set(Math.PI/2+i*.5,i*.8,0); s.add(r);
      const e=new THREE.Mesh(new THREE.SphereGeometry(.07,12,8),glow(0xffffff)); s.add(e); orb.push([r,e,1.35+i*.25]);}
    const t=label(a[0]||'Mg²⁺',{border:'#2dd4bf',size:.5}); t.position.set(0,0,1.0); s.add(t);
    const t2=a[1]?tag(s,a[1],V(0,-.8,.3),V(0,-1.6,.6),{border:'#ffd166'}):null;
    return {cam,s,update(lt){camOrbit(cam,lt,{r:6.8,y:.3,amp:.3,look:V(0,-.1,0)}); core.rotation.y=lt*.3; halo.scale.setScalar(1+.05*Math.sin(lt*2));
      orb.forEach(([r,e,R],i)=>{const a=lt*(.5+i*.15)+i*2; const p=V(Math.cos(a)*R,0,Math.sin(a)*R).applyEuler(r.rotation); e.position.copy(p);}); if(t2)t2.set(fadeIn(lt,1));}};},
};

// ===== Obstetric procedures scene pack =====================================
function cam32(){return new THREE.PerspectiveCamera(32,660/372,.1,100);}
function hand(){const g=new THREE.Group(),m=std(C.skin,{roughness:.55,clearcoat:.3});
  const palm=new THREE.Mesh(new THREE.SphereGeometry(.34,32,20),m); palm.scale.set(1,1.2,.42); g.add(palm);
  for(let i=0;i<4;i++){const f=new THREE.Mesh(new THREE.CapsuleGeometry(.07,.32-Math.abs(i-1.5)*.05,6,12),m); f.position.set(-.21+i*.14,.55,0); f.rotation.x=.25; g.add(f);}
  const th=new THREE.Mesh(new THREE.CapsuleGeometry(.08,.26,6,12),m); th.position.set(.36,.05,.05); th.rotation.z=-.9; g.add(th); return g;}
function rbc(color=0xd7263d){const pts=[];for(let i=0;i<=16;i++){const u=i/16,r=u*.5,h=.09*(1-u*u)**.5*(.55+.9*u*u);pts.push(new THREE.Vector2(r,h));}
  for(let i=16;i>=0;i--){const u=i/16;pts.push(new THREE.Vector2(u*.5,-(.09*(1-u*u)**.5*(.55+.9*u*u))));}
  return new THREE.Mesh(new THREE.LatheGeometry(pts,32),std(color,{roughness:.35,clearcoat:.8}));}
function antibody(){const g=new THREE.Group(),m=std(0x2dd4bf,{emissive:0x0d9488,emissiveIntensity:.4});
  const a=new THREE.Mesh(new THREE.CapsuleGeometry(.035,.22,4,8),m);a.position.y=-.14;g.add(a);
  for(const s of[-1,1]){const b=new THREE.Mesh(new THREE.CapsuleGeometry(.035,.2,4,8),m);b.position.set(s*.09,.08,0);b.rotation.z=-s*.6;g.add(b);} return g;}
function chromosome(color,h=.5){const g=new THREE.Group(),m=std(color,{roughness:.4,clearcoat:.7});
  for(const s of[-1,1]){const c=new THREE.Mesh(new THREE.CapsuleGeometry(.07,h,6,12),m);c.rotation.z=s*.18;c.position.x=s*.045;g.add(c);} return g;}
function pawn(color){const g=new THREE.Group(),m=std(color,{roughness:.5});
  const h=new THREE.Mesh(new THREE.SphereGeometry(.1,16,12),m);h.position.y=.3;g.add(h);
  const b=new THREE.Mesh(new THREE.CylinderGeometry(.06,.13,.32,16),m);b.position.y=.08;g.add(b);return g;}
function clipboard(){const g=new THREE.Group();g.add(new THREE.Mesh(new THREE.BoxGeometry(.8,1.05,.06),std(0x8b5e3c)));
  const p=new THREE.Mesh(new THREE.BoxGeometry(.68,.88,.02),std(0xffffff,{roughness:.9}));p.position.set(0,-.04,.04);g.add(p);
  for(let i=0;i<5;i++){const l=new THREE.Mesh(new THREE.BoxGeometry(.48,.03,.01),new THREE.MeshBasicMaterial({color:0x94a3b8}));l.position.set(0,.22-i*.14,.06);g.add(l);}
  const c=new THREE.Mesh(new THREE.BoxGeometry(.3,.1,.08),std(0xcbd5e1,{metalness:.7}));c.position.set(0,.52,.04);g.add(c);return g;}
function vial(col=0xa5f3fc){const g=new THREE.Group();g.add(new THREE.Mesh(new THREE.CylinderGeometry(.2,.2,.6,24),glass(0xffffff,.35)));
  const l=new THREE.Mesh(new THREE.CylinderGeometry(.17,.17,.4,24),glass(col,.8));l.position.y=-.08;g.add(l);
  const cap=new THREE.Mesh(new THREE.CylinderGeometry(.14,.14,.14,24),std(0x3b82f6));cap.position.y=.37;g.add(cap);return g;}
function dna(){const g=new THREE.Group();for(let i=0;i<14;i++){const y=-.7+i*.1,a=i*.55;
  for(const s of[0,Math.PI]){const b=new THREE.Mesh(new THREE.SphereGeometry(.06,12,8),std(s?0x60a5fa:0xf472b6));b.position.set(Math.cos(a+s)*.25,y,Math.sin(a+s)*.25);g.add(b);}
  const r=new THREE.Mesh(new THREE.CylinderGeometry(.015,.015,.5,6),std(0xe2e8f0));r.rotation.z=Math.PI/2;r.rotation.y=-a;r.position.y=y;g.add(r);} return g;}
function probe(){const g=new THREE.Group(),m=std(0xe5e7eb,{roughness:.3});const h=new THREE.Mesh(new THREE.CapsuleGeometry(.14,.5,8,16),m);g.add(h);
  const hd=new THREE.Mesh(new THREE.BoxGeometry(.42,.12,.2),std(0x334155));hd.position.y=-.4;g.add(hd);return g;}
function miniClock(){const g=new THREE.Group();const f=new THREE.Mesh(new THREE.CylinderGeometry(.45,.45,.1,40),std(0xfdf6ef));f.rotation.x=Math.PI/2;g.add(f);
  const r=new THREE.Mesh(new THREE.TorusGeometry(.45,.05,12,40),std(0xef4444));g.add(r);
  const h=new THREE.Mesh(new THREE.BoxGeometry(.04,.32,.03),std(0x13214a));h.position.set(0,.14,.07);g.add(h);
  const h2=new THREE.Mesh(new THREE.BoxGeometry(.04,.22,.03),std(0x13214a));h2.position.set(.08,-.04,.07);h2.rotation.z=-2;g.add(h2);return g;}
function monitor(){const g=new THREE.Group();g.add(new THREE.Mesh(new THREE.BoxGeometry(1,.7,.18),std(0x334155)));
  const sc=new THREE.Mesh(new THREE.PlaneGeometry(.86,.56),new THREE.MeshBasicMaterial({color:0x0b2a1e}));sc.position.z=.095;g.add(sc);
  const pts=[];for(let i=0;i<40;i++)pts.push(V(-.4+i*.02,.1+.08*Math.sin(i*.9)+(i%9==0?.1:0),.1));g.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts),new THREE.LineBasicMaterial({color:0x4ade80})));return g;}
function scalpel(){const g=new THREE.Group();const h=new THREE.Mesh(new THREE.BoxGeometry(.1,.8,.05),std(0x94a3b8,{metalness:.8,roughness:.2}));g.add(h);
  const b=new THREE.Mesh(new THREE.ConeGeometry(.08,.3,3),std(0xe5e7eb,{metalness:.9,roughness:.1}));b.position.y=.55;g.add(b);return g;}
function bloodBag(){const g=new THREE.Group();const b=new THREE.Mesh(new THREE.CapsuleGeometry(.32,.45,8,20),glass(0xb3122e,.85));b.scale.z=.4;g.add(b);
  const p=new THREE.Mesh(new THREE.CylinderGeometry(.05,.05,.2,10),std(0xffffff));p.position.y=-.6;g.add(p);return g;}
function suture(){const g=new THREE.Group();const t=new THREE.Mesh(new THREE.TorusGeometry(.35,.03,10,48),std(0x60a5fa));t.rotation.x=1.2;g.add(t);
  const n=new THREE.Mesh(new THREE.TorusGeometry(.25,.02,8,24,Math.PI),std(0xd1d5db,{metalness:.9}));n.position.set(.25,.25,0);g.add(n);return g;}
function scissors(){const g=new THREE.Group(),m=std(0xd1d5db,{metalness:.9,roughness:.2});
  for(const s of[-1,1]){const p=new THREE.Group();const bl=new THREE.Mesh(new THREE.BoxGeometry(.06,.7,.03),m);bl.position.y=.35;p.add(bl);
    const rg=new THREE.Mesh(new THREE.TorusGeometry(.12,.03,8,20),std(0xef4444));rg.position.y=-.15;p.add(rg);p.rotation.z=s*.25;g.add(p);} return g;}
function cupV(){const g=new THREE.Group();const c=new THREE.Mesh(new THREE.SphereGeometry(.3,32,16,0,Math.PI*2,0,Math.PI/2),std(0x60a5fa,{side:THREE.DoubleSide,roughness:.3}));g.add(c);
  const h=new THREE.Mesh(new THREE.CylinderGeometry(.04,.04,.6,12),std(0x1e3a8a));h.position.y=.55;g.add(h);
  const t=new THREE.Mesh(new THREE.BoxGeometry(.35,.08,.08),std(0x1e3a8a));t.position.y=.85;g.add(t);return g;}
function forcepsM(){const g=new THREE.Group(),m=std(0xd1d5db,{metalness:.85,roughness:.2});
  for(const s of[-1,1]){const c=new THREE.CatmullRomCurve3([V(s*.05,-.9,0),V(s*.08,-.3,0),V(s*.35,.2,0),V(s*.38,.6,0),V(s*.15,.95,0)]);
    g.add(new THREE.Mesh(new THREE.TubeGeometry(c,40,.04,8),m));} return g;}
function team(){const g=new THREE.Group();[[-.35,0x60a5fa],[0,0x34d399],[.35,0xf472b6]].forEach(([x,c])=>{const p=pawn(c);p.scale.setScalar(1.6);p.position.x=x;g.add(p);});return g;}
const OBJ={consent:clipboard,vial:()=>vial(),needle:()=>{const s=syringe(0xa5f3fc).g;s.scale.setScalar(.45);s.rotation.z=.6;return s;},dna,scan:probe,clock:miniClock,ctg:monitor,
  hands:()=>{const h=hand();h.scale.setScalar(.9);return h;},scalpel,blood:bloodBag,stitch:suture,scissors,iv:()=>{const b=ivBag();b.scale.setScalar(.7);return b;},
  cup:cupV,team,forceps:forcepsM,baby,lungs,heart,gauge:()=>gauge().g};
function arcArrow(s,R,a0,a1,col=0xffd166,z=0){const g=new THREE.Group();const t=new THREE.Mesh(new THREE.TorusGeometry(R,.04,8,48,a1-a0),glow(col,.95));t.rotation.z=a0;g.add(t);
  const hd=new THREE.Mesh(new THREE.ConeGeometry(.12,.28,16),glow(col,.95));hd.position.set(Math.cos(a1)*R,Math.sin(a1)*R,0);hd.rotation.z=a1;g.add(hd);g.position.z=z;s.add(g);return g;}
function straightArrow(s,from,to,col=0xffd166){const g=new THREE.Group(),d=to.clone().sub(from),L=d.length();
  const sh=new THREE.Mesh(new THREE.CylinderGeometry(.04,.04,L-.25,10),glow(col,.95));sh.position.y=(L-.25)/2;g.add(sh);
  const hd=new THREE.Mesh(new THREE.ConeGeometry(.12,.28,16),glow(col,.95));hd.position.y=L-.14;g.add(hd);
  g.position.copy(from);g.quaternion.setFromUnitVectors(V(0,1,0),d.normalize());s.add(g);return g;}
function needleTo(s,from,to){const g=new THREE.Group(),d=to.clone().sub(from),L=d.length();
  const n=new THREE.Mesh(new THREE.CylinderGeometry(.018,.018,L,8),std(0xe5e7eb,{metalness:.9,roughness:.15}));n.position.y=L/2;g.add(n);
  const sy=syringe(0xfde68a);sy.g.scale.setScalar(.5);sy.g.position.y=L+.75;sy.g.rotation.z=Math.PI;g.add(sy.g);
  g.position.copy(from);g.quaternion.setFromUnitVectors(V(0,1,0),d.clone().normalize());s.add(g);return {g,dir:d.normalize(),L,sy};}

Object.assign(SCENES,{
  // pregnancy timeline 0-40 weeks with marker and optional window
  weeks(a,cues,k){const s=stage(),cam=cam32(); floor(s,-.6,8,2);
    const X=w=>-3+6*w/40;
    [[0,13,0x2dd4bf],[13,27,0xa78bfa],[27,40,0xf472b6]].forEach(([w0,w1,c])=>{const b=new THREE.Mesh(new THREE.BoxGeometry(X(w1)-X(w0)-.03,.18,.5),std(c,{roughness:.35}));b.position.set((X(w0)+X(w1))/2,-.4,0);s.add(b);});
    for(let w=0;w<=40;w+=10){const t=new THREE.Mesh(new THREE.BoxGeometry(.03,.32,.52),std(0x13214a));t.position.set(X(w),-.36,0);s.add(t);
      const l=label(String(w),{border:'#94a3b8',size:.22});l.position.set(X(w),-.9,.35);s.add(l);}
    let win=null; if(k.win){const [w0,w1]=k.win.split('-').map(Number);const bad=!!k.bad&&!k.here?false:false;
      win=new THREE.Mesh(new THREE.BoxGeometry(X(w1)-X(w0),.9,.7),glass(k.bad?0xef4444:0x34d399,.32));win.position.set((X(w0)+X(w1))/2,-.05,0);s.add(win);}
    const here=+(k.here||20), pin=new THREE.Group(), pm=std(0xffd166,{emissive:0xb45309,emissiveIntensity:.5});
    const stem=new THREE.Mesh(new THREE.CylinderGeometry(.03,.03,.9,10),pm);stem.position.y=.45;pin.add(stem);
    const ball=new THREE.Mesh(new THREE.SphereGeometry(.16,24,16),pm);ball.position.y=.95;pin.add(ball);pin.position.y=-.3;s.add(pin);
    const sp=label(k.lab||'',{border:k.bad?'#ef4444':'#ffd166',size:.3}); s.add(sp);
    const trims=[['1st',6.5],['2nd',20],['3rd',33.5]].map(([t,w])=>{const l=label(t+' trimester',{border:'#475569',size:.21,color:'#cbd5e1'});l.position.set(X(w),-.66,.55);s.add(l);return l;});
    return {cam,s,update(lt){cam.position.set(Math.sin(lt*.08)*.6,1.35,6.3);cam.lookAt(0,.05,0);
      const w=here*sm(.4,2.6,lt); pin.position.x=X(w); {const hw=Math.max(.1,2.95-sp.scale.x/2); sp.position.set(cl(X(w),-hw,hw),1.55,0);}; sp.material.opacity=fadeIn(lt,2.4);
      if(win) win.material.opacity=.32*(fadeIn(lt,1.2))*(.8+.2*Math.sin(lt*2));}};},
  // 1 in N risk grid
  risk(a,cues,k){const s=stage(),cam=cam32(); floor(s,-1.1,8,3);
    const tube=new THREE.Group();tube.add(new THREE.Mesh(new THREE.CylinderGeometry(.22,.22,1.4,24,1,true),glass(0xffffff,.3,{side:THREE.DoubleSide})));
    const bl=new THREE.Mesh(new THREE.CylinderGeometry(.2,.2,.9,24),glass(0xb3122e,.85));bl.position.y=-.22;tube.add(bl);
    const cap=new THREE.Mesh(new THREE.CylinderGeometry(.25,.25,.2,24),std(0xfbbf24));cap.position.y=.78;tube.add(cap);tube.position.set(-2.6,-.3,0);tube.rotation.z=.15;s.add(tube);
    const P=[];for(let i=0;i<40;i++){const p=pawn(i===27?0xffd166:0x94a3b8);p.position.set(-1.55+(i%10)*.42,-1.0,-.9+Math.floor(i/10)*.6);s.add(p);P.push(p);}
    const t=tag(s,k.lab||'High risk',V(-1.55+7*.42,-.55,-.9+2*.6),V(.9,1.2,.3),{border:k.bad?'#ef4444':'#ffd166'});
    return {cam,s,update(lt){cam.position.set(Math.sin(lt*.1)*.6,2.6,6.2);cam.lookAt(-.1,-.7,-.2);
      P.forEach((p,i)=>{const on=fadeIn(lt,.2+i*.04,.3);p.scale.setScalar(on*(i===27?1.25+.12*Math.sin(lt*3):1));});t.set(fadeIn(lt,2.4));}};},
  // karyotype with three copies of 21
  chromo(a,cues,k){const s=stage(),cam=cam32(); floor(s,-1.3,7,3);const g=new THREE.Group();s.add(g);const cols=[0x93c5fd,0xc4b5fd,0xf9a8d4,0x86efac];
    for(let i=0;i<10;i++){const h=.7-i*.04;for(const d of[-.11,.11]){const c=chromosome(cols[i%4],h);c.position.set(-2.4+(i%5)*.55+d,.55-Math.floor(i/5)*1.05,0);g.add(c);}}
    const tri=[];for(let j=0;j<3;j++){const c=chromosome(0xffd166,.3);c.position.set(1.25+j*.24,-.35,0);g.add(c);tri.push(c);}
    const halo=new THREE.Mesh(new THREE.SphereGeometry(.55,24,16),glow(0xffd166,.15));halo.position.set(1.49,-.35,0);halo.scale.set(1.3,.9,.5);g.add(halo);
    const l21=label('21',{border:'#ffd166',size:.24});l21.position.set(1.49,-.95,.2);g.add(l21);
    const t=tag(s,k.lab||'Trisomy 21?',V(1.49,-.1,.2),V(1.2,1.25,.3));
    return {cam,s,update(lt){camOrbit(cam,lt,{r:7,y:.3,amp:.25,look:V(-.3,0,0)});tri.forEach((c,j)=>c.rotation.y=lt*.6+j);halo.material.opacity=.12+.1*Math.sin(lt*2.5);t.set(fadeIn(lt,1.6));}};},
  // uterus with procedures
  womb(a,cues,k){const s=stage(),cam=cam32(); floor(s,-2.2,5,3);
    const wk=+(k.wk||36), fs=wk<=12?.36:wk<=16?.5:wk<=22?.62:wk<=33?.85:1, labour=['ventouse','forceps','push'].includes(k.tool);
    const U=uterus(); s.add(U.g); if(k.pl==='praevia'){const pl=U.g.children[3];pl.position.set(0,-1.5,-.05);pl.rotation.set(0,0,0);pl.scale.set(1,.3,1);}
    const F=fetus(); const fg=new THREE.Group(); fg.add(F.g); F.g.position.y=.1; fg.scale.setScalar(fs); fg.position.set(0,labour?-.62:(wk<=16?.1:.02),.05); s.add(fg);
    const breech=k.pres==='breech'||k.tool==='ecv'; if(breech) fg.rotation.z=Math.PI;
    const plc=U.g.children[3].position.clone(); cord(s,plc.clone().add(V(-.1,k.pl==='praevia'?.2:-.15,.2)),fg.position.clone().add(V(0,0,.25*fs)),3,.025+.035*fs);
    if(k.scar){const sc=new THREE.Mesh(new THREE.TorusGeometry(1.0,.035,8,40,1.2),glow(0xffd166,.9));sc.rotation.set(Math.PI/2.3,0,Math.PI*1.1);sc.position.set(0,-.9,.1);s.add(sc);}
    let upd=()=>{}, tg=null;
    const T=k.tool;
    if(T==='amnio'||T==='cvs'||T==='cordo'){const tgt=T==='amnio'?V(.75,.55,.45):T==='cvs'?plc.clone().add(V(0,-.05,.25)):plc.clone().add(V(-.1,-.25,.3));
      const from=tgt.clone().add(V(1.6,1.2,1.4)); const N=needleTo(s,from,tgt); const fl=flowParticles(s,new THREE.CatmullRomCurve3([tgt,from.clone().lerp(tgt,.0)]),6,T==='amnio'?0xfde68a:T==='cvs'?0xf472b6:0xef4444,.04);
      tg=k.lab?tag(s,k.lab,tgt,V(-2.1,1.6,.6),{border:k.bad?'#ef4444':'#ffd166'}):null;
      upd=lt=>{const p=sm(.6,2.6,lt); N.g.position.copy(from.clone().add(N.dir.clone().multiplyScalar(-(1-p)*0))); N.g.scale.setScalar(1); N.g.children[0].scale.y=1; N.g.position.copy(from.clone().lerp(tgt,0).add(N.dir.clone().multiplyScalar(-1.2*(1-p)))); fl.set(lt,.12,sm(2.6,3.4,lt)); N.sy.set(1-sm(2.6,6,lt));};}
    else if(T==='ecv'){const h1=hand(),h2=hand(); s.add(h1,h2); const arr=arcArrow(s,1.75,Math.PI*.15,Math.PI*.8,0xffd166,.9);
      tg=tag(s,k.lab||'Turn the baby',V(-1.2,1.1,.9),V(-2.2,1.7,.6));
      upd=lt=>{const p=sm(1,8,lt); fg.rotation.z=Math.PI*(1-p); const a=Math.PI*.5+p*Math.PI; h1.position.set(Math.cos(a)*1.4,Math.sin(a)*1.4-.05,.95); h1.rotation.z=a-Math.PI/2;
        h2.position.set(Math.cos(a+Math.PI)*1.4,Math.sin(a+Math.PI)*1.4-.05,.95); h2.rotation.z=a+Math.PI/2; arr.rotation.z=p*Math.PI*.9; arr.children.forEach(c=>c.material.opacity=.9*(1-sm(7,8.5,lt)));};}
    else if(T==='ventouse'){const cp=cupV(); cp.rotation.z=Math.PI; cp.scale.setScalar(.8); s.add(cp);
      const tube=new THREE.Mesh(new THREE.CylinderGeometry(.03,.03,1.2,8),std(0x1e3a8a)); s.add(tube); const ar=straightArrow(s,V(0,-2.2,.9),V(0,-3.1,.9),k.bad?0xef4444:0xffd166);
      const bleed=new THREE.Mesh(new THREE.SphereGeometry(.22,20,14),glow(0xef4444,0)); s.add(bleed);
      tg=tag(s,k.lab||'Ventouse cup',V(0,-1.6,.4),V(-2.0,-1.2,.7),{border:k.bad?'#ef4444':'#ffd166'});
      upd=lt=>{const pull=.12*Math.max(0,Math.sin(lt*1.1))*sm(1,2,lt); fg.position.y=-.62-pull; const hy=fg.position.y+(.1-.55)*fs-.42*fs;
        cp.position.set(0,hy-.02,.05); tube.position.set(0,hy-.65,.05); bleed.position.set(0,hy+.15,.15); bleed.material.opacity=k.bad?.35*sm(2,4,lt)*(.7+.3*Math.sin(lt*4)):0; ar.position.y=-2.1-pull;};}
    else if(T==='forceps'){const fp=forcepsM(); fp.scale.setScalar(.95); s.add(fp);
      tg=tag(s,k.lab||'Forceps',V(.35,-1.0,.3),V(2.0,-1.3,.7));
      upd=lt=>{const pull=.1*Math.max(0,Math.sin(lt*1.1))*sm(1,2,lt); fg.position.y=-.62-pull; fp.position.set(0,-1.45-pull,.12);};}
    else if(T==='push'){const h1=hand(),h2=hand(); h1.rotation.z=Math.PI; h2.rotation.z=Math.PI; s.add(h1,h2); const ar=straightArrow(s,V(0,3.0,.6),V(0,2.1,.6),0xef4444);
      const flash=new THREE.Mesh(new THREE.SphereGeometry(1.5,24,16),glow(0xef4444,0)); flash.scale.set(1,1.25,1); flash.position.y=.2; s.add(flash);
      tg=tag(s,k.lab||'',V(0,1.6,.4),V(-2.0,1.5,.6),{border:'#ef4444'});
      upd=lt=>{const p=.5+.5*Math.sin(lt*1.5); h1.position.set(-.35,2.0-.12*p,.5); h2.position.set(.35,2.0-.12*p,.5); flash.material.opacity=.12*p*sm(1,3,lt);};}
    else { const tgt=k.pl==='praevia'?V(0,-1.45,.35):breech?fg.position.clone().add(V(0,-.3*fs,.4)):fg.position.clone().add(V(-.1,.2*fs,.45));
      tg=k.lab?tag(s,k.lab,tgt,V(k.pl==='praevia'?1.9:-2.2,k.pl==='praevia'?-1.5:1.2,.7),{border:k.bad?'#ef4444':'#ffd166'}):null; }
    const tw=wk>=37?{r:8.4,y:.6}:{r:8.4,y:.9};
    return {cam,s,update(lt){camOrbit(cam,lt,{r:tw.r,y:tw.y,a0:.15,amp:.25,look:V(0,k.tool==='push'?.6:k.tool==='ecv'?.1:labour?-.4:-.1,0)}); if(k.tool!=='ecv'&&!labour){F.g.rotation.z=Math.sin(lt*.6)*.04;}
      upd(lt); if(tg) tg.set(fadeIn(lt,1.4));}};},
  // Rh cells: fetal Rh+ cells in maternal blood; anti-D coats & clears them
  rh(a,cues,k){const s=stage(),cam=cam32();
    const ves=new THREE.Mesh(new THREE.CylinderGeometry(1.1,1.1,9,40,1,true),glass(0xef4444,.14,{side:THREE.DoubleSide}));ves.rotation.z=Math.PI/2;s.add(ves);
    const r=rnd(5),M=[],Fc=[],Ab=[];
    for(let i=0;i<18;i++){const c=rbc(0xf08a9a);c.userData={x:r()*9-4.5,y:(r()-.5)*1.5,z:(r()-.5)*1.4,ry:r()*6};s.add(c);M.push(c);}
    for(let i=0;i<6;i++){const c=rbc(0xb3122e);c.userData={x:r()*9-4.5,y:(r()-.5)*1.2,z:(r()-.5)*1.0,ry:r()*6};
      for(let j=0;j<6;j++){const d=new THREE.Mesh(new THREE.SphereGeometry(.045,8,6),std(0xfde047,{emissive:0xca8a04,emissiveIntensity:.6}));const an=j/6*Math.PI*2;d.position.set(Math.cos(an)*.42,0,Math.sin(an)*.42);c.add(d);}
      s.add(c);Fc.push(c);
      if(k.mode==='antid'){for(let j=0;j<4;j++){const ab=antibody();ab.userData={cell:i,an:j/4*Math.PI*2};s.add(ab);Ab.push(ab);}}}
    const t1=tag(s,k.lab||'Fetal Rh+ cells',V(0,.1,.5),V(-1.4,1.55,.5),{border:k.bad?'#ef4444':'#ffd166'});
    return {cam,s,update(lt){cam.position.set(Math.sin(lt*.1)*.8,.9,6.2);cam.lookAt(0,0,0);
      const mv=(c,sp)=>{const u=c.userData;let x=((u.x+lt*sp+4.5)%9+9)%9-4.5;c.position.set(x,u.y,u.z);c.rotation.set(1.2+u.ry,lt*.5+u.ry,.3);};
      M.forEach(c=>mv(c,.35)); Fc.forEach((c,i)=>{mv(c,.35); const fade=k.mode==='antid'?1-sm(5,9,lt):1; c.scale.setScalar(Math.max(.01,fade));});
      Ab.forEach(ab=>{const c=Fc[ab.userData.cell],p=sm(1.5,4.5,lt),an=ab.userData.an+lt*.3;const tgt=c.position.clone().add(V(Math.cos(an)*.62,Math.sin(an)*.62,.1));
        const st=c.position.clone().add(V(Math.cos(an)*2,Math.sin(an)*1.6,.6));ab.position.copy(st.lerp(tgt,p));ab.rotation.z=an-Math.PI/2;ab.scale.setScalar(1.3*c.scale.x+.01);});
      t1.set(fadeIn(lt,1));}};},
  ctg(a,cues,k){const s=stage(),cam=cam32(); floor(s,-1.35,6,2.4);
    const box=new THREE.Mesh(new THREE.BoxGeometry(4.4,2.6,.35),std(0x334155,{roughness:.4}));s.add(box);
    const sc=new THREE.Mesh(new THREE.PlaneGeometry(4.1,2.3),new THREE.MeshBasicMaterial({color:0xfdf8f2}));sc.position.z=.18;s.add(sc);
    for(let i=0;i<=8;i++){const l=new THREE.Mesh(new THREE.PlaneGeometry(.01,2.3),new THREE.MeshBasicMaterial({color:0xf3c7cf}));l.position.set(-2.05+i*4.1/8,0,.185);s.add(l);}
    for(let i=0;i<=6;i++){const l=new THREE.Mesh(new THREE.PlaneGeometry(4.1,.01),new THREE.MeshBasicMaterial({color:0xf3c7cf}));l.position.set(0,-1.15+i*2.3/6,.185);s.add(l);}
    const N=200, mk=(col)=>{const g=new THREE.BufferGeometry().setFromPoints(Array.from({length:N},()=>V(0,0,.19)));const ln=new THREE.Line(g,new THREE.LineBasicMaterial({color:col}));s.add(ln);return g;};
    const fh=mk(0x1d4ed8), fh2=mk(0x1d4ed8), to=mk(0x0f766e);
    const fhr=x=>{const base=k.mode==='brady'?(x<.35?140:60+4*Math.sin(x*60)):140, v=(k.mode==='brady'&&x>.35)?2:6;
        let y=base+v*Math.sin(x*90)+3*Math.sin(x*37);
        if(k.mode==='decel'){const c=(x*4+.0)%1; y-=35*Math.exp(-Math.pow((c-.62)/.09,2));}
        if(k.mode==='brady'&&x>.3&&x<.4) y=140-80*sm(.3,.4,x); return y;};
    const toco=x=>k.mode==='quiet'?8+2*Math.sin(x*40):10+70*Math.pow(Math.max(0,Math.sin(((x*4)%1)*Math.PI)),2);
    const lab=label(k.lab||'',{border:k.bad?'#ef4444':(k.mode==='brady'||k.mode==='decel')?'#ef4444':'#ffd166',size:.3});lab.position.set(0,1.62,.5);s.add(lab);
    return {cam,s,update(lt){cam.position.set(Math.sin(lt*.08)*.5,.4,7.2);cam.lookAt(0,.1,0);
      const vis=sm(.2,6,lt)*0.97+.03, p1=fh.attributes.position,p3=to.attributes.position;
      for(let i=0;i<N;i++){const x=i/(N-1),on=x<=vis, xx=-2.0+4*x;
        p1.setXYZ(i,on?xx:-2.0+4*vis,on?.05+(fhr(x)-50)/170*1.0:.05+(fhr(vis)-50)/170,.19);
        p3.setXYZ(i,on?xx:-2.0+4*vis,on?-1.05+toco(x)/100*.8:-1.05+toco(vis)/100*.8,.19);}
      p1.needsUpdate=p3.needsUpdate=true; lab.material.opacity=fadeIn(lt,1);}};},
  clock(a,cues,k){const s=stage(),cam=cam32(); floor(s,-1.45,5,2.4);
    const g=new THREE.Group();s.add(g);const body=new THREE.Mesh(new THREE.CylinderGeometry(1.2,1.2,.3,64),std(0xe2e8f0,{metalness:.5,roughness:.25}));body.rotation.x=Math.PI/2;g.add(body);
    const face=new THREE.Mesh(new THREE.CircleGeometry(1.08,64),std(0xfdf8f2,{roughness:.8}));face.position.z=.16;g.add(face);
    const btn=new THREE.Mesh(new THREE.CylinderGeometry(.14,.14,.25,20),std(0xef4444));btn.position.y=1.35;g.add(btn);
    const ring=new THREE.Mesh(new THREE.TorusGeometry(1.25,.05,10,64),std(0x94a3b8,{metalness:.7}));ring.position.y=1.38;ring.scale.setScalar(.12);g.add(ring);
    for(let i=0;i<12;i++){const t=new THREE.Mesh(new THREE.BoxGeometry(.04,.14,.01),new THREE.MeshBasicMaterial({color:0x13214a}));const a2=i/12*Math.PI*2;t.position.set(Math.sin(a2)*.95,Math.cos(a2)*.95,.17);t.rotation.z=-a2;g.add(t);}
    const per=k.unit==='h'?24:60, total=+(k.min||30), laps=total/per, col=k.bad?0xef4444:0x10b981;
    let arc=new THREE.Mesh(new THREE.RingGeometry(.3,.85,64,1,Math.PI/2,-.01),new THREE.MeshBasicMaterial({color:col,transparent:true,opacity:.75,side:THREE.DoubleSide}));arc.position.z=.165;g.add(arc);
    const hand2=new THREE.Mesh(new THREE.BoxGeometry(.05,.95,.03),std(0x13214a));const hp=new THREE.Group();hand2.position.y=.45;hp.add(hand2);hp.position.z=.2;g.add(hp);
    const sp=label(k.lab||'',{border:k.bad?'#ef4444':'#ffd166',size:.34});sp.position.set(0,-1.75,.4);s.add(sp);
    const lapL=label('',{size:.01});
    return {cam,s,update(lt){camOrbit(cam,lt,{r:6.4,y:.3,amp:.25,look:V(0,-.15,0)});
      const p=sm(.5,5.5,lt), cur=laps*p, frac=Math.min(cur,1)>=1&&laps>1?(cur%1||1):Math.min(cur,1);
      arc.geometry.dispose(); arc.geometry=new THREE.RingGeometry(.3,.85,64,1,Math.PI/2,-Math.PI*2*Math.max(.002,laps>1?Math.min(1,cur):frac));
      hp.rotation.z=-cur*Math.PI*2; sp.material.opacity=fadeIn(lt,1);}};},
  // cervix close-up: open | stitch | cut | tear
  cervix(a,cues,k){const s=stage(),cam=cam32(); floor(s,-1.6,6,3);
    const mode=k.mode||'open'; let R=.55; const cm=std(0xe8798f,{roughness:.5,clearcoat:.5});
    let cx=new THREE.Mesh(new THREE.TorusGeometry(R,.5,32,72),cm); cx.rotation.x=Math.PI/2; s.add(cx);
    const body=new THREE.Mesh(new THREE.SphereGeometry(1.6,48,32,0,Math.PI*2,0,Math.PI/2),std(C.rose,{roughness:.55,side:THREE.DoubleSide}));body.position.y=.35;body.scale.set(1,.75,1);s.add(body);
    const sac=new THREE.Mesh(new THREE.SphereGeometry(.45,32,20),glass(0x9fd8ff,.5));s.add(sac);
    let st=null,knot=null,tails=[]; if(mode!=='open'){st=new THREE.Mesh(new THREE.TorusGeometry(1.1,.035,10,96),std(0x60a5fa,{emissive:0x1d4ed8,emissiveIntensity:.3}));st.rotation.x=Math.PI/2;s.add(st);
      knot=new THREE.Mesh(new THREE.SphereGeometry(.08,16,12),std(0x60a5fa));s.add(knot);
      for(const d of[-1,1]){const t=new THREE.Mesh(new THREE.CylinderGeometry(.025,.025,.5,8),std(0x60a5fa));s.add(t);tails.push(t);}}
    const sci=mode==='cut'?scissors():null; if(sci){sci.scale.setScalar(.9);s.add(sci);}
    const tear=new THREE.Mesh(new THREE.BoxGeometry(.08,.5,.7),glow(0xef4444,0)); tear.position.set(0,0,1.05); s.add(tear);
    const arrows=mode==='tear'||mode==='cut'?[straightArrow(s,V(-1.9,1.6,.3),V(-1.2,.9,.3),0xffd166),straightArrow(s,V(1.9,1.6,.3),V(1.2,.9,.3),0xffd166)]:[];
    const t1=tag(s,k.lab||'',V(0,-.1,1.15),V(-1.15,-1.25,.9),{border:k.bad?'#ef4444':'#ffd166'});
    return {cam,s,update(lt){cam.position.set(Math.sin(lt*.1)*.9,-1.4,6.0);cam.lookAt(0,-.05,0);
      let r=.12, sacY=.05;
      if(mode==='open'){r=.12+.6*sm(1,6,lt); sacY=.3-.55*sm(1,6,lt);}
      if(mode==='stitch'){r=.25-.13*sm(1,4,lt);}
      if(mode==='cut'){const c=sm(3,4.5,lt); r=.12+.35*sm(4,8,lt);}
      if(mode==='tear'){r=.18+.05*Math.sin(lt*2);}
      cx.geometry.dispose(); cx.geometry=new THREE.TorusGeometry(.5+r,.5,32,72); sac.position.y=sacY; sac.scale.setScalar(.6+r*.9);
      if(st){let SR=1.12+r; if(mode==='stitch') SR=1.25-.17*sm(1,4,lt)+r*.0;
        const cut=mode==='cut'?sm(3,4.5,lt):0; st.geometry.dispose(); st.geometry=new THREE.TorusGeometry(SR,.035,10,96,Math.PI*2*(1-.22*cut)); st.rotation.z=Math.PI/2+.7*cut;
        st.material.opacity=1; knot.position.set(0,-.02,SR); tails.forEach((t,i)=>{t.position.set((i?.12:-.12)+(i?1:-1)*cut*.4,-.25-cut*.3,SR+.05);t.rotation.z=(i?-.4:.4)*(1+cut);t.visible=cut<.99||true;});
        if(mode==='cut'){st.material.transparent=true;st.material.opacity=1-sm(6,8,lt);}}
      if(sci){const c=sm(2,3.2,lt),snip=Math.sin(sm(3,4,lt)*Math.PI);sci.position.set(.9-.85*c,-.75+.55*c,1.5);sci.rotation.set(0,0,-.8);sci.children.forEach((b,i)=>b.rotation.z=(i?1:-1)*(.25+.35*(1-snip)));sci.visible=lt<6.5;}
      if(mode==='tear') tear.material.opacity=.55*sm(1.5,3,lt)*(.6+.4*Math.sin(lt*6));
      arrows.forEach(a2=>a2.children.forEach(c=>c.material.opacity=.9*(.6+.4*Math.sin(lt*3))));
      t1.set(fadeIn(lt,1.2));}};},
  dilation(a,cues,k){const s=stage(),cam=cam32(); floor(s,-1.2,9,3);const cm=+(k.cm||10),rings=[];
    for(let i=1;i<=10;i++){const R=.05+i*.055,m=new THREE.Mesh(new THREE.TorusGeometry(R,.025,10,48),std(i===cm?0x34d399:0x94a3b8,{emissive:i===cm?0x065f46:0,emissiveIntensity:.6}));
      m.position.set(-3.1+(i-1)*.66+0,-.6+R*0,0);m.position.y=-.65;s.add(m);rings.push(m);if(i%3===1||i===10){const l=label(i+' cm',{border:'#475569',size:.16});l.position.set(m.position.x,-1.25,.2);s.add(l);}}
    const cx=new THREE.Mesh(new THREE.TorusGeometry(.3,.28,32,72),std(0xe8798f,{clearcoat:.5}));cx.position.set(0,.85,0);s.add(cx);
    const head=new THREE.Mesh(new THREE.SphereGeometry(.55,40,30),std(C.skin,{clearcoat:.5}));head.position.set(0,.85,-.45);s.add(head);
    const t=label(k.lab||(cm+' cm'),{border:cm>=10?'#34d399':'#ffd166',size:.32});t.position.set(2.2,1.6,.4);s.add(t);
    return {cam,s,update(lt){cam.position.set(Math.sin(lt*.1)*.8,.5,7.6);cam.lookAt(0,.1,0);const p=sm(.5,4,lt),c=1+(cm-1)*p;
      cx.geometry.dispose(); cx.geometry=new THREE.TorusGeometry(.12+c*.07,.24,32,72); head.position.z=-.45+.25*p*(cm>=10?1:.3);
      rings.forEach((r,i)=>{const on=i+1<=c; r.material.color.set(i+1===cm&&p>.95?0x34d399:on?0xf9a8d4:0x64748b);}); t.material.opacity=fadeIn(lt,3.5);}};},
  station(a,cues,k){const s=stage(),cam=cam32(); floor(s,-2.0,6,3);const bm=std(0xf3ead8,{roughness:.6});
    const ring=new THREE.Mesh(new THREE.TorusGeometry(1.05,.16,20,64),bm);ring.rotation.x=Math.PI/2;ring.position.y=.6;s.add(ring);
    for(const sx of[-1,1]){const w=new THREE.Mesh(new THREE.SphereGeometry(1,32,20,0,Math.PI,0,Math.PI/2),std(0xf3ead8,{side:THREE.DoubleSide,roughness:.6}));w.scale.set(.9,1.1,.5);w.rotation.set(0,sx>0?-Math.PI/2:Math.PI/2,0);w.position.set(sx*1.3,.7,0);s.add(w);
      const sp=new THREE.Mesh(new THREE.ConeGeometry(.1,.4,12),bm);sp.rotation.z=sx*Math.PI/2;sp.position.set(sx*.82,-.3,0);s.add(sp);}
    const low=new THREE.Mesh(new THREE.TorusGeometry(.85,.12,16,48,Math.PI),bm);low.rotation.x=Math.PI/2;low.position.y=-1.1;s.add(low);
    for(let st2=-2;st2<=2;st2++){const pl=new THREE.Mesh(new THREE.RingGeometry(.0,.9,48),new THREE.MeshBasicMaterial({color:st2===0?0xffd166:0x94a3b8,transparent:true,opacity:st2===0?.22:.07,side:THREE.DoubleSide,depthWrite:false}));pl.rotation.x=-Math.PI/2;pl.position.y=-.3-st2*.4;s.add(pl);
      const l=label((st2>0?'+':'')+st2,{border:st2===0?'#ffd166':'#475569',size:.2});l.position.set(1.55,-.3-st2*.4,.3);s.add(l);}
    const head=new THREE.Mesh(new THREE.SphereGeometry(.62,40,30),std(C.skin,{clearcoat:.5}));s.add(head);
    const t=tag(s,k.lab||'',V(.5,-.3-.4*(+(k.st||0)),.5),V(-2.0,-1.3,.7));const sl=label('Spines = 0',{border:'#ffd166',size:.2});sl.position.set(-1.6,-.3,.4);s.add(sl);
    return {cam,s,update(lt){camOrbit(cam,lt,{r:7,y:1.2,amp:.25,look:V(0,-.2,0)});const p=sm(.5,4,lt);head.position.y=1.6-(1.6-(-.3-.4*(+(k.st||0))+.62*.0))*p+.0;t.set(fadeIn(lt,3.5));}};},
  needle(a,cues,k){const s=stage(),cam=cam32();floor(s,-1.4,6,2.4);const sy=syringe(0x93c5fd);sy.g.rotation.z=-Math.PI/2.4;sy.g.scale.setScalar(1.3);s.add(sy.g);
    const t=tag(s,k.lab||'',V(-.6,.15,.3),V(-1.4,1.4,.5),{border:k.bad?'#ef4444':'#ffd166'});
    return {cam,s,update(lt){camOrbit(cam,lt,{r:7,y:.4,amp:.3});sy.set(sm(1,4,lt));t.set(fadeIn(lt,1));}};},
  perineum(a,cues,k){const s=stage(),cam=cam32();floor(s,-1.6,6,3);
    const skin=new THREE.Mesh(new THREE.SphereGeometry(2,48,32),std(C.skin,{roughness:.6}));skin.scale.set(1.3,1,.35);s.add(skin);
    const op=new THREE.Mesh(new THREE.TorusGeometry(.62,.18,20,48),std(0xd9798c));op.scale.set(1,1.25,1);op.position.set(0,.25,.62);s.add(op);
    const head=new THREE.Mesh(new THREE.SphereGeometry(.6,32,24),std(0x8b5a3c,{roughness:.8}));head.position.set(0,.25,.35);s.add(head);
    const cut=new THREE.Mesh(new THREE.BoxGeometry(.05,1.0,.05),glow(0xffd166,0));const cg=new THREE.Group();cut.position.y=-.5;cg.add(cut);cg.position.set(.15,-.45,.75);cg.rotation.z=Math.PI/3*-.0+(Math.PI/6);s.add(cg);
    const ang=new THREE.Mesh(new THREE.TorusGeometry(.5,.02,6,32,Math.PI/3),glow(0xffffff,.0));ang.position.copy(cg.position);ang.rotation.z=-Math.PI/2;s.add(ang);
    const t=tag(s,k.lab||'',V(.45,-1.0,.8),V(1.8,-1.2,.9),{border:k.bad?'#ef4444':'#ffd166'});
    return {cam,s,update(lt){cam.position.set(Math.sin(lt*.1)*.6,.1,6.3);cam.lookAt(0,-.1,0);cut.material.opacity=.95*sm(1.5,3,lt);cut.scale.y=sm(1.5,3,lt)+.01;ang.material.opacity=.6*sm(3,4,lt);t.set(fadeIn(lt,3));}};},
  csection(a,cues,k){const s=stage(),cam=cam32();floor(s,-2.2,6,3);const pts=[];
    [[0,-2.05],[.28,-2.05],[.34,-1.75],[.38,-1.4],[.7,-1.05],[1.12,-.6],[1.38,-.05],[1.44,.45],[1.36,.95],[1.1,1.38],[.7,1.66],[.3,1.78],[0,1.8]].forEach(([x,y])=>pts.push(new THREE.Vector2(x,y)));
    const u=new THREE.Mesh(new THREE.LatheGeometry(pts,80),std(C.rose,{roughness:.55}));s.add(u);
    const inc=new THREE.Mesh(new THREE.TorusGeometry(1.15,.05,10,48,1.3),glow(0xffd166,.0));inc.rotation.set(Math.PI/2-.15,0,Math.PI/2-.65);inc.position.set(0,-.75,0);s.add(inc);
    const bb=baby();bb.scale.setScalar(1.1);s.add(bb);const team2=team();team2.position.set(-2.5,-2.1,.3);team2.scale.setScalar(1.1);s.add(team2);
    const mc=miniClock();mc.position.set(2.5,1.3,.3);mc.scale.setScalar(1.2);s.add(mc);
    const t=tag(s,k.lab||'Caesarean',V(.6,-.7,1.1),V(1.9,-1.5,.8),{border:k.bad?'#ef4444':'#ffd166'});
    return {cam,s,update(lt){camOrbit(cam,lt,{r:8.6,y:.6,amp:.22,look:V(0,-.1,0)});inc.material.opacity=.95*sm(1,2.5,lt);
      const p=sm(3,7,lt);bb.position.set(0,-.7+2.1*p,1.3*(1-p)+.9);bb.visible=p>0.02;bb.rotation.y=lt*.4;mc.rotation.y=Math.sin(lt*.5)*.4;t.set(fadeIn(lt,1.5));}};},
  pills(a,cues,k){const s=stage(),cam=cam32();floor(s,-1.2,5,2.4);const g=new THREE.Group();s.add(g);
    const pk=new THREE.Mesh(new THREE.BoxGeometry(2.4,1.4,.08),std(0xcbd5e1,{metalness:.6,roughness:.3}));g.add(pk);
    for(let i=0;i<10;i++){const p=new THREE.Mesh(new THREE.CapsuleGeometry(.12,.22,8,16),std(i<5?0xf472b6:0xfbbf24));p.rotation.z=Math.PI/2;p.position.set(-.9+(i%5)*.45,i<5?.32:-.32,.12);g.add(p);}
    const t=label(k.lab||'',{border:k.bad?'#ef4444':'#ffd166',size:.34});t.position.set(0,1.35,.3);s.add(t);
    return {cam,s,update(lt){camOrbit(cam,lt,{r:6,y:.6,amp:.3});g.rotation.set(-.4,Math.sin(lt*.3)*.4,0);t.material.opacity=fadeIn(lt,1);}};},
  bed(a,cues,k){const s=stage(),cam=cam32();floor(s,-1.2,6,3);const g=new THREE.Group();s.add(g);
    const fr=new THREE.Mesh(new THREE.BoxGeometry(3.2,.15,1.5),std(0x94a3b8,{metalness:.6}));fr.position.y=-.4;g.add(fr);
    const mt=new THREE.Mesh(new THREE.BoxGeometry(3.1,.3,1.45),std(0xe0f2fe));mt.position.y=-.18;g.add(mt);
    const pl=new THREE.Mesh(new THREE.CapsuleGeometry(.25,.6,8,16),std(0xffffff));pl.rotation.x=Math.PI/2;pl.rotation.z=Math.PI/2;pl.position.set(-1.25,.08,0);g.add(pl);
    const bl=new THREE.Mesh(new THREE.BoxGeometry(2,.12,1.5),std(0xf9a8d4));bl.position.set(.5,.02,0);g.add(bl);
    for(const x of[-1.5,1.5]){const h=new THREE.Mesh(new THREE.BoxGeometry(.08,1,1.5),std(0x64748b,{metalness:.6}));h.position.set(x,0,0);g.add(h);}
    for(const x of[-1.4,1.4])for(const z of[-.6,.6]){const l=new THREE.Mesh(new THREE.CylinderGeometry(.05,.05,.7,8),std(0x64748b));l.position.set(x,-.8,z);g.add(l);}
    const t=label(k.lab||'',{border:k.bad?'#ef4444':'#ffd166',size:.34});t.position.set(0,1.3,.3);s.add(t);
    return {cam,s,update(lt){camOrbit(cam,lt,{r:6.8,y:1.6,amp:.3,look:V(0,-.3,0)});t.material.opacity=fadeIn(lt,1);}};},
});
// generic pedestal steps: 'steps|Label:obj|...'
// ===== Hirsutism & virilization scene pack ===================================
const DARK=0x2a1a12;
function hairTufts(parent,center,normal,n,spread,seed,len=.09,rad=.012,col=DARK){ // short dark hairs on a surface patch
  const r=rnd(seed),m=std(col,{roughness:.8,clearcoat:0}),list=[];const up=V(0,1,0);
  for(let i=0;i<n;i++){const off=V((r()-.5)*spread[0],(r()-.5)*spread[1],(r()-.5)*(spread[2]||0));
    const h=new THREE.Mesh(new THREE.CylinderGeometry(rad*.5,rad,len*(.7+r()*.6),5),m);
    const nd=normal.clone().add(V((r()-.5)*.6,-.35-.3*r(),(r()-.5)*.3)).normalize();
    h.quaternion.setFromUnitVectors(up,nd);h.position.copy(center).add(off).add(nd.clone().multiplyScalar(len*.4));h.userData.d=r();parent.add(h);list.push(h);}
  return {set(p){list.forEach(h=>{const g=cl((p-h.userData.d*.6)/.4);h.scale.set(1,Math.max(.001,g),1);h.visible=g>.01;});}};}
function head(o={}){const g=new THREE.Group(),sk=std(C.skin,{roughness:.55,clearcoat:.25});
  const cr=new THREE.Mesh(new THREE.SphereGeometry(1,64,48),sk);cr.scale.set(.82,1.0,.88);g.add(cr);
  const jaw=new THREE.Mesh(new THREE.SphereGeometry(.62,48,32),sk);jaw.scale.set(1,.85,1);jaw.position.set(0,-.48,.2);g.add(jaw);
  const nose=new THREE.Mesh(new THREE.SphereGeometry(.13,24,16),sk);nose.scale.set(.8,1.3,1);nose.position.set(0,-.12,.86);g.add(nose);
  for(const s of[-1,1]){const e=new THREE.Mesh(new THREE.SphereGeometry(.075,20,14),std(0x1f2937,{clearcoat:1}));e.position.set(s*.3,.12,.76);g.add(e);
    const b=new THREE.Mesh(new THREE.CapsuleGeometry(.03,.2,4,8),std(0x3b2416));b.rotation.z=Math.PI/2+s*.12;b.position.set(s*.3,.3,.76);g.add(b);
    const ear=new THREE.Mesh(new THREE.SphereGeometry(.16,20,14),sk);ear.scale.set(.45,1,.7);ear.position.set(s*.82,0,.05);g.add(ear);}
  const lip=new THREE.Mesh(new THREE.TorusGeometry(.17,.045,12,32),std(0xd9627a,{clearcoat:.6}));lip.scale.set(1,.45,1);lip.position.set(0,-.46,.74);g.add(lip);
  const hairM=std(0x3b2416,{roughness:.7,side:THREE.DoubleSide});
  const capT=o.bald?Math.PI*.30:Math.PI*.40;
  const cap=new THREE.Mesh(new THREE.SphereGeometry(1.05,64,40,0,Math.PI*2,0,capT),hairM);cap.scale.set(.84,1.02,.9);cap.rotation.x=-.32;g.add(cap);
  const back=new THREE.Mesh(new THREE.SphereGeometry(1.06,48,32,Math.PI*1.03,Math.PI*.94,0,Math.PI*.78),hairM);back.scale.set(.86,1.04,.92);g.add(back);
  if(!o.bald){const fr=new THREE.Mesh(new THREE.SphereGeometry(1.06,48,24,Math.PI*.38,Math.PI*.24,Math.PI*.18,Math.PI*.14),hairM);fr.scale.set(.84,1.02,.9);g.add(fr);}
  return g;}
function figure(col=0xf2c4a8,o={}){const g=new THREE.Group(),m=std(col,{roughness:.55,clearcoat:.2}),w=o.wide||1;
  const hd=new THREE.Mesh(new THREE.SphereGeometry(.3,32,24),m);hd.scale.set(o.moon?1.15:1,1.08,1);hd.position.y=1.42;g.add(hd);
  const nk=new THREE.Mesh(new THREE.CylinderGeometry(.11,.13,.2,16),m);nk.position.y=1.1;g.add(nk);
  const tr=new THREE.Mesh(new THREE.CapsuleGeometry(.36,.7,10,24),m);tr.scale.set(w,1,.62*Math.sqrt(w));tr.position.y=.45;g.add(tr);
  const hip=new THREE.Mesh(new THREE.SphereGeometry(.4,24,16),m);hip.scale.set(1.05,.6,.7);hip.position.y=-.12;g.add(hip);
  for(const s of[-1,1]){const ar=new THREE.Mesh(new THREE.CapsuleGeometry(.09,.85,6,12),m);ar.position.set(s*(.5*w+.06),.42,0);ar.rotation.z=s*.12;g.add(ar);
    const lg=new THREE.Mesh(new THREE.CapsuleGeometry(.14,1.15,6,12),m);lg.position.set(s*.2,-.9,0);g.add(lg);}
  const hairM=std(0x3b2416,{roughness:.7});const hc=new THREE.Mesh(new THREE.SphereGeometry(.32,32,16,0,Math.PI*2,0,Math.PI*.55),hairM);hc.position.set(0,1.47,-.03);hc.rotation.x=-.35;g.add(hc);
  return g;}
const ZONES={lip:[V(0,1.31,.27),V(0,0,1),[.16,.03]],chin:[V(0,1.17,.2),V(0,-.3,1),[.18,.06]],chest:[V(0,.72,.24),V(0,0,1),[.4,.25]],
  abd:[V(0,.28,.24),V(0,0,1),[.3,.22]],low:[V(0,-.05,.25),V(0,0,1),[.22,.16]],arm:[V(.56,.55,.06),V(1,0,.4),[.05,.4]],
  thigh:[V(.2,-.65,.14),V(0,0,1),[.18,.4]],back:[V(0,.6,-.24),V(0,0,-1),[.45,.4]]};

Object.assign(SCENES,{
  // face close-up: hair on androgen zones, acne, temporal balding, deep voice
  face(a,cues,k){const s=stage(),cam=cam32();floor(s,-1.6,5,3);const h=head({bald:!!k.bald});s.add(h);
    const zs=(k.hair||'').split(',').filter(Boolean), T=[];
    const ZF={lip:[V(0,-.33,.8),V(0,-.15,1),[.36,.06,.05],40],chin:[V(0,-.9,.55),V(0,-.7,.7),[.5,.18,.2],70],cheek:[V(.46,-.45,.58),V(.6,-.2,.8),[.16,.3,.1],30],
      cheekL:[V(-.46,-.45,.58),V(-.6,-.2,.8),[.16,.3,.1],30]};
    zs.forEach((z,i)=>{const d=ZF[z];if(d)T.push(hairTufts(h,d[0],d[1],d[3],d[2],11+i,.08,.011));if(z==='cheek'){const e=ZF.cheekL;T.push(hairTufts(h,e[0],e[1],e[3],e[2],31,.08,.011));}});
    const acne=[];if(k.acne){const r=rnd(5);for(let i=0;i<16;i++){const sd=i%2?1:-1,p=V(sd*(.28+r()*.22),-.45+r()*.38,0);p.z=Math.sqrt(Math.max(.01,1-(p.x/.82)**2-(p.y)**2))*.88+.01;
      const b=new THREE.Mesh(new THREE.SphereGeometry(.035+r()*.02,10,8),std(0xd63a4a,{emissive:0x7f1d1d,emissiveIntensity:.3}));b.position.copy(p);h.add(b);acne.push(b);}}
    const waves=[];if(k.voice){for(let i=0;i<3;i++){const w=new THREE.Mesh(new THREE.TorusGeometry(.25+i*.18,.02,8,32,Math.PI*.7),glow(0x60a5fa,.8));w.rotation.set(0,Math.PI/2,Math.PI*.15);w.position.set(.9,-.46,.55);s.add(w);waves.push(w);}}
    let rec=null;if(false){rec=[];for(const sd of[-1,1]){const r2=new THREE.Mesh(new THREE.SphereGeometry(.14,16,12),glow(0xffd166,.0));r2.position.set(sd*.45,.78,.55);h.add(r2);rec.push(r2);}}
    const t=k.lab?label(k.lab,{border:k.bad?'#ef4444':'#ffd166',size:.3}):null;if(t){t.position.set(0,1.45,0);s.add(t);}
    return {cam,s,update(lt){camOrbit(cam,lt,{r:6.2,y:.25,a0:.2,amp:.2,spd:.08,look:V(.25,0,0)});const p=sm(.5,5,lt);T.forEach(x=>x.set(p));
      acne.forEach((b,i)=>{b.scale.setScalar(sm(.6+i*.15,1.4+i*.15,lt));});
      waves.forEach((w,i)=>{const u=((lt*.6)+i/3)%1;w.scale.setScalar(.6+u*1.2);w.material.opacity=.8*(1-u)*sm(.5,1.5,lt);w.position.x=.9+u*.9;});
      if(rec)rec.forEach(r2=>{r2.material.opacity=.45*sm(1,2.5,lt)*(.7+.3*Math.sin(lt*3));});
      if(t)t.material.opacity=fadeIn(lt,1.2);}};},
  // whole body: androgen-sensitive zones light up with hair; cushing body option
  body(a,cues,k){const s=stage(),cam=cam32();floor(s,-1.75,5,3);const f=figure(C.skin,{wide:k.cush?1.35:1,moon:!!k.cush});s.add(f);
    const zs=(k.zones||'').split(',').filter(Boolean),T=[],G=[];
    zs.forEach((z,i)=>{const d=ZONES[z];if(!d)return;T.push(hairTufts(f,d[0],d[1],Math.round(8*d[2][0]*d[2][1]/.02)+10,[d[2][0],d[2][1],.02],50+i,.06,.008));
      const gl=new THREE.Mesh(new THREE.SphereGeometry(1,24,16),glow(0xffd166,0));gl.scale.set(d[2][0]*.8+.06,d[2][1]*.8+.06,.05);gl.position.copy(d[0]).add(d[1].clone().multiplyScalar(.03));f.add(gl);G.push(gl);
      if(z!=='lip'&&z!=='chin'&&z!=='back'&&d[0].x!==0){}});
    const strI=[];if(k.cush){for(const sd of[-1,1])for(let j=0;j<3;j++){const st=new THREE.Mesh(new THREE.CapsuleGeometry(.012,.22,4,6),std(0x8b2c8f,{emissive:0x581c87,emissiveIntensity:.4}));st.position.set(sd*(.22+j*.07),.15+j*.06,.24);st.rotation.z=sd*.5;f.add(st);strI.push(st);}}
    const t=k.lab?tag(s,k.lab,zs[0]&&ZONES[zs[0]]?ZONES[zs[0]][0].clone():V(0,.4,.3),V(1.25,1.05,.4),{border:k.bad?'#ef4444':'#ffd166'}):null;
    return {cam,s,update(lt){camOrbit(cam,lt,{r:7.0,y:.5,a0:-.15,amp:.3,spd:.09,look:V(.3,0,0)});const p=sm(.5,5,lt);T.forEach(x=>x.set(p));
      G.forEach((g2,i)=>{g2.material.opacity=.12*sm(.4+i*.5,1.2+i*.5,lt)*(.75+.25*Math.sin(lt*2+i));});strI.forEach(x=>x.scale.y=sm(1,3,lt)+.001);if(t)t.set(fadeIn(lt,1.4));}};},
  // Ferriman-Gallwey bars: 9 areas, 0-4 each
  fg(a,cues,k){const s=stage(),cam=cam32();floor(s,-1.3,9,3);const names=['Lip','Chin','Chest','Up abd','Low abd','Arm','Thigh','Up back','Low back'];
    const v=(k.v||'2,2,1,2,2,1,2,2,2').split(',').map(Number),tot=v.reduce((x,y)=>x+y,0),bars=[];
    names.forEach((n,i)=>{const x=-3.2+i*.8;for(let j=0;j<4;j++){const sl=new THREE.Mesh(new THREE.BoxGeometry(.5,.32,.5),std(0x24356e,{roughness:.5}));sl.position.set(x,-1.1+j*.36,0);s.add(sl);}
      const b=new THREE.Mesh(new THREE.BoxGeometry(.52,.34,.52),std(v[i]>=3?0xf87171:0xfbbf24,{clearcoat:.8}));s.add(b);bars.push([b,x,v[i]]);
      const l=label(n,{border:'#475569',size:.17});l.position.set(x,-1.55,.4);s.add(l);});
    const top=label('',{size:.01});const tl=label((k.lab||('Score '+tot)),{border:tot>15?'#ef4444':'#ffd166',size:.36});tl.position.set(0,1.05,0);s.add(tl);
    return {cam,s,update(lt){cam.position.set(Math.sin(lt*.08)*.8,.6,8.3);cam.lookAt(0,-.4,0);
      bars.forEach(([b,x,vv],i)=>{const p=sm(.5+i*.35,1.4+i*.35,lt);const h=Math.max(.01,vv*.36*p);b.scale.y=h/.34;b.position.set(x,-1.28+h/2,0);b.visible=vv>0;});
      tl.material.opacity=fadeIn(lt,4.2);}};},
  // hair follicle in skin: androgen turns fine vellus hair into thick dark terminal hair; drug blocks
  follicle(a,cues,k){const s=stage(),cam=cam32();const g=new THREE.Group();s.add(g);
    const lay=[[0xf6d2bd,.25,.75],[0xeab39a,.9,.1],[0xf3e2b5,.7,-.7]];lay.forEach(([c,h,y])=>{const b=new THREE.Mesh(new THREE.BoxGeometry(4.6,h,1.6),std(c,{roughness:.7}));b.position.y=y;g.add(b);});
    const fol=new THREE.Mesh(new THREE.CylinderGeometry(.16,.12,1.3,24,1,true),std(0xc97b6b,{side:THREE.DoubleSide}));fol.position.set(0,.05,.81);g.add(fol);
    const bulb=new THREE.Mesh(new THREE.SphereGeometry(.24,24,16),std(0xd8826f));bulb.position.set(0,-.62,.81);g.add(bulb);
    const hair=new THREE.Mesh(new THREE.CylinderGeometry(1,1,1,12),std(0x2a1a12,{roughness:.6}));g.add(hair);
    const rec=[];for(let i=0;i<4;i++){const r=new THREE.Mesh(new THREE.SphereGeometry(.05,10,8),std(0x34d399,{emissive:0x065f46,emissiveIntensity:.5}));const a2=i/4*Math.PI*2;r.position.set(Math.cos(a2)*.27,-.62+Math.sin(a2)*.1,.81+Math.sin(a2)*.12);g.add(r);rec.push(r);}
    const ps=[];for(let i=0;i<10;i++){const p=new THREE.Mesh(new THREE.SphereGeometry(.07,12,8),glow(0xffd166,.95));s.add(p);ps.push(p);}
    const block=k.drug?new THREE.Mesh(new THREE.TorusGeometry(.42,.05,10,40),glow(0x60a5fa,.0)):null;if(block){block.position.set(0,-.62,.81);s.add(block);}
    const t=k.lab?tag(s,k.lab,V(0,-.62,.95),V(1.45,1.35,.9),{border:k.bad?'#ef4444':'#ffd166'}):null;
    const tA=label('Androgen',{border:'#ffd166',size:.22});tA.position.set(-1.9,-1.35,.9);s.add(tA);
    return {cam,s,update(lt){camOrbit(cam,lt,{r:7.6,y:.6,a0:.2,amp:.25,look:V(0,.1,.4)});
      const grow=k.drug?(1-sm(3,7,lt))*.8+.2:sm(1,6,lt);const th=.018+.05*grow,L=.6+1.3*grow;hair.scale.set(th,L,th);hair.position.set(0,-.55+L/2,.81);hair.material.color.setHex(grow>.5?0x2a1a12:0xb08968);
      ps.forEach((p,i)=>{const u=((lt*.18)+i/ps.length)%1;const x=-2.2+u*2.2, y=-.95+Math.sin(u*3)*.1;const stop=k.drug&&lt>2.5?Math.min(x,-.55):x;p.position.set(stop,y+(k.drug&&x>-.55&&lt>2.5?.35*Math.sin(i):0),.95);p.material.opacity=.9*Math.min(1,u*6,(1-u)*6);});
      rec.forEach(r=>r.scale.setScalar(1+.3*Math.sin(lt*3)*(k.drug?1-sm(2,3,lt):1)));if(block)block.material.opacity=.9*sm(2,3,lt);tA.material.opacity=fadeIn(lt,.6);if(t)t.set(fadeIn(lt,1.5));}};},
  // ovaries: normal | pcos (string of pearls) | tumour (solid androgen mass)
  ovary(a,cues,k){const s=stage(),cam=cam32();floor(s,-1.4,6,3);const mode=k.mode||'pcos';
    const ut=new THREE.Mesh(new THREE.SphereGeometry(.55,32,24),std(C.rose,{roughness:.5}));ut.scale.set(1,1.25,.8);ut.position.set(0,-.2,-.3);s.add(ut);
    const OV=[];for(const sd of[-1,1]){const g=new THREE.Group();g.position.set(sd*1.75,.15,0);s.add(g);
      const tube=new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(sd*.45,.25,-.3),V(sd*.9,.75,-.2),V(sd*1.5,.75,0),V(sd*1.95,.4,.1)]),30,.06,8),std(0xf0a0b0));s.add(tube);
      const big=(mode==='pcos')||(mode==='tumour'&&sd>0);const ov=new THREE.Mesh(new THREE.SphereGeometry(.62,48,32),glass(0xf7d4dc,mode==='pcos'?.42:.9,{roughness:.35}));ov.scale.set(1.25,.85,.85);g.add(ov);
      const core=new THREE.Mesh(new THREE.SphereGeometry(.4,32,24),std(0xefc2cc,{roughness:.7}));core.scale.set(1.2,.8,.8);g.add(core);
      const fs=[];if(mode==='pcos'){for(let i=0;i<14;i++){const a2=i/14*Math.PI*2;const f=new THREE.Mesh(new THREE.SphereGeometry(.12,18,12),glass(0x38bdf8,.85,{emissive:0x0c4a6e,emissiveIntensity:.3}));f.position.set(Math.cos(a2)*.6,Math.sin(a2)*.42,.08);g.add(f);fs.push(f);}}
      else{const f=new THREE.Mesh(new THREE.SphereGeometry(.16,18,12),glass(0x38bdf8,.8));f.position.set(.2,.1,.3);g.add(f);}
      let tm=null;if(mode==='tumour'&&sd>0){const geo=new THREE.IcosahedronGeometry(.75,4),p=geo.attributes.position,v=new THREE.Vector3();for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);v.multiplyScalar(1+.12*Math.sin(v.x*7)*Math.sin(v.y*6+1)*Math.sin(v.z*5));p.setXYZ(i,v.x,v.y,v.z);}geo.computeVertexNormals();
        tm=new THREE.Mesh(geo,std(0xf5b041,{roughness:.6,clearcoat:.3}));tm.position.set(.25,.1,.2);g.add(tm);}
      OV.push({g,fs,tm,sd});}
    const ps=[];if(mode==='tumour'){for(let i=0;i<12;i++){const p=new THREE.Mesh(new THREE.SphereGeometry(.06,10,8),glow(0xffd166,.9));s.add(p);ps.push(p);}}
    const t=k.lab?tag(s,k.lab,mode==='tumour'?V(2.1,.4,.6):V(-1.75+.6,.15,.4),mode==='tumour'?V(1.1,1.55,.4):V(-1.2,1.5,.5),{border:k.bad?'#ef4444':'#ffd166'}):null;
    return {cam,s,update(lt){camOrbit(cam,lt,{r:7.4,y:.9,amp:.25,look:V(0,0,0)});
      OV.forEach(o=>{o.g.rotation.y=Math.sin(lt*.4+o.sd)*.25;o.fs.forEach((f,i)=>f.scale.setScalar(sm(.3+i*.12,.9+i*.12,lt)));if(o.tm){o.tm.scale.setScalar(.25+.75*sm(.5,4,lt));}});
      ps.forEach((p,i)=>{const u=((lt*.25)+i/ps.length)%1;p.position.set(2.0+Math.sin(i*2)*.4,.5+u*1.6,.3+Math.cos(i)*.3);p.material.opacity=.9*sm(2,3,lt)*Math.min(1,(1-u)*4);});if(t)t.set(fadeIn(lt,1.4));}};},
  // adrenals on kidneys; tumour = DHEA-S factory
  adrenal(a,cues,k){const s=stage(),cam=cam32();floor(s,-1.5,6,3);const ads=[];
    for(const sd of[-1,1]){const kd=kidney();kd.scale.setScalar(.75);kd.position.set(sd*1.2,-.35,0);kd.rotation.y=sd>0?Math.PI:0;s.add(kd);
      const ad=new THREE.Mesh(new THREE.ConeGeometry(.38,.5,4),std(0xf6c453,{roughness:.55}));ad.position.set(sd*1.2,.55,0);ad.rotation.y=Math.PI/4;s.add(ad);ads.push(ad);}
    let tm=null;const big=k.mode==='tumour';if(big){const geo=new THREE.IcosahedronGeometry(.55,4),p=geo.attributes.position,v=new THREE.Vector3();for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);v.multiplyScalar(1+.1*Math.sin(v.x*8)*Math.sin(v.y*7)*Math.sin(v.z*6+1));p.setXYZ(i,v.x,v.y,v.z);}geo.computeVertexNormals();
      tm=new THREE.Mesh(geo,std(0xe8a33d,{roughness:.6}));tm.position.set(-1.25,.85,.1);s.add(tm);}
    const ps=[];for(let i=0;i<12;i++){const p=new THREE.Mesh(new THREE.SphereGeometry(.06,10,8),glow(0xffd166,.9));s.add(p);ps.push(p);}
    const t=k.lab?tag(s,k.lab,big?V(-1.25,.95,.5):V(-1.2,.6,.3),V(-.2,1.6,.5),{border:k.bad?'#ef4444':'#ffd166'}):null;
    return {cam,s,update(lt){camOrbit(cam,lt,{r:6.6,y:.8,amp:.3,look:V(0,.1,0)});if(tm)tm.scale.setScalar(.2+.8*sm(.5,4,lt));if(k.mode==='hyper')ads.forEach(a2=>a2.scale.setScalar(1+.35*sm(1,4,lt)));
      ps.forEach((p,i)=>{const u=((lt*.22)+i/ps.length)%1;const sx=big?-1.25:(i%2?1.2:-1.2);p.position.set(sx+Math.sin(i*3)*.3,.9+u*1.1,.2);p.material.opacity=(big||k.mode==='hyper'?.95:.35)*sm(1.5,2.5,lt)*Math.min(1,(1-u)*4);});if(t)t.set(fadeIn(lt,1.3));}};},
  // steroid pathway: cholesterol -> 17-OHP -> aldosterone | cortisol | androgens ; block=21
  pathway(a,cues,k){const s=stage(),cam=cam32();const blk=k.block==='21';
    const N={chol:[V(0,1.45,0),'Cholesterol',0xcbd5e1],mid:[V(0,.3,0),'17-OHP',0xa78bfa],ald:[V(-2.3,-1.0,0),'Aldosterone',0x60a5fa],cor:[V(0,-1.0,0),'Cortisol',0x34d399],and:[V(2.3,-1.0,0),'Androgens',0xfbbf24]},M={};
    for(const key in N){const [p,n,c]=N[key];const m=new THREE.Mesh(new THREE.SphereGeometry(.32,32,24),std(c,{clearcoat:.8,emissive:c,emissiveIntensity:.12}));m.position.copy(p);s.add(m);M[key]=m;
      const l=label(n,{border:'#'+c.toString(16).padStart(6,'0'),size:.24});l.position.copy(p).add(V(0,key==='chol'?.0:-.55,.3));if(key==='chol')l.position.x+=1.15;if(key==='mid')l.position.set(1.0,.3,.3);s.add(l);}
    const path=(a2,b)=>new THREE.CatmullRomCurve3([N[a2][0].clone(),N[a2][0].clone().lerp(N[b][0],.5).add(V(0,.15,.2)),N[b][0].clone()]);
    const P={cm:path('chol','mid'),ma:path('mid','ald'),mc:path('mid','cor'),mn:path('mid','and')};
    for(const key in P){s.add(new THREE.Mesh(new THREE.TubeGeometry(P[key],30,.025,8),std(0x475569)));}
    const F={};for(const key in P){F[key]=flowParticles(s,P[key],key==='mn'&&blk?12:6,key==='mn'?0xfbbf24:key==='ma'?0x60a5fa:key==='mc'?0x34d399:0xe2e8f0,.06);}
    const gates=[];if(blk){for(const key of['ma','mc']){const gp=P[key].getPointAt(.45);const x=label('✕',{color:'#fff',bg:'rgba(239,68,68,.95)',border:'#fecaca',size:.34});x.position.copy(gp).add(V(0,0,.3));s.add(x);gates.push(x);}
      const en=label('21-hydroxylase',{border:'#ef4444',size:.22,color:'#fecaca'});en.position.set(-1.75,.05,.4);s.add(en);gates.push(en);}
    const t=k.lab?label(k.lab,{border:k.bad?'#ef4444':'#ffd166',size:.28}):null;if(t){t.position.set(-1.9,1.45,0);s.add(t);}
    return {cam,s,update(lt){cam.position.set(Math.sin(lt*.09)*1.2,.4,7.4);cam.lookAt(0,.1,0);const g=blk?sm(2,4,lt):0;
      F.cm.set(lt,.09,1);F.ma.set(lt,.09,1-g*.97);F.mc.set(lt,.09,1-g*.97);F.mn.set(lt,.09+.08*g,blk?.4+.6*g:1);
      M.mid.scale.setScalar(1+.5*g+.05*Math.sin(lt*3)*g);M.and.scale.setScalar(1+.6*g);M.cor.scale.setScalar(1-.4*g);M.ald.scale.setScalar(1-.35*g);
      gates.forEach(x=>x.material.opacity=sm(1.5,2.5,lt));if(t)t.material.opacity=fadeIn(lt,1);}};},
  // hypothalamus-pituitary-adrenal axis; mode=cah: low cortisol -> ACTH up -> adrenal hyperplasia
  axis(a,cues,k){const s=stage(),cam=cam32();const hy=new THREE.Mesh(new THREE.CylinderGeometry(.55,.3,.4,4),std(0xfacc15));hy.rotation.y=Math.PI/4;hy.position.set(0,1.45,0);s.add(hy);
    const pit=new THREE.Mesh(new THREE.ConeGeometry(.42,.6,32),std(0xf472b6));pit.position.set(0,.4,0);s.add(pit);
    const ad=new THREE.Mesh(new THREE.ConeGeometry(.75,.85,3),std(0xf6c453,{roughness:.5}));ad.position.set(0,-.85,0);s.add(ad);
    [['Hypothalamus',1.45],['Pituitary',.4],['Adrenal',-.85]].forEach(([n,y])=>{const l=label(n,{border:'#475569',size:.22});l.position.set(-1.7,y,0);s.add(l);});
    const c1=new THREE.CatmullRomCurve3([V(0,1.2,0),V(0,.8,.1),V(0,.72,0)]),c2=new THREE.CatmullRomCurve3([V(0,.1,0),V(0,-.2,.1),V(0,-.4,0)]);
    const f1=flowParticles(s,c1,5,0xfacc15,.05),f2=flowParticles(s,c2,k.mode==='cah'?12:6,0xf472b6,.07);
    const fb=new THREE.CatmullRomCurve3([V(.5,-.8,0),V(1.5,0,.2),V(.6,1.4,0)]);const ff=flowParticles(s,fb,6,0x34d399,.05);
    const fbl=label(k.mode==='cah'?'Cortisol ↓':'Cortisol',{border:'#34d399',size:.22});fbl.position.set(1.75,.2,.2);s.add(fbl);
    const acth=label(k.mode==='cah'?'ACTH ↑↑':'ACTH',{border:'#f472b6',size:.24});acth.position.set(.95,-.1,.3);s.add(acth);
    const out=k.mode==='cah'?label('Androgens ↑',{border:'#fbbf24',size:.26}):null;if(out){out.position.set(0,-1.65,.4);s.add(out);}
    const t=k.lab?label(k.lab,{border:k.bad?'#ef4444':'#ffd166',size:.28}):null;if(t){t.position.set(1.6,1.5,0);s.add(t);}
    return {cam,s,update(lt){camOrbit(cam,lt,{r:7.6,y:.3,amp:.3,look:V(0,.0,0)});f1.set(lt,.15,1);const c=k.mode==='cah';f2.set(lt,c?.2:.12,1);ff.set(lt,.1,c?.25:1);
      ad.scale.setScalar(1+(c?.35*sm(1,5,lt):0));ad.rotation.y=lt*.2;if(out)out.material.opacity=fadeIn(lt,3);if(t)t.material.opacity=fadeIn(lt,1);}};},
  // PCOS venn of 3 glass spheres
  venn(a,cues,k){const s=stage(),cam=cam32();const D=[['Hirsutism · acne',0x38bdf8,V(-.65,.35,0)],['Anovulation',0xf87171,V(.65,.35,0)],['Obesity · insulin',0xfacc15,V(0,-.6,0)]],sp=[];
    D.forEach(([n,c,p],i)=>{const m=new THREE.Mesh(new THREE.SphereGeometry(1,40,30),glass(c,.38,{roughness:.2}));m.position.copy(p);s.add(m);sp.push(m);
      const l=label(n,{border:'#'+c.toString(16).padStart(6,'0'),size:.24});l.position.copy(p).multiplyScalar(2.2).add(V(0,i<2?.55:-.35,.5));s.add(l);sp.push(l);});
    const c=label(k.lab||'PCOS',{border:'#ffd166',size:.34});c.position.set(0,0,1.4);s.add(c);
    return {cam,s,update(lt){camOrbit(cam,lt,{r:7.2,y:.3,amp:.3,look:V(0,-.05,0)});sp.forEach((m,i)=>{const g=sm(.3+Math.floor(i/2)*.8,1.1+Math.floor(i/2)*.8,lt);if(m.isSprite)m.material.opacity=g;else m.scale.setScalar(.2+.8*g);});c.material.opacity=fadeIn(lt,3);}};},
  // insulin resistance <-> androgen loop ; cut=1 breaks it (weight loss / metformin)
  loop(a,cues,k){const s=stage(),cam=cam32();const A=V(-1.5,0,0),B=V(1.5,0,0);
    const n1=new THREE.Mesh(new THREE.SphereGeometry(.5,32,24),std(0x38bdf8,{clearcoat:.8}));n1.position.copy(A);s.add(n1);
    const n2=new THREE.Mesh(new THREE.SphereGeometry(.5,32,24),std(0xfbbf24,{clearcoat:.8}));n2.position.copy(B);s.add(n2);
    const l1=label('Insulin ↑',{border:'#38bdf8',size:.26});l1.position.set(-1.5,-.85,.4);s.add(l1);const l2=label('Androgens ↑',{border:'#fbbf24',size:.26});l2.position.set(1.5,-.85,.4);s.add(l2);
    const top=new THREE.CatmullRomCurve3([V(-1.0,.35,0),V(0,1.2,.2),V(1.0,.35,0)]),bot=new THREE.CatmullRomCurve3([V(1.0,-.35,0),V(0,-1.2,.2),V(-1.0,-.35,0)]);
    s.add(new THREE.Mesh(new THREE.TubeGeometry(top,30,.03,8),std(0x475569)));s.add(new THREE.Mesh(new THREE.TubeGeometry(bot,30,.03,8),std(0x475569)));
    const f1=flowParticles(s,top,8,0xffd166,.07),f2=flowParticles(s,bot,8,0x38bdf8,.07);
    const ol=label('Ovary makes more androgen',{border:'#475569',size:.2});ol.position.set(0,1.45,.2);s.add(ol);
    const cut=k.cut?label(k.cut,{border:'#34d399',size:.28}):null;if(cut){cut.position.set(0,-1.55,.5);s.add(cut);}
    const t=k.lab?label(k.lab,{border:'#ffd166',size:.28}):null;if(t){t.position.set(0,.0,.6);s.add(t);}
    return {cam,s,update(lt){camOrbit(cam,lt,{r:6.6,y:.4,amp:.3});const g=k.cut?sm(3,5,lt):0;f1.set(lt,.12*(1-g*.7),1-g*.6);f2.set(lt,.12*(1-g*.7),1-g*.6);
      n1.scale.setScalar(1+.1*Math.sin(lt*3)-.3*g);n2.scale.setScalar(1+.1*Math.sin(lt*3+1)-.3*g);ol.material.opacity=fadeIn(lt,1.2);if(cut)cut.material.opacity=sm(3,4,lt);if(t)t.material.opacity=fadeIn(lt,.8);}};},
  // hormone bars vs normal line: 'bars|Testosterone=3|DHEA-S=1|lab=...' (1 = upper normal)
  bars(a,cues,k){const s=stage(),cam=cam32();floor(s,-1.25,7,3);const items=Object.entries(k).filter(([n])=>!['lab','bad','hi'].includes(n)).map(([n,v])=>[n,+v]);
    const W=items.length,B=[];items.forEach(([n,v],i)=>{const x=(i-(W-1)/2)*1.35;const b=new THREE.Mesh(new THREE.BoxGeometry(.7,1,.7),std(v>1.05?0xf87171:v<.95?0x60a5fa:0x34d399,{clearcoat:.8}));s.add(b);B.push([b,x,v]);
      const l=label(n,{border:'#475569',size:.2});l.position.set(x,-1.55,.5);s.add(l);});
    const nl=new THREE.Mesh(new THREE.BoxGeometry(W*1.35+.6,.03,.9),glow(0x34d399,.8));nl.position.y=-1.15+.85;s.add(nl);
    const nlab=label('Upper normal',{border:'#34d399',size:.18,color:'#a7f3d0'});nlab.position.set(-(W*1.35)/2-.35,-.3,.4);s.add(nlab);
    const t=k.lab?label(k.lab,{border:k.bad?'#ef4444':'#ffd166',size:.3}):null;if(t){t.position.set(0,1.55,0);s.add(t);}
    return {cam,s,update(lt){camOrbit(cam,lt,{r:7.6,y:.7,amp:.25,look:V(0,.0,0)});B.forEach(([b,x,v],i)=>{const h=Math.max(.02,Math.min(2.6,v*.85)*sm(.5+i*.5,2+i*.5,lt));b.scale.y=h;b.position.set(x,-1.15+h/2,0);});if(t)t.material.opacity=fadeIn(lt,2.5);}};},
  // back of neck: acanthosis nigricans
  neck(a,cues,k){const s=stage(),cam=cam32();floor(s,-1.6,5,3);const m=std(C.skin,{roughness:.6});
    const nk=new THREE.Mesh(new THREE.CylinderGeometry(.75,.85,1.6,48),m);nk.position.y=-.2;s.add(nk);
    const sh=new THREE.Mesh(new THREE.SphereGeometry(1.6,48,24,0,Math.PI*2,0,Math.PI/2),m);sh.scale.set(1.3,.35,.8);sh.position.y=-1.0;s.add(sh);
    const hd=head();hd.position.y=1.15;hd.scale.setScalar(.95);s.add(hd);
    const geo=new THREE.CylinderGeometry(.795,.83,.7,64,8,true,Math.PI*.15,Math.PI*1.7),p=geo.attributes.position,v=new THREE.Vector3();for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);const r=1+.012*Math.sin(v.y*40);p.setXYZ(i,v.x*r,v.y,v.z*r);}geo.computeVertexNormals();
    const an=new THREE.Mesh(geo,std(0x5b3a24,{roughness:.95,transparent:true,opacity:0}));an.position.y=.05;s.add(an);
    const t=tag(s,k.lab||'Velvety dark skin',V(0,.05,-.8),V(1.6,1.3,-.5),{border:'#ffd166'});
    return {cam,s,update(lt){camOrbit(cam,lt,{r:7.2,y:.7,a0:Math.PI*.9,amp:.3,look:V(0,.35,0)});an.material.opacity=.92*sm(.8,4,lt);t.set(fadeIn(lt,2));}};},
  // endometrium: thick = unopposed oestrogen ; protect = progestogen sheds lining
  endo(a,cues,k){const s=stage(),cam=cam32();floor(s,-2.2,5,3);const U=uterus();U.g.children.slice(2).forEach(c=>c.visible=false);U.g.scale.setScalar(.82);s.add(U.g);
    const lin=new THREE.Mesh(new THREE.SphereGeometry(.7,40,30,Math.PI*.31,Math.PI*1.38),std(0xb91c3c,{roughness:.8,side:THREE.DoubleSide,emissive:0x450a0a,emissiveIntensity:.2}));lin.scale.set(.8,1.2,.8);lin.position.y=.25;U.g.add(lin);
    const ps=[];for(let i=0;i<10;i++){const p=new THREE.Mesh(new THREE.SphereGeometry(.06,10,8),glow(k.mode==='protect'?0x60a5fa:0xf472b6,.9));s.add(p);ps.push(p);}
    const t=tag(s,k.lab||'Thick lining',V(.3,.2,.4),V(1.9,1.3,.5),{border:k.bad||k.mode!=='protect'?'#ef4444':'#34d399'});
    const e=label(k.mode==='protect'?'Progestogen':'Oestrogen only',{border:k.mode==='protect'?'#60a5fa':'#f472b6',size:.22});e.position.set(-2.0,1.3,.3);s.add(e);
    return {cam,s,update(lt){camOrbit(cam,lt,{r:8.2,y:.5,amp:.25,look:V(0,-.2,0)});const th=k.mode==='protect'?1.5-1*sm(2,6,lt):.6+1*sm(.5,6,lt);lin.scale.set(.8*(.6+.4*th),1.2*(.7+.3*th),.8*(.6+.4*th));
      ps.forEach((p,i)=>{const u=((lt*.2)+i/ps.length)%1;p.position.set(-2.0+u*2.0,1.0-u*.8+Math.sin(i)*.15,.4);p.material.opacity=.9*Math.min(1,(1-u)*4,u*6);});t.set(fadeIn(lt,1.5));e.material.opacity=fadeIn(lt,.6);}};},
  // weight loss: scale dial + slimming figure
  scale(a,cues,k){const s=stage(),cam=cam32();floor(s,-1.6,6,3);const f=figure();f.position.set(1.2,-.05,0);f.scale.setScalar(.85);s.add(f);
    const sc=new THREE.Mesh(new THREE.BoxGeometry(1.6,.18,1.3),std(0xe2e8f0,{metalness:.4,roughness:.3}));sc.position.set(-1.3,-1.45,0);s.add(sc);
    const dial=new THREE.Mesh(new THREE.CylinderGeometry(.38,.38,.04,40),std(0xfdf8f2));dial.position.set(-1.3,-1.33,.25);s.add(dial);
    const nd=new THREE.Mesh(new THREE.BoxGeometry(.03,.02,.3),std(0xef4444));const np=new THREE.Group();nd.position.z=.15;np.add(nd);np.position.set(-1.3,-1.3,.25);s.add(np);
    const lab=label(k.lab||'Lose 5–10%',{border:'#34d399',size:.3});lab.position.set(-1.3,.9,0);s.add(lab);
    const ar=straightArrow(s,V(-1.3,.4,0),V(-1.3,-.6,0),0x34d399);
    return {cam,s,update(lt){camOrbit(cam,lt,{r:7,y:.6,amp:.25,look:V(0,-.2,0)});const p=sm(1,6,lt);f.scale.set(.85*(1.25-.25*p),.85,.85*(1.15-.15*p));np.rotation.y=1.2-1.4*p;lab.material.opacity=fadeIn(lt,1);
      ar.children.forEach(c=>c.material.opacity=.9*(.6+.4*Math.sin(lt*3)));}};},
  // androgen sources pie
  pie(a,cues,k){const s=stage(),cam=cam32();floor(s,-1.2,5,3);const parts=[['Ovary',+(k.ovary||25),0xf472b6],['Adrenal',+(k.adrenal||25),0xfbbf24],['Fat / skin',+(k.periph||50),0x60a5fa]];
    let a0=0;const W=[];parts.forEach(([n,v,c])=>{const th=v/100*Math.PI*2;const m=new THREE.Mesh(new THREE.CylinderGeometry(1.3,1.3,.4,64,1,false,a0,th),std(c,{clearcoat:.6}));s.add(m);
      const mid=a0+th/2;const l=label(n+' '+v+'%',{border:'#'+c.toString(16).padStart(6,'0'),size:.24});l.position.set(Math.sin(mid)*2.0,.5,Math.cos(mid)*2.0);s.add(l);W.push([m,mid,l]);a0+=th;});
    const t=k.lab?label(k.lab,{border:'#ffd166',size:.28}):null;if(t){t.position.set(0,1.6,0);s.add(t);}
    return {cam,s,update(lt){cam.position.set(Math.sin(lt*.15)*1.2,3.2,5.6);cam.lookAt(0,-.1,0);W.forEach(([m,mid,l],i)=>{const g=sm(.4+i*.7,1.2+i*.7,lt);m.scale.set(g,1,g);m.position.set(Math.sin(mid)*.12*g,0,Math.cos(mid)*.12*g);l.material.opacity=g;});if(t)t.material.opacity=fadeIn(lt,2.5);}};},
});
function blister(){const g=new THREE.Group();g.add(new THREE.Mesh(new THREE.BoxGeometry(1,.7,.05),std(0xcbd5e1,{metalness:.6})));
  for(let i=0;i<6;i++){const p=new THREE.Mesh(new THREE.SphereGeometry(.09,12,8),std(i%2?0xf472b6:0xfbbf24));p.scale.z=.5;p.position.set(-.3+(i%3)*.3,i<3?.15:-.15,.05);g.add(p);}return g;}
function tubeCream(){const g=new THREE.Group();const b=new THREE.Mesh(new THREE.CapsuleGeometry(.18,.7,8,16),std(0xe0f2fe));b.scale.z=.6;g.add(b);
  const c=new THREE.Mesh(new THREE.CylinderGeometry(.09,.09,.18,16),std(0x2563eb));c.position.y=.55;g.add(c);return g;}
function laserPen(){const g=new THREE.Group();const b=new THREE.Mesh(new THREE.CylinderGeometry(.1,.12,.9,20),std(0x334155,{metalness:.6}));g.add(b);
  const beam=new THREE.Mesh(new THREE.CylinderGeometry(.02,.02,.5,8),glow(0xef4444,.9));beam.position.y=-.7;g.add(beam);g.rotation.z=.5;return g;}
function apple(){const g=new THREE.Group();const a=new THREE.Mesh(new THREE.SphereGeometry(.35,32,24),std(0x22c55e,{clearcoat:.8}));a.scale.y=.9;g.add(a);
  const st=new THREE.Mesh(new THREE.CylinderGeometry(.02,.02,.15,8),std(0x78350f));st.position.y=.36;g.add(st);return g;}
function ctRing(){const g=new THREE.Group();const r=new THREE.Mesh(new THREE.TorusGeometry(.45,.14,16,40),std(0xe5e7eb,{roughness:.3}));g.add(r);
  const b=new THREE.Mesh(new THREE.BoxGeometry(1.2,.08,.3),std(0x94a3b8));b.position.y=-.3;g.add(b);return g;}
function ovMini(){const g=new THREE.Group();const o=new THREE.Mesh(new THREE.SphereGeometry(.4,24,16),std(0xf7d4dc));o.scale.set(1.25,.85,.85);g.add(o);
  for(let i=0;i<8;i++){const a2=i/8*Math.PI*2;const f=new THREE.Mesh(new THREE.SphereGeometry(.08,10,8),std(0x38bdf8));f.position.set(Math.cos(a2)*.42,Math.sin(a2)*.28,.18);g.add(f);}return g;}
function kidMini(){const g=new THREE.Group();const kd=kidney();kd.scale.setScalar(.45);g.add(kd);const ad=new THREE.Mesh(new THREE.ConeGeometry(.22,.3,4),std(0xf6c453));ad.position.y=.55;g.add(ad);return g;}
Object.assign(OBJ,{pill:blister,cream:tubeCream,laser:laserPen,apple,ct:ctRing,ovary:ovMini,adrenal:kidMini,tube:()=>vial(0xfca5a5),
  bars:()=>{const g=new THREE.Group();[.4,.9,.6].forEach((h,i)=>{const b=new THREE.Mesh(new THREE.BoxGeometry(.22,h,.22),std([0x60a5fa,0xf87171,0x34d399][i]));b.position.set(-.3+i*.3,h/2,0);g.add(b);});return g;},
  face:()=>{const h=head();h.scale.setScalar(.45);return h;}});


// acanthosis nigricans: dark velvety patches at the classic sites + magnified velvety skin
function velvet(r,seed){const geo=new THREE.SphereGeometry(r,32,20),p=geo.attributes.position,v=new THREE.Vector3(),R=rnd(seed);const ph=R()*6;
  for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);const n=1+.04*Math.sin(v.x*40+ph)*Math.sin(v.y*36);p.setXYZ(i,v.x*n,v.y*n,v.z*.35);}
  geo.computeVertexNormals();return new THREE.Mesh(geo,std(0x3d2617,{roughness:1,clearcoat:0}));}
SCENES.acn=function(a,cues,k){const s=stage(),cam=cam32();floor(s,-1.75,7,3);const f=figure(C.skin,{wide:1.15});f.position.x=-1.2;s.add(f);
  const SITES=[['Neck',[[0,1.06,.13,.2,.09,0]],V(-2.75,1.25,.4)],['Armpit',[[-.52,.84,.1,.08,.13,0],[.52,.84,.1,.08,.13,0]],V(-2.85,.75,.4)],
    ['Elbow',[[-.66,.42,.08,.07,.1,0],[.66,.42,.08,.07,.1,0]],V(-2.85,.25,.4)],['Knuckles',[[-.71,-.02,.07,.06,.06,0],[.71,-.02,.07,.06,.06,0]],V(-2.85,-.25,.4)],
    ['Groin',[[-.15,-.25,.26,.09,.07,.5],[.15,-.25,.26,.09,.07,-.5]],V(.35,-.55,.4)],['Knee',[[-.2,-.85,.14,.11,.11,0],[.2,-.85,.14,.11,.11,0]],V(.35,-1.05,.4)]];
  const P=[];SITES.forEach(([n,list,lp],i)=>{const ms=list.map(([x,y,z,rx,ry,rz],j)=>{const m=velvet(1,i*7+j);m.scale.set(rx,ry,1);m.position.set(x,y,z);m.rotation.z=rz;f.add(m);return m;});
    if(n==='Neck'){const ring=new THREE.Mesh(new THREE.CylinderGeometry(.122,.135,.14,40,1,true),ms[0].material);ring.position.y=1.06;f.add(ring);}
    let ring=null;if(n==='Neck')ring=f.children[f.children.length-1];const at=V(list[0][0]-1.2,list[0][1],list[0][2]);const t=tag(s,n,at,lp,{border:'#a78b6d',size:.2});P.push([ms.concat(ring?[ring]:[]),t,i,list]);});
  // magnified skin block
  const W=1.7,D=1.1,geo=new THREE.PlaneGeometry(W,D,90,60);geo.rotateX(-Math.PI/2);const base=geo.attributes.position.array.slice();
  const top=new THREE.Mesh(geo,new THREE.MeshPhysicalMaterial({color:C.skin,roughness:.95,vertexColors:false}));const sk=new THREE.Group();sk.position.set(2.15,.3,0);sk.rotation.set(.55,-.35,0);s.add(sk);top.position.set(0,.25,0);sk.add(top);
  const blk=new THREE.Mesh(new THREE.BoxGeometry(W,.55,D),std(0xe9b79c,{roughness:.8}));blk.position.set(0,-.03,0);sk.add(blk);
  const der=new THREE.Mesh(new THREE.BoxGeometry(W+.002,.22,D+.002),std(0xf3e2b5,{roughness:.8}));der.position.set(0,-.25,0);sk.add(der);
  const lens=new THREE.Mesh(new THREE.TorusGeometry(.26,.02,10,40),glow(0xffd166,.9));lens.position.set(-1.2,1.06,.3);s.add(lens);
  const link=new THREE.BufferGeometry().setFromPoints([V(-1.02,1.1,.3),V(1.3,.75,0)]);const ln=new THREE.Line(link,new THREE.LineBasicMaterial({color:0xffd166,transparent:true,opacity:0}));s.add(ln);
  const zl=label('Magnified: thick, velvety',{border:'#ffd166',size:.22});zl.position.set(2.15,1.25,0);s.add(zl);
  const t=k.lab?label(k.lab,{border:'#ffd166',size:.3}):null;if(t){t.position.set(-.2,1.95,0);s.add(t);}
  const dark=new THREE.Color(0x3d2617),light=new THREE.Color(C.skin);
  return {cam,s,update(lt){cam.position.set(.45+Math.sin(lt*.08)*.6,.45,8.6);cam.lookAt(.45,.05,0);
    P.forEach(([ms,tg,i,list])=>{const g=sm(.6+i*.55,1.4+i*.55,lt);ms.forEach((m,j)=>{m.visible=g>.01;if(list[j])m.scale.set(list[j][3]*g,list[j][4]*g,g);else m.scale.set(1,g,1);});tg.set(g);});
    const g=sm(1,6,lt),pa=top.geometry.attributes.position;for(let i=0;i<pa.count;i++){const x=base[i*3],z=base[i*3+2];
      const h=g*1.1*(.045*Math.abs(Math.sin(x*26+Math.sin(z*9)*1.4))+.025*Math.abs(Math.sin(z*34+x*6))+.012*Math.sin(x*80)*Math.sin(z*70));pa.setY(i,h);}
    pa.needsUpdate=true;top.geometry.computeVertexNormals();top.material.color.copy(light).lerp(dark,.85*g);
    lens.material.opacity=.9*sm(.5,1.2,lt);ln.material.opacity=.8*sm(.8,1.6,lt);zl.material.opacity=sm(1,2,lt);if(t)t.material.opacity=fadeIn(lt,.5);}};};

SCENES.steps=function(a,cues){const s=stage(),cam=cam32(); floor(s,-1.0,9,2.6);
  const items=a.map(x=>x.includes(':')?x.split(':'):[x,null]); const defs=[lungs,ivBag,()=>gauge().g,baby];
  const objs=items.map(([n,o],i)=>o&&OBJ[o]?OBJ[o]():defs[i%4]()), X=[-2.7,-.9,.9,2.7], rings=[], baseY=[];
  objs.forEach((o,i)=>{const pd=new THREE.Mesh(new THREE.CylinderGeometry(.62,.7,.25,40),std(0x2a3d78,{roughness:.4})); pd.position.set(X[i],-.9,0); s.add(pd);
    const rg=new THREE.Mesh(new THREE.TorusGeometry(.66,.04,10,48),glow(0x2dd4bf,0)); rg.rotation.x=Math.PI/2; rg.position.set(X[i],-.76,0); s.add(rg); rings.push(rg);
    const bb=new THREE.Box3().setFromObject(o), sz=bb.getSize(new THREE.Vector3()), sc=Math.min(1.15/Math.max(sz.x,sz.y,sz.z),1.6); o.scale.multiplyScalar(sc);
    const bb2=new THREE.Box3().setFromObject(o); baseY.push(-.72-bb2.min.y+.05); o.position.set(X[i],baseY[i],0); s.add(o);});
  const tg=items.map(([n],i)=>tag(s,n,V(X[i],-.78,.6),V(X[i]*.92,-1.5,.9),{border:'#60a5fa'}));
  const c=(cues||[]).slice(1);
  return {cam,s,update(lt){let act=-1; c.forEach((t,i)=>{if(lt>=t-.2) act=i;}); const tx=act<0?0:X[act]*.55;
    cam.position.set(tx*.6+Math.sin(lt*.1)*.3,1.1,8.2); cam.lookAt(tx*.5,-.2,0);
    objs.forEach((o,i)=>{const on=i<=act, g=on?sm(c[i]-.2,c[i]+.6,lt):0; o.rotation.y=Math.sin(lt*.5+i)*.45; o.position.y=baseY[i]+(i===act?.1*Math.sin(lt*2):0);
      rings[i].material.opacity=g*(i===act?1:.45); tg[i].set(on?1:.35);});}};};

export function makeScene(spec,cues){const [name,...args]=spec.split('|'); const f=SCENES[name]; if(!f) throw new Error('no scene '+name);
  const kv={}; args.forEach(x=>{const i=x.indexOf('=');if(i>0)kv[x.slice(0,i)]=x.slice(i+1);});
  const r=f(args,cues,kv); if(kv.bad){r.s.add(r.cam); const b=label('✕',{color:'#ffffff',bg:'rgba(239,68,68,.95)',border:'#fecaca',size:.42}); b.position.set(-2.25,1.12,-5); r.cam.add(b);} return r;}
export {THREE};
