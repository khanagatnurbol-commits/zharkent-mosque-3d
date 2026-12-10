// Keyframes via fal nano-banana/edit using reference crops. Key is proxy-injected.
// node keyframes.mjs s01,s05 --confirm
import {createRequire} from 'node:module';import fs from 'node:fs';
const require=createRequire('/root/video/fal/package.json');const {fal}=require('@fal-ai/client');
fal.config({credentials:'proxy-injected'});
const P=new URL('..',import.meta.url).pathname,EP='fal-ai/nano-banana/edit',USD=0.039;
const S=JSON.parse(fs.readFileSync(P+'storyboard/shots.json'));const ids=new Set(process.argv[2].split(','));
const sel=S.filter(s=>ids.has(s.id));console.log(`${sel.length} кадр × $${USD} ≈ $${(sel.length*USD).toFixed(2)}`);
if(!process.argv.includes('--confirm'))process.exit(0);
const STYLE='Premium cinematic 3D animated feature film still, Pixar-quality rendering, soft warm cinematic lighting, natural shadows, realistic reflections, shallow depth of field, vertical 9:16 composition. Keep the characters exactly as in the reference images (same shape, colors, materials, clothes, proportions). Do not show the reference collage itself; no text, no captions, no watermark. Scene: ';
const PHOTO='Photorealistic premium product commercial cinematography, 8k macro detail, soft warm kitchen lighting, shallow depth of field, vertical 9:16. Keep the product exactly as in the reference images. No text overlays, no watermark. Scene: ';
const force=process.argv.includes('--force');
for(const s of sel){
 if(!force&&fs.existsSync(`${P}keyframes/${s.id}.png`)){console.log('бар, өткізілді',s.id);continue}
 const urls=s.refs.map(r=>'data:image/png;base64,'+fs.readFileSync(`${P}refs/${r}.png`).toString('base64'));
 let r;try{r=await fal.subscribe(EP,{input:{prompt:(s.photo?PHOTO:STYLE)+s.key,image_urls:urls,aspect_ratio:'9:16',num_images:1,output_format:'png'}})}catch(e){console.log('✗',s.id,e.status,JSON.stringify(e.body||e.message).slice(0,200));continue}
 const url=r.data.images[0].url;fs.writeFileSync(`${P}keyframes/${s.id}.png`,Buffer.from(await(await fetch(url)).arrayBuffer()));
 fs.appendFileSync(P+'keyframes/fal-log.jsonl',JSON.stringify({t:new Date().toISOString(),id:s.id,ep:EP,req:r.requestId,usd:USD})+'\n');
 console.log('✓',s.id);
}
