// usage: node render2.js <out.mp4> <fps> <scale> [t0 t1]   |   node render2.js --stills t1,t2,... (-> work/s_<t>.jpg)
const { chromium } = require('playwright'); const { spawn } = require('child_process'); const http=require('http'),fs=require('fs'),path=require('path');
const a=process.argv.slice(2), stills=a[0]==='--stills';
const types={'.html':'text/html','.json':'application/json','.jpg':'image/jpeg','.png':'image/png','.js':'text/javascript'};
const srv=http.createServer((q,r)=>{const f=path.join(__dirname,decodeURIComponent(q.url.split('?')[0]));fs.readFile(f,(e,d)=>{if(e){r.writeHead(404);r.end();return;}r.writeHead(200,{'Content-Type':types[path.extname(f)]||'application/octet-stream'});r.end(d);});}).listen(0);
(async()=>{
  const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']}); const p=await b.newPage({viewport:{width:720,height:1280},deviceScaleFactor:stills?1:+a[2]});
  p.on('pageerror',e=>console.log('PAGEERR',e.message));p.on('console',m=>{if(m.type()==='error')console.log('CONSOLE',m.text());});await p.goto(`http://localhost:${srv.address().port}/film.html?q=${process.env.Q}`); await p.evaluate(()=>window.ready); await p.evaluate(()=>document.fonts.ready);
  const total=await p.evaluate(()=>window.TOTAL); fs.mkdirSync(path.join(__dirname,'work'),{recursive:true});
  if(stills){ for(const t of a[1].split(',').map(Number)){ await p.evaluate(t=>window.render(t),t); await p.screenshot({path:path.join(__dirname,`work/s${process.env.Q}_${t}.jpg`),type:'jpeg',quality:85}); } await b.close(); srv.close(); return; }
  const fps=+a[1], t0=a[3]?+a[3]:0, t1=a[4]?Math.min(+a[4],total):total, f0=Math.round(t0*fps), f1=Math.round(t1*fps);
  const ff=spawn('ffmpeg',['-y','-loglevel','error','-f','image2pipe','-framerate',String(fps),'-c:v','mjpeg','-i','-','-c:v','libx264','-preset','medium','-crf','18','-pix_fmt','yuv420p','-color_primaries','bt709','-color_trc','bt709','-colorspace','bt709',a[0]],{stdio:['pipe','inherit','inherit']});
  const st=Date.now();
  for(let i=f0;i<f1;i++){ await p.evaluate(t=>window.render(t),i/fps); const buf=await p.screenshot({type:'jpeg',quality:92}); if(!ff.stdin.write(buf)) await new Promise(r=>ff.stdin.once('drain',r)); if((i-f0)%600===0) console.log(a[0],i-f0,'/',f1-f0,((Date.now()-st)/1000|0)+'s'); }
  ff.stdin.end(); await new Promise(r=>ff.on('close',r)); await b.close(); srv.close(); console.log('done',a[0],f1-f0,'frames');
})();
