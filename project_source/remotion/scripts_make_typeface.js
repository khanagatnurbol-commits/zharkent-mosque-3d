// Merge Montserrat ExtraBold subsets (latin, latin-ext, cyrillic, cyrillic-ext) into a three.js typeface JSON
const ot=require('opentype.js'),fs=require('fs');
const dir='node_modules/@fontsource/montserrat/files/';
const subs=['latin','latin-ext','cyrillic','cyrillic-ext'];
const out={glyphs:{},familyName:'Montserrat',ascender:0,descender:0,underlinePosition:-100,underlineThickness:50,
 boundingBox:{yMin:-300,xMin:-100,yMax:1100,xMax:1200},resolution:1000,original_font_information:{},cssFontWeight:'800',cssFontStyle:'normal'};
const r=v=>Math.round(v);
for(const s of subs){
 const font=ot.parse(fs.readFileSync(dir+`montserrat-${s}-800-normal.woff`).buffer.slice(0));
 const scale=1000/font.unitsPerEm;
 out.ascender=r(font.ascender*scale); out.descender=r(font.descender*scale);
 for(let i=0;i<font.glyphs.length;i++){
  const g=font.glyphs.get(i); if(g.unicode===undefined) continue;
  for(const u of (g.unicodes||[g.unicode])){
   const ch=String.fromCodePoint(u); if(out.glyphs[ch]) continue;
   let o='';
   for(const c of g.path.commands){
    if(c.type==='M') o+=`m ${r(c.x*scale)} ${r(c.y*scale)} `;
    else if(c.type==='L') o+=`l ${r(c.x*scale)} ${r(c.y*scale)} `;
    else if(c.type==='Q') o+=`q ${r(c.x*scale)} ${r(c.y*scale)} ${r(c.x1*scale)} ${r(c.y1*scale)} `;
    else if(c.type==='C') o+=`b ${r(c.x*scale)} ${r(c.y*scale)} ${r(c.x1*scale)} ${r(c.y1*scale)} ${r(c.x2*scale)} ${r(c.y2*scale)} `;
   }
   out.glyphs[ch]={ha:r(g.advanceWidth*scale),x_min:r((g.xMin||0)*scale),x_max:r((g.xMax||0)*scale),o};
  }
 }
}
fs.writeFileSync('public/montserrat_800.typeface.json',JSON.stringify(out));
console.log('glyphs',Object.keys(out.glyphs).length,'has',[...'ӘҒҚҢӨҰҮІҺ₸ЖЫЛМ'].map(c=>out.glyphs[c]?1:0).join(''));
