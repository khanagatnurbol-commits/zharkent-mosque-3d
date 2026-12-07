import {clamp,lerp,smooth,ease,seg} from './common.js';

const GOLD='#ffc83a',BLUE='#3d8bff',RED='#e5483f';
export function buildOverlay(root,TL,ctx){
  const items=[];
  const mk=(css,html='',cls='abs')=>{const d=document.createElement('div');d.className=cls;d.style.cssText=css;d.innerHTML=html;root.appendChild(d);return d;};
  const vis=(el,o,tx='')=>{el.style.opacity=o.toFixed(3);el.style.display=o<=0.003?'none':'block';if(tx)el.style.transform=tx;};
  const win=(t,a,b,fi=0.45,fo=0.45)=>clamp(Math.min((t-a)/fi,(b-t)/fo));
  const add=(el,a,b,opts={})=>{items.push({el,a,b,fi:opts.fi??0.45,fo:opts.fo??0.45,rise:opts.rise??0,scale:opts.scale??0,fn:opts.fn});return el;};

  // ---- global layers ----
  const topShade=mk('left:0;top:0;width:1080px;height:300px;background:linear-gradient(#05090fcc,#05090f00)');
  const logo=mk('left:260px;top:34px;width:560px;height:175px;mix-blend-mode:screen;background:url(assets/logo.jpg) center/contain no-repeat');
  const dim=mk('left:0;top:0;width:1080px;height:1920px;background:#050a12;opacity:0');
  const vign=mk('left:0;top:0;width:1080px;height:1920px;background:radial-gradient(ellipse at 50% 50%,rgba(0,0,0,0) 55%,rgba(0,0,0,.55) 100%)');
  const grain=mk('left:-20px;top:-20px;width:1120px;height:1960px;opacity:.10;mix-blend-mode:overlay');
  { const c=document.createElement('canvas');c.width=c.height=256;const x=c.getContext('2d');const id=x.createImageData(256,256);for(let i=0;i<65536;i++){const v=Math.random()*255;id.data.set([v,v,v,255],i*4);}x.putImageData(id,0,0);grain.style.background=`url(${c.toDataURL()})`;}
  const dipEl=mk('left:0;top:0;width:1080px;height:1920px;background:#0a0f16;opacity:0');
  root.insertBefore(logo,null);

  // ---- tags (top-left chip under logo) ----
  const tag=mk('left:60px;top:232px;');tag.className='chip';
  const TAGS=[[0.3,6.2,'3D реконструкция',''],[10.7,17,'Жер шарының 3D моделі',''],[17.0,20.5,'Қазіргі карта · © OpenStreetMap',''],[20.5,27.3,'1941 жылғы жағдайға арналған тарихи схема · 3D',''],
    [27.6,35.4,'3D реконструкция',''],[35.6,45,'Шартты әскери инфографика',''],[45.4,75.3,'3D реконструкция',''],[75.4,78.6,'Қазіргі карта · © OpenStreetMap',''],[78.8,100.3,'3D реконструкция',''],
    [100.5,120,'Шартты схема · нақты қозғалыс сызықтары емес',''],[120.4,132.3,'Архивтік кадр · 3D реконструкция (кітаптар, марапат)',''],[132.6,140,'Архивтік кадр','']];

  // ---- hook title ----
  const title=add(mk('left:0;top:1015px;width:1000px;text-align:center'),3.0,10.7,{fi:0.8,fo:0.5,rise:30});
  title.innerHTML=`<div class="ttl" style="font-size:92px;line-height:1;color:${GOLD};-webkit-text-stroke:8px #000;paint-order:stroke fill;letter-spacing:2px">БАУЫРЖАН<br>СПИРАЛІ</div><div style="margin-top:26px;font-size:40px;font-weight:700;-webkit-text-stroke:7px #000;paint-order:stroke fill">Қазақ батырының әскери тактикасы</div>`;
  title.style.top='930px';
  // portrait card (hook) / end card
  const portraitHtml=(w)=>`<div style="position:relative;width:${w}px;padding:14px;background:#d8cdb4;border-radius:6px;box-shadow:0 20px 60px rgba(0,0,0,.7)"><img src="assets/momyshuly_en.jpg" style="display:block;width:100%;filter:sepia(.3) contrast(1.06) brightness(.95);image-rendering:auto"><div style="position:absolute;left:0;right:0;bottom:0;height:35%;background:linear-gradient(rgba(0,0,0,0),rgba(0,0,0,.45))"></div><div style="position:absolute;left:22px;bottom:20px;padding:6px 14px;background:rgba(10,14,20,.85);border-radius:6px;font-size:22px;font-weight:700;color:${GOLD}">Архивтік кадр</div></div>`;
  const p1=add(mk('left:300px;top:262px;',portraitHtml(480)),6.0,10.7,{fi:0.9,fo:0.5,scale:0.06});
  const p1cap=add(mk('left:300px;top:830px;width:480px;text-align:center;font-size:24px;font-weight:500;color:#d9dde2;-webkit-text-stroke:5px #000;paint-order:stroke fill','Бауыржан Момышұлы · архивтік фото'),6.6,10.7);
  p1cap.style.display='none';

  // ---- globe captions ----
  const big=(txt,css='')=>`<div style="font-size:64px;font-weight:800;text-align:center;-webkit-text-stroke:9px #000;paint-order:stroke fill;${css}">${txt}</div>`;
  add(mk('left:0;top:1120px;width:1000px',big('ЖЕР ШАРЫ')),11.0,13.3);
  add(mk('left:0;top:1120px;width:1000px',big('ЕУРОПА')),13.3,15.4);
  add(mk('left:0;top:1120px;width:1000px',big('МӘСКЕУ ОБЛЫСЫ',`color:${GOLD}`)),15.4,17.0,{fo:0.25});
  // ---- map labels (projected) ----
  const labels={};
  for(const k of Object.keys(ctx.mapPts)){const el=mk('width:380px;');const mat=k.startsWith('Мат');
    const dx=k.startsWith('Мат')?60:k==='Волоколамск'?-60:0;el.innerHTML=`<div style="position:absolute;left:${-190+dx}px;top:-84px;width:380px;text-align:center;font-weight:800;font-size:${mat?38:36}px;color:${mat?GOLD:'#fff'};-webkit-text-stroke:8px #000;paint-order:stroke fill">${k}</div>`;
    labels[k]=el;}
  const noteBox=(html)=>`<div style="padding:10px 16px;background:rgba(0,0,0,.62);border-radius:8px;font-size:23px;font-weight:500;line-height:1.3;color:#e9edf2">${html}</div>`;
  add(mk('left:60px;top:1228px;width:900px',noteBox('* Матренино белгісінің орны шамамен; нақты орналасуы расталмаған.<br>Карта: © OpenStreetMap, рельеф: AWS Terrain Tiles')),21,27.3);
  add(mk('left:60px;top:1196px;width:900px',noteBox('* Матренино белгісінің орны шамамен.<br>Карта: © OpenStreetMap, рельеф: AWS Terrain Tiles<br>Дереккөз: Мәскеу шайқасы, 1941 ж. 5 желтоқсан – 1942 ж. 7 қаңтар (Wikipedia, архивтік зерттеулер)')),100.5,120);
  // ---- split screen ----
  const splitLine=add(mk('left:0;top:955px;width:1080px;height:10px;background:linear-gradient(90deg,#e5483f,#ffc83a,#3d8bff)'),27.4,35.5,{fi:0.2,fo:0.3});
  // tints
  const redTint=add(mk('left:0;top:0;width:1080px;height:960px;background:linear-gradient(rgba(229,72,63,.30),rgba(229,72,63,.12));mix-blend-mode:multiply'),27.4,35.5,{fi:0.2,fo:0.3});
  const blueTint=add(mk('left:0;top:965px;width:1080px;height:955px;background:linear-gradient(rgba(61,139,255,.16),rgba(61,139,255,.34));mix-blend-mode:multiply'),27.4,35.5,{fi:0.2,fo:0.3});
  const side=(txt,sub,col,top)=>`<div class="chip" style="left:60px;top:${top}px;border-color:${col};background:rgba(8,12,18,.85)"><span style="color:${col};font-weight:800">${txt}</span><div style="font-size:24px;font-weight:500;margin-top:4px">${sub}</div></div>`;
  add(mk('left:0;top:0;width:1080px;height:0',side('ГЕРМАНИЯ ӘСКЕРІ','≈ 2 млн сарбаз · ≈ 1 700 танк*',RED,300)),27.8,35.3);
  add(mk('left:0;top:0;width:1080px;height:0',side('КЕҢЕС ӘСКЕРІ','≈ 1,25 млн сарбаз · ≈ 1 000 танк*',BLUE,1010)),28.4,35.3);
  add(mk('left:60px;top:1222px;width:900px;font-size:21px;font-weight:500;line-height:1.25;color:#e3e7ec;-webkit-text-stroke:5px #000;paint-order:stroke fill','*«Тайфун» операциясы (1941 ж. қазан), жалпы бағалау; дереккөздер әр түрлі (Battle of Moscow, Wikipedia). Матренино бағытындағы нақты күштер расталмаған.'),29,35.3);

  // ---- org chart ----
  const org=add(mk('left:0;top:0;width:1080px;height:1920px'),35.6,45.6,{fi:0.5,fo:0.5});
  const orgCards=[['16-АРМИЯ','Кеңес әскері',BLUE],['316-АТҚЫШТАР ДИВИЗИЯСЫ','генерал И. В. Панфилов',BLUE],['1073-АТҚЫШТАР ПОЛКІ','316-дивизия құрамында',BLUE],['БАУЫРЖАН МОМЫШҰЛЫНЫҢ БАТАЛЬОНЫ','1073-полктың батальоны',GOLD]];
  orgCards.forEach(([a,b,c],i)=>{const top=290+i*250;const gold=c===GOLD;
    const el=mk(`left:130px;top:${top}px;width:820px;height:150px;border-radius:16px;display:flex;flex-direction:column;justify-content:center;align-items:center;text-align:center;background:${gold?'linear-gradient(135deg,#7a5a0a,#e8b72e 45%,#7a5a0a)':'rgba(11,24,44,.9)'};border:4px solid ${c};box-shadow:0 12px 40px rgba(0,0,0,.6)${gold?',0 0 60px rgba(255,200,58,.55)':''}`,
      `<div class="ttl" style="font-size:${a.length>24?34:42}px;color:${gold?'#1a1203':'#fff'}">${a}</div><div style="font-size:27px;font-weight:500;color:${gold?'#2b1f05':'#a9c4f0'};margin-top:6px">${b}</div>`);
    add(el,36.0+i*1.1,45.4,{fi:0.55,fo:0.4,rise:40});
    if(i<3){const ar=mk(`left:520px;top:${top+150}px;width:40px;height:100px;color:${BLUE};font-size:64px;text-align:center;line-height:100px;font-weight:800`,'▼');add(ar,36.4+i*1.1,45.4,{fi:0.4});}});
  add(mk('left:60px;top:1290px;width:860px;font-size:25px;font-weight:700;color:#fff;text-align:center;-webkit-text-stroke:6px #000;paint-order:stroke fill','Батальон — дивизия құрамындағы бөлімше, жеке армия емес'),40.6,45.4);

  // ---- concept section ----
  const zoomCard=mk('left:130px;top:1040px;width:820px;height:150px;border-radius:16px;background:linear-gradient(135deg,#7a5a0a,#e8b72e 45%,#7a5a0a);border:4px solid #ffc83a;box-shadow:0 0 80px rgba(255,200,58,.7);display:flex;align-items:center;justify-content:center');
  zoomCard.innerHTML=`<div class="ttl" style="font-size:34px;color:#1a1203;text-align:center">БАУЫРЖАН МОМЫШҰЛЫНЫҢ<br>БАТАЛЬОНЫ</div>`;
  items.push({el:zoomCard,a:44.4,b:46.9,fi:0.2,fo:0.9,fn:(t,o)=>{const f=seg(t,44.6,47.2);return `translate(0,${-lerp(0,420,smooth(f))}px) scale(${lerp(1,1.9,smooth(f))})`;}});
  const pipFrame=add(mk('left:84px;top:264px;width:912px;height:442px;border:6px solid rgba(255,200,58,.9);border-radius:6px;box-shadow:0 10px 40px rgba(0,0,0,.6)'),47.5,71.4,{fi:0.5,fo:0.3});
  const pipTag=add(mk(`left:96px;top:276px;padding:5px 14px;background:rgba(8,12,18,.85);border-radius:6px;font-size:21px;font-weight:700;color:${GOLD}`,'3D реконструкция'),47.5,71.4,{fo:0.3});
  const panelBg=add(mk('left:60px;top:724px;width:960px;height:620px;border-radius:18px;background:linear-gradient(rgba(8,14,24,.88),rgba(8,14,24,.7));border:2px solid rgba(255,200,58,.35)'),47.5,71.4,{fi:0.5,fo:0.3});
  const CON=[
    ['1','Икемді қорғаныс','Позицияны қатаң ұстамай, жағдайға қарай орын ауыстыру.',47.8,53.6,svgFlex],
    ['2','Қарсыластың ілгерілеуін баяулату','Кедергілер арқылы жау қарқынын төмендету.',53.6,60.2,svgSlow],
    ['3','Бөлімшенің ұрыс қабілетін сақтау','Жауынгерлер мен басқаруды үзбей, шығынды азайту.',60.2,66.8,svgKeep],
    ['4','Негізгі күштерге уақыт ұту','Әр ұтылған сағат негізгі күштердің дайындығына жұмыс істейді.',66.8,71.2,svgTime]];
  CON.forEach(([n,ttl,desc,a,b,fn])=>{
    const head=mk('left:90px;top:738px;width:900px;height:100px;display:flex;align-items:center;gap:20px',`<div style="flex:none;width:70px;height:70px;border-radius:50%;background:${GOLD};color:#1a1203;font-weight:800;font-size:44px;text-align:center;line-height:70px">${n}</div><div><div class="ttl" style="font-size:${ttl.length>26?33:40}px;line-height:1.08">${ttl}</div></div>`);
    add(head,a,b+0.3,{fi:0.45,fo:0.35,rise:20});
    const d=mk('left:90px;top:846px;width:900px;font-size:27px;line-height:1.2;font-weight:500;color:#dfe5ee',desc);add(d,a+0.2,b+0.3,{fi:0.45,fo:0.35});
    const sv=mk('left:90px;top:925px;width:900px;height:420px');
    add(sv,a,b+0.3,{fi:0.4,fo:0.3,fn:(t)=>{sv.innerHTML=fn(seg(t,a+0.3,b));return '';}});});
  const spiral=mk('left:90px;top:262px;width:900px;height:1050px;');
  add(spiral,71.2,75.4,{fi:0.6,fo:0.3,fn:(t)=>{spiral.innerHTML=svgSpiral(seg(t,71.4,74.4),t);return '';}});

  // ---- matrenino map ----
  const mm=mk('left:60px;top:300px;width:960px;height:960px;overflow:hidden;border:5px solid rgba(255,255,255,.7);border-radius:10px;box-shadow:0 20px 60px rgba(0,0,0,.7)');
  const mimg=document.createElement('div');mimg.style.cssText='position:absolute;left:0;top:0;width:2304px;height:1024px;background:url(assets/z12_vol.png);transform-origin:0 0';mm.appendChild(mimg);
  const mpin=document.createElement('div');mpin.style.cssText='position:absolute;width:0;height:0';mpin.innerHTML=`<div style="position:absolute;left:-26px;top:-26px;width:52px;height:52px;border-radius:50%;border:6px solid ${GOLD};box-shadow:0 0 30px ${GOLD}"></div><div style="position:absolute;left:-12px;top:-60px;width:260px;font-weight:800;font-size:34px;color:#7a4b00;-webkit-text-stroke:7px #fff;paint-order:stroke fill">Матренино*</div>`;mimg.appendChild(mpin);
  items.push({el:mm,a:75.4,b:79.0,fi:0.5,fo:0.4,fn:(t)=>{const f=seg(t,75.4,79);const z=lerp(0.55,1.0,smooth(f));
    // Matrenino approximate: lon 36.30 lat 56.012 in z12 mosaic (lon 35.771..36.5625, lat 55.9246..56.1211)
    const px=(36.30-35.771484375)/(36.5625-35.771484375)*2304,py=(56.1211-56.012)/(56.1211-55.92458)*1024;
    mpin.style.left=px+'px';mpin.style.top=py+'px';mimg.style.transform=`translate(${480-px*z}px,${480-py*z}px) scale(${z})`;return '';}});
  add(mk('left:60px;top:1272px;width:900px;font-size:25px;font-weight:700;-webkit-text-stroke:6px #000;paint-order:stroke fill','Волоколамск тас жолы бойында · * орны шамамен, расталмаған'),75.8,79);

  // ---- recon chips ----
  const rc=(txt,a,b)=>add(mk(`left:60px;top:300px;padding:12px 24px;border-radius:8px;background:rgba(8,12,18,.82);border-left:8px solid ${GOLD};font-size:34px;font-weight:800`,txt),a,b);
  rc('Қарлы орман · қысқы ауа райы',79.2,85);rc('Әскери байланыс · командирдің жауапкершілігі',85.3,91);rc('Бөлімшенің тұтастығы мен тәртібі',91.2,96);rc('Ұйымдасқан қалып сақталды',96.3,100.2);

  // ---- counteroffensive / results ----
  const dateChip=(txt,sub,a,b,col)=>add(mk(`left:60px;top:300px;padding:14px 26px;border-radius:10px;background:rgba(8,12,18,.86);border-left:10px solid ${col}`,`<div class="ttl" style="font-size:38px;color:${col}">${txt}</div><div style="font-size:26px;font-weight:500;margin-top:4px">${sub}</div>`),a,b);
  dateChip('1941 ж. 5–6 желтоқсан','Кеңес әскерінің қарсы шабуылы',101,106,BLUE);
  dateChip('Мәскеуді алу жоспары жүзеге аспады','Германия әскерінің ілгерілеуі тоқтады',106.2,111,RED);
  const res=['Қарсыласқа төтеп беру','Уақыт ұту','Әскери бөлімшенің ұрыс қабілетін сақтау','Мәскеуді қорғауға үлес қосу'];
  const resBox=add(mk('left:60px;top:270px;width:960px;height:720px;background:linear-gradient(rgba(6,10,16,.9),rgba(6,10,16,.82));border-radius:18px;border:2px solid rgba(255,200,58,.4)'),111.4,120,{fi:0.5,fo:0.5});
  add(mk(`left:100px;top:296px;width:880px;font-size:30px;font-weight:700;color:${GOLD};letter-spacing:2px`,'БАУЫРЖАН МОМЫШҰЛЫНЫҢ ӘСКЕРИ ТӘЖІРИБЕСІНІҢ НӘТИЖЕСІ'),111.8,120);
  res.forEach((r,i)=>{add(mk(`left:100px;top:${400+i*140}px;width:880px;height:110px;border-radius:14px;background:rgba(255,255,255,.08);border:2px solid rgba(255,200,58,.55);display:flex;align-items:center;gap:24px;padding:0 26px;box-sizing:border-box`,
    `<div style="flex:none;width:62px;height:62px;border-radius:50%;background:${GOLD};color:#1a1203;font-size:42px;font-weight:800;text-align:center;line-height:62px">✓</div><div class="ttl" style="font-size:${r.length>30?33:38}px;line-height:1.15">${r}</div>`),112.6+i*2.1,120,{fi:0.5,fo:0.5,rise:30});});

  // ---- heritage ----
  add(mk('left:50px;top:300px;',portraitHtml(290)),120.6,132.3,{fi:0.8,fo:0.5,scale:0.05});
  add(mk('left:0;top:1090px;width:1000px;text-align:center',`<div class="ttl" style="font-size:56px;line-height:1.12;color:${GOLD};-webkit-text-stroke:10px #000;paint-order:stroke fill">1990 жыл —<br>Кеңес Одағының Батыры</div><div style="margin-top:12px;font-size:30px;font-weight:700;-webkit-text-stroke:7px #000;paint-order:stroke fill">(өлімнен кейін берілді)</div>`),124.5,132.3,{fi:0.8,fo:0.5,rise:30});
  add(mk('left:60px;top:1310px;width:900px;font-size:22px;font-weight:500;color:#d9dde2;-webkit-text-stroke:5px #000;paint-order:stroke fill','Кітаптардың мұқабалары мен марапат — 3D реконструкция (шынайы мұқаба емес)'),121,132.3);

  // ---- finale ----
  add(mk('left:80px;top:820px;',portraitHtml(330)),132.6,140,{fi:0.7,fo:0.01,scale:0.05});
  add(mk('left:470px;top:880px;width:560px',`<div class="ttl" style="font-size:50px;color:#fff;-webkit-text-stroke:9px #000;paint-order:stroke fill;text-shadow:0 0 40px rgba(255,200,58,.7)">@qanagat_nurbol</div><div style="margin-top:22px;font-size:34px;font-weight:700;color:${GOLD};line-height:1.45;-webkit-text-stroke:7px #000;paint-order:stroke fill">Лайк<br>Пікір<br>Тіркел<br>Бөліс</div>`),133.4,140,{fi:0.7,fo:0.01,rise:30});

  // ---- subtitles ----
  const subEl=mk('','',''); subEl.className='sub';root.appendChild(subEl);
  // dips
  const DIPS=[10.7,17.0,27.4,75.4,78.7,100.4,120.4,132.4];

  // bring chrome to top
  [topShade,logo].forEach(e=>root.appendChild(e));root.appendChild(subEl);root.appendChild(tag);root.appendChild(dipEl);
  Object.values(labels).forEach(e=>root.insertBefore(e,subEl));
  root.insertBefore(dim,root.firstChild);root.insertBefore(vign,dim.nextSibling);

  function update(t,mode,cam){
    for(const it of items){const o=win(t,it.a,it.b,it.fi,it.fo);
      if(o<=0){if(it.el.style.display!=='none')it.el.style.display='none';continue;}
      it.el.style.display='block';it.el.style.opacity=o.toFixed(3);
      let tx='';if(it.rise)tx+=`translateY(${((1-smooth(seg(t,it.a,it.a+it.fi)))*it.rise).toFixed(1)}px) `;
      if(it.scale){const k=1+(1-smooth(seg(t,it.a,it.a+it.fi*1.8)))*it.scale;tx+=`scale(${k.toFixed(4)}) `;}
      if(it.fn){const r=it.fn(t,o);if(r)tx+=r;}
      it.el.style.transform=tx;}
    // tag
    let tg=null;for(const [a,b,txt] of TAGS)if(t>=a&&t<b)tg=txt;
    if(tg){tag.style.display='block';tag.textContent=tg;tag.style.opacity=String(Math.min(1,win(t,0,999,0.01,0.01)));}else tag.style.display='none';
    // dim levels
    let dm=0;if(t>=6.2&&t<10.7)dm=0.55*smooth(seg(t,6.0,7.0));
    if(t>=35.5&&t<45)dm=0.62;if(t>=45&&t<47.5)dm=0.62;if(t>=47.5&&t<75.4)dm=0.5;if(t>=75.4&&t<78.9)dm=0.55;
    if(t>=111.3&&t<120)dm=0.45;if(t>=132.4)dm=0.0;if(t>=120.4&&t<132.4)dm=0.0;
    dim.style.opacity=dm;
    // map labels
    for(const [k,el] of Object.entries(labels)){
      const show=(mode==='map'&&t>19.4)||(mode==='map2'&&t<111.2);
      if(!show){el.style.display='none';continue;}
      const [la,lo]=ctx.mapPts[k];let [x,y,z]=ctx.project(la,lo,1.5);y=Math.max(y,380);
      el.style.display='block';el.style.opacity=String(clamp(mode==='map2'?win(t,100.8,111.2,0.6,0.5):seg(t,19.4+Object.keys(labels).indexOf(k)*0.5,20.2+Object.keys(labels).indexOf(k)*0.5)));
      el.style.left=x.toFixed(1)+'px';el.style.top=y.toFixed(1)+'px';}
    // subtitles
    let s=null;for(const c of TL.subs)if(t>=c.t0&&t<c.t1+0.02)s=c;
    if(s){subEl.style.display='flex';subEl.textContent=s.text;subEl.style.opacity=String(clamp((t-s.t0)/0.12));}else subEl.style.display='none';
    // dips
    let dp=0;for(const d of DIPS){const x=Math.abs(t-d);if(x<0.22)dp=Math.max(dp,1-x/0.22);}
    dipEl.style.opacity=(dp*0.92).toFixed(3);
    grain.style.transform=`translate(${(Math.random()*20-10)|0}px,${(Math.random()*20-10)|0}px)`;
    logo.style.opacity='1';
  }
  return {update};
}

// ---------- concept SVGs ----------
const S=(inner)=>`<svg viewBox="0 0 900 420" width="900" height="420" xmlns="http://www.w3.org/2000/svg" font-family="Montserrat" font-weight="700">${inner}</svg>`;
const unit=(x,y,c=BLUE,s=26)=>`<rect x="${x-s/2}" y="${y-s/2}" width="${s}" height="${s}" rx="4" fill="${c}" stroke="#fff" stroke-width="3"/>`;
const arrowL=(x,y,len,c)=>`<path d="M${x},${y} l${-len},0" stroke="${c}" stroke-width="16" stroke-linecap="round"/><path d="M${x-len-6},${y} l28,-24 l0,48z" fill="${c}"/>`;
function svgFlex(p){
  let o=`<text x="40" y="38" fill="#cfd8e6" font-size="28">позиция → позиция → позиция</text>`;
  const A=[],B=[],C=[];for(let i=0;i<5;i++){A.push([110+i*34,330]);B.push([330+i*46,220-i*8]);C.push([600+i*30,130+i*6]);}
  for(let i=0;i<5;i++){const f=smooth(p);const k=f<0.5?f*2:(f-0.5)*2;const a=f<0.5?A[i]:B[i],b=f<0.5?B[i]:C[i];
    o+=`<path d="M${A[i]} Q${(A[i][0]+B[i][0])/2},${A[i][1]-90} ${B[i]} Q${(B[i][0]+C[i][0])/2},${B[i][1]-80} ${C[i]}" stroke="rgba(61,139,255,.45)" stroke-width="3" fill="none" stroke-dasharray="8 8"/>`;
    o+=unit(lerp(a[0],b[0],smooth(k)),lerp(a[1],b[1],smooth(k))-Math.sin(k*Math.PI)*28,BLUE,28);}
  o+=arrowL(880-p*250,330,120,RED);o+=`<text x="60" y="400" fill="#cfd8e6" font-size="28">жау қысымы → бөлімше икемді қозғалады</text>`;
  return S(o);}
function svgSlow(p){
  let o=`<line x1="50" y1="210" x2="850" y2="210" stroke="#3a4658" stroke-width="6" stroke-dasharray="4 10"/>`;
  [250,450,650].forEach((x,i)=>{o+=`<polygon points="${x},${180} ${x+26},${195} ${x+26},${225} ${x},${240} ${x-26},${225} ${x-26},${195}" fill="${BLUE}" stroke="#fff" stroke-width="3" opacity=".95"/>`;});
  const x=70+560*(1-Math.pow(1-p,2.3));
  for(let i=0;i<10;i++){const tx=x-i*40;if(tx>60)o+=`<rect x="${tx-12}" y="203" width="24" height="14" fill="${RED}" opacity="${0.55-i*0.05}"/>`;}
  o+=arrowL(x+100,210,100,RED).replace(/<path d="M[^"]*"/,m=>m);
  const w=lerp(520,150,smooth(p));
  o+=`<text x="60" y="320" fill="#cfd8e6" font-size="28">жау қарқыны</text><rect x="60" y="334" width="520" height="22" rx="11" fill="#1c2635"/><rect x="60" y="334" width="${w}" height="22" rx="11" fill="${RED}"/>`;
  o+=`<text x="620" y="352" fill="${GOLD}" font-size="30">${Math.round(w/520*100)}%</text>`;return S(o);}
function svgKeep(p){
  let o='';const cx=450,cy=190;
  const pts=[[-50,-50],[50,-50],[-50,50],[50,50]];
  pts.forEach(([x,y])=>{o+=unit(cx+x,cy+y,GOLD,56);});
  const rot=p*360*1.2;o+=`<g transform="rotate(${rot} ${cx} ${cy})"><circle cx="${cx}" cy="${cy}" r="120" stroke="${GOLD}" stroke-width="5" fill="none" stroke-dasharray="30 18"/></g>`;
  for(let i=0;i<6;i++){const a=i*1.047+p*2;const x=cx+Math.cos(a)*(250-((p*5+i)%1)*130),y=cy+Math.sin(a)*(150-((p*5+i)%1)*70);o+=`<path d="M${cx+Math.cos(a)*260},${cy+Math.sin(a)*160} L${x},${y}" stroke="${RED}" stroke-width="6" opacity=".7" stroke-linecap="round"/>`;}
  o+=`<text x="60" y="356" fill="#cfd8e6" font-size="28">ұрыс қабілеті</text><rect x="60" y="370" width="780" height="26" rx="13" fill="#1c2635"/><rect x="60" y="370" width="${780*(0.96+0.04*Math.sin(p*20))}" height="26" rx="13" fill="${GOLD}"/>`;
  return S(o);}
function svgTime(p){
  let o='';const cx=210,cy=190,r=130;
  o+=`<circle cx="${cx}" cy="${cy}" r="${r}" fill="#0f1826" stroke="${GOLD}" stroke-width="8"/>`;
  for(let i=0;i<12;i++){const a=i*Math.PI/6;o+=`<line x1="${cx+Math.sin(a)*(r-18)}" y1="${cy-Math.cos(a)*(r-18)}" x2="${cx+Math.sin(a)*(r-4)}" y2="${cy-Math.cos(a)*(r-4)}" stroke="#fff" stroke-width="4"/>`;}
  const a=p*Math.PI*2*1.5;o+=`<line x1="${cx}" y1="${cy}" x2="${cx+Math.sin(a)*(r-26)}" y2="${cy-Math.cos(a)*(r-26)}" stroke="#fff" stroke-width="7" stroke-linecap="round"/><line x1="${cx}" y1="${cy}" x2="${cx+Math.sin(a/12)*(r-60)}" y2="${cy-Math.cos(a/12)*(r-60)}" stroke="${GOLD}" stroke-width="9" stroke-linecap="round"/>`;
  o+=`<text x="420" y="110" fill="#cfd8e6" font-size="26">негізгі күштердің дайындығы</text><rect x="420" y="130" width="420" height="30" rx="15" fill="#1c2635"/><rect x="420" y="130" width="${420*p}" height="30" rx="15" fill="${BLUE}"/>`;
  for(let i=0;i<6;i++){if(i/6<p)o+=unit(440+i*70,230,BLUE,40);}
  o+=`<text x="420" y="330" fill="${GOLD}" font-size="44">+ уақыт ұтылды</text>`;return S(o);}
function svgSpiral(p,t){
  const cx=450,cy=610;let d='',pts=[];const th=Math.PI*4.1*p;
  for(let a=0;a<=th;a+=0.04){const r=18*Math.exp(0.21*a);pts.push(`${(cx+Math.cos(a-1.2)*r).toFixed(1)},${(cy+Math.sin(a-1.2)*r*0.92).toFixed(1)}`);}
  const nodes=[[1.15*Math.PI,'1'],[2.15*Math.PI,'2'],[3.1*Math.PI,'3'],[3.95*Math.PI,'4']];
  let o=`<svg viewBox="0 0 900 1050" width="900" height="1050" font-family="Montserrat" font-weight="700"><defs><filter id="gl"><feGaussianBlur stdDeviation="8"/></filter></defs>`;
  o+=`<polyline points="${pts.join(' ')}" fill="none" stroke="${GOLD}" stroke-width="22" opacity=".45" filter="url(#gl)"/><polyline points="${pts.join(' ')}" fill="none" stroke="${GOLD}" stroke-width="9" stroke-linecap="round"/>`;
  const names=['Икемді қорғаныс','Қарсыластың ілгерілеуін баяулату','Ұрыс қабілетін сақтау','Негізгі күштерге уақыт ұту'];
  nodes.forEach(([a,n],i)=>{if(a<=th){const r=18*Math.exp(0.21*a);const x=cx+Math.cos(a-1.2)*r,y=cy+Math.sin(a-1.2)*r*0.92;
    o+=`<circle cx="${x}" cy="${y}" r="24" fill="#0b1220" stroke="${GOLD}" stroke-width="5"/><text x="${x}" y="${y+11}" text-anchor="middle" fill="#fff" font-size="30">${n}</text>`;}});
  o+=`<text x="450" y="120" text-anchor="middle" fill="${GOLD}" font-size="64" font-weight="800" stroke="#000" stroke-width="9" paint-order="stroke">БАУЫРЖАН СПИРАЛІ</text>`;
  o+=`<text x="450" y="176" text-anchor="middle" fill="#fff" font-size="30" stroke="#000" stroke-width="6" paint-order="stroke">4 ұғымды біріктіретін символдық график</text>`;
  o+=`<text x="450" y="990" text-anchor="middle" fill="#dfe5ee" font-size="25" stroke="#000" stroke-width="6" paint-order="stroke">Символдық график · нақты тарихи маршрут емес</text></svg>`;
  return o;}
