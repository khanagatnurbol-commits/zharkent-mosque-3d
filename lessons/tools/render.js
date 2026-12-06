const {chromium}=require('playwright');const fs=require('fs');const {spawn}=require('child_process');
const dir='/tmp/claude-0/s/897611222371/scratchpad/intro',out='/home/user/zharkent-mosque-3d/lessons/video';fs.mkdirSync(out,{recursive:true});
(async()=>{const b=await chromium.launch();
 const lp=await b.newPage({viewport:{width:900,height:900}});const meta={};
 const order=['s1','s2','s3','gh','s4','s5','s6','mt','vm','ex','bz','pa','pb'];
 for(const id of order){await lp.goto('file:///home/user/zharkent-mosque-3d/lessons/index.html#'+id);await lp.waitForTimeout(300);
  meta[id]=await lp.evaluate(()=>({title:document.querySelector('h1').textContent,cards:[...document.querySelectorAll('.step h2')].map(h=>h.textContent)}));}
 const p=await b.newPage({viewport:{width:1280,height:720}});await p.goto('file://'+dir+'/frame.html');await p.waitForTimeout(1500);
 const only=process.argv[2];
 for(const [i,id] of order.entries()){ if(only&&only!==id)continue;
  const j=JSON.parse(fs.readFileSync(`${dir}/${id}.json`));const d={...j,...meta[id],n:i+1};
  await p.evaluate(d=>setup(d),d);
  const fps=24,T=d.dur+1.2,N=Math.ceil(T*fps);
  const ff=spawn('ffmpeg',['-y','-loglevel','error','-f','image2pipe','-framerate',''+fps,'-i','-','-i',`${dir}/${id}.mp3`,'-c:v','libx264','-pix_fmt','yuv420p','-crf','26','-preset','medium','-c:a','aac','-b:a','128k','-af','apad','-t',T.toFixed(2),'-movflags','+faststart',`${out}/${id}.mp4`]);
  for(let f=0;f<N;f++){await p.evaluate(t=>draw(t),f/fps);const buf=await p.screenshot({type:'jpeg',quality:88});if(!ff.stdin.write(buf))await new Promise(r=>ff.stdin.once('drain',r));}
  ff.stdin.end();await new Promise(r=>ff.on('close',r));
  await p.evaluate(t=>draw(t),d.segt[1]+1.0);await p.screenshot({path:`${out}/${id}.jpg`,type:'jpeg',quality:80});
  console.log(id,N,'frames');}
 await b.close()})();
