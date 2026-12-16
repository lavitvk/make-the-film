// Menopause short: glossy procedural anatomy on a bright cyan stage (portrait 9:16).
// Every scene is a pure function of local time lt (seconds since its beat began) -> deterministic frames.
import * as THREE from './three.module.min.js';
export {THREE};

const cl=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)), sm=(a,b,x)=>{x=cl((x-a)/(b-a));return x*x*(3-2*x);};
const rnd=s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};
const hash=n=>{const x=Math.sin(n*127.1+311.7)*43758.5453;return x-Math.floor(x);};
const V=(x,y,z)=>new THREE.Vector3(x,y,z);
const lerp=(a,b,u)=>a+(b-a)*u;
export let ASPECT=720/1280, HUD=true;
export let ZOOM=1.22;
export function setMode(aspect,hud,zoom){ASPECT=aspect;HUD=hud;if(zoom!==undefined)ZOOM=zoom;}

const COL={bone:0xffc95c, boneDk:0xe8a640, uterus:0xe9788a, lining:0xb8243f, ovary:0xf7d6cf, skin:0xf2c2a2,
  muscle:0xd8432f, gold:0xffd23f, pink:0xff7aa8, white:0xffffff, ghost:0xcff3ff, red:0xe0283c, purple:0x8b5cf6, blue:0x2563eb};
function std(color,o={}){return new THREE.MeshPhysicalMaterial(Object.assign({color,roughness:.38,metalness:0,clearcoat:.85,clearcoatRoughness:.25,sheen:.3,sheenColor:new THREE.Color(0xffffff)},o));}
function glass(color,op=.3,o={}){return new THREE.MeshPhysicalMaterial(Object.assign({color,roughness:.12,transparent:true,opacity:op,depthWrite:false,clearcoat:1,side:THREE.DoubleSide},o));}
function glow(color,op=1){return new THREE.MeshBasicMaterial({color,transparent:true,opacity:op,depthWrite:false,blending:THREE.AdditiveBlending});}

// ---------- stage: cyan gradient, bright studio light
let BG=null;
function bgTex(){const c=document.createElement('canvas');c.width=256;c.height=512;const g=c.getContext('2d');
  const l=g.createLinearGradient(0,0,0,512);l.addColorStop(0,'#46d4f6');l.addColorStop(.55,'#17bdea');l.addColorStop(1,'#0aa0d4');g.fillStyle=l;g.fillRect(0,0,256,512);
  const r=g.createRadialGradient(128,230,10,128,230,260);r.addColorStop(0,'rgba(255,255,255,.22)');r.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=r;g.fillRect(0,0,256,512);
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t;}
function stage(){const s=new THREE.Scene();BG=BG||bgTex();s.background=HUD?BG:null;
  s.add(new THREE.HemisphereLight(0xffffff,0x4fb8d8,1.35));
  const k=new THREE.DirectionalLight(0xfff3e2,2.6);k.position.set(3,5,6);s.add(k);
  const r=new THREE.DirectionalLight(0xbdf2ff,1.8);r.position.set(-5,2,-4);s.add(r);
  const f=new THREE.DirectionalLight(0xffffff,.7);f.position.set(-2,-3,5);s.add(f);
  const cam=new THREE.PerspectiveCamera(40,ASPECT,.1,100);if(!HUD){cam.zoom=ZOOM;cam.updateProjectionMatrix();}s.add(cam);s.userData.cam=cam;return {s,cam};}

// ---------- white "marker" labels with a leader line and a ring on the target (like hand annotations)
function textSprite(text,{color='#ffffff',size=.3,weight=800,accent=null}={}){
  const c=document.createElement('canvas'),g=c.getContext('2d'),fs=72;g.font=`italic ${weight} ${fs}px Inter, sans-serif`;
  const w=Math.ceil(g.measureText(text).width)+60;c.width=w;c.height=120;g.font=`italic ${weight} ${fs}px Inter, sans-serif`;g.textBaseline='middle';
  if(accent){g.fillStyle=accent;g.beginPath();g.roundRect(6,10,w-12,100,50);g.fill();}
  g.shadowColor='rgba(0,40,70,.55)';g.shadowBlur=14;g.shadowOffsetY=4;g.fillStyle=color;g.fillText(text,30,62);
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;
  const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:t,transparent:true,depthTest:false,depthWrite:false}));sp.scale.set(size*w/120,size,1);sp.renderOrder=20;return sp;}
function note(s,text,at,pos,o={}){
  const sp=textSprite(text,o);sp.position.copy(pos);s.add(sp);const col=o.line||0xffffff;
  const ln=new THREE.Line(new THREE.BufferGeometry().setFromPoints([at.clone(),pos.clone().add(V(0,-o.size*.45||-.14,0))]),new THREE.LineBasicMaterial({color:col,transparent:true,depthTest:false}));ln.renderOrder=19;s.add(ln);
  const ring=new THREE.Mesh(new THREE.RingGeometry(o.ring||.1,(o.ring||.1)+.025,40),new THREE.MeshBasicMaterial({color:col,transparent:true,depthTest:false,side:THREE.DoubleSide}));ring.position.copy(at);ring.renderOrder=19;s.add(ring);
  const items=o.noLine?[sp]:[sp,ln,ring];if(o.noLine){ln.visible=ring.visible=false;}
  return {sp,set(v){items.forEach(m=>{m.material.opacity=v;m.visible=v>.01;});sp.scale.multiplyScalar(1);},face(cam){ring.quaternion.copy(cam.quaternion);}};}
function wtitle(s,text,pos,o={}){const sp=textSprite(text,Object.assign({size:.36},o));sp.position.copy(pos);s.add(sp);return {sp,set(v){sp.material.opacity=v;sp.visible=v>.01;}};}
function title(s,text,_p,o={}){const cam=s.userData.cam,sp=textSprite(text,Object.assign({},o,{size:o.size||.2}));const D=5,hh=D*Math.tan(20*Math.PI/180),hw=hh*ASPECT;
  if(sp.scale.x>hw*1.84){const k=hw*1.84/sp.scale.x;sp.scale.multiplyScalar(k);}sp.position.set((o.nx||0)*hw,(o.ny||0)*hh,-D);cam.add(sp);return {sp,set(v){sp.material.opacity=v;sp.visible=HUD&&v>.01;}};}
const fade=(lt,t0,d=.8)=>sm(t0,t0+d,lt);

// ---------- models
function lathe(prof,seg=64,mat,p0=0,pl=Math.PI*2){return new THREE.Mesh(new THREE.LatheGeometry(prof.map(([x,y])=>new THREE.Vector2(x,y)),seg,p0,pl),mat);}
function tube(pts,r,mat,seg=48){return new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),seg,r,12),mat);}
function bumpy(geo,amp,fr,seed=1){const p=geo.attributes.position,v=new THREE.Vector3();for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);const n=v.clone().normalize();
  const f=1+amp*(Math.sin(fr*n.x+seed)*Math.sin(fr*1.3*n.y+2*seed)*Math.sin(fr*.9*n.z+seed*.7));v.multiplyScalar(f);p.setXYZ(i,v.x,v.y,v.z);}geo.computeVertexNormals();return geo;}

function pelvisBone(){const g=new THREE.Group(),m=std(COL.bone,{roughness:.45}),mi=std(COL.boneDk,{side:THREE.BackSide,roughness:.6});
  // basin: flared bowl open at the front
  const prof=[[.55,-.55],[.62,-.35],[.8,-.05],[1.15,.3],[1.42,.62],[1.5,.78]];
  const bw=new THREE.Group();bw.scale.z=.72;g.add(bw);
  const bowl=lathe(prof,72,m,Math.PI*.3,Math.PI*1.4);bw.add(bowl);
  const inn=lathe(prof,72,mi,Math.PI*.3,Math.PI*1.4);inn.scale.setScalar(.97);bw.add(inn);
  // iliac crest rim
  const crest=new THREE.Mesh(new THREE.TorusGeometry(1.48,.07,12,80,Math.PI*1.4),m);crest.rotation.x=Math.PI/2;crest.rotation.z=Math.PI*.8;crest.position.y=.77;bw.add(crest);
  // pubic arch at the front-bottom
  const pub=new THREE.Mesh(new THREE.TorusGeometry(.62,.11,14,48,Math.PI*.7),m);pub.rotation.x=Math.PI/2-.35;pub.rotation.z=Math.PI*.15;pub.position.set(0,-.55,.05);g.add(pub);
  for(const sx of [-1,1]){ // obturator ring + femur
    const ob=new THREE.Mesh(new THREE.TorusGeometry(.2,.07,10,32),m);ob.position.set(sx*.62,-.72,.32);ob.rotation.y=sx*.5;g.add(ob);
    const fh=new THREE.Mesh(new THREE.SphereGeometry(.24,32,24),m);fh.position.set(sx*.98,-.5,.12);g.add(fh);
    const nk=new THREE.Mesh(new THREE.CylinderGeometry(.13,.15,.55,20),m);nk.position.set(sx*1.2,-.68,.12);nk.rotation.z=sx*1.0;g.add(nk);
    const gt=new THREE.Mesh(new THREE.SphereGeometry(.2,24,16),m);gt.position.set(sx*1.42,-.72,.08);g.add(gt);
    const sh=new THREE.Mesh(new THREE.CylinderGeometry(.14,.12,2.2,20),m);sh.position.set(sx*1.3,-1.9,.12);sh.rotation.z=-sx*.12;g.add(sh);}
  // sacrum + lumbar spine
  const sac=new THREE.Mesh(new THREE.ConeGeometry(.42,1.0,24,1,false),m);sac.rotation.x=Math.PI+.35;sac.position.set(0,-.05,-.72);g.add(sac);
  for(let i=0;i<3;i++){const v=new THREE.Mesh(new THREE.CylinderGeometry(.3,.3,.24,28),m);v.position.set(0,.62+i*.33,-.78);g.add(v);
    const d=new THREE.Mesh(new THREE.CylinderGeometry(.29,.29,.07,28),std(0xbfe6f2,{roughness:.3}));d.position.set(0,.79+i*.33,-.78);g.add(d);}
  return g;}

function ovary(R=.22,seed=3,col=COL.ovary){const geo=bumpy(new THREE.SphereGeometry(1,48,32),.05,7,seed);const m=new THREE.Mesh(geo,std(col,{roughness:.5}));m.scale.set(R*1.35,R,R*.95);return m;}
function smallUterus(){const g=new THREE.Group(),m=std(COL.uterus,{roughness:.42});
  const body=lathe([[0,-.62],[.14,-.62],[.17,-.42],[.24,-.18],[.36,.08],[.42,.32],[.36,.52],[.18,.62],[0,.64]],48,m);body.scale.z=.7;g.add(body);
  const tubes=[];for(const sx of [-1,1]){const pts=[V(sx*.32,.45,0),V(sx*.5,.55,.04),V(sx*.66,.44,.08),V(sx*.76,.22,.1),V(sx*.7,.05,.12)];
    const t=tube(pts,.035,m);g.add(t);tubes.push(t);
    for(let k=0;k<6;k++){const f=new THREE.Mesh(new THREE.ConeGeometry(.025,.13,8),m);const a=k/6*Math.PI*2;f.position.set(sx*.69+Math.cos(a)*.05,-.04+Math.sin(a)*.03,.12);f.rotation.z=Math.PI+sx*(.4+.15*Math.sin(a));g.add(f);}
    const lig=tube([V(sx*.3,.3,-.05),V(sx*.55,.15,-.02),V(sx*.66,.05,0)],.018,std(0xf0b7b7));g.add(lig);}
  return g;}

function ghostBody(){const g=new THREE.Group(),m=glass(COL.ghost,.32,{roughness:.05});
  const prof=[[0,-2.6],[.55,-2.6],[.78,-2.0],[1.18,-1.2],[1.62,-.5],[1.72,-.05],[1.55,.55],[1.25,1.2],[1.18,1.8],[1.45,2.5],[1.5,3.0],[0,3.1]];
  const b=lathe(prof,64,m);b.scale.z=.62;g.add(b);return g;}

// woman figure (glossy mannequin) for the hot-flush scene
function woman(){const g=new THREE.Group(),sk=std(COL.skin,{roughness:.45,clearcoat:.5});
  const torso=lathe([[0,-.85],[.42,-.85],[.5,-.6],[.4,-.2],[.33,0],[.4,.3],[.5,.55],[.46,.75],[.18,.9],[0,.92]],48,sk);torso.scale.z=.62;g.add(torso);
  const nk=new THREE.Mesh(new THREE.CylinderGeometry(.11,.12,.22,20),sk);nk.position.y=1.0;g.add(nk);
  const hd=new THREE.Mesh(new THREE.SphereGeometry(.3,40,30),sk);hd.scale.set(.9,1.08,.95);hd.position.y=1.32;g.add(hd);
  const hair=new THREE.Mesh(new THREE.SphereGeometry(.32,40,30,0,Math.PI*2,0,Math.PI*.55),std(0x3b2417,{roughness:.6}));hair.position.y=1.36;hair.rotation.x=-.3;hair.scale.set(.95,1.05,1.02);g.add(hair);
  const bun=new THREE.Mesh(new THREE.SphereGeometry(.14,24,16),std(0x3b2417,{roughness:.6}));bun.position.set(0,1.42,-.3);g.add(bun);
  for(const sx of [-1,1]){const ua=new THREE.Mesh(new THREE.CapsuleGeometry(.09,.55,8,16),sk);ua.position.set(sx*.56,.45,0);ua.rotation.z=sx*.18;g.add(ua);
    const fa=new THREE.Mesh(new THREE.CapsuleGeometry(.075,.5,8,16),sk);fa.position.set(sx*.66,-.15,.05);fa.rotation.z=sx*.08;g.add(fa);
    const lg=new THREE.Mesh(new THREE.CapsuleGeometry(.15,1.35,8,16),sk);lg.position.set(sx*.22,-1.65,0);g.add(lg);}
  return {g,skin:sk,head:hd};}

function brain(){const g=new THREE.Group(),m=std(0xf2a3b3,{roughness:.55,clearcoat:.5});
  const geo=new THREE.SphereGeometry(1,96,72),p=geo.attributes.position,v=new THREE.Vector3();
  for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);const n=v.clone().normalize();const f=1+.055*Math.sin(9*n.x+2.1*Math.sin(7*n.y))*Math.sin(8*n.y+1.3)*Math.sin(10*n.z+.7)+.03*Math.sin(17*n.y+5*n.z);v.copy(n.multiplyScalar(f));p.setXYZ(i,v.x,v.y,v.z);}
  geo.computeVertexNormals();for(const sx of [-1,1]){const h=new THREE.Mesh(geo,m);h.scale.set(.62,.78,1.05);h.position.x=sx*.36;g.add(h);}
  const cb=new THREE.Mesh(new THREE.SphereGeometry(.42,32,20),std(0xe58c9d,{roughness:.7}));cb.scale.set(1.3,.6,.8);cb.position.set(0,-.62,-.62);g.add(cb);
  return g;}

function pill(){const g=new THREE.Group();const b=new THREE.Mesh(new THREE.BoxGeometry(1.1,.75,.06),std(0xdfe7ef,{metalness:.5,roughness:.25}));g.add(b);
  for(let i=0;i<3;i++)for(let j=0;j<2;j++){const p=new THREE.Mesh(new THREE.SphereGeometry(.11,24,16),std(i===0&&j===0?0xffffff:0xf9a8d4,{clearcoat:1}));p.scale.z=.5;p.position.set(-.33+i*.33,-.17+j*.34,.06);g.add(p);}return g;}
function patch(){const g=new THREE.Group();const s=new THREE.Shape();const w=.42,r=.14;s.moveTo(-w+r,-w);s.lineTo(w-r,-w);s.quadraticCurveTo(w,-w,w,-w+r);s.lineTo(w,w-r);s.quadraticCurveTo(w,w,w-r,w);s.lineTo(-w+r,w);s.quadraticCurveTo(-w,w,-w,w-r);s.lineTo(-w,-w+r);s.quadraticCurveTo(-w,-w,-w+r,-w);
  const m=new THREE.Mesh(new THREE.ExtrudeGeometry(s,{depth:.04,bevelEnabled:true,bevelThickness:.015,bevelSize:.015,bevelSegments:3}),std(0xfde7d6,{roughness:.5}));g.add(m);
  const c=new THREE.Mesh(new THREE.CircleGeometry(.22,40),std(0xf472b6,{roughness:.3}));c.position.z=.06;g.add(c);return g;}
function gelTube(){const g=new THREE.Group();const b=new THREE.Mesh(new THREE.CapsuleGeometry(.16,.7,8,20),std(0xe0f2fe,{clearcoat:1}));b.scale.z=.55;g.add(b);
  const cap=new THREE.Mesh(new THREE.CylinderGeometry(.08,.08,.16,20),std(0x2563eb));cap.position.y=.55;g.add(cap);return g;}
function vial(col){const g=new THREE.Group();g.add(new THREE.Mesh(new THREE.CylinderGeometry(.16,.16,.75,28),glass(0xffffff,.45)));
  const l=new THREE.Mesh(new THREE.CylinderGeometry(.14,.14,.45,28),std(col,{transparent:true,opacity:.92}));l.position.y=-.13;g.add(l);
  const c=new THREE.Mesh(new THREE.CylinderGeometry(.18,.18,.14,28),std(0xef4444));c.position.y=.44;g.add(c);return g;}
function probe(){const g=new THREE.Group(),m=std(0xf1f5f9,{roughness:.25});const h=new THREE.Mesh(new THREE.CapsuleGeometry(.09,1.0,8,16),m);g.add(h);
  const t=new THREE.Mesh(new THREE.SphereGeometry(.11,20,14),std(0x94a3b8));t.position.y=.6;g.add(t);return g;}

// non-pregnant uterus cut open (front quarter removed) with a red lining
function uterusCut(scale=1){const g=new THREE.Group();
  const prof=[[0,-1.25],[.2,-1.25],[.24,-.95],[.28,-.6],[.52,-.25],[.82,.15],[.95,.55],[.86,.92],[.55,1.12],[0,1.16]];
  const cut=Math.PI*.55,ig=new THREE.Group();ig.scale.z=.75;g.add(ig);const outer=lathe(prof,80,std(COL.uterus,{roughness:.42}),cut*.5,Math.PI*2-cut);ig.add(outer);
  const inside=lathe(prof,80,std(0xc2566c,{side:THREE.BackSide,roughness:.6}),cut*.5,Math.PI*2-cut);inside.scale.set(.97,.99,.97);ig.add(inside);
  // cut faces (wall thickness) as flat bands
  const cavity=[[0,-1.0],[.05,-.9],[.08,-.6],[.16,-.25],[.32,.15],[.42,.5],[.34,.74],[0,.78]];
  const lin=lathe(cavity.map(([x,y])=>[x*1.35,y]),64,std(COL.lining,{roughness:.5,clearcoat:.9,emissive:0x5a0010,emissiveIntensity:0}));lin.scale.z=.6;ig.add(lin);
  // flat wall faces at the cut
  for(const a of [cut*.5,-cut*.5]){const sh=new THREE.Shape();
    prof.forEach(([x,y],i)=>i?sh.lineTo(x,y):sh.moveTo(x,y));for(let i=cavity.length-1;i>=0;i--)sh.lineTo(cavity[i][0]*1.4+.02,cavity[i][1]);
    const f=new THREE.Mesh(new THREE.ShapeGeometry(sh,24),std(0xf29aa8,{side:THREE.DoubleSide,roughness:.55}));f.rotation.y=a-Math.PI/2;ig.add(f);}
  g.scale.setScalar(scale);return {g,lining:lin};}

// ---------- scenes
const SCENES={};

// 1. pelvis: ghost body -> bones -> womb + ovaries, dolly in
SCENES.pelvis=function(cues){const {s,cam}=stage();const gb=ghostBody();gb.position.y=-.1;s.add(gb);
  const P=pelvisBone();s.add(P);const U=smallUterus();U.position.set(0,.05,-.05);U.scale.setScalar(1.05);s.add(U);
  const OL=ovary(.17,2),OR=ovary(.17,5);OL.position.set(-.78,.06,.12);OR.position.set(.78,.06,.12);s.add(OL,OR);
  const n1=note(s,'Pelvis',V(-1.2,.5,.2),V(-1.15,1.55,.6),{size:.3});const n2=note(s,'Womb',V(0,.3,.25),V(.15,1.25,.9),{size:.3});
  const n3=note(s,'Ovary',V(.78,.06,.3),V(.95,-.45,1.2),{size:.2,ring:.18});
  const pm=[],um=[];P.traverse(o=>{if(o.material){o.material=o.material.clone();o.material.transparent=true;pm.push(o.material);}});
  [U,OL,OR].forEach(x=>x.traverse(o=>{if(o.material){o.material=o.material.clone();o.material.transparent=true;um.push(o.material);}}));
  const c2=cues[1]||4;
  return {s,cam,update(lt){const z=lerp(12,9.0,sm(0,c2,lt)),zz=lerp(z,4.2,sm(c2,c2+3.5,lt));
    const fx=lerp(0,.78,sm(c2,c2+3.5,lt));cam.position.set(fx*.8+Math.sin(lt*.12)*.5*(1-sm(c2,c2+3,lt)),lerp(.6,.25,sm(0,c2,lt)),zz);cam.lookAt(fx*.95,lerp(.1,.08,sm(0,c2,lt)),0);
    gb.children[0].material.opacity=lerp(.34,.05,sm(.6,2.2,lt));
    const pb=sm(.5,1.8,lt);pm.forEach(m=>{m.opacity=pb;m.depthWrite=pb>.98;});P.position.y=lerp(-.3,0,pb);
    const uv=sm(1.6,2.8,lt);um.forEach(m=>{m.opacity=uv;m.depthWrite=uv>.98;});
    const ovp=1+.12*Math.sin(lt*2.2)*sm(c2,c2+1,lt);OR.scale.set(.17*1.35*ovp,.17*ovp,.17*.95*ovp);
    n1.set(fade(lt,1.4)*(1-fade(lt,c2+.5)));n2.set(fade(lt,2.6)*(1-fade(lt,c2+.5)));n3.set(fade(lt,c2+1.6));n3.face(cam);n1.face(cam);n2.face(cam);}};};

// shared ovary cut-face with follicles
function ovaryCut(s,seed=11){const g=new THREE.Group();s.add(g);g.rotation.z=Math.PI/2;
  const back=new THREE.Mesh(bumpy(new THREE.SphereGeometry(1,64,48,0,Math.PI*2,Math.PI*0,Math.PI),.03,6,3),std(COL.ovary,{roughness:.5,side:THREE.DoubleSide}));
  back.scale.set(1.55,1.05,.9);g.add(back);
  // cut the front: replace with flat face disc slightly in front of centre
  const face=new THREE.Mesh(new THREE.CircleGeometry(1,96),std(0xfbe3da,{roughness:.6}));face.scale.set(1.55,1.05,1);face.position.z=.02;g.add(face);
  const med=new THREE.Mesh(new THREE.CircleGeometry(1,64),std(0xf3b5ad,{roughness:.7}));med.scale.set(.75,.45,1);med.position.z=.03;g.add(med);
  // hide front half of sphere: clip by a plane
  back.material.clippingPlanes=[new THREE.Plane(V(0,0,-1),0)];
  const r=rnd(seed),F=[];
  for(let i=0;i<46;i++){let x,y,k=0;do{x=(r()*2-1);y=(r()*2-1);k++;}while((x*x+y*y>.86||x*x+y*y<.32)&&k<50);
    const big=i<6, rad=big?.11+r()*.14:.035+r()*.035;
    const f=new THREE.Group();const sac=new THREE.Mesh(new THREE.SphereGeometry(rad,28,20),glass(big?0xfff2c4:0xffe7d6,big?.75:.9,{side:THREE.FrontSide,depthWrite:true}));f.add(sac);
    const egg=new THREE.Mesh(new THREE.SphereGeometry(rad*(big?.28:.45),20,14),std(0xfff7e0,{emissive:0xffcc55,emissiveIntensity:.25}));egg.position.set(rad*.2,-rad*.25,rad*.5);f.add(egg);
    const ring=new THREE.Mesh(new THREE.TorusGeometry(rad,rad*.12,10,32),std(0xf4a6a0));f.add(ring);
    f.position.set(x*1.5*.92,y*1.02*.92,.05);g.add(f);F.push({f,big,rad,o:hash(i*3.7+seed)});}
  return {g,F,back,face,med};}

// 2. ovary cutaway: follicles + oestrogen particles
SCENES.ovary=function(cues){const {s,cam}=stage();const O=ovaryCut(s);O.g.updateMatrixWorld(true);const WP=x=>x.f.getWorldPosition(new THREE.Vector3());
  const ps=[];for(let i=0;i<40;i++){const m=new THREE.Mesh(new THREE.SphereGeometry(.035+.02*hash(i),12,8),glow(COL.gold,.95));s.add(m);ps.push(m);}
  const srcs=O.F.filter(x=>x.big).map(WP);
  const n1=note(s,'Follicle',WP(O.F[0]).add(V(0,0,.12)),V(WP(O.F[0]).x>0?-.3:.3,-1.95,.6),{size:.3,ring:.22});
  const n2=title(s,'Oestrogen',0,{size:.3,color:'#fff3a3',ny:.4});const c2=cues[1]||4;
  return {s,cam,update(lt){cam.position.set(Math.sin(lt*.1)*.6,.1+Math.sin(lt*.08)*.15,lerp(6.4,7.2,sm(c2,c2+2,lt)));cam.lookAt(0,lerp(0,.5,sm(c2,c2+2,lt)),0);
    O.F.forEach((x,i)=>{const gr=x.big?1+.18*sm(c2-1,c2+1.5,lt)*(1+.15*Math.sin(lt*2+i)):1;x.f.scale.setScalar(gr);});
    const on=sm(c2,c2+1,lt);ps.forEach((m,i)=>{const src=srcs[i%srcs.length],u=((lt*.25+hash(i*9.1))%1);
      m.position.set(src.x+Math.sin(u*6+i)*.3*u,src.y+u*2.6,src.z+.25+u*.6);m.material.opacity=on*(1-u)*.95;m.visible=on>.01;});
    n1.set(fade(lt,.8)*(1-fade(lt,c2+2)));n1.face(cam);n2.set(fade(lt,c2+.8));}};};

// 3. follicles run out, ovary shrinks and pales
SCENES.deplete=function(cues){const {s,cam}=stage();const O=ovaryCut(s,13);const c2=cues[1]||4;
  const ages=[['Age 20',0],['Age 35',.33],['Age 45',.66],['Age 51',1]].map(([t,u])=>({t:title(s,t,0,{size:.34,ny:.4}),u}));
  const pale=new THREE.Color(0xe7e0da),pink=new THREE.Color(COL.ovary),tmp=new THREE.Color();
  const last=title(s,'Empty, shrunken ovary',0,{ny:-.8});
  return {s,cam,update(lt){cam.position.set(Math.sin(lt*.1)*.4,.1,6.6);cam.lookAt(0,0,0);
    const P=sm(.3,c2+2.2,lt); // 0..1 life progress
    O.F.forEach((x,i)=>{const gone=x.o*0.98<P;const k=gone?cl(1-(P-x.o*0.98)*14):1;x.f.scale.setScalar(Math.max(k,.001));x.f.visible=k>.01;});
    const sh=lerp(1,.62,sm(c2,c2+2.4,lt));O.g.scale.set(sh,sh,sh);tmp.copy(pink).lerp(pale,sm(c2,c2+2.4,lt));O.back.material.color.copy(tmp);O.face.material.color.copy(tmp).offsetHSL(0,0,.04);
    O.g.rotation.z=Math.sin(lt*.3)*.03;
    ages.forEach((a,i)=>{const nx=ages[i+1]?ages[i+1].u:9;a.t.set(cl((P-a.u+.06)*12)*cl((nx-P-.02)*12));});last.set(fade(lt,c2+2));}};};

// 4. brain-pituitary-ovary: FSH up, oestrogen down
SCENES.axis=function(cues){const {s,cam}=stage();const c2=cues[1]||4;
  const head=new THREE.Mesh(new THREE.SphereGeometry(1.25,48,36),glass(COL.ghost,.22));head.scale.set(.9,1.05,1);head.position.set(-.45,2.0,0);s.add(head);
  const B=brain();B.scale.setScalar(.72);B.position.set(-.45,2.15,0);B.rotation.y=-.5;s.add(B);
  const pit=new THREE.Mesh(new THREE.SphereGeometry(.13,24,16),std(0xff6f91,{emissive:0xff2d6f,emissiveIntensity:.3}));pit.position.set(-.3,1.35,.25);s.add(pit);
  const ov=new THREE.Mesh(bumpy(new THREE.SphereGeometry(1,40,30),.06,7,4),std(0xe7e0da,{roughness:.6}));ov.scale.set(.42,.28,.28);ov.position.set(-.3,-1.45,.2);s.add(ov);
  const path=new THREE.CatmullRomCurve3([V(-.3,1.2,.25),V(-.1,.4,.4),V(-.45,-.5,.35),V(-.3,-1.3,.25)]);
  s.add(new THREE.Mesh(new THREE.TubeGeometry(path,60,.03,8),glass(0xffffff,.5)));
  const fsh=[];for(let i=0;i<16;i++){const m=new THREE.Mesh(new THREE.SphereGeometry(.08,16,12),glow(COL.gold,.95));s.add(m);fsh.push(m);}
  const est=[];for(let i=0;i<6;i++){const m=new THREE.Mesh(new THREE.SphereGeometry(.06,16,12),glow(COL.pink,.9));s.add(m);est.push(m);}
  const bars=[];[[.85,COL.gold,'FSH'],[1.55,COL.pink,'Oestrogen']].forEach(([x,c,t],i)=>{const b=new THREE.Mesh(new THREE.CylinderGeometry(.22,.22,1,32),std(c,{clearcoat:1,roughness:.25}));b.position.set(x,-1.75,0);s.add(b);
    const base=new THREE.Mesh(new THREE.CylinderGeometry(.3,.3,.06,32),std(0xffffff));base.position.set(x,-1.8,0);s.add(base);
    bars.push({b,l:wtitle(s,t,V(x,-2.1,.3),{size:.2}),x});});
  const arrow=wtitle(s,'▲',V(.85,.9,.3),{size:.4,color:'#fff3a3'}),dn=wtitle(s,'▼',V(1.55,-.6,.3),{size:.4,color:'#ffd0e0'});
  const n1=note(s,'Pituitary',pit.position.clone(),V(-.75,.55,.6),{size:.22,ring:.17});
  return {s,cam,update(lt){cam.position.set(.3+Math.sin(lt*.1)*.3,.55,7.9);cam.lookAt(.3,.55,0);
    const up=sm(.4,c2+1.5,lt);const hF=lerp(.35,2.6,up),hE=lerp(1.9,.25,sm(.2,c2,lt));
    bars[0].b.scale.y=hF;bars[0].b.position.y=-1.8+hF/2;bars[1].b.scale.y=hE;bars[1].b.position.y=-1.8+hE/2;
    arrow.sp.position.y=-1.8+hF+.3;dn.sp.position.y=-1.8+hE+.3;arrow.set(fade(lt,1));dn.set(fade(lt,1));bars.forEach(b=>b.l.set(fade(lt,.5)));
    const n=Math.round(lerp(4,16,up));fsh.forEach((m,i)=>{const u=((lt*.32+i/16)%1);m.position.copy(path.getPoint(u));m.visible=i<n;m.scale.setScalar(lerp(.8,1.5,up));m.material.opacity=.95*(1-sm(.85,1,u));});
    est.forEach((m,i)=>{const u=1-((lt*.25+i/6)%1);m.position.copy(path.getPoint(u)).add(V(.18,0,0));m.material.opacity=.9*(1-sm(0,c2*.9,lt))*(1-sm(.7,1,1-u));});
    pit.material.emissiveIntensity=.3+.9*up*(.5+.5*Math.sin(lt*5));pit.scale.setScalar(1+.25*up*(.5+.5*Math.sin(lt*5)));
    n1.set(fade(lt,.8));n1.face(cam);}};};

// 5. twelve months without a period
SCENES.calendar=function(cues,kv={}){const M=kv.m!==undefined?+kv.m:12,Y=+(kv.y||1);const {s,cam}=stage();const c2=cues[1]||4;const U=uterusCut(.85);U.g.position.y=.75;s.add(U.g);U.g.rotation.y=.15;
  const tiles=[];const NT=12*Y,NC=Y>1?6:4;for(let i=0;i<NT;i++){const cx=-(NC-1)*.28+(i%NC)*.56,cy=-.72-Math.floor(i/NC)*.55;const t=new THREE.Mesh(new THREE.CylinderGeometry(.24,.24,.08,32),std(COL.red,{clearcoat:1,roughness:.25}));
    t.rotation.x=Math.PI/2;t.position.set(cx,cy,0);s.add(t);
    const d=new THREE.Mesh(new THREE.SphereGeometry(.09,20,14),std(0xffffff,{roughness:.2}));d.scale.set(.8,1.1,.5);d.position.copy(t.position).add(V(0,0,.07));s.add(d);tiles.push({t,d});}
  const grey=new THREE.Color(0x9fb2bd),red=new THREE.Color(COL.red);
  const t12=title(s,'12 months, no period',0,{ny:-.8});const tm=title(s,'Menopause',0,{size:.3,color:'#173a63',accent:'rgba(255,210,63,.95)',ny:.4});
  const tag45=title(s,'Woman over 45',0,{size:.17,color:'#e8fbff',ny:-.9});
  return {s,cam,update(lt){cam.position.set(Math.sin(lt*.1)*.4,-.25,7.6);cam.lookAt(0,-.25,0);
    const P=sm(.4,cues[1]?cues[1]-.3:4,lt);
    tiles.forEach((x,i)=>{const k=i<M*Y?cl((P*M*Y-i)*1.5):0;x.t.material.color.copy(red).lerp(grey,k);x.d.visible=k<.5;x.t.position.z=.12*Math.sin(Math.PI*k);});
    t12.set(fade(lt,1.2));tag45.set(fade(lt,1.8));tm.set(fade(lt,c2-.6));
    U.g.rotation.y=.15+Math.sin(lt*.2)*.2;}};};

// 6. hot flush: narrowed thermostat, body flushes, night sweat
SCENES.flush=function(cues){const {s,cam}=stage();const c2=cues[1]||4;const W=woman();W.g.position.set(-.55,-.35,0);s.add(W.g);
  const dial=new THREE.Group();dial.position.set(1.3,.55,0);s.add(dial);
  const face=new THREE.Mesh(new THREE.CylinderGeometry(.62,.62,.1,48),std(0xffffff,{roughness:.2}));face.rotation.x=Math.PI/2;dial.add(face);
  const rim=new THREE.Mesh(new THREE.TorusGeometry(.62,.06,12,64),std(0x334155,{metalness:.5,roughness:.3}));dial.add(rim);
  const zone=new THREE.Mesh(new THREE.TorusGeometry(.46,.08,10,64,1),std(0x22c55e,{roughness:.3}));zone.position.z=.07;dial.add(zone);
  const needle=new THREE.Mesh(new THREE.BoxGeometry(.04,.44,.03),std(0xef4444));needle.geometry.translate(0,.22,0);needle.position.z=.1;dial.add(needle);
  const hub=new THREE.Mesh(new THREE.SphereGeometry(.06,16,12),std(0x111827));hub.position.z=.1;dial.add(hub);
  const thermo=wtitle(s,'Thermostat',V(1.3,-.3,.3),{size:.2});
  const waves=[];for(let i=0;i<10;i++){const m=new THREE.Mesh(new THREE.TorusGeometry(.18,.025,8,32,Math.PI),glow(0xff6a3d,.8));s.add(m);waves.push(m);}
  const drops=[];for(let i=0;i<10;i++){const m=new THREE.Mesh(new THREE.SphereGeometry(.045,16,12),glass(0x9be7ff,.9,{side:THREE.FrontSide}));m.scale.y=1.4;s.add(m);drops.push(m);}
  const moon=new THREE.Mesh(new THREE.SphereGeometry(.28,32,24),std(0xfff6c8,{emissive:0xfff1a8,emissiveIntensity:.5}));moon.position.set(1.3,-1.05,-.3);s.add(moon);
  const flushL=title(s,'Hot flush',0,{size:.3,color:'#ffffff',accent:'rgba(239,68,68,.92)',ny:.4}),sweat=wtitle(s,'Night sweats',V(1.3,-1.6,.4),{size:.22});
  const skin=new THREE.Color(COL.skin),hot=new THREE.Color(0xf0644f);
  return {s,cam,update(lt){cam.position.set(.38+Math.sin(lt*.1)*.3,-.35,8.2);cam.lookAt(.38,-.35,0);
    const nar=sm(.5,2.8,lt);zone.geometry.dispose();zone.geometry=new THREE.TorusGeometry(.46,.08,10,64,lerp(2.2,.45,nar));zone.rotation.z=Math.PI/2-lerp(2.2,.45,nar)/2;
    const wob=lt<c2?Math.sin(lt*1.4)*.15:.9+.15*Math.sin(lt*3);needle.rotation.z=-wob;
    const F=sm(c2,c2+1.4,lt)*(1-.4*sm(c2+3.5,c2+5,lt));W.skin.color.copy(skin).lerp(hot,F*.75);
    waves.forEach((m,i)=>{const u=((lt*.35+i/10)%1);m.position.set(-.55+Math.sin(i*2.3)*.35,.6+u*1.9,.4);m.scale.setScalar(.8+u);m.material.opacity=F*(1-u)*.85;m.visible=F>.02;});
    const N=sm(c2+2.6,c2+3.6,lt);moon.visible=N>.01;moon.material.opacity=N;moon.material.transparent=true;
    drops.forEach((m,i)=>{const u=((lt*.4+hash(i*4.1))%1);m.position.set(-.55+(hash(i*2.2)-.5)*.8,1.4-u*1.4,.35);m.material.opacity=N*(1-u)*.9;m.visible=N>.01;});
    thermo.set(fade(lt,.6));flushL.set(fade(lt,c2+.6));sweat.set(N);}};};

// 7. vaginal lining: thick moist layers -> thin dry
SCENES.tissue=function(cues){const {s,cam}=stage();const c2=cues[1]||4;const g=new THREE.Group();g.rotation.set(.42,-.55,0);s.add(g);
  const W=3.2,D=1.8;const stroma=new THREE.Mesh(new THREE.BoxGeometry(W,.9,D),std(0xf2a7a0,{roughness:.6}));stroma.position.y=-.45;g.add(stroma);
  for(let i=0;i<5;i++){const v=tube([V(-W/2,-.3-i*.1,-.7+i*.35),V(-.5,-.15-i*.08,-.6+i*.33),V(.6,-.35-i*.06,-.75+i*.37),V(W/2,-.25-i*.1,-.7+i*.34)],.04,std(0xc0182c,{clearcoat:1}));g.add(v);}
  const L=9,nx=13,nz=7,cells=[];const geo=new THREE.SphereGeometry(1,16,12);
  for(let l=0;l<L;l++){const col=new THREE.Color(0xf9c2c8).lerp(new THREE.Color(0xffe3e6),l/L);const mat=std(col,{roughness:.35,clearcoat:1});
    const im=new THREE.InstancedMesh(geo,mat,nx*nz);g.add(im);cells.push(im);}
  const M=new THREE.Matrix4(),q=new THREE.Quaternion(),sc=new THREE.Vector3(),ps=new THREE.Vector3();
  const drops=[];for(let i=0;i<14;i++){const m=new THREE.Mesh(new THREE.SphereGeometry(.07+.05*hash(i),20,14),glass(0xbdf0ff,.75,{side:THREE.FrontSide}));m.scale.y=.55;g.add(m);drops.push(m);}
  const t1=title(s,'Before: thick, moist lining',0,{ny:-.72}),t2=title(s,'After: thin, dry lining',0,{size:.24,color:'#ffffff',accent:'rgba(239,68,68,.9)',ny:-.72});
  const pale=new THREE.Color(0xe9d6d4),tmp=new THREE.Color();
  return {s,cam,update(lt){cam.position.set(Math.sin(lt*.1)*.4,1.0,9.6);cam.lookAt(0,0,0);
    const thin=sm(.8,c2+.5,lt);const keep=lerp(L,2.2,thin);
    cells.forEach((im,l)=>{const k=cl(keep-l);const h=.11;
      for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){const x=-W/2+(i+.5+(l%2)*.5)*W/nx,z=-D/2+(j+.5)*D/nz;ps.set(Math.min(x,W/2-.1),.02+l*h*1.6*(.4+.6*k),z);
        const r=.13*(1-.35*l/L)*Math.max(k,.001);sc.set(r*1.0,r*.55,r*1.0);M.compose(ps,q,sc);im.setMatrixAt(i*nz+j,M);}
      im.instanceMatrix.needsUpdate=true;im.visible=k>.01;tmp.set(l<3?0xf9c2c8:0xffe3e6).lerp(pale,thin*.8);im.material.color.copy(tmp);});
    const top=.02+keep*.11*1.6;drops.forEach((m,i)=>{m.position.set((hash(i*3.3)-.5)*W*.85,top+.05,(hash(i*7.7)-.5)*D*.8);m.material.opacity=.75*(1-sm(1,c2,lt));m.visible=m.material.opacity>.02;});
    t1.set(fade(lt,.3)*(1-fade(lt,1.8)));t2.set(fade(lt,2.2));g.rotation.y=-.55+Math.sin(lt*.15)*.15;}};};

// 8. bone: trabecular struts vanish -> osteoporosis + crack
SCENES.bone=function(cues,kv={}){const DX=!!kv.dexa;const {s,cam}=stage();const c2=cues[1]||4;const g=new THREE.Group();s.add(g);g.rotation.z=-.08;
  const bm=std(COL.bone,{roughness:.45,side:THREE.DoubleSide});
  const shaft=new THREE.Mesh(new THREE.CylinderGeometry(.42,.38,3.2,48,1,true,Math.PI/2,Math.PI),bm);shaft.position.y=-1.6;g.add(shaft);
  const head=new THREE.Mesh(new THREE.SphereGeometry(.62,48,36,Math.PI/2,Math.PI),bm);head.position.set(-.85,.95,0);g.add(head);
  const neck=new THREE.Mesh(new THREE.CylinderGeometry(.33,.42,1.1,40,1,true,Math.PI/2,Math.PI),bm);neck.position.set(-.42,.55,0);neck.rotation.z=.95;g.add(neck);
  const top=new THREE.Mesh(new THREE.SphereGeometry(.5,40,30,Math.PI/2,Math.PI),bm);top.position.set(.1,.05,0);g.add(top);
  const marrow=new THREE.Mesh(new THREE.CylinderGeometry(.3,.27,2.2,32,1,false,Math.PI/2,Math.PI),std(0xe8a24a,{roughness:.7}));marrow.position.set(0,-2.0,-.05);g.add(marrow);
  // trabeculae inside head/neck/top
  const r=rnd(21),pts=[];const inside=p=>{const d1=p.distanceTo(V(-.85,.95,0))<.55,d2=p.distanceTo(V(.1,.05,0))<.45;const a=V(-.85,.95,0),b=V(.05,.1,0);const ab=b.clone().sub(a),t=cl(p.clone().sub(a).dot(ab)/ab.lengthSq()),cp=a.clone().add(ab.multiplyScalar(t));return (d1||d2||p.distanceTo(cp)<.32)&&p.z<0&&p.z>-.5;};
  while(pts.length<170){const p=V(-1.5+r()*2.2,-.5+r()*2.1,-.5+r()*.5);if(inside(p))pts.push(p);}
  const S=[];pts.forEach((p,i)=>{let n=0;for(let j=0;j<pts.length&&n<3;j++){if(j<=i)continue;const d=p.distanceTo(pts[j]);if(d<.28&&d>.06){S.push([p,pts[j],hash(i*7.3+j)]);n++;}}});
  const cyl=new THREE.CylinderGeometry(1,1,1,6);cyl.translate(0,.5,0);const im=new THREE.InstancedMesh(cyl,std(0xf6d48a,{roughness:.5}),S.length);g.add(im);
  const M=new THREE.Matrix4(),Q=new THREE.Quaternion(),up=V(0,1,0);
  const ocl=[];for(let i=0;i<6;i++){const m=new THREE.Mesh(bumpy(new THREE.SphereGeometry(.09,20,14),.25,6,i),std(COL.purple,{emissive:0x5b21b6,emissiveIntensity:.3}));g.add(m);ocl.push(m);}
  const crack=tube([V(-.62,.42,.05),V(-.5,.55,.08),V(-.42,.48,.08),V(-.3,.62,.08),V(-.2,.55,.08)],.022,glow(0xff2d2d,1),24);g.add(crack);
  const t1=title(s,'Strong bone',0,{size:.24,ny:-.8}),t2=title(s,'Osteoporosis',0,{size:.3,color:'#ffffff',accent:'rgba(139,92,246,.92)',ny:-.8});
  const n1=note(s,'Hip fracture',V(-.4,.55,.1),V(.4,-.2,.6),{size:.24,ring:.2,line:0xffd0d0});
  const dx=new THREE.Group();dx.position.set(1.45,-.6,0);dx.visible=DX;s.add(dx);
  [[0,1,0x22c55e],[-1,-2.5,0xfacc15],[-2.5,-4,0xef4444]].forEach(([a,b,c])=>{const h=(a-b)*.55;const m=new THREE.Mesh(new THREE.BoxGeometry(.32,h,.2),std(c,{roughness:.3}));m.position.y=(a+b)/2*.55+.8;dx.add(m);});
  const ptr=new THREE.Mesh(new THREE.ConeGeometry(.12,.3,3),std(0x0f172a));ptr.rotation.z=Math.PI/2;dx.add(ptr);
  const dlab=[wtitle(s,'Normal',V(2.2,-.2,.3),{size:.18}),wtitle(s,'-2.5',V(2.05,-1.2,.3),{size:.2}),wtitle(s,'T-score -2.8',V(1.45,-2.35,.3),{size:.24,color:'#ffffff',accent:'rgba(239,68,68,.92)'})];
  return {s,cam,update(lt){const cx=DX?.2:-.4;cam.position.set(cx+Math.sin(lt*.1)*.3,-.55,DX?8:7.2);cam.lookAt(cx,-.55,0);
    const P=sm(.6,c2+3,lt);
    S.forEach(([a,b,h],i)=>{const k=h<P*.75?cl(1-(P*.75-h)*10):1;const d=b.clone().sub(a),L=d.length();Q.setFromUnitVectors(up,d.clone().normalize());
      const w=.018*Math.max(k,.0001);M.compose(a,Q,V(w,L*Math.max(k,.0001),w));im.setMatrixAt(i,M);});im.instanceMatrix.needsUpdate=true;
    ocl.forEach((m,i)=>{const p=pts[(i*29+Math.floor(lt*.6))%pts.length],p2=pts[(i*29+Math.floor(lt*.6)+1)%pts.length];m.position.copy(p).lerp(p2,(lt*.6)%1);m.visible=sm(c2-.5,c2+.5,lt)>.01;m.scale.setScalar(sm(c2-.5,c2+.5,lt)*(1+.1*Math.sin(lt*6+i)));});
    const C=sm(c2+3.6,c2+4.4,lt);crack.visible=C>.01;crack.material.opacity=C;crack.scale.setScalar(1);
    t1.set(fade(lt,.4)*(1-fade(lt,c2)));t2.set(fade(lt,c2+.4));n1.set(DX?0:C);n1.face(cam);if(DX){crack.visible=false;const T=lerp(.5,-2.8,sm(.6,2.6,lt));ptr.position.set(-.32,T*.55+.8,0);dlab[0].set(fade(lt,.3));dlab[1].set(fade(lt,.3));dlab[2].set(fade(lt,2.4));}else dlab.forEach(d=>d.set(0));g.rotation.y=Math.sin(lt*.12)*.15;}};};

// 9. postmenopausal bleeding: alarm on the lining, drip, ultrasound probe
SCENES.bleed=function(cues){const {s,cam}=stage();const c2=cues[1]||4;const U=uterusCut(1.1);s.add(U.g);U.g.position.y=.35;
  const drops=[];for(let i=0;i<5;i++){const m=new THREE.Mesh(new THREE.SphereGeometry(.07,20,14),std(0xb3122e,{clearcoat:1,roughness:.15}));m.scale.y=1.35;s.add(m);drops.push(m);}
  const ring=new THREE.Mesh(new THREE.RingGeometry(1.55,1.65,64),new THREE.MeshBasicMaterial({color:0xff2d2d,transparent:true,depthWrite:false}));ring.position.set(0,.4,.2);s.add(ring);
  const flag=title(s,'Red flag',0,{size:.3,color:'#ffffff',accent:'rgba(220,38,38,.95)',ny:.4});
  const pr=probe();pr.position.set(1.55,-1.4,.6);pr.rotation.z=.7;s.add(pr);
  const lbl=title(s,'Ultrasound + biopsy',0,{ny:-.8});const ca=note(s,'Rule out cancer',V(0,.55,.35),V(-.85,-1.0,.9),{size:.22,ring:.25,line:0xffd0d0});
  return {s,cam,update(lt){cam.position.set(Math.sin(lt*.1)*.4,-.1,8.8);cam.lookAt(0,-.1,0);
    const A=sm(.5,1.3,lt);U.lining.material.emissiveIntensity=A*(.6+.6*Math.sin(lt*5));ring.material.opacity=A*(.35+.35*Math.sin(lt*5));ring.scale.setScalar(1+.05*Math.sin(lt*5));
    drops.forEach((m,i)=>{const u=((lt*.35+i/5)%1);m.position.set(Math.sin(i*1.7)*.04,-.95-u*1.5,.15);m.visible=A>.01;m.material.transparent=true;m.material.opacity=A*(1-sm(.8,1,u));});
    flag.set(fade(lt,.8));const P=sm(c2,c2+1.2,lt);pr.position.set(lerp(2.6,1.1,P),lerp(-2.4,-1.35,P),.6);pr.visible=P>.01;lbl.set(fade(lt,c2+.4));ca.set(fade(lt,c2+1.8));ca.face(cam);
    U.g.rotation.y=Math.sin(lt*.18)*.25;}};};

// 10. HRT + progestogen shield
SCENES.treat=function(cues,kv={}){const NU=kv.mode==='nouterus';const {s,cam}=stage();const c2=cues[1]||4;const U=uterusCut(.78);U.g.position.set(0,-.45,0);s.add(U.g);
  if(NU){U.g.traverse(o=>{if(o.material)o.material=glass(0xffffff,.16);});U.lining=new THREE.Mesh(new THREE.SphereGeometry(.01),std(0xffffff));}
  const P=pill(),T=patch(),G=gelTube();P.position.set(-1.25,1.85,0);P.rotation.set(.2,.35,-.1);T.position.set(.05,2.05,0);T.rotation.set(.15,-.1,.15);G.position.set(1.25,1.8,0);G.rotation.set(.2,-.3,-.5);s.add(P,T,G);
  const hrt=title(s,'HRT: tablet, patch or gel',0,{ny:-.68});
  const shield=new THREE.Mesh(new THREE.SphereGeometry(1.35,48,36),glass(0x7dd3fc,.0,{emissive:0x38bdf8,emissiveIntensity:.25}));shield.scale.set(1,1.25,.9);shield.position.copy(U.g.position);s.add(shield);
  const sh=title(s,'+ Progestogen',0,{size:.26,color:'#173a63',accent:'rgba(255,210,63,.95)',ny:-.82});
  const n1=note(s,NU?'No uterus: no lining':'Lining protected',V(.1,-.2,.3),V(1.0,-1.35,.7),{size:.24,ring:.22});const n0=NU?note(s,'Oestrogen only',V(-1.25,1.85,.2),V(-1.35,.7,.6),{size:.22,ring:.25}):null;
  const est=[];for(let i=0;i<14;i++){const m=new THREE.Mesh(new THREE.SphereGeometry(.05,12,8),glow(COL.gold,.9));s.add(m);est.push(m);}
  return {s,cam,update(lt){cam.position.set(Math.sin(lt*.1)*.4,.55,9.4);cam.lookAt(0,.55,0);
    const A=fade(lt,.4,1.2);[P,T,G].forEach((o,i)=>{o.scale.setScalar(A*(1+.04*Math.sin(lt*1.5+i)));o.position.y=1.9+(i===1?.15:0)+Math.sin(lt*.9+i)*.06;});hrt.set(fade(lt,.8));
    est.forEach((m,i)=>{const u=((lt*.3+i/14)%1);const src=[P,T,G][i%3].position;m.position.set(lerp(src.x,0,u),lerp(src.y-.3,-.2,u),.3);m.material.opacity=A*.9*(1-sm(.85,1,u));});
    const S=NU?0:sm(c2,c2+1.2,lt);if(n0){n0.set(fade(lt,1.2));n0.face(cam);}shield.material.opacity=S*.28;shield.scale.set(1+.02*Math.sin(lt*2),1.25,.9);sh.set(NU?0:fade(lt,c2+.3));n1.set(fade(lt,NU?.8:c2+1.5));n1.face(cam);
    U.lining.material.emissiveIntensity=.25*Math.max(0,sm(.5,c2,lt)-S);U.lining.scale.set(1+.25*sm(.5,c2,lt)*(1-S),1,.55);U.g.rotation.y=Math.sin(lt*.2)*.3;}};};

// 11. exam tip: under forty -> FSH twice -> POI
SCENES.tip=function(cues){const {s,cam}=stage();const c2=cues[1]||4;
  const O=new THREE.Mesh(bumpy(new THREE.SphereGeometry(1,48,36),.05,7,9),std(0xf2d9d3,{roughness:.5}));O.scale.set(.6,.42,.42);O.position.set(-.6,.1,0);s.add(O);
  const V1=vial(0xfde047),V2=vial(0xfde047);V1.position.set(.45,.25,0);V2.position.set(.95,.25,0);s.add(V1,V2);
  const head=title(s,'Exam tip',0,{size:.3,color:'#173a63',accent:'rgba(255,210,63,.95)',ny:.42});
  const u40=title(s,'Periods stop before 40',0,{ny:.28}),f2=title(s,'FSH high, twice',0,{ny:-.52});
  const poi=title(s,'Premature ovarian insufficiency',0,{size:.24,color:'#ffffff',accent:'rgba(139,92,246,.92)',ny:-.78});
  const gap=title(s,'4 to 6 weeks apart',0,{size:.16,color:'#e8fbff',ny:-.62});
  return {s,cam,update(lt){cam.position.set(.15+Math.sin(lt*.1)*.3,.2,7.0);cam.lookAt(.15,.2,0);
    head.set(fade(lt,.2));u40.set(fade(lt,.8));const a=fade(lt,2.0),b=fade(lt,3.0);V1.scale.setScalar(Math.max(a,.001));V2.scale.setScalar(Math.max(b,.001));V1.rotation.z=Math.sin(lt)*.05;V2.rotation.z=-Math.sin(lt)*.05;
    f2.set(fade(lt,3.2));gap.set(fade(lt,3.6));poi.set(fade(lt,c2+.3));O.rotation.y=lt*.15;}};};


// breast sagittal cut: lobules + ducts; cancer lump fed by oestrogen; tamoxifen blocks; risk mode
function breastModel(s){const g=new THREE.Group();s.add(g);
  const wall=new THREE.Mesh(new THREE.BoxGeometry(.5,3,1.6),std(COL.muscle,{roughness:.55}));wall.position.set(-1.35,0,-.6);g.add(wall);
  for(let i=0;i<7;i++){const r=new THREE.Mesh(new THREE.CapsuleGeometry(.07,.9,6,12),std(COL.bone));r.rotation.z=Math.PI/2;r.position.set(-1.7,-1.2+i*.4,-.5);g.add(r);}
  const sk=std(0xf2b9a0,{roughness:.45,side:THREE.DoubleSide});sk.clippingPlanes=[new THREE.Plane(V(0,0,-1),0)];
  const b=new THREE.Mesh(new THREE.SphereGeometry(1,64,48),sk);b.scale.set(1.25,1.25,1);b.position.x=-.2;g.add(b);
  const face=new THREE.Mesh(new THREE.CircleGeometry(1,80),std(0xffe2a6,{roughness:.6}));face.scale.set(1.25,1.25,1);face.position.set(-.2,0,.01);g.add(face);
  const nip=new THREE.Mesh(new THREE.CylinderGeometry(.11,.13,.22,24),std(0xb5655a));nip.rotation.z=Math.PI/2;nip.position.set(1.12,0,0);g.add(nip);
  const r=rnd(5),lob=std(0xf28aa0,{roughness:.35});
  for(let k=0;k<7;k++){const a=-1.1+k*.37,cx=-.2+Math.cos(a)*.78*0+(-.35+Math.cos(a)*.55),cy=Math.sin(a)*.95;
    for(let j=0;j<7;j++){const m=new THREE.Mesh(new THREE.SphereGeometry(.06+r()*.03,14,10),lob);m.position.set(cx+(r()-.5)*.25,cy+(r()-.5)*.25,.05);g.add(m);}
    g.add(tube([V(cx,cy,.05),V((cx+1)/2,cy*.5,.05),V(1.0,0,.04)],.022,std(0xf6b0bd)));}
  return g;}
SCENES.breast=function(cues,kv={}){const M=kv.mode||'cancer';const {s,cam}=stage();const c2=cues[1]||4;const g=breastModel(s);
  const lump=new THREE.Mesh(bumpy(new THREE.SphereGeometry(.22,32,24),.25,7,3),std(0x6d28d9,{roughness:.5,emissive:0x4c1d95,emissiveIntensity:.3}));lump.position.set(.2,.42,.12);s.add(lump);
  const ps=[];for(let i=0;i<18;i++){const m=new THREE.Mesh(new THREE.SphereGeometry(.045,12,8),glow(COL.gold,.95));s.add(m);ps.push(m);}
  const blk=[];for(let i=0;i<8;i++){const a=i/8*Math.PI*2;const m=new THREE.Mesh(new THREE.CapsuleGeometry(.04,.1,4,8),std(0x2563eb,{emissive:0x1d4ed8,emissiveIntensity:.4}));m.position.set(.2+Math.cos(a)*.34,.42+Math.sin(a)*.34,.15);m.rotation.z=a;s.add(m);blk.push(m);}
  const nL=note(s,M==='risk'?'Small rise in risk':'Oestrogen-fed cancer',V(.2,.42,.2),V(.55,1.6,.6),{size:.22,ring:.3,line:0xffd0d0});
  const nT=note(s,'Tamoxifen blocks receptors',V(.5,.25,.2),V(.6,-1.6,.6),{size:.2,ring:.12});
  return {s,cam,update(lt){cam.position.set(-.05+Math.sin(lt*.1)*.3,.1,6.4);cam.lookAt(-.05,.05,0);
    const on=M==='risk'?.5:1,T=M==='tamoxifen'?sm(.6,2,lt):0;
    ps.forEach((m,i)=>{const u=((lt*.3+i/18)%1),sx=-1.2+hash(i)*.2,sy=-1.4+hash(i*3.1)*2.8;let x=lerp(sx,.2,u),y=lerp(sy,.42,u);
      if(T>.5&&u>.75){const b=(u-.75)*4;x=lerp(.2-(.2-sx)*.25,sx+.2,b);y=lerp(.42-(.42-sy)*.25,sy,b);}
      m.position.set(x,y,.2);m.material.opacity=on*(1-sm(.85,1,u))*.95;});
    const grow=M==='cancer'?1+.25*sm(.5,c2+2,lt)+.05*Math.sin(lt*4):M==='risk'?.55+.1*sm(.5,c2,lt):1;lump.scale.setScalar(grow);
    lump.material.emissiveIntensity=.3+.3*Math.sin(lt*4)*(M==='cancer'?1:0);
    blk.forEach(m=>{m.visible=T>.01;m.scale.setScalar(Math.max(T,.01));});
    nL.set(fade(lt,.8));nL.face(cam);nT.set(M==='tamoxifen'?fade(lt,1.6):0);nT.face(cam);g.rotation.y=-.12+Math.sin(lt*.15)*.1;}};};

// clot risk: oral pill -> liver -> clotting factors -> clot in a vein; patch -> skin -> blood directly
SCENES.vein=function(cues,kv={}){const PATCH=kv.mode==='patch';const {s,cam}=stage();const c2=cues[1]||4;
  const vein=new THREE.Mesh(new THREE.CylinderGeometry(.42,.42,4.6,40,1,true),glass(0x9b1c31,.38));vein.rotation.z=Math.PI/2;vein.position.y=-1.1;s.add(vein);
  const wall=new THREE.Mesh(new THREE.CylinderGeometry(.43,.43,4.6,40,1,true,0,Math.PI),std(0x7f1d2d,{roughness:.5,side:THREE.DoubleSide}));wall.rotation.z=Math.PI/2;wall.rotation.y=Math.PI;wall.position.y=-1.1;s.add(wall);
  const rbc=[];for(let i=0;i<22;i++){const m=new THREE.Mesh(new THREE.TorusGeometry(.09,.045,10,20),std(0xd7263d,{clearcoat:1}));s.add(m);rbc.push(m);}
  const liver=new THREE.Mesh(bumpy(new THREE.SphereGeometry(1,48,36),.08,5,2),std(0x8b2c1c,{roughness:.45,transparent:true}));liver.scale.set(1.0,.55,.5);liver.position.set(-1.1,.95,0);s.add(liver);
  const pill=new THREE.Mesh(new THREE.CapsuleGeometry(.1,.22,8,16),std(0xf9a8d4,{clearcoat:1}));pill.rotation.z=1.2;s.add(pill);
  const skin=new THREE.Mesh(new THREE.BoxGeometry(1.4,.25,.9),std(COL.skin,{roughness:.5}));skin.position.set(1.25,.55,0);s.add(skin);
  const pt=patch();pt.scale.setScalar(.7);pt.rotation.x=-Math.PI/2+.3;pt.position.set(1.25,.7,.05);s.add(pt);
  const fac=[];for(let i=0;i<14;i++){const m=new THREE.Mesh(new THREE.OctahedronGeometry(.06),std(0xfacc15,{emissive:0xca8a04,emissiveIntensity:.4}));s.add(m);fac.push(m);}
  const est=[];for(let i=0;i<12;i++){const m=new THREE.Mesh(new THREE.SphereGeometry(.045,12,8),glow(COL.gold,.95));s.add(m);est.push(m);}
  const clot=new THREE.Mesh(bumpy(new THREE.SphereGeometry(.36,32,24),.2,6,4),std(0x4a0d16,{roughness:.8}));clot.scale.set(1.5,1,1);clot.position.set(-.3,-1.1,0);s.add(clot);
  const nl=note(s,'Liver',V(-1.1,1.2,.3),V(-1.55,1.95,.5),{size:.22,ring:.12}),nc=note(s,'Clot (DVT)',V(-.3,-1.1,.3),V(.2,-2.15,.6),{size:.22,ring:.35,line:0xffd0d0});
  const np=note(s,'Patch: skin to blood',V(1.25,.7,.2),V(1.25,1.75,.5),{size:.2,ring:.2}),nb=note(s,'Liver bypassed',V(-1.1,.95,.3),V(-1.2,1.95,.5),{size:.2,ring:.12});
  const pathO=new THREE.CatmullRomCurve3([V(-2.2,2.0,.3),V(-1.6,1.4,.3),V(-1.1,.95,.3),V(-.6,.2,.3),V(-.3,-.95,.2)]);
  return {s,cam,update(lt){cam.position.set(Math.sin(lt*.1)*.3,.1,7.2);cam.lookAt(0,.05,0);
    const flow=PATCH?1:1-.85*sm(1.5,c2+1.5,lt);
    rbc.forEach((m,i)=>{const u=((lt*.12*flow+i/22)%1);m.position.set(-2.3+u*4.6,-1.1+Math.sin(i*2.1)*.22,Math.cos(i*1.7)*.2);m.rotation.set(i,lt*.5+i,0);});
    const pu=sm(.2,1.4,lt);pill.position.copy(pathO.getPoint(pu*.5));pill.visible=!PATCH&&pu<.98;
    fac.forEach((m,i)=>{const u=((lt*.3+i/14)%1);m.position.copy(pathO.getPoint(.5+u*.5)).add(V(Math.sin(i)*.12,0,0));m.visible=!PATCH&&lt>1.2;m.rotation.set(lt,lt*1.3,0);});
    const C=PATCH?0:sm(1.6,c2+1,lt);clot.scale.set(1.5*C+.001,C+.001,C+.001);clot.visible=C>.01;
    liver.material.opacity=PATCH?.35:1;liver.material.transparent=PATCH;
    est.forEach((m,i)=>{const u=((lt*.3+i/12)%1);m.position.set(1.25+Math.sin(i*2)*.2,lerp(.6,-1.0,u),.1);m.visible=PATCH;m.material.opacity=.95*(1-sm(.8,1,u));});
    pt.visible=PATCH;nl.set(PATCH?0:fade(lt,.6));nl.face(cam);nc.set(PATCH?0:fade(lt,c2));nc.face(cam);np.set(PATCH?fade(lt,.6):0);np.face(cam);nb.set(PATCH?fade(lt,1.6):0);nb.face(cam);}};};

// transvaginal ultrasound measuring the lining
SCENES.scan=function(cues,kv={}){const TH=!!+(kv.thick||0);const {s,cam}=stage();const c2=cues[1]||4;const U=uterusCut(1.05);U.g.position.y=.45;s.add(U.g);
  const pr=probe();pr.position.set(0,-2.05,.4);pr.rotation.x=.2;s.add(pr);
  const fan=new THREE.Mesh(new THREE.ConeGeometry(.9,1.7,40,1,true,-.6,1.2),glow(0x9ff3ff,.22));fan.rotation.z=Math.PI;fan.position.set(0,-.65,.35);s.add(fan);
  const rul=new THREE.Group();rul.position.set(0,.15,.6);s.add(rul);const bar=new THREE.Mesh(new THREE.BoxGeometry(.04,1,.02),new THREE.MeshBasicMaterial({color:0xffffff}));rul.add(bar);
  for(const y of [-.5,.5]){const t=new THREE.Mesh(new THREE.BoxGeometry(.22,.04,.02),new THREE.MeshBasicMaterial({color:0xffffff}));t.position.y=y;rul.add(t);}
  const lab=note(s,TH?'Lining over 4 mm: biopsy':'Lining 4 mm or less',V(.05,.2,.6),V(1.1,1.35,.7),{size:.22,ring:.12,line:TH?0xffd0d0:0xffffff});
  return {s,cam,update(lt){cam.position.set(Math.sin(lt*.1)*.3,-.1,8.2);cam.lookAt(0,-.1,0);
    const P=sm(.2,1.2,lt);pr.position.y=lerp(-2.8,-2.05,P);fan.material.opacity=.22*sm(1,1.6,lt)*(.75+.25*Math.sin(lt*6));
    const th=TH?lerp(1,1.9,sm(1.2,c2,lt)):1;U.lining.scale.set(th,1,.6);const h=TH?.12+.36*sm(1.2,c2,lt):.12;rul.scale.y=Math.max(h,.05);rul.visible=lt>1.6;
    lab.set(fade(lt,c2-.5));lab.face(cam);U.g.rotation.y=Math.sin(lt*.15)*.15;}};};

// SNRI: capsule reaches the brain, thermostat zone widens again
SCENES.snri=function(cues){const {s,cam}=stage();const c2=cues[1]||4;const B=brain();B.scale.setScalar(.95);B.position.set(-.55,.35,0);B.rotation.y=-.5;s.add(B);
  const dial=new THREE.Group();dial.position.set(1.35,.55,0);s.add(dial);
  const face=new THREE.Mesh(new THREE.CylinderGeometry(.62,.62,.1,48),std(0xffffff,{roughness:.2}));face.rotation.x=Math.PI/2;dial.add(face);
  dial.add(new THREE.Mesh(new THREE.TorusGeometry(.62,.06,12,64),std(0x334155,{metalness:.5,roughness:.3})));
  const zone=new THREE.Mesh(new THREE.TorusGeometry(.46,.08,10,64,1),std(0x22c55e,{roughness:.3}));zone.position.z=.07;dial.add(zone);
  const needle=new THREE.Mesh(new THREE.BoxGeometry(.04,.44,.03),std(0xef4444));needle.geometry.translate(0,.22,0);needle.position.z=.1;dial.add(needle);
  const cap=new THREE.Group();const c1=new THREE.Mesh(new THREE.CapsuleGeometry(.12,.18,8,16,1),std(0x2563eb,{clearcoat:1}));c1.position.y=.09;const c2m=new THREE.Mesh(new THREE.CapsuleGeometry(.12,.18,8,16),std(0xffffff,{clearcoat:1}));c2m.position.y=-.09;cap.add(c1,c2m);cap.rotation.z=1;s.add(cap);
  const dots=[];for(let i=0;i<30;i++){const m=new THREE.Mesh(new THREE.SphereGeometry(.035,10,8),glow(0x7dd3fc,.9));s.add(m);dots.push(m);}
  const nv=note(s,'Venlafaxine',V(-.55,-.6,.4),V(-.6,-1.7,.6),{size:.24,ring:.14}),nt=wtitle(s,'Thermostat widens',V(1.35,-.35,.3),{size:.2});
  return {s,cam,update(lt){cam.position.set(.35+Math.sin(lt*.1)*.3,.1,7.4);cam.lookAt(.35,.1,0);
    const P=sm(.3,1.8,lt);cap.position.set(lerp(-.4,-.55,P),lerp(-2.2,-.6,P),.6);cap.scale.setScalar(1-sm(1.6,2,lt)+.001);
    const D=sm(1.8,c2,lt);dots.forEach((m,i)=>{const a=i*2.4+lt*.6,r=.5+.5*hash(i);m.position.set(-.55+Math.cos(a)*r,.35+Math.sin(a*1.3)*r*.8,.6);m.material.opacity=D*.9;m.visible=D>.01;});
    const w=lerp(.45,1.8,sm(c2-.5,c2+1.5,lt));zone.geometry.dispose();zone.geometry=new THREE.TorusGeometry(.46,.08,10,64,w);zone.rotation.z=Math.PI/2-w/2;
    needle.rotation.z=-(1-sm(c2,c2+1.5,lt))*(.9+.15*Math.sin(lt*3))+Math.sin(lt*1.2)*.08;
    nv.set(fade(lt,1));nv.face(cam);nt.set(fade(lt,c2+.5));}};};

// management steps: objects on pedestals, item i lights up with narration line i+1
function miniObj(name){const g=new THREE.Group();
  if(name==='pill'){const p=pill();p.scale.setScalar(.55);g.add(p);}
  else if(name==='patch'){const p=patch();p.scale.setScalar(.8);g.add(p);}
  else if(name==='cream'||name==='gel'){const t=gelTube();t.rotation.z=.5;g.add(t);}
  else if(name==='vial'){const v=vial(0xfde047);g.add(v);}
  else if(name==='probe'){const p=probe();p.scale.setScalar(.7);p.rotation.z=.5;g.add(p);}
  else if(name==='brain'){const b=brain();b.scale.setScalar(.36);g.add(b);}
  else if(name==='bone'){const m=std(COL.bone);const sh=new THREE.Mesh(new THREE.CylinderGeometry(.08,.08,.8,16),m);g.add(sh);for(const y of [-.42,.42])for(const x of [-.08,.08]){const k=new THREE.Mesh(new THREE.SphereGeometry(.12,16,12),m);k.position.set(x,y,0);g.add(k);}g.rotation.z=.6;}
  else if(name==='calendar'){const b=new THREE.Mesh(new THREE.BoxGeometry(.7,.62,.08),std(0xffffff,{roughness:.3}));g.add(b);const t=new THREE.Mesh(new THREE.BoxGeometry(.7,.16,.1),std(COL.red));t.position.y=.25;g.add(t);
    for(let i=0;i<9;i++){const d=new THREE.Mesh(new THREE.BoxGeometry(.13,.09,.02),std(0x94a3b8));d.position.set(-.2+(i%3)*.2,.06-Math.floor(i/3)*.14,.05);g.add(d);}}
  else if(name==='breast'){const b=new THREE.Mesh(new THREE.SphereGeometry(.35,32,24,0,Math.PI*2,0,Math.PI/2),std(0xf2b9a0));b.rotation.x=Math.PI/2;g.add(b);const n=new THREE.Mesh(new THREE.SphereGeometry(.07,12,8),std(0xb5655a));n.position.z=.35;g.add(n);}
  else if(name==='shield'){const d=new THREE.Mesh(new THREE.SphereGeometry(.38,32,24,0,Math.PI*2,0,Math.PI/2),glass(0x7dd3fc,.55));g.add(d);const u=uterusCut(.22);u.g.position.y=.12;g.add(u.g);}
  return g;}
SCENES.steps=function(cues,kv,args){const {s,cam}=stage();const items=args.filter(a=>a.includes(':')).map(a=>a.split(':'));const n=items.length,sp=1.15;
  const P=items.map(([lab,obj],i)=>{const x=(i-(n-1)/2)*sp;const ped=new THREE.Mesh(new THREE.CylinderGeometry(.42,.48,.22,40),std(0xffffff,{roughness:.25}));ped.position.set(x,-.75,0);s.add(ped);
    const ring=new THREE.Mesh(new THREE.TorusGeometry(.5,.035,10,48),glow(COL.gold,.95));ring.rotation.x=Math.PI/2;ring.position.set(x,-.62,0);s.add(ring);
    const o=miniObj(obj);o.position.set(x,-.05,0);s.add(o);const t=wtitle(s,lab,V(x,-1.22,.3),{size:.27});return {ped,ring,o,t,x};});
  return {s,cam,update(lt){cam.position.set(Math.sin(lt*.1)*.3,.55,6.4);cam.lookAt(0,-.35,0);
    let cur=-1;for(let i=0;i<n;i++)if(cues[i+1]!==undefined&&lt>=cues[i+1]-.2)cur=i;
    P.forEach((p,i)=>{const on=i===cur,done=i<cur;const a=on?1:done?.55:.3;p.ring.visible=on;p.ring.scale.setScalar(1+.05*Math.sin(lt*4));
      p.o.position.y=-.05+(on?.18+.05*Math.sin(lt*2):0);p.o.rotation.y=lt*.4+i;p.o.scale.setScalar(on?1.12:.92);p.t.set(Math.max(a,.65)*fade(lt,.2));});}};};


// ================= INFERTILITY SCENES =================
function man(){const g=new THREE.Group(),sk=std(0xe0ac88,{roughness:.45,clearcoat:.5});
  const torso=lathe([[0,-.85],[.4,-.85],[.46,-.6],[.44,-.2],[.46,.2],[.58,.6],[.55,.78],[.2,.9],[0,.92]],48,sk);torso.scale.z=.62;g.add(torso);
  const nk=new THREE.Mesh(new THREE.CylinderGeometry(.13,.14,.22,20),sk);nk.position.y=1.0;g.add(nk);
  const hd=new THREE.Mesh(new THREE.SphereGeometry(.3,40,30),sk);hd.scale.set(.92,1.05,.95);hd.position.y=1.32;g.add(hd);
  const hair=new THREE.Mesh(new THREE.SphereGeometry(.315,40,30,0,Math.PI*2,0,Math.PI*.42),std(0x2a1a10,{roughness:.6}));hair.position.y=1.37;hair.rotation.x=-.2;g.add(hair);
  for(const sx of [-1,1]){const ua=new THREE.Mesh(new THREE.CapsuleGeometry(.1,.55,8,16),sk);ua.position.set(sx*.64,.42,0);ua.rotation.z=sx*.15;g.add(ua);
    const fa=new THREE.Mesh(new THREE.CapsuleGeometry(.085,.5,8,16),sk);fa.position.set(sx*.72,-.18,.05);fa.rotation.z=sx*.06;g.add(fa);
    const lg=new THREE.Mesh(new THREE.CapsuleGeometry(.16,1.35,8,16),sk);lg.position.set(sx*.23,-1.65,0);g.add(lg);}
  return g;}
function fade01(o,v){o.traverse(m=>{if(m.material){m.material.transparent=true;m.material.opacity=v;m.visible=v>.01;}});}

// couple: two people + months ticking, or causes pie
SCENES.couple=function(cues,kv={}){const {s,cam}=stage();const c2=cues[1]||4;const PIE=!!kv.pie,M=+(kv.months||12);
  const W=woman();W.g.scale.setScalar(.62);W.g.position.set(-1.55,-.35,0);s.add(W.g);const Mn=man();Mn.scale.setScalar(.66);Mn.position.set(-.55,-.33,0);s.add(Mn);
  const heart=new THREE.Mesh(new THREE.SphereGeometry(.16,24,16),std(0xff4d7a,{emissive:0xff2d6f,emissiveIntensity:.3}));heart.position.set(-1.05,1.15,.3);s.add(heart);
  const months=[];for(let i=0;i<13;i++){const a=Math.PI/2-i/12*Math.PI*2;const d=new THREE.Mesh(new THREE.CylinderGeometry(.16,.16,.08,28),std(0xffffff,{roughness:.25}));d.rotation.x=Math.PI/2;
    d.position.set(.95+Math.cos(a)*.92*(i===12?.0:1),.35+Math.sin(a)*.92*(i===12?0:1),i===12?.2:0);if(i===12)d.scale.setScalar(1.6);s.add(d);months.push(d);}
  const lm=wtitle(s,M+' months trying',V(.95,-1.0,.3),{size:.26});
  const ag=kv.age?note(s,'Age 30: under 35',V(-1.55,.55,.3),V(-1.4,1.75,.5),{size:.22,ring:.2}):null;
  const wedges=[];const parts=[['Male',.3,0x3b82f6],['Ovulation',.25,0xf59e0b],['Tubes',.2,0xec4899],['Unexplained',.25,0x94a3b8]];let a0=0;
  const pg=new THREE.Group();pg.position.set(.95,.3,0);pg.scale.setScalar(.85);pg.rotation.x=Math.PI/2-.35;s.add(pg);
  parts.forEach(([t,f,c],i)=>{const len=f*Math.PI*2;const w=new THREE.Mesh(new THREE.CylinderGeometry(1,1,.25,48,1,false,a0,len),std(c,{roughness:.3}));pg.add(w);
    const mid=a0+len/2;w.userData.dir=V(Math.sin(mid),0,Math.cos(mid));const lp=V(1.25+Math.sin(mid)*1.25,.3+Math.cos(mid)*.42*-1+0,.4);
    wedges.push({w,l:wtitle(s,t,V(.95+Math.sin(mid)*.8,.3-Math.cos(mid)*.6,.6),{size:.2}),i});a0+=len;});
  const both=note(s,'Both partners',V(-1.05,1.15,.3),V(-1.05,1.85,.5),{size:.24,ring:.22});
  return {s,cam,update(lt){cam.position.set(Math.sin(lt*.1)*.3,.1,7.2);cam.lookAt(0,.1,0);heart.scale.setScalar(1+.12*Math.sin(lt*4));
    const P=sm(.3,PIE?1:c2+1,lt);months.forEach((d,i)=>{const on=i<Math.round(P*M);d.material.color.set(on?(i>=12?0xef4444:0xf9a8d4):0xffffff);d.visible=!PIE&&(i<12||M>12);});lm.set(PIE?0:fade(lt,.6));
    wedges.forEach(x=>{const v=PIE?fade(lt,.3+x.i*.5,.5):0;x.w.visible=v>.01;x.w.scale.setScalar(Math.max(v,.01));x.w.position.copy(x.w.userData.dir).multiplyScalar(.06*v);x.l.set(v);});
    pg.rotation.z=Math.sin(lt*.2)*.1;if(ag){ag.set(fade(lt,.8));ag.face(cam);}both.set(PIE?fade(lt,c2-.3):0);both.face(cam);}};};

// menstrual cycle ring: ovulation day 14, corpus luteum, progesterone; cl=stop at day 21; anov=no ovulation
SCENES.cycle=function(cues,kv={}){const {s,cam}=stage();const c2=cues[1]||4;const CL=!!kv.cl,AN=!!kv.anov;
  const R=1.55,beads=[];for(let d=1;d<=28;d++){const a=Math.PI/2-(d-1)/28*Math.PI*2;const col=d<=5?0xe0283c:d===14?0xffd23f:d<14?0xf9d5e5:0xc4b5fd;
    const b=new THREE.Mesh(new THREE.SphereGeometry(d===14||d===21?.13:.09,20,14),std(AN&&d<=5?0xb8c4cc:col,{clearcoat:1}));b.position.set(Math.cos(a)*R,Math.sin(a)*R,0);s.add(b);beads.push(b);}
  const mk=new THREE.Mesh(new THREE.TorusGeometry(.2,.04,10,32),glow(0xffffff,1));s.add(mk);
  const ov=new THREE.Mesh(bumpy(new THREE.SphereGeometry(1,40,30),.05,7,2),std(COL.ovary,{roughness:.5}));ov.scale.set(.62,.42,.42);ov.position.set(-.35,.25,0);s.add(ov);
  const fol=new THREE.Mesh(new THREE.SphereGeometry(.2,28,20),glass(0xfff2c4,.85,{side:THREE.FrontSide,depthWrite:true}));fol.position.set(-.1,.4,.3);s.add(fol);
  const egg=new THREE.Mesh(new THREE.SphereGeometry(.07,16,12),std(0xfff7e0,{emissive:0xffcc55,emissiveIntensity:.5}));s.add(egg);
  const cl=new THREE.Mesh(bumpy(new THREE.SphereGeometry(.2,28,20),.12,6,4),std(0xffc83d,{emissive:0xffb000,emissiveIntensity:.35}));cl.position.copy(fol.position);s.add(cl);
  const bar=new THREE.Mesh(new THREE.CylinderGeometry(.15,.15,1,28),std(0x8b5cf6,{clearcoat:1}));s.add(bar);const bl=wtitle(s,'Progesterone',V(.62,-.95,.3),{size:.17});
  const n14=note(s,AN?'No ovulation':'Day 14: ovulation',beads[13].position.clone(),V(.95,-1.1+.05,.4).add(V(.3,-.85,0)),{size:.2,ring:.2,line:AN?0xffd0d0:0xffffff});
  const n21=note(s,'Day 21: test progesterone',beads[20].position.clone(),V(-.6,1.0,.5),{size:.22,ring:.22});
  return {s,cam,update(lt){cam.position.set(Math.sin(lt*.1)*.3,0,6.6);cam.lookAt(0,0,0);
    const day=CL?lerp(1,21,sm(.2,c2+1,lt)):1+((lt*2.6)%28);const a=Math.PI/2-(day-1)/28*Math.PI*2;mk.position.set(Math.cos(a)*R,Math.sin(a)*R,.05);
    const g=AN?.5+.2*sm(1,10,day):sm(1,14,day);fol.scale.setScalar(Math.max(.4+g*.8,.01)*(day<14.5||AN?1:0.001));fol.visible=day<14.5||AN;
    const out=day>=14&&!AN?sm(14,16,day):0;egg.visible=out>0&&out<1;egg.position.copy(fol.position).add(V(out*1.0,out*.4,.2));
    const L=!AN&&day>14.5?sm(14.5,17,day)*(1-sm(25,28,day)):0;cl.visible=L>.01;cl.scale.setScalar(Math.max(L,.01));cl.material.emissiveIntensity=.35+.3*Math.sin(lt*4);
    const h=.08+1.3*(AN?0:sm(15,21,day)*(1-sm(24,28,day)));bar.scale.y=h;bar.position.set(.62,-.7+h/2,0);bl.set(1);
    beads.forEach((b,i)=>b.scale.setScalar(Math.abs(i+1-day)<.6?1.5:1));n14.set(fade(lt,.6));n14.face(cam);n21.set(CL?fade(lt,c2):0);n21.face(cam);}};};

// sperm swimming to an egg; n = count (0 = none)
SCENES.sperm=function(cues,kv={}){const {s,cam}=stage();const c2=cues[1]||4;const N=kv.n!==undefined?+kv.n:60;
  const egg=new THREE.Mesh(new THREE.SphereGeometry(.85,48,36),std(0xfff1d6,{roughness:.35,emissive:0xffd88a,emissiveIntensity:.15}));egg.position.set(1.3,0,0);s.add(egg);
  const zona=new THREE.Mesh(new THREE.SphereGeometry(1.0,48,36),glass(0xffffff,.25));zona.position.copy(egg.position);s.add(zona);
  const nuc=new THREE.Mesh(new THREE.SphereGeometry(.22,24,16),std(0xf59e0b,{roughness:.4}));nuc.position.set(1.15,.15,.75);s.add(nuc);
  const n=Math.max(N,1),TB=9;const hm=new THREE.InstancedMesh(new THREE.SphereGeometry(.07,16,12),std(0xffffff,{clearcoat:1,roughness:.2}),n);s.add(hm);
  const tm=new THREE.InstancedMesh(new THREE.SphereGeometry(.022,8,6),std(0xe0f2fe,{roughness:.3}),n*TB);s.add(tm);
  const M4=new THREE.Matrix4(),Q=new THREE.Quaternion(),one=V(1,1,1),hs=V(1.5,1,1),p=new THREE.Vector3();
  const lab=N===0?'No sperm (azoospermia)':N<20?'Low sperm count':'Normal count';
  const lb=wtitle(s,lab,V(-.6,-1.7,.4),{size:.26,color:'#ffffff',accent:N<20?'rgba(239,68,68,.92)':'rgba(16,185,129,.92)'});
  const ne=note(s,'Egg',V(1.3,.85,.3),V(1.75,1.65,.5),{size:.22,ring:.12});
  return {s,cam,update(lt){cam.position.set(Math.sin(lt*.1)*.3,0,6.8);cam.lookAt(0,0,0);
    for(let i=0;i<n;i++){const vis=N>0;const sp=.18+.12*hash(i*3.1),u=((lt*sp*.35+hash(i*7.7))%1);const y0=(hash(i*1.3)-.5)*3.2,z0=(hash(i*5.3)-.5)*1.2;
      const x=lerp(-2.6,.35,u),y=lerp(y0,y0*.25,u*u),z=z0;const ang=Math.atan2(y0*.25-y0,2.95)*u;
      Q.setFromAxisAngle(V(0,0,1),ang);M4.compose(p.set(x,y,z),Q,vis?hs:V(.001,.001,.001));hm.setMatrixAt(i,M4);
      for(let k=0;k<TB;k++){const t=(k+1)*.06;M4.compose(p.set(x-t-.05,y+Math.sin(lt*12+i-k*.9)*.035*(k/TB+.3),z),Q,vis?one:V(.001,.001,.001));tm.setMatrixAt(i*TB+k,M4);}}
    hm.instanceMatrix.needsUpdate=true;tm.instanceMatrix.needsUpdate=true;zona.rotation.y=lt*.2;lb.set(fade(lt,.6));ne.set(fade(lt,.3));ne.face(cam);}};};

// HSG: dye through the cervix into the cavity and tubes; block=1 stops in swollen tubes
SCENES.hsg=function(cues,kv={}){const {s,cam}=stage();const c2=cues[1]||4;const BL=!!kv.block;const U=smallUterus();const S=1.9;U.scale.setScalar(S);U.position.y=.25;s.add(U);
  const W=(x,y,z)=>V(x*S,y*S+.25,z*S+.12);
  const cav=W(0,-.62,0),fun=W(0,.32,0);const tubes=[-1,1].map(sx=>new THREE.CatmullRomCurve3([fun,W(sx*.32,.45,0),W(sx*.5,.55,.04),W(sx*.66,.44,.08),W(sx*.76,.22,.1),W(sx*.7,.05,.12)]));
  const cath=tube([W(0,-1.3,.0),W(0,-.95,0),cav],.035,std(0xe2e8f0,{roughness:.2}));s.add(cath);
  const fill=lathe([[0,-.55],[.06,-.5],[.1,-.25],[.2,.05],[.28,.28],[.22,.4],[0,.42]],40,glow(0x38bdf8,.6));fill.scale.set(S*.95,S,S*.5);fill.position.y=.25;s.add(fill);
  const ps=[];for(let i=0;i<60;i++){const m=new THREE.Mesh(new THREE.SphereGeometry(.045,10,8),glow(0x7dd3fc,.95));s.add(m);ps.push(m);}
  const hyd=[-1,1].map(sx=>{const m=new THREE.Mesh(new THREE.SphereGeometry(.2,28,20),glass(0xfca5a5,.7,{side:THREE.FrontSide,depthWrite:true}));m.scale.set(1.5,1,1);m.position.copy(tubes[sx<0?0:1].getPoint(.8));s.add(m);return m;});
  const nt=note(s,BL?'Blocked, swollen tubes':'Dye spills: tubes open',tubes[1].getPoint(1),V(1.2,-1.3,.6),{size:.22,ring:.2,line:BL?0xffd0d0:0xffffff});
  const nd=note(s,'Dye via cervix',W(0,-1.05,0),V(-1.3,-1.55,.5),{size:.2,ring:.12});
  return {s,cam,update(lt){cam.position.set(Math.sin(lt*.1)*.3,.3,6.8);cam.lookAt(0,.3,0);
    const F=sm(.4,1.6,lt);fill.scale.set(S*.95*Math.max(F,.01),S*Math.max(F,.01),S*.5);
    const T=sm(1.4,c2,lt);ps.forEach((m,i)=>{const sx=i%2,u=((lt*.22+hash(i*2.3))%1),lim=BL?.82:1.0;let pos;
      if(u<.75){pos=tubes[sx].getPoint(Math.min(u/.75,lim)*T);}else{const k=(u-.75)/.25;pos=BL?tubes[sx].getPoint(lim*T):tubes[sx].getPoint(1).add(V((sx?1:-1)*k*.5,-k*.7+Math.sin(i)*.1*k,.1));}
      m.position.copy(pos);m.material.opacity=.95*(BL||u<.75?1:1-sm(.85,1,u));m.visible=T>.02;});
    hyd.forEach(h=>{h.visible=BL;h.scale.set(1.5*(1+.3*sm(1.5,c2,lt)),1+.3*sm(1.5,c2,lt),1);});
    nt.set(fade(lt,c2-.2));nt.face(cam);nd.set(fade(lt,.5)*(1-fade(lt,c2-.5)));nd.face(cam);U.rotation.y=Math.sin(lt*.15)*.12;}};};

// PCOS: string of pearls; letrozole makes one follicle dominant and ovulate
SCENES.pcos=function(cues,kv={}){const {s,cam}=stage();const c2=cues[1]||4;const LZ=kv.mode==='letrozole';
  const g=new THREE.Group();s.add(g);
  const back=new THREE.Mesh(bumpy(new THREE.SphereGeometry(1,64,48),.03,6,3),std(0xf6cfc6,{roughness:.5,side:THREE.DoubleSide}));back.scale.set(1.7,1.15,.9);back.material.clippingPlanes=[new THREE.Plane(V(0,0,-1),0)];g.add(back);
  const face=new THREE.Mesh(new THREE.CircleGeometry(1,96),std(0xfbe3da,{roughness:.6}));face.scale.set(1.7,1.15,1);face.position.z=.02;g.add(face);
  const str=new THREE.Mesh(new THREE.CircleGeometry(1,64),std(0xf0a8a0,{roughness:.7}));str.scale.set(1.05,.6,1);str.position.z=.03;g.add(str);
  const F=[];for(let i=0;i<14;i++){const a=i/14*Math.PI*2;const f=new THREE.Mesh(new THREE.SphereGeometry(.13,24,16),glass(0xfff2c4,.85,{side:THREE.FrontSide,depthWrite:true}));f.position.set(Math.cos(a)*1.38,Math.sin(a)*.88,.08);g.add(f);F.push(f);}
  const egg=new THREE.Mesh(new THREE.SphereGeometry(.09,16,12),std(0xfff7e0,{emissive:0xffcc55,emissiveIntensity:.5}));s.add(egg);
  const an=[];for(let i=0;i<16;i++){const m=new THREE.Mesh(new THREE.SphereGeometry(.04,10,8),glow(0xc084fc,.9));s.add(m);an.push(m);}
  const pl=new THREE.Mesh(new THREE.CapsuleGeometry(.1,.2,8,16),std(0xfde047,{clearcoat:1}));pl.rotation.z=1.2;s.add(pl);
  const n1=note(s,'String of pearls',F[3].position.clone(),V(-.9,1.7,.5),{size:.22,ring:.18});
  const n2=note(s,LZ?'Letrozole: one follicle wins':'No dominant follicle',V(0,0,.1),V(.8,-1.65,.5),{size:.22,ring:.2,line:LZ?0xffffff:0xffd0d0});
  return {s,cam,update(lt){cam.position.set(Math.sin(lt*.1)*.3,0,6.4);cam.lookAt(0,0,0);g.rotation.y=Math.sin(lt*.15)*.12;
    const D=LZ?sm(c2-.8,c2+1.6,lt):0;F.forEach((f,i)=>{const big=LZ&&i===0;f.scale.setScalar(big?1+3.2*D:1+.08*Math.sin(lt*2+i));});
    const out=LZ?sm(c2+1.8,c2+3.2,lt):0;egg.visible=out>0&&out<1;egg.position.set(1.38+out*1.0,.2+out*.6,.4);
    an.forEach((m,i)=>{const u=((lt*.25+i/16)%1);m.position.set(Math.cos(i*2.4)*(.4+u*1.6),Math.sin(i*2.4)*(.25+u)*1.1,.3+u*.3);m.material.opacity=(LZ?.3:.9)*(1-u);});
    const pu=LZ?sm(.3,1.8,lt):0;pl.visible=LZ&&pu<.98;pl.position.set(lerp(-2.6,-.4,pu),lerp(1.8,.2,pu),.6);pl.scale.setScalar(1-sm(1.5,1.8,lt)+.01);
    n1.set(fade(lt,.6));n1.face(cam);n2.set(fade(lt,c2-.3));n2.face(cam);}};};

// testes: small firm (Klinefelter), XXY karyotype, normal, or testosterone shutting sperm off
function letterX(m){const g=new THREE.Group();for(const r of [.5,-.5]){const c=new THREE.Mesh(new THREE.CapsuleGeometry(.09,.6,8,16),m);c.rotation.z=r;g.add(c);}return g;}
function letterY(m){const g=new THREE.Group();for(const r of [.45,-.45]){const c=new THREE.Mesh(new THREE.CapsuleGeometry(.09,.32,8,16),m);c.rotation.z=r;c.position.set(-r*.3,.18,0);g.add(c);}const c=new THREE.Mesh(new THREE.CapsuleGeometry(.09,.36,8,16),m);c.position.y=-.2;g.add(c);return g;}
SCENES.testis=function(cues,kv={}){const {s,cam}=stage();const c2=cues[1]||4;const XXY=!!kv.xxy,NORM=!!kv.normal,TES=!!kv.tes;
  const sc=NORM||TES?1:.55;const T=[-1,1].map(sx=>{const t=new THREE.Mesh(new THREE.SphereGeometry(.55,48,36),std(0xf5d0c5,{roughness:.35,clearcoat:1}));t.scale.set(.75*sc,1*sc,.75*sc);t.position.set(sx*.62-(XXY?.9:0),-.1,0);s.add(t);
    const ep=new THREE.Mesh(new THREE.CapsuleGeometry(.12*sc,.6*sc,8,16),std(0xe7a3a3,{roughness:.4}));ep.position.set(t.position.x+sx*.4*sc,-.05,-.1);s.add(ep);return t;});
  const ps=[];for(let i=0;i<24;i++){const m=new THREE.Mesh(new THREE.SphereGeometry(.035,10,8),glow(0xffffff,.95));s.add(m);ps.push(m);}
  const chrom=new THREE.Group();chrom.position.set(1.15,.1,0);s.add(chrom);const cm=std(0x8b5cf6,{clearcoat:1}),cy=std(0x3b82f6,{clearcoat:1}),cr=std(0xef4444,{clearcoat:1});
  const x1=letterX(cm),x2=letterX(cr),y1=letterY(cy);x1.position.x=-.55;x2.position.x=0;y1.position.x=.55;chrom.add(x1,x2,y1);chrom.visible=XXY;
  const gel=gelTube();gel.position.set(1.4,1.2,0);gel.visible=TES;s.add(gel);
  const nx=XXY?note(s,'Extra X: 47,XXY',V(1.15,.45,.3),V(1.15,1.5,.5),{size:.24,ring:.22,line:0xffd0d0}):null;
  const nt=note(s,NORM?'Normal testes':TES?'Testosterone stops sperm':'Small, firm testes',T[0].position.clone().add(V(0,0,.4)),V(-1.0,-1.65,.5),{size:.22,ring:.2,line:NORM?0xffffff:0xffd0d0});
  return {s,cam,update(lt){cam.position.set(Math.sin(lt*.1)*.3,.1,6.2);cam.lookAt(0,.1,0);
    const live=NORM?1:TES?1-sm(c2-.5,c2+1.5,lt):0;ps.forEach((m,i)=>{const u=((lt*.3+i/24)%1),t=T[i%2];m.position.set(t.position.x+Math.sin(i*2.1)*.15,t.position.y+.3+u*1.4,.3);m.material.opacity=live*(1-u)*.95;m.visible=live>.02;});
    if(TES){const gu=sm(.3,1.6,lt);gel.position.set(lerp(2.2,1.3,gu),lerp(1.8,1.1,gu),0);gel.rotation.z=.5+Math.sin(lt)*.05;}
    if(XXY){const k=fade(lt,.5);x1.scale.setScalar(k);y1.scale.setScalar(k);x2.scale.setScalar(fade(lt,c2-.5)*(1+.08*Math.sin(lt*4)));if(nx){nx.set(fade(lt,c2));nx.face(cam);}}
    T.forEach(t=>t.rotation.y=Math.sin(lt*.3)*.2);nt.set(fade(lt,.6));nt.face(cam);}};};

// prolactinoma: pituitary adenoma -> prolactin -> milk + ovulation off; cabergoline shrinks it
SCENES.prolactin=function(cues,kv={}){const {s,cam}=stage();const c2=cues[1]||4;const CAB=kv.mode==='cab';
  const B=brain();B.scale.setScalar(.75);B.position.set(-1.0,1.05,0);B.rotation.y=-.5;s.add(B);
  const pit=new THREE.Mesh(new THREE.SphereGeometry(.14,24,16),std(0xff6f91));pit.position.set(-.85,.15,.3);s.add(pit);
  const ad=new THREE.Mesh(bumpy(new THREE.SphereGeometry(.2,32,24),.2,6,2),std(0x7c3aed,{emissive:0x5b21b6,emissiveIntensity:.35}));ad.position.set(-.75,.05,.45);s.add(ad);
  const br=miniObj('breast');br.scale.setScalar(1.6);br.position.set(1.0,.95,0);br.rotation.y=-.5;s.add(br);
  const milk=[];for(let i=0;i<6;i++){const m=new THREE.Mesh(new THREE.SphereGeometry(.05,14,10),std(0xffffff,{clearcoat:1,transparent:true}));m.scale.y=1.3;s.add(m);milk.push(m);}
  const ov=new THREE.Mesh(bumpy(new THREE.SphereGeometry(1,40,30),.05,7,4),std(0xd6d0cc,{roughness:.6}));ov.scale.set(.45,.3,.3);ov.position.set(1.0,-1.2,0);s.add(ov);
  const prl=[];const path1=new THREE.CatmullRomCurve3([V(-.75,.05,.45),V(.1,.6,.5),V(.9,.95,.5)]),path2=new THREE.CatmullRomCurve3([V(-.75,.05,.45),V(.1,-.7,.5),V(1.0,-1.1,.4)]);
  for(let i=0;i<18;i++){const m=new THREE.Mesh(new THREE.SphereGeometry(.05,12,8),glow(0xf0abfc,.95));s.add(m);prl.push(m);}
  const cap=new THREE.Mesh(new THREE.CapsuleGeometry(.1,.2,8,16),std(0x2563eb,{clearcoat:1}));s.add(cap);
  const na=note(s,'Prolactinoma',V(-.75,.05,.45),V(-1.3,-.9,.6),{size:.22,ring:.25,line:0xffd0d0}),nm=note(s,'Milk',V(1.0,.9,.6),V(1.55,1.85,.5),{size:.2,ring:.15});
  const no=note(s,CAB?'Ovulation returns':'Ovulation off',V(1.0,-1.2,.3),V(.2,-1.75,.5),{size:.2,ring:.2,line:CAB?0xffffff:0xffd0d0});
  const pink=new THREE.Color(COL.ovary),grey=new THREE.Color(0xd6d0cc);
  return {s,cam,update(lt){cam.position.set(Math.sin(lt*.1)*.3,0,6.6);cam.lookAt(0,0,0);
    const C=CAB?sm(c2-.8,c2+1.5,lt):0;const cu=CAB?sm(.4,c2-.6,lt):0;cap.visible=CAB&&cu<.98;cap.position.set(lerp(-2.4,-.75,cu),lerp(-1.8,.05,cu),.6);
    ad.scale.setScalar(Math.max(1-.75*C,.2)*(1+.06*Math.sin(lt*4)));const flow=1-.85*C;
    prl.forEach((m,i)=>{const u=((lt*.3+i/18)%1);m.position.copy((i%2?path2:path1).getPoint(u));m.material.opacity=.95*flow*(1-sm(.85,1,u));});
    milk.forEach((m,i)=>{const u=((lt*.4+i/6)%1);m.position.set(1.0+.15,.95-u*.8,.6);m.material.opacity=flow*(1-u);m.visible=flow>.05;});
    ov.material.color.copy(grey).lerp(pink,C);na.set(fade(lt,.6));na.face(cam);nm.set(fade(lt,1.0)*flow);nm.face(cam);no.set(fade(lt,CAB?c2:1.4));no.face(cam);}};};

// low BMI: thin runner, BMI gauge in red; axis=1: hypothalamus signal fades, ovary pale
SCENES.lowbmi=function(cues,kv={}){const {s,cam}=stage();const c2=cues[1]||4;const AX=!!kv.axis;
  const W=woman();W.g.scale.set(.5,.62,.55);W.g.position.set(-1.25,-.3,0);s.add(W.g);
  const dial=new THREE.Group();dial.position.set(.9,.65,0);s.add(dial);dial.visible=!AX;
  const face=new THREE.Mesh(new THREE.CylinderGeometry(.75,.75,.1,48),std(0xffffff,{roughness:.2}));face.rotation.x=Math.PI/2;dial.add(face);dial.add(new THREE.Mesh(new THREE.TorusGeometry(.75,.06,12,64),std(0x334155,{metalness:.5,roughness:.3})));
  [[0xef4444,Math.PI*.55,.45],[0x22c55e,Math.PI*.15,.4],[0xf59e0b,-Math.PI*.25,.4]].forEach(([c,st,len])=>{const z=new THREE.Mesh(new THREE.TorusGeometry(.58,.08,10,40,len*Math.PI),std(c));z.rotation.z=st;z.position.z=.07;dial.add(z);});
  const needle=new THREE.Mesh(new THREE.BoxGeometry(.045,.52,.03),std(0x111827));needle.geometry.translate(0,.26,0);needle.position.z=.1;dial.add(needle);
  const bl=wtitle(s,'BMI 17.5',V(.9,-.35,.3),{size:.28,color:'#ffffff',accent:'rgba(239,68,68,.92)'});
  const B=brain();B.scale.setScalar(.6);B.position.set(.8,1.1,0);B.rotation.y=-.5;B.visible=AX;s.add(B);
  const hyp=new THREE.Mesh(new THREE.SphereGeometry(.12,20,14),std(0xffd23f,{emissive:0xffb000,emissiveIntensity:.8}));hyp.position.set(.85,.55,.35);hyp.visible=AX;s.add(hyp);
  const ov=new THREE.Mesh(bumpy(new THREE.SphereGeometry(1,40,30),.05,7,4),std(0xf2c6bf,{roughness:.6}));ov.scale.set(.42,.28,.28);ov.position.set(.85,-1.25,0);ov.visible=AX;s.add(ov);
  const sig=[];const path=new THREE.CatmullRomCurve3([V(.85,.5,.35),V(1.2,-.3,.4),V(.85,-1.1,.3)]);for(let i=0;i<14;i++){const m=new THREE.Mesh(new THREE.SphereGeometry(.06,12,8),glow(COL.gold,.95));s.add(m);sig.push(m);}
  const nh=AX?note(s,'GnRH switched off',V(.85,.55,.35),V(-.2,1.6,.5),{size:.22,ring:.18,line:0xffd0d0}):null;
  const ne=note(s,'Low energy',V(-1.25,.4,.3),V(-1.4,1.55,.5),{size:.22,ring:.2});const pale=new THREE.Color(0xd9d3cf),pink=new THREE.Color(COL.ovary);
  return {s,cam,update(lt){cam.position.set(Math.sin(lt*.1)*.3,0,6.6);cam.lookAt(0,0,0);W.g.position.y=-.3+Math.abs(Math.sin(lt*3))*.08;W.g.rotation.y=Math.sin(lt*.4)*.3;
    needle.rotation.z=lerp(0,1.15,sm(.4,1.8,lt))+Math.sin(lt*3)*.03;bl.set(AX?0:fade(lt,1.6));
    const off=sm(.5,c2,lt);hyp.material.emissiveIntensity=lerp(.8,0,off);hyp.material.color.set(off>.5?0x9ca3af:0xffd23f);ov.material.color.copy(pink).lerp(pale,off);
    sig.forEach((m,i)=>{const u=((lt*.3+i/14)%1);m.position.copy(path.getPoint(u));m.visible=AX&&i<Math.round(14*(1-off))+1;m.material.opacity=.95*(1-off*.8);});
    ne.set(fade(lt,.5));ne.face(cam);if(nh){nh.set(fade(lt,c2-.3));nh.face(cam);}}};};

// IVF / ICSI: egg in a dish, sperm injected, embryo divides, transferred to the uterus
SCENES.ivf=function(cues){const {s,cam}=stage();const c2=cues[1]||4;
  const dish=new THREE.Mesh(new THREE.CylinderGeometry(1.1,1.1,.18,64,1,true),glass(0xffffff,.45));dish.position.set(-.85,-.3,0);s.add(dish);
  const base=new THREE.Mesh(new THREE.CylinderGeometry(1.1,1.1,.03,64),glass(0xe0f7ff,.5));base.position.set(-.85,-.38,0);s.add(base);
  const eg=new THREE.Group();eg.position.set(-.85,.05,0);s.add(eg);const zona=new THREE.Mesh(new THREE.SphereGeometry(.42,40,30),glass(0xffffff,.35));eg.add(zona);
  const cells=[];for(let i=0;i<8;i++){const c=new THREE.Mesh(new THREE.SphereGeometry(.3,32,24),std(0xfff1d6,{roughness:.35,emissive:0xffd88a,emissiveIntensity:.12}));eg.add(c);cells.push(c);}
  const pip=new THREE.Mesh(new THREE.CylinderGeometry(.03,.06,1.6,16),glass(0xffffff,.7));pip.rotation.z=Math.PI/2;s.add(pip);
  const spm=new THREE.Mesh(new THREE.SphereGeometry(.05,12,8),std(0xffffff));s.add(spm);
  const U=smallUterus();U.scale.setScalar(1.25);U.position.set(1.25,.35,0);s.add(U);
  const dirs=[V(1,1,1),V(-1,-1,1),V(-1,1,-1),V(1,-1,-1),V(1,1,-1),V(-1,-1,-1),V(-1,1,1),V(1,-1,1)].map(v=>v.normalize());
  const n1=note(s,'Fertilised in the lab',V(-.85,.05,.4),V(-.9,1.5,.5),{size:.22,ring:.45}),n2=note(s,'Embryo into the uterus',V(1.25,.3,.3),V(1.2,-1.45,.5),{size:.22,ring:.2});
  return {s,cam,update(lt){cam.position.set(Math.sin(lt*.1)*.3,.1,6.4);cam.lookAt(0,.1,0);
    const inj=sm(.3,1.4,lt);pip.position.set(lerp(1.0,-.05,inj)-(inj>.99?sm(1.6,2.2,lt)*.9:0),.05,0);spm.position.copy(pip.position).add(V(-.8,0,0));spm.visible=inj<.99;
    const D=sm(1.8,c2+1,lt);const n=D<.33?1:D<.66?2:D<.95?4:8;const r=n===1?.34:n===2?.24:n===4?.19:.15;
    cells.forEach((c,i)=>{c.visible=i<n;c.scale.setScalar(r/.3);c.position.copy(n===1?V(0,0,0):n===2?V(i?.13:-.13,0,0):dirs[i].clone().multiplyScalar(n===4?.14:.16));});
    const T=sm(c2+1.6,c2+3,lt);eg.position.set(lerp(-.85,1.25,T),lerp(.05,.45,T)+Math.sin(T*Math.PI)*.6,lerp(0,.1,T));eg.scale.setScalar(lerp(1,.32,T));
    n1.set(fade(lt,.6)*(1-fade(lt,c2+1.4)));n1.face(cam);n2.set(fade(lt,c2+2.6));n2.face(cam);}};};

// OHSS: huge cystic ovaries, ascites rising; dry=1 thick blood; mode=treat IV drip + heparin
SCENES.ohss=function(cues,kv={}){const {s,cam}=stage();const c2=cues[1]||4;const DRY=!!kv.dry,TR=kv.mode==='treat';
  const box=new THREE.Mesh(new THREE.CapsuleGeometry(1.45,1.2,12,32),glass(COL.ghost,.18));box.scale.set(1.15,.85,.55);box.position.y=-.35;s.add(box);
  const U=smallUterus();U.scale.setScalar(.9);U.position.set(0,-.4,0);s.add(U);
  const ovs=[-1,1].map(sx=>{const g=new THREE.Group();g.position.set(sx*1.05,-.25,0);s.add(g);const r=rnd(sx>0?3:7);
    for(let i=0;i<11;i++){const c=new THREE.Mesh(new THREE.SphereGeometry(.17+r()*.12,24,16),glass(0xfff0d0,.8,{side:THREE.FrontSide,depthWrite:true}));c.position.set((r()-.5)*.6,(r()-.5)*.6,(r()-.5)*.4);g.add(c);}
    const core=new THREE.Mesh(new THREE.SphereGeometry(.3,24,16),std(0xf4b0a5));g.add(core);return g;});
  const asc=new THREE.Mesh(new THREE.BoxGeometry(3.2,1,1.2),glass(0x60c8ff,.4,{side:THREE.FrontSide}));s.add(asc);
  const ves=new THREE.Mesh(new THREE.CylinderGeometry(.22,.22,3.4,32,1,true),glass(0x9b1c31,.35));ves.rotation.z=Math.PI/2;ves.position.set(0,1.35,0);s.add(ves);
  const rbc=[];for(let i=0;i<24;i++){const m=new THREE.Mesh(new THREE.TorusGeometry(.06,.03,8,16),std(0xd7263d,{clearcoat:1}));s.add(m);rbc.push(m);}
  const leak=[];for(let i=0;i<14;i++){const m=new THREE.Mesh(new THREE.SphereGeometry(.04,10,8),glow(0x7dd3fc,.9));s.add(m);leak.push(m);}
  const bag=new THREE.Mesh(new THREE.CapsuleGeometry(.25,.5,8,16),glass(0xe0f2fe,.7));bag.position.set(1.65,1.55,.3);bag.visible=TR;s.add(bag);
  const line=tube([V(1.65,1.15,.3),V(1.55,.6,.35),V(1.2,.2,.4)],.02,std(0xe2e8f0));line.visible=TR;s.add(line);
  const drops=[];for(let i=0;i<5;i++){const m=new THREE.Mesh(new THREE.SphereGeometry(.035,10,8),glow(0x7dd3fc,.95));m.visible=TR;s.add(m);drops.push(m);}
  const nA=note(s,'Ascites',V(.4,-1.2,.5),V(.7,-1.9,.6),{size:.22,ring:.2}),nO=note(s,'Huge ovaries',V(-1.05,-.25,.4),V(-1.45,.75,.5),{size:.22,ring:.35});
  const nD=note(s,DRY?'Blood thickens':TR?'IV fluids + heparin':'Leaky vessels',V(0,1.35,.25),V(-.6,2.0,.5),{size:.22,ring:.22,line:DRY?0xffd0d0:0xffffff});
  return {s,cam,update(lt){cam.position.set(Math.sin(lt*.1)*.3,0,6.8);cam.lookAt(0,0,0);
    const G=sm(.2,1.6,lt);ovs.forEach((g,i)=>{g.scale.setScalar(lerp(.5,1.05,G)*(1+.03*Math.sin(lt*2+i)));});
    const A=sm(1,c2+1,lt);const h=.05+.9*A;asc.scale.y=h;asc.position.set(0,-1.35+h/2,0);
    const dens=DRY?sm(1,c2,lt):0;rbc.forEach((m,i)=>{const u=((lt*.12*(1-.6*dens)+i/24)%1);m.position.set(-1.7+u*3.4,1.35+Math.sin(i*2.1)*.1*(1-dens*.6),Math.cos(i*1.7)*.1*(1-dens*.6));m.rotation.set(i,lt*.5+i,0);});
    leak.forEach((m,i)=>{const u=((lt*.35+i/14)%1);m.position.set(-1.2+(i/14)*2.4,1.2-u*2.2,.2);m.material.opacity=.9*(1-u)*(TR?.4:1);});
    drops.forEach((m,i)=>{const u=((lt*.6+i/5)%1);m.position.set(1.65,1.2-u*.25,.3);});
    nA.set(fade(lt,1.2));nA.face(cam);nO.set(fade(lt,.6));nO.face(cam);nD.set(fade(lt,c2-.4));nD.face(cam);}};};

// the pill: withdrawal bleeds only
SCENES.pill=function(cues){const {s,cam}=stage();const c2=cues[1]||4;const P=pill();P.scale.setScalar(2.1);s.add(P);
  const n=note(s,'Withdrawal bleeds only',V(.3,-.4,.3),V(.6,-1.6,.5),{size:.24,ring:.2,line:0xffd0d0});
  return {s,cam,update(lt){cam.position.set(Math.sin(lt*.1)*.3,0,6.4);cam.lookAt(0,0,0);P.rotation.set(.3,Math.sin(lt*.4)*.5,-.1);n.set(fade(lt,c2-.5));n.face(cam);}};};


// ================= GTN SCENES (organ meshes built with Sculta: ../models/*.sculta -> *.glb) =================
const GLB={};
async function loadGLB(name){const buf=await (await fetch(new URL('./'+name+'.glb',import.meta.url))).arrayBuffer();
  const dv=new DataView(buf),jl=dv.getUint32(12,true),j=JSON.parse(new TextDecoder().decode(new Uint8Array(buf,20,jl))),bo=28+jl;
  const acc=i=>{const a=j.accessors[i],bv=j.bufferViews[a.bufferView],C={5126:Float32Array,5123:Uint16Array,5125:Uint32Array,5121:Uint8Array}[a.componentType],n={SCALAR:1,VEC2:2,VEC3:3,VEC4:4}[a.type],o=bo+(bv.byteOffset||0)+(a.byteOffset||0);return new C(buf.slice(o,o+a.count*n*C.BYTES_PER_ELEMENT));};
  const P={};for(const nd of j.nodes){if(nd.mesh===undefined)continue;const pr=j.meshes[nd.mesh].primitives[0],g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.BufferAttribute(acc(pr.attributes.POSITION),3));
    if(pr.attributes.NORMAL!==undefined)g.setAttribute('normal',new THREE.BufferAttribute(acc(pr.attributes.NORMAL),3));
    if(pr.indices!==undefined)g.setIndex(new THREE.BufferAttribute(acc(pr.indices),1));if(pr.attributes.NORMAL===undefined)g.computeVertexNormals();
    if(nd.translation)g.translate(...nd.translation);
    const c=((j.materials[pr.material]||{}).pbrMetallicRoughness||{}).baseColorFactor||[1,1,1,1];P[nd.name]={g,col:new THREE.Color().setRGB(c[0],c[1],c[2])};}
  GLB[name]=P;}
await Promise.all(['organs','cysts','lungs','fetus'].map(loadGLB));
// Sculta model -> group; k = world units per cm (GLB is in metres)
function sculpt(name,k,mats={},only=null){const g=new THREE.Group(),M={};for(const [n,p] of Object.entries(GLB[name])){if(only&&!only.includes(n))continue;
  const m=new THREE.Mesh(p.g,mats[n]||std(p.col.getHex(),{roughness:.42}));m.scale.setScalar(k*100);g.add(m);M[n]=m;}g.userData.parts=M;return g;}
const UK=.2, HCG=0x8b5cf6;
const cavR=z=>{const P=[[-.5,.25],[1.5,.3],[3.2,.35],[4.4,.8],[5.6,1.5],[6.8,2.0],[7.7,1.9],[8.2,1.2],[8.3,0]];if(z<=P[0][0])return P[0][1];
  for(let i=1;i<P.length;i++)if(z<=P[i][0])return lerp(P[i-1][1],P[i][1],(z-P[i-1][0])/(P[i][0]-P[i-1][0]));return 0;};
// cut-away uterus: inner group in cm-scaled local space, fundus up, cut face toward camera
function uterusSC(){const g=new THREE.Group(),inner=sculpt('organs',UK,{lining:std(0x9c1f38,{roughness:.55,clearcoat:.9})});inner.position.y=-4.65*UK;g.add(inner);
  return {g,inner,P:inner.userData.parts};}
function vesicles(n,seed,zmin,zmax,xside=0){const r=rnd(seed),out=[];let k=0;while(out.length<n&&k++<8000){const z=lerp(zmin,zmax,r()),R=cavR(z)*1.08,x=(r()*2-1)*R;if(xside&&x*xside<-.2)continue;
  const rad=lerp(.24,.46,r());out.push({p:V(x*UK,z*UK,(.05+r()*.35)*UK),r:rad*UK,ph:r()*6.28,z});}return out.sort((a,b)=>a.z-b.z);}
function grapeMesh(n){return new THREE.InstancedMesh(new THREE.SphereGeometry(1,18,12),std(0xf7f2de,{roughness:.1,clearcoat:1,transparent:true,opacity:.9,emissive:0x7a6a30,emissiveIntensity:.1}),n);}
function hcgColumn(s,x,y0=-1.4,H=2.6){const c=new THREE.Mesh(new THREE.CylinderGeometry(.16,.16,1,28),std(HCG,{clearcoat:1,emissive:0x5b21b6,emissiveIntensity:.25}));s.add(c);
  const t=wtitle(s,'hCG',V(x,y0-.28,.3),{size:.2});return {c,t,set(h){h=Math.max(h,.02);c.scale.y=h;c.position.set(x,y0+h/2,0);}};}
function usScreen(){const c=document.createElement('canvas');c.width=512;c.height=400;const g=c.getContext('2d');g.fillStyle='#05080c';g.beginPath();g.roundRect(0,0,512,400,26);g.fill();
  g.save();g.beginPath();g.moveTo(256,20);g.arc(256,20,370,Math.PI*.28,Math.PI*.72);g.closePath();g.clip();const r=rnd(9);
  for(let i=0;i<9000;i++){const v=40+r()*150|0;g.fillStyle=`rgba(${v},${v},${v},${.5+r()*.5})`;g.fillRect(r()*512,r()*400,2+r()*3,1+r()*2);}
  for(let i=0;i<70;i++){const x=150+r()*212,y=120+r()*220,rr=5+r()*12;g.fillStyle='rgba(0,0,0,.9)';g.beginPath();g.ellipse(x,y,rr,rr*.8,0,0,7);g.fill();}g.restore();
  g.fillStyle='#e2e8f0';g.font='bold 30px Inter, sans-serif';g.fillText('US',24,48);
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;const m=new THREE.Mesh(new THREE.PlaneGeometry(1.5,1.17),new THREE.MeshBasicMaterial({map:t,transparent:true}));return m;}

// molar uterus: type=partial adds a fetus; big, hcg, scan, evac, cysts, lab
SCENES.mole=function(cues,kv={}){const {s,cam}=stage();const c2=cues[1]||4;const PART=kv.type==='partial',EV=!!kv.evac,BIG=!!kv.big,HC=!!kv.hcg,SC=!!kv.scan;
  const U=uterusSC();s.add(U.g);const sideX=SC||HC?-.45:0;U.g.position.x=sideX;
  const ves=PART?vesicles(34,5,5.2,8.1,1):vesicles(130,3,3.0,8.1);const gm=grapeMesh(ves.length);U.inner.add(gm);const M4=new THREE.Matrix4(),Q=new THREE.Quaternion(),pp=new THREE.Vector3(),sc=new THREE.Vector3();
  let fet=null;if(PART){fet=sculpt('fetus',UK*.62);fet.position.set(-.55*UK,5.0*UK,.2*UK);fet.rotation.y=.2;U.inner.add(fet);}
  const ghost=BIG?lathe([[0,-.93],[.2,-.93],[.27,-.5],[.36,-.25],[.55,.15],[.64,.5],[.56,.78],[.3,.92],[0,.95]].map(([x,y])=>[x*.7,y*.7]),48,glass(0xffffff,.35)):null;
  
  const col=HC?hcgColumn(s,1.3):null;const scr=SC?usScreen():null;if(scr){scr.position.set(1.12,.55,.4);s.add(scr);}
  const lab=kv.lab?wtitle(s,kv.lab,V(0,-1.72,.5),{size:.24,accent:kv.bad?'rgba(239,68,68,.92)':'rgba(15,23,42,.55)'}):null;
  const nt=note(s,PART?'Fetal parts':'No fetus',PART?V(sideX-.11,.42,.25):V(sideX,.3,.25),PART?V(sideX-1.0,1.55,.5):V(sideX-.9,1.6,.5),{size:.22,ring:.22});
  const nv=note(s,'Grape-like vesicles',V(sideX+.25,.55,.25),V(sideX+.6,1.75,.5),{size:.2,ring:.18});
  const nb=BIG?note(s,'Large for dates',V(sideX+.62,0,.2),V(sideX+.2,-1.35,.5),{size:.22,ring:.12}):null;
  const ns=SC?wtitle(s,'Snowstorm',V(1.12,1.32,.4),{size:.22}):null;const nh=HC?note(s,'Very high',V(1.3,1.25,.2),V(1.25,1.75,.4),{size:.2,ring:.12}):null;
  let cy=[];if(kv.cysts){U.P.ovaryL.visible=U.P.ovaryR.visible=false;cy=[-1,1].map(sx=>{const c=sculpt('cysts',UK*.55);c.position.set(sx*6.2*UK,5.3*UK,-1*UK);U.inner.add(c);return c;});}
  const cann=EV?tube([V(0,-2.3,.1),V(0,-1.5,.1),V(0,-.85,.05),V(0,-.2,0)],.045,std(0xe2e8f0,{roughness:.2,clearcoat:1})):null;if(cann){cann.position.x=sideX;s.add(cann);}
  const flow=[];if(EV)for(let i=0;i<14;i++){const m=new THREE.Mesh(new THREE.SphereGeometry(.035,10,8),std(0xf7f2de,{roughness:.2}));s.add(m);flow.push(m);}
  const nE=EV?note(s,'Suction cannula',V(sideX,-1.3,.1),V(sideX+.95,-1.4,.5),{size:.2,ring:.1}):null;
  return {s,cam,update(lt){cam.position.set(Math.sin(lt*.1)*.3,.05,6.6);cam.lookAt(0,0,0);U.g.rotation.y=Math.sin(lt*.18)*.22;
    const grow=BIG?lerp(.78,1,sm(.3,1.8,lt)):1;U.g.scale.setScalar(grow);
    const E=EV?sm(.6,c2+1.5,lt):0,nGone=Math.floor(E*ves.length);
    ves.forEach((v,i)=>{const w=1+.05*Math.sin(lt*2+v.ph),gone=i<nGone;sc.setScalar(gone?.0001:v.r*w*sm(0,.6,lt*1.5-i/ves.length));
      M4.compose(pp.copy(v.p),Q,sc);gm.setMatrixAt(i,M4);});gm.instanceMatrix.needsUpdate=true;
    if(fet)fet.rotation.z=Math.sin(lt*.8)*.05;
    flow.forEach((m,i)=>{const u=((lt*.5+i/14)%1);m.visible=E>0&&E<1;m.position.set(sideX,lerp(-.25,-2.2,u),.05);});
    if(col){col.set(.15+2.6*sm(.3,c2,lt));nh.set(fade(lt,c2-.3));nh.face(cam);}
    if(scr)scr.material.opacity=fade(lt,.4);if(ns)ns.set(fade(lt,.6));
    cy.forEach((c,i)=>c.scale.setScalar(1+.03*Math.sin(lt*2+i)));
    nt.set(fade(lt,c2-.2)*(EV?1-E:1));nt.face(cam);nv.set(fade(lt,.8)*(EV?1-E:1)*(PART?0:1));nv.face(cam);if(nb){nb.set(fade(lt,1.2));nb.face(cam);}
    if(nE){nE.set(fade(lt,.6));nE.face(cam);}if(lab)lab.set(fade(lt,.5));}};};

// weekly hCG bars: mode=fall|plateau|rise
SCENES.hcg=function(cues,kv={}){const {s,cam}=stage();const c2=cues[1]||4;const MD=kv.mode||'fall';
  const vals={fall:[1,.55,.3,.16,.08,.04,.02,.01],plateau:[1,.6,.36,.24,.23,.24,.23,.24],rise:[1,.6,.36,.26,.34,.46,.62,.82]}[MD];
  const n=vals.length,base=-1.15,H=2.3,bars=[];
  const flr=new THREE.Mesh(new THREE.BoxGeometry(3.9,.06,.9),std(0xffffff,{roughness:.3}));flr.position.y=base-.03;s.add(flr);
  const thr=new THREE.Mesh(new THREE.BoxGeometry(3.9,.03,.92),glow(0x34d399,.9));thr.position.y=base+.08;s.add(thr);const tl=wtitle(s,'Normal',V(-1.55,base+.32,.5),{size:.18,color:'#d1fae5'});
  vals.forEach((v,i)=>{const x=(i-(n-1)/2)*.44;const c=MD==='plateau'&&i>=4?0xf59e0b:MD==='rise'&&i>=4?0xef4444:v<.05?0x10b981:HCG;
    const b=new THREE.Mesh(new THREE.BoxGeometry(.3,1,.3),std(c,{clearcoat:1,roughness:.25}));s.add(b);bars.push({b,x,v});});
  const ttl=wtitle(s,'Weekly hCG',V(0,1.62,.3),{size:.26});
  const nk=MD==='fall'?null:note(s,MD==='plateau'?'Plateau':'Rising',V(.88+.0,base+H*vals[6]+.2,.2),V(1.1,1.05,.5),{size:.24,ring:.2,line:MD==='rise'?0xffd0d0:0xffffff});
  const lab=kv.lab?wtitle(s,kv.lab,V(0,-1.75,.5),{size:.23,accent:kv.bad?'rgba(239,68,68,.92)':'rgba(15,23,42,.55)'}):null;
  const step=Math.max(c2,3)/n;
  return {s,cam,update(lt){cam.position.set(Math.sin(lt*.1)*.5,.4,6.6);cam.lookAt(0,0,0);
    bars.forEach(({b,x,v},i)=>{const g=sm(.3+i*step,.3+i*step+.5,lt),h=Math.max(H*v*g,.005);b.scale.y=h;b.position.set(x,base+h/2,0);b.visible=g>.01;});
    tl.set(fade(lt,.3));ttl.set(fade(lt,.2));if(nk){nk.set(fade(lt,.3+n*step));nk.face(cam);}if(lab)lab.set(fade(lt,.5));}};};

// chromosomes: type=complete|partial|normal|turner
function chromo(col){const g=new THREE.Group(),m=std(col,{clearcoat:1,roughness:.25});for(const r of [.35,-.35]){const c=new THREE.Mesh(new THREE.CapsuleGeometry(.035,.2,6,12),m);c.rotation.z=r;g.add(c);}return g;}
function chromoSet(col){const g=new THREE.Group();for(let i=0;i<5;i++){const c=chromo(col);c.position.set((i%3-1)*.15,Math.floor(i/3)*.17-.08,0);c.rotation.z=i*.7;c.scale.setScalar(.9+.1*(i%2));g.add(c);}return g;}
SCENES.karyo=function(cues,kv={}){const {s,cam}=stage();const c2=cues[1]||4;const T=kv.type||'complete';
  const ns=T==='partial'?2:T==='turner'?0:1,mat=T!=='complete';
  const egg=new THREE.Mesh(new THREE.SphereGeometry(.95,48,36),std(0xfff1d6,{roughness:.35,emissive:0xffd88a,emissiveIntensity:.12}));egg.position.set(.5,.15,0);s.add(egg);
  const zona=new THREE.Mesh(new THREE.SphereGeometry(1.1,48,36),glass(0xffffff,.22));zona.position.copy(egg.position);s.add(zona);
  const mSet=chromoSet(0xec4899);mSet.position.set(.2,.3,1.0);s.add(mSet);
  const pSets=[];const nP=T==='complete'?2:T==='partial'?2:T==='normal'?1:0;for(let i=0;i<nP;i++){const p=chromoSet(0x3b82f6);s.add(p);pSets.push(p);}
  const sperm=[];for(let i=0;i<ns;i++){const g=new THREE.Group();const h=new THREE.Mesh(new THREE.SphereGeometry(.08,16,12),std(0xffffff,{clearcoat:1}));h.scale.set(1.5,1,1);g.add(h);
    const tl=tube([V(-.08,0,0),V(-.3,.04,0),V(-.5,-.04,0),V(-.7,.03,0)],.018,std(0xe0f2fe));g.add(tl);s.add(g);sperm.push(g);}
  const lM=wtitle(s,'Mother',V(-.95,1.45,.4),{size:.2,accent:'rgba(236,72,153,.92)'}),lF=wtitle(s,'Father',V(-.95,1.05,.4),{size:.2,accent:'rgba(59,130,246,.92)'});
  const ne=T==='complete'?note(s,'Empty egg',V(.5,.6,.9),V(1.2,1.6,.5),{size:.22,ring:.2}):null;
  const res=kv.lab||{complete:'46,XX · all paternal',partial:'69,XXY · triploid',normal:'46,XX · one set each',turner:'45,X · Turner'}[T];
  const lr=wtitle(s,res,V(0,-1.7,.5),{size:.26,accent:kv.bad?'rgba(239,68,68,.92)':'rgba(15,23,42,.6)'});
  return {s,cam,update(lt){cam.position.set(Math.sin(lt*.1)*.3,0,6.6);cam.lookAt(0,0,0);zona.rotation.y=lt*.2;
    const lose=T==='complete'?sm(.4,1.4,lt):0;mSet.visible=mat&&T!=='complete'||lose<1;mSet.scale.setScalar(Math.max(1-lose,.01)*1.3);mSet.rotation.z=lt*.2;
    const A=sm(.6,Math.max(c2,2),lt);sperm.forEach((g,i)=>{const y0=i?-.5:.6;g.position.set(lerp(-2.4,-.1,A),lerp(y0,i?-.15:.2,A),.95);g.rotation.z=Math.sin(lt*6+i)*.15;g.visible=A<.98;
      g.children[1].rotation.x=Math.sin(lt*14+i)*.3;});
    const D=sm(Math.max(c2,2),Math.max(c2,2)+1.2,lt);
    pSets.forEach((p,i)=>{const on=T==='complete'?(i===0?A>.97:D>0):A>.97;p.visible=on;const off=T==='complete'&&i===1?D:0;
      const tgt=T==='partial'?V(.75+i*.15,(i?-.35:.1),1.0):T==='complete'?V(.55+.4*off,.25-.35*off,1.0):V(.75,-.1,1.0);p.position.copy(tgt);p.scale.setScalar(1.3);p.rotation.z=-lt*.2+i;});
    lM.set(fade(lt,.2)*(T==='complete'?1-lose*.6:1));lF.set(fade(lt,.4));if(ne){ne.set(fade(lt,1.2));ne.face(cam);}lr.set(fade(lt,c2+.4));}};};

// theca lutein cysts; mode=shrink as hCG falls
SCENES.cyst=function(cues,kv={}){const {s,cam}=stage();const c2=cues[1]||4;const SH=kv.mode==='shrink';
  const U=uterusSC();U.g.scale.setScalar(.8);U.g.position.y=-.1;s.add(U.g);U.P.ovaryL.visible=U.P.ovaryR.visible=false;
  const cy=[-1,1].map(sx=>{const c=sculpt('cysts',UK*.62);c.position.set(sx*6.4*UK,5.0*UK,-.5*UK);U.inner.add(c);return c;});
  const pts=[];for(let i=0;i<24;i++){const m=new THREE.Mesh(new THREE.SphereGeometry(.035,10,8),glow(0xc4b5fd,.95));s.add(m);pts.push(m);}
  const col=hcgColumn(s,1.55,-1.45,1.4);
  const nc=note(s,'Theca lutein cysts',V(-1.05,.2,.3),V(-.9,1.6,.5),{size:.22,ring:.35});
  const lab=kv.lab?wtitle(s,kv.lab,V(0,-1.78,.5),{size:.23,accent:kv.bad?'rgba(239,68,68,.92)':'rgba(15,23,42,.55)'}):null;
  return {s,cam,update(lt){cam.position.set(Math.sin(lt*.1)*.3,0,6.6);cam.lookAt(0,0,0);U.g.rotation.y=Math.sin(lt*.18)*.2;
    const S=SH?sm(1,c2+2,lt):0;cy.forEach((c,i)=>c.scale.setScalar(lerp(1,.4,S)*(1+.03*Math.sin(lt*2+i))));
    col.set(lerp(1.1,.06,S));
    pts.forEach((m,i)=>{const u=((lt*.4+i/24)%1),sx=i%2?1:-1;m.position.set(sx*lerp(.15,1.05,u),lerp(.1,.2,u)+Math.sin(u*3.14)*.35,.3);m.material.opacity=.95*(1-S);});
    nc.set(fade(lt,.5));nc.face(cam);if(lab)lab.set(fade(lt,.5));}};};

// lungs: mets, hemo, tb, pe
SCENES.lungs=function(cues,kv={}){const {s,cam}=stage();const c2=cues[1]||4;const MT=!!kv.mets,HE=!!kv.hemo,TB=!!kv.tb,PE=!!kv.pe;
  const L=sculpt('lungs',.14,{lungL:std(0xf29aa6,{roughness:.55,clearcoat:.4}),lungR:std(0xf29aa6,{roughness:.55,clearcoat:.4})});L.position.y=-1.15;s.add(L);
  const mets=[];if(MT){const r=rnd(4);for(let i=0;i<14;i++){const sx=i%2?1:-1,z=1.5+r()*9.5,x=sx*(1.6+r()*2.6);const m=new THREE.Mesh(new THREE.SphereGeometry(.07+r()*.08,20,14),std(0x7c1d3f,{roughness:.3,clearcoat:1,emissive:0x4a0d24,emissiveIntensity:.3}));
    m.position.set(x*.14,z*.14-1.15,.24+r()*.12);s.add(m);mets.push(m);}}
  const drops=[];if(HE)for(let i=0;i<8;i++){const m=new THREE.Mesh(new THREE.SphereGeometry(.04,10,8),std(0xd7263d,{clearcoat:1}));s.add(m);drops.push(m);}
  const tbs=[];if(TB)for(const sx of [-1,1]){const m=new THREE.Mesh(bumpy(new THREE.SphereGeometry(.17,20,14),.3,6,sx+3),std(0x9ca3af,{roughness:.8}));m.position.set(sx*.42,.4,.2);s.add(m);tbs.push(m);}
  let clot=null;if(PE){const art=tube([V(0,-.1,.4),V(-.35,-.05,.42),V(-.7,-.15,.38)],.06,glass(0x3b82f6,.6));s.add(art);clot=new THREE.Mesh(new THREE.CapsuleGeometry(.06,.18,6,12),std(0x7f1d1d,{roughness:.6}));clot.rotation.z=Math.PI/2;clot.position.set(-.45,-.07,.41);s.add(clot);}
  const nt=MT?note(s,'Cannonball metastases',mets[1].position.clone(),V(.9,1.75,.5),{size:.21,ring:.12}):TB?note(s,'Apical TB',V(-.42,.4,.2),V(-.9,1.55,.5),{size:.21,ring:.18}):PE?note(s,'Clot in artery',V(-.45,-.07,.41),V(-1.0,-1.45,.5),{size:.21,ring:.15}):null;
  const nh=HE?note(s,'Haemoptysis',V(0,1.05,.1),V(-.9,1.6,.5),{size:.21,ring:.1}):null;
  const lab=kv.lab?wtitle(s,kv.lab,V(0,-1.75,.5),{size:.23,accent:kv.bad?'rgba(239,68,68,.92)':'rgba(15,23,42,.55)'}):null;
  return {s,cam,update(lt){cam.position.set(Math.sin(lt*.1)*.4,0,6.6);cam.lookAt(0,0,0);const br=1+.025*Math.sin(lt*1.6);L.scale.set(br,1,br);
    mets.forEach((m,i)=>{const g=sm(.4+i*.18,.9+i*.18,lt);m.scale.setScalar(Math.max(g,.01));m.visible=g>.01;});
    drops.forEach((m,i)=>{const u=((lt*.45+i/8)%1);m.position.set(Math.sin(i)*.03,lerp(.3,1.3,u),.1);m.material.opacity=1;m.visible=lt>.5;});
    if(clot)clot.scale.setScalar(1+.06*Math.sin(lt*3));
    if(nt){nt.set(fade(lt,c2-.4));nt.face(cam);}if(nh){nh.set(fade(lt,.8));nh.face(cam);}if(lab)lab.set(fade(lt,.5));}};};

// drugs on trophoblast: mode=mtx|ema|radio
SCENES.drug=function(cues,kv={}){const {s,cam}=stage();const c2=cues[1]||4;const MD=kv.mode||'mtx';
  const cells=[];const r=rnd(6);for(let i=0;i<30;i++){const m=new THREE.Mesh(bumpy(new THREE.SphereGeometry(.17+r()*.08,20,14),.12,5,i),std(0xb45bcf,{roughness:.35,clearcoat:.8,emissive:0x5b1670,emissiveIntensity:.2}));
    const a=r()*6.28,b=Math.acos(2*r()-1),R=.25+r()*.55;m.position.set(Math.sin(b)*Math.cos(a)*R,Math.cos(b)*R*.8,Math.sin(b)*Math.sin(a)*R*.7);s.add(m);cells.push(m);}
  const vial=vialGTN(MD==='mtx'?0xfacc15:0x60a5fa);vial.position.set(-1.45,1.0,0);s.add(vial);
  const extra=[];if(MD==='ema')[0xf97316,0x22c55e,0xec4899,0x38bdf8].forEach((c,i)=>{const v=vialGTN(c);v.scale.setScalar(.7);v.position.set(-1.6+i*.35,-1.2,.2);s.add(v);extra.push(v);});
  const beams=[];if(MD==='radio')for(let i=0;i<3;i++){const b=new THREE.Mesh(new THREE.ConeGeometry(.35,2.4,24,1,true),glow(0xfde047,.25));b.position.set(-1.1+i*1.1,1.3,0);b.rotation.z=Math.PI;s.add(b);beams.push(b);}
  const pts=[];if(MD!=='radio')for(let i=0;i<26;i++){const m=new THREE.Mesh(new THREE.SphereGeometry(.035,10,8),glow(MD==='mtx'?0xfde047:0x93c5fd,.95));s.add(m);pts.push(m);}
  const col=hcgColumn(s,1.5,-1.3,2);
  const nm=note(s,{mtx:'Methotrexate',ema:'Multi-drug: toxic',radio:'Radiotherapy'}[MD],MD==='radio'?V(0,1.0,0):V(-1.45,1.0,0),V(-.9,1.75,.5),{size:.22,ring:.15});
  const nc=note(s,'Trophoblast cells',V(.2,-.2,.4),V(.4,-1.35,.5),{size:.2,ring:.25});
  const lab=kv.lab?wtitle(s,kv.lab,V(0,-1.75,.5),{size:.23,accent:kv.bad?'rgba(239,68,68,.92)':'rgba(15,23,42,.55)'}):null;
  return {s,cam,update(lt){cam.position.set(Math.sin(lt*.1)*.3,0,6.6);cam.lookAt(0,0,0);
    const K=MD==='mtx'?sm(1,c2+2,lt):0;cells.forEach((m,i)=>{const d=sm(i/30,i/30+.3,K);m.scale.setScalar(Math.max((1-d)*(1+.04*Math.sin(lt*2+i)),.01));m.visible=d<.99;});
    pts.forEach((m,i)=>{const u=((lt*.35+i/26)%1);const tgt=cells[i%30].position;m.position.set(lerp(-1.45,tgt.x,u),lerp(.75,tgt.y,u),lerp(0,tgt.z,u));});
    beams.forEach((b,i)=>b.material.opacity=.18+.1*Math.sin(lt*3+i));vial.rotation.z=Math.sin(lt*.8)*.1;
    col.set(lerp(1.9,.08,K));nm.set(fade(lt,.4));nm.face(cam);nc.set(fade(lt,.8)*(1-K));nc.face(cam);if(lab)lab.set(fade(lt,.5));}};};
function vialGTN(c){const g=new THREE.Group();g.add(new THREE.Mesh(new THREE.CylinderGeometry(.16,.16,.6,28),glass(0xffffff,.45)));
  const l=new THREE.Mesh(new THREE.CylinderGeometry(.14,.14,.4,28),std(c,{roughness:.2,clearcoat:1,emissive:c,emissiveIntensity:.2}));l.position.y=-.08;g.add(l);
  const cap=new THREE.Mesh(new THREE.CylinderGeometry(.17,.17,.1,28),std(0x94a3b8,{metalness:.6,roughness:.3}));cap.position.y=.35;g.add(cap);return g;}

// contraception: mode=pill|iud|preg
SCENES.contra=function(cues,kv={}){const {s,cam}=stage();const c2=cues[1]||4;const MD=kv.mode||'pill';let U=null,P=null,iud=null,fet=null,col=null;
  if(MD==='pill'){P=pill();P.scale.setScalar(1.7);P.position.set(-.35,.15,0);s.add(P);col=hcgColumn(s,1.45,-1.3,2);}
  else{U=uterusSC();U.g.position.x=-.3;s.add(U.g);U.P.lining.material=std(0xb8243f,{roughness:.5});
    if(MD==='iud'){iud=new THREE.Group();const m=std(0xf8fafc,{roughness:.3,clearcoat:1});const st=new THREE.Mesh(new THREE.CapsuleGeometry(.035,.7,6,12),m);iud.add(st);
      const arm=new THREE.Mesh(new THREE.CapsuleGeometry(.03,.6,6,12),m);arm.rotation.z=Math.PI/2;arm.position.y=.36;iud.add(arm);
      const coil=new THREE.Mesh(new THREE.TorusKnotGeometry(.05,.015,64,8,12,1),std(0xd97706,{metalness:.8,roughness:.25}));coil.scale.set(.8,3.5,.8);coil.position.y=-.05;iud.add(coil);
      iud.position.set(0,.18,.12);U.g.add(iud);}
    else{fet=sculpt('fetus',UK*.5);fet.position.set(-.3*UK,5.6*UK,.25*UK);U.inner.add(fet);}
    col=hcgColumn(s,1.45,-1.3,2);}
  const warn=MD==='iud'?new THREE.Mesh(new THREE.TorusGeometry(.2,.03,10,32),glow(0xef4444,.9)):null;if(warn){warn.position.set(-.3+.28,.58,.2);s.add(warn);}
  const nt=note(s,{pill:'Pill: safe',iud:'Perforation risk',preg:'Pregnancy also makes hCG'}[MD],MD==='pill'?V(-.35,.15,.2):MD==='iud'?V(-.02,.58,.2):V(-.36,.4,.2),V(-.75,1.65,.5),{size:.22,ring:.2,line:MD==='pill'?0xffffff:0xffd0d0});
  const lab=kv.lab?wtitle(s,kv.lab,V(0,-1.75,.5),{size:.23,accent:kv.bad?'rgba(239,68,68,.92)':'rgba(15,23,42,.55)'}):null;
  return {s,cam,update(lt){cam.position.set(Math.sin(lt*.1)*.3,0,6.6);cam.lookAt(0,0,0);
    if(P)P.rotation.set(.3,Math.sin(lt*.4)*.5,-.1);if(U)U.g.rotation.y=Math.sin(lt*.18)*.2;
    if(col)col.set(MD==='preg'?lerp(.4,1.9,sm(.5,c2+1,lt)):lerp(1.4,.3,sm(.5,c2+2,lt)));
    if(warn){warn.scale.setScalar(1+.15*Math.sin(lt*5));warn.material.opacity=.5+.4*Math.sin(lt*5);}
    if(fet)fet.rotation.z=Math.sin(lt*.8)*.06;nt.set(fade(lt,.8));nt.face(cam);if(lab)lab.set(fade(lt,.5));}};};

// extra step icons for GTN
{const _mo=miniObj;miniObj=function(name){const g=new THREE.Group();
  if(name==='hcg'){const v=vialGTN(HCG);v.scale.setScalar(1.1);g.add(v);return g;}
  if(name==='syringe'){const m=glass(0xffffff,.5);const b=new THREE.Mesh(new THREE.CylinderGeometry(.09,.09,.6,20),m);g.add(b);const l=new THREE.Mesh(new THREE.CylinderGeometry(.075,.075,.35,20),std(0xfacc15));l.position.y=-.1;g.add(l);
    const n=new THREE.Mesh(new THREE.CylinderGeometry(.01,.01,.3,8),std(0xcbd5e1,{metalness:.8}));n.position.y=-.45;g.add(n);const p=new THREE.Mesh(new THREE.CylinderGeometry(.11,.11,.03,20),std(0x94a3b8));p.position.y=.36;g.add(p);g.rotation.z=.5;return g;}
  if(name==='histo'){const m=std(0x334155,{metalness:.4,roughness:.3});const base=new THREE.Mesh(new THREE.BoxGeometry(.5,.06,.3),m);base.position.y=-.32;g.add(base);
    const arm=new THREE.Mesh(new THREE.BoxGeometry(.08,.55,.1),m);arm.position.set(-.15,-.05,0);g.add(arm);const tb=new THREE.Mesh(new THREE.CylinderGeometry(.06,.06,.42,16),std(0xe2e8f0,{metalness:.5}));tb.position.set(.02,.15,0);tb.rotation.z=-.5;g.add(tb);
    const st=new THREE.Mesh(new THREE.BoxGeometry(.3,.03,.22),std(0xf8fafc));st.position.set(.05,-.12,0);g.add(st);return g;}
  if(name==='lungs'){const l=sculpt('lungs',.045);l.position.y=-.38;g.add(l);return g;}
  return _mo(name);};}

export function makeScene(spec,cues){const [name,...args]=spec.split('|');const f=SCENES[name];if(!f)throw new Error('no scene '+name);
  const kv={};args.forEach(x=>{const i=x.indexOf('=');if(i>0)kv[x.slice(0,i)]=x.slice(i+1);else kv[x]=x;});
  const r=f(cues,kv,args);
  if(kv.bad){const b=textSprite('✕',{color:'#ffffff',size:.34,accent:'rgba(239,68,68,.96)'});const D=5,hh=D*Math.tan(20*Math.PI/180),hw=hh*ASPECT;b.position.set(-hw*.8,hh*.72,-D);r.cam.add(b);}
  return r;}
