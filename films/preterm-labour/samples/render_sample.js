// usage: node render_sample.js <mode> <out.mp4> <fps> <scale> [stillsCSV]
const { chromium } = require('playwright'); const { spawn } = require('child_process'); const http=require('http'),fs=require('fs'),path=require('path');
const [mode,out,fps,scale,stills]=process.argv.slice(2);
const types={'.html':'text/html','.json':'application/json','.png':'image/png','.webm':'video/webm','.mp4':'video/mp4','.jpg':'image/jpeg'};
const srv=http.createServer((q,r)=>{const f=path.join(__dirname,decodeURIComponent(q.url.split('?')[0]));fs.readFile(f,(e,d)=>{if(e){r.writeHead(404);r.end();return;}r.writeHead(200,{'Content-Type':types[path.extname(f)]||'application/octet-stream'});r.end(d);});}).listen(0);
(async()=>{
  const port=srv.address().port; const b=await chromium.launch();
  const p=await b.newPage({viewport:{width:1280,height:720},deviceScaleFactor:+scale});
  await p.goto(`http://localhost:${port}/sample.html?mode=${mode}`); await p.evaluate(()=>window.ready); await p.evaluate(()=>document.fonts.ready);
  const total=await p.evaluate(()=>window.TOTAL);
  if(stills){ for(const t of stills.split(',').map(Number)){ await p.evaluate(t=>window.render(t),t); await p.waitForTimeout(30); await p.screenshot({path:`work/${mode}_${t}.png`}); } await b.close(); srv.close(); return; }
  const n=Math.round(total*fps);
  const ff=spawn('ffmpeg',['-y','-loglevel','error','-f','image2pipe','-framerate',fps,'-c:v','mjpeg','-i','-','-c:v','libx264','-preset','medium','-crf','18','-pix_fmt','yuv420p','-color_primaries','bt709','-color_trc','bt709','-colorspace','bt709',out],{stdio:['pipe','inherit','inherit']});
  const t0=Date.now();
  for(let i=0;i<n;i++){ await p.evaluate(t=>window.render(t),i/fps); const buf=await p.screenshot({type:'jpeg',quality:92}); if(!ff.stdin.write(buf)) await new Promise(r=>ff.stdin.once('drain',r)); if(i%300===0) console.log(mode,i,'/',n,((Date.now()-t0)/1000|0)+'s'); }
  ff.stdin.end(); await new Promise(r=>ff.on('close',r)); await b.close(); srv.close(); console.log('done',out);
})();
