// build SRT from the same chunking rules used on screen
import fs from 'fs';
const W = JSON.parse(fs.readFileSync('src/a7words.json','utf8'));
const out=[];let cur=[];const len=a=>a.reduce((s,w)=>s+w.text.length+1,0);
for(const w of W){cur.push(w);const e=/[.!?]$/.test(w.text),soft=/[,—]$/.test(w.text)||w.text==='—';if(e||len(cur)>44||(soft&&len(cur)>26)){out.push(cur);cur=[];}}
if(cur.length)out.push(cur);
const ts=t=>{const ms=Math.round(t*1000),h=Math.floor(ms/3600000),m=Math.floor(ms/60000)%60,s=Math.floor(ms/1000)%60;return `${String(h).padStart(2,'0')}:${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')},${String(ms%1000).padStart(3,'0')}`};
let srt='';out.forEach((c,i)=>{const a=c[0].start,next=out[i+1]?out[i+1][0].start-0.05:c[c.length-1].end+0.8;const b=Math.min(next,c[c.length-1].end+0.8);
 const txt=c.map(w=>w.text).join(' ');let lines=[txt];if(txt.length>34){const words=txt.split(' ');let best=null;for(let k=1;k<words.length;k++){const l1=words.slice(0,k).join(' '),l2=words.slice(k).join(' ');const d=Math.abs(l1.length-l2.length);if(!best||d<best[0])best=[d,l1,l2];}lines=[best[1],best[2]];}
 srt+=`${i+1}\n${ts(a)} --> ${ts(b)}\n${lines.join('\n')}\n\n`;});
fs.writeFileSync('akmola7/out/subtitles_kk.srt',srt);console.log(out.length,'cues');
