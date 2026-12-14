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
function cord(s,a,b,seed=3){const r=rnd(seed),pts=[];for(let i=0;i<=8;i++){const u=i/8,p=a.clone().lerp(b,u);p.add(V(Math.sin(u*9)*.18,(r()-.5)*.1,Math.cos(u*9)*.18*(1-u)));pts.push(p);}
  const m=new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),80,.06,10),std(0xc9d6f2,{roughness:.3,clearcoat:1}));s.add(m);return m;}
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

export function makeScene(spec,cues){const [name,...args]=spec.split('|'); const f=SCENES[name]; if(!f) throw new Error('no scene '+name); return f(args,cues);}
export {THREE};
