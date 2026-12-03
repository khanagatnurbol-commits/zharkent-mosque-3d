const {chromium}=require('playwright');const {spawn}=require('child_process');
(async()=>{const [f0,f1,out]=[+process.argv[2],+process.argv[3],process.argv[4]];
const ff=spawn('ffmpeg',['-y','-loglevel','error','-f','image2pipe','-framerate','30','-i','-','-c:v','libx264','-pix_fmt','yuv420p','-crf','17','-preset','medium','-r','30',out],{stdio:['pipe','inherit','inherit']});
const b=await chromium.launch();const p=await b.newPage({viewport:{width:1080,height:1920}});
await p.goto('file://'+process.cwd()+'/film.html');await p.evaluate(()=>window.ready);
for(let f=f0;f<f1;f++){await p.evaluate(t=>setT(t),f/30);const buf=await p.screenshot({type:'jpeg',quality:93});if(!ff.stdin.write(buf))await new Promise(r=>ff.stdin.once('drain',r));}
ff.stdin.end();await new Promise(r=>ff.on('close',r));await b.close();console.log('done',out)})();
