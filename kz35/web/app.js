import {THREE,W,H,renderer,makeCam,setCam,camKeys,P,EP,ease,eo,clamp,lerp,proj,fatLine,drawPart} from './core.js';
import {loadMap,mapScene,marker,dotsAt} from './maps.js';
import * as G from './geo.js';
import {BUILDS} from './builds.js';

const $=id=>document.getElementById(id);
const CUES=(await (await fetch('/web/cues.json')).json()).cues.filter(c=>!c.title);
const TM=await (await fetch('/web/timing.json')).json();
const YR={metro:'1988',koksaray:'2008',moinak:'1985 <span>(2005 — қайта жалғасты)</span>',rail:'2012',bakad:'2018',semey:'1998',bukh:'2021',mosque:'2019',adp:'2011',lrt:'2017'};
const toU=T=>{const w=TM.warp.find(w=>T>=w.n0&&T<w.n1)||TM.warp.at(-1);return w.t0+(T-w.n0)*(w.t1-w.t0)/(w.n1-w.n0)};
// facts (titr) wait until the ordinal + start-year line has been spoken over the map
const adjT=sp=>{const oe=TM.oend&&TM.oend[sp.id];if(!oe||!sp.titr)return sp.titr;const ue=toU(oe+0.15);return sp.titr.map(c=>({...c,t0:Math.max(c.t0,ue)})).filter(c=>c.t1-c.t0>0.25)};
const PH={metro:['metro.jpg','Алматы метросы, «Алатау» бекеті','Wikimedia Commons • CC BY-SA 4.0'],
 koksaray:['koksaray.jpg','Көксарай су реттегіші, ғарыштан түсірілген','Wikimedia Commons • Public domain'],
 moinak:['moinak.jpg','Мойнақ СЭС','Wikimedia Commons • CC BY-SA 3.0'],
 rail:['beineu.jpg','Бейнеу теміржол бекеті','Wikimedia Commons • CC BY-SA 3.0'],
 bakad:['bakad3.jpg','ҮАААЖ (БАКАД), 2026','Wikimedia Commons • CC BY-SA 4.0'],
 semey:['semey.jpg','Семейдегі аспалы көпір','Wikimedia Commons • GFDL'],
 bukh:['bukh.jpg','Бұқтырма су қоймасындағы көпір','Фото: zakon.kz'],
 mosque:['mosque.jpg','Астанадағы Бас мешіт','Фото: tengrinews.kz'],
 adp:['adp3.jpg','Abu Dhabi Plaza, Астана','Wikimedia Commons • CC BY-SA 4.0'],
 lrt:['lrt2.jpg','Tarlan Astana, 2026','Wikimedia Commons • CC BY-SA 4.0']};

const KZC=[67.0,48.2];
// ---------- segment specs ----------
const S=[];
const seg=o=>{S.push(o);return o};
seg({id:'hook',t0:0,t1:8,custom:'hook'});
seg({id:'metro',t0:8,t1:22,num:'01',name:'Алматы метросы',path:['Қазақстан','Алматы','Абай даңғылы'],region:'almaty',site:G.SITES.metro,tSwitch:9.0,tMapEnd:12,
 keys:[{t:9.0,ll:[76.88,43.245],dist:520,yaw:0,pitch:62},{t:10.6,ll:[76.88,43.245],dist:300,yaw:-8,pitch:58},{t:12,ll:[76.85,43.232],dist:200,yaw:-15,pitch:52}],
 routes:[{ll:G.METRO.slice(0,7).map(s=>[s[1],s[2]]),color:0xe1251b,w:9,a:9.2,b:10.4},{ll:G.METRO.slice(6).map(s=>[s[1],s[2]]),color:0xff8a3d,w:9,a:10.6,b:11.7}],
 dots:[{ll:G.METRO.slice(0,7).map(s=>[s[1],s[2]]),t:9.4},{ll:G.METRO.slice(7).map(s=>[s[1],s[2]]),t:11.2}],
 labels:[{ll:[76.9447,43.2703],text:'Райымбек батыр',dx:-150,dy:-50,t0:9.4,t1:12,cls:'sm'},{ll:[76.8967,43.2386],text:'Алатау',dx:-40,dy:-70,t0:9.9,t1:12,cls:'sm'},
  {ll:[76.8397,43.2161],text:'Б. Момышұлы',dx:40,dy:-75,t0:11.2,t1:12,cls:'sm'},{ll:[76.811,43.2152],text:'Қалқаман',dx:-60,dy:62,t0:11.5,t1:12,cls:'r'},
  {ll:[76.93,43.235],text:'Абай даңғылы',dx:120,dy:70,t0:9.6,t1:11,cls:'sm w'}],
 chips:[{t0:9.2,t1:12,text:'Бағыт сызбасы',cls:'y'},{t0:12,t1:22,text:'3D реконструкция',cls:'r'}],
 titr:[{t0:9.3,t1:10.9,h:'2011 • 8,6 км • 7 бекет'},{t0:10.9,t1:12.2,h:'2026 • 15,4 км • 12 бекет'},{t0:12.4,t1:17,h:'Оң жақ тоннель — 1 593 м'},{t0:17.4,t1:22,h:'Қалқаман • 1 желтоқсан 2026'}],
 photo:{t0:19.6},build:'metro'});
seg({id:'koksaray',t0:22,t1:32,num:'02',name:'Көксарай су реттегіші',path:['Түркістан облысы','Арыс қаласы','Сырдария','Көксарай'],region:'koksaray',site:G.SITES.koksaray,tSwitch:23.1,tMapEnd:25.3,
 keys:[{t:23.1,ll:[68.38,42.50],dist:1700,yaw:0,pitch:68},{t:25.3,ll:[68.34,42.42],dist:1250,yaw:8,pitch:58}],
 routes:[{ll:G.KOK.inlet,color:0x6fd3ff,w:7,a:23.5,b:24.3},{ll:G.KOK.outlet,color:0x6fd3ff,w:7,a:24.3,b:25.0,dashed:1}],
 labels:[{ll:[68.205,42.6],text:'Сырдария',dx:110,dy:-20,t0:23.3,t1:25.3,cls:'c'},{ll:G.KOK.res,text:'Көксарай қоймасы',dx:60,dy:-90,t0:23.5,t1:25.3,cls:'big'},{ll:[68.25,42.46],text:'Су жеткізетін арна',dx:-120,dy:-80,t0:23.7,t1:25.3,cls:'sm c'},{ll:[68.26,42.265],text:'Су шығару арнасы',dx:-100,dy:70,t0:24.4,t1:25.3,cls:'sm c'}],
 chips:[{t0:25.3,t1:32,text:'3D реконструкция',cls:'r'}],
 titr:[{t0:25.6,t1:32,h:'Жобалық сыйымдылығы — 3 млрд м³'}],photo:{t0:29.4},build:'koksaray'});
seg({id:'moinak',t0:32,t1:42,num:'03',name:'Мойнақ СЭС',path:['Алматы облысы','Шарын өзені','Бестөбе қоймасы','Мойнақ СЭС'],region:'moinak',site:G.SITES.moinak,tSwitch:33.1,tMapEnd:35.2,
 keys:[{t:33.1,ll:[78.81,43.07],dist:1100,yaw:0,pitch:66},{t:35.2,ll:[78.81,43.065],dist:760,yaw:-15,pitch:52}],
 routes:[{ll:[G.MOI.dam,[78.815,43.06],G.MOI.hpp],color:0x6fd3ff,w:6,a:33.8,b:34.8,dashed:1}],
 markers:[{ll:G.MOI.hpp,t:34.6}],
 labels:[{ll:G.MOI.res,text:'Бестөбе қоймасы',dx:-110,dy:-50,t0:33.4,t1:35.2,cls:'c'},{ll:G.MOI.hpp,text:'Мойнақ СЭС',dx:-60,dy:-120,t0:34.6,t1:35.2,cls:'big'},{ll:[78.83,43.17],text:'Шарын өзені',dx:60,dy:-40,t0:33.3,t1:35.2,cls:'sm c'}],
 chips:[{t0:33.6,t1:35.2,text:'Тоннель — бағыт сызбасы',cls:'y'},{t0:35.2,t1:42,text:'3D реконструкция',cls:'r'}],
 titr:[{t0:35.5,t1:42,h:'2012 • 300 МВт'}],photo:{t0:39.4},build:'moinak'});
seg({id:'rail',t0:42,t1:51,num:'04',name:'Жезқазған–Бейнеу теміржолы',path:['Жезқазған','Сексеуіл','Шалқар','Бейнеу'],region:'rail',site:G.SITES.rail,tSwitch:42.9,tMapEnd:45.4,
 keys:[{t:42.9,ll:[62.4,46.6],dist:2350,yaw:90,pitch:70},{t:45.4,ll:[62.2,46.6],dist:2000,yaw:90,pitch:64}],
 routes:[{ll:G.RAIL_NEW1,color:0xe1251b,w:9,a:43.1,b:43.9},{ll:G.RAIL_OLD,color:0xd8d8d8,w:6,a:43.9,b:44.2},{ll:G.RAIL_NEW2,color:0xe1251b,w:9,a:44.2,b:45.0}],
 dots:[{ll:[[67.71,47.80],[61.16,47.08],[59.62,47.83],[55.20,45.32]],t:43.1}],
 labels:[{ll:[67.71,47.80],text:'Жезқазған',dx:-150,dy:20,t0:43.1,t1:45.4},{ll:[61.16,47.08],text:'Сексеуіл',dx:150,dy:20,t0:43.8,t1:45.4,cls:'sm'},{ll:[59.62,47.83],text:'Шалқар',dx:-150,dy:0,t0:44.1,t1:45.4,cls:'sm'},{ll:[55.2,45.32],text:'Бейнеу',dx:150,dy:0,t0:44.9,t1:45.4},
  {ll:[64.5,47.38],text:'Жаңа учаске',dx:170,dy:0,t0:43.6,t1:45.4,cls:'sm r'},{ll:[57.4,46.25],text:'Жаңа учаске',dx:170,dy:20,t0:44.6,t1:45.4,cls:'sm r'}],
 chips:[{t0:43.1,t1:45.4,text:'Бағыт сызбасы',cls:'y'},{t0:45.4,t1:51,text:'3D реконструкция',cls:'r'}],
 titr:[{t0:43.4,t1:51,h:'2014 • Жаңа учаскелер — 988 км'}],photo:{t0:48.4},build:'rail'});
seg({id:'bakad',t0:51,t1:60,num:'05',name:'Үлкен Алматы айналма жолы',path:['Алматы облысы','Алматы','ҮАААЖ (БАКАД)'],region:'almaty',site:G.SITES.bakad,tSwitch:51.9,tMapEnd:54.4,
 keys:[{t:51.9,ll:[76.90,43.31],dist:1800,yaw:0,pitch:70},{t:54.4,ll:[76.89,43.31],dist:1600,yaw:0,pitch:64}],
 routes:[{ll:G.BAKAD,color:0xffb020,w:9,a:52.2,b:53.8}],
 labels:[{ll:G.BAKAD[0],text:'Батыс',dx:-70,dy:40,t0:52.2,t1:54.4,cls:'sm'},{ll:G.BAKAD[10],text:'Солтүстік',dx:0,dy:-60,t0:52.9,t1:54.4,cls:'sm'},{ll:G.BAKAD.at(-1),text:'Шығыс',dx:70,dy:40,t0:53.7,t1:54.4,cls:'sm'},{ll:[76.92,43.25],text:'Алматы',dx:0,dy:0,t0:52.0,t1:54.4,cls:'big w'}],
 chips:[{t0:52.2,t1:54.4,text:'Бағыт сызбасы',cls:'y'},{t0:54.4,t1:60,text:'3D реконструкция',cls:'r'}],
 titr:[{t0:52.4,t1:60,h:'2023 • 66 км • 4–6 жолақ'}],photo:{t0:57.4},build:'bakad'});
seg({id:'semey',t0:60,t1:69,num:'06',name:'Семейдегі аспалы көпір',path:['Абай облысы','Семей','Ертіс'],region:'semey',site:G.SITES.semey,tSwitch:60.9,tMapEnd:62.6,
 keys:[{t:60.9,ll:[80.225,50.414],dist:900,yaw:0,pitch:66},{t:62.6,ll:[80.2244,50.4105],dist:560,yaw:15,pitch:54}],
 routes:[{ll:[G.SEMEY.b,G.SEMEY.a],color:0xffd54a,w:10,a:61.3,b:62.0}],
 labels:[{ll:[80.205,50.418],text:'Ертіс',dx:0,dy:0,t0:61.0,t1:62.6,cls:'c'},{ll:[80.245,50.42],text:'Оң жағалау',dx:-70,dy:-40,t0:61.4,t1:62.6,cls:'sm'},{ll:[80.20,50.40],text:'Сол жағалау',dx:-20,dy:50,t0:61.4,t1:62.6,cls:'sm'},{ll:[80.2244,50.4105],text:'Аспалы көпір',dx:150,dy:60,t0:61.8,t1:62.6,cls:'r'}],
 chips:[{t0:62.6,t1:69,text:'3D реконструкция',cls:'r'}],
 titr:[{t0:62.9,t1:69,h:'2000 • Негізгі аралығы — 750 м'}],photo:{t0:66.4},build:'semey'});
seg({id:'bukh',t0:69,t1:79,num:'07',name:'Бұқтырма көпірі',path:['Шығыс Қазақстан облысы','Бұқтырма су қоймасы','Құйған маңы'],region:'bukh',site:G.SITES.bukh,tSwitch:69.9,tMapEnd:72.0,
 keys:[{t:69.9,ll:[84.11,49.28],dist:1100,yaw:0,pitch:66},{t:72.0,ll:[84.11,49.289],dist:650,yaw:-15,pitch:54}],
 routes:[{ll:[G.BUKH.b,G.BUKH.a],color:0xffd54a,w:10,a:70.6,b:71.3}],
 labels:[{ll:[84.05,49.27],text:'Самар жағы',dx:-30,dy:0,t0:70.4,t1:72,cls:'w'},{ll:[84.19,49.31],text:'Күршім жағы',dx:-10,dy:0,t0:70.6,t1:72,cls:'w'},{ll:[84.11,49.289],text:'Құйған маңындағы өткел',dx:40,dy:110,t0:71.1,t1:72,cls:'r'},{ll:[84.20,49.24],text:'Бұқтырма су қоймасы',dx:-60,dy:30,t0:70.2,t1:72,cls:'sm c'}],
 chips:[{t0:72,t1:79,text:'3D реконструкция',cls:'r'}],
 titr:[{t0:72.3,t1:79,h:'2024 • 1 316 м • 2 жолақ'}],photo:{t0:77.0},build:'bukh'});
seg({id:'mosque',t0:79,t1:88,num:'08',name:'Республикалық бас мешіт',path:['Астана','Есіл ауданы','Мәңгілік Ел даңғылы'],region:'astana',site:G.SITES.mosque,tSwitch:79.9,tMapEnd:81.6,
 keys:[{t:79.9,ll:[71.43,51.095],dist:1100,yaw:0,pitch:68},{t:81.6,ll:[71.414,51.076],dist:480,yaw:12,pitch:56}],
 routes:[{ll:G.MANGILIK,color:0xffd54a,w:7,a:80.2,b:81.0}],markers:[{ll:G.MOSQUE,t:80.8}],
 labels:[{ll:[71.47,51.11],text:'Есіл ауданы',dx:0,dy:0,t0:80.1,t1:81.6,cls:'w'},{ll:[71.4247,51.0905],text:'Мәңгілік Ел даңғылы',dx:150,dy:-30,t0:80.5,t1:81.6,cls:'sm'},{ll:G.MOSQUE,text:'Бас мешіт',dx:-150,dy:-90,t0:80.9,t1:81.6,cls:'r'}],
 chips:[{t0:81.6,t1:88,text:'3D реконструкция',cls:'r'}],
 titr:[{t0:81.9,t1:88,h:'2022 • Мұнаралар — 130 м<small>Күмбез диаметрі — 62 м</small>'}],photo:{t0:85.6,pos:'bl'},build:'mosque'});
seg({id:'adp',t0:88,t1:97,num:'09',name:'Abu Dhabi Plaza',path:['Астана','Сол жағалау','Сығанақ көшесі'],region:'astana',site:G.SITES.adp,tSwitch:88.8,tMapEnd:90.4,
 keys:[{t:88.8,ll:[71.43,51.115],dist:900,yaw:0,pitch:68},{t:90.4,ll:[71.4279,51.1215],dist:420,yaw:-12,pitch:56}],
 routes:[{ll:[[71.40,51.1215],[71.4279,51.1222],[71.45,51.1205]],color:0xffd54a,w:7,a:89.0,b:89.7}],markers:[{ll:G.ADP,t:89.6}],
 labels:[{ll:[71.40,51.1215],text:'Сығанақ көшесі',dx:20,dy:-60,t0:89.1,t1:90.4,cls:'sm'},{ll:G.ADP,text:'Abu Dhabi Plaza',dx:60,dy:-130,t0:89.7,t1:90.4,cls:'r'},{ll:[71.48,51.105],text:'Есіл',dx:0,dy:0,t0:89.0,t1:90.4,cls:'sm c'}],
 chips:[{t0:90.4,t1:97,text:'3D реконструкция',cls:'r'}],
 titr:[{t0:90.7,t1:97,h:'2022 • 310,8 м • 75 қабат'}],photo:{t0:94.4,pos:'bl'},build:'adp'});
seg({id:'lrt',t0:97,t1:111,num:'10',name:'Tarlan Astana (LRT)',path:['Астана','Әуежай','Нұрлы жол'],region:'astana',site:G.SITES.lrt,tSwitch:97.8,tMapEnd:101,
 keys:[{t:97.8,ll:[71.462,51.075],dist:1350,yaw:0,pitch:74},{t:101,ll:[71.462,51.073],dist:1250,yaw:0,pitch:70}],
 routes:[{ll:G.LRT,color:0x1fa2ff,w:9,a:98.0,b:99.6}],
 dots:[{ll:null,t:99.2,lrt:18}],
 labels:[{ll:G.LRT[0],text:'Әуежай',dx:40,dy:70,t0:98.1,t1:101,cls:'big'},{ll:G.LRT.at(-1),text:'Нұрлы жол',dx:-60,dy:-80,t0:99.5,t1:101,cls:'big'}],
 chips:[{t0:98,t1:101,text:'Бағыт сызбасы',cls:'y'},{t0:101,t1:111,text:'3D реконструкция',cls:'r'}],
 titr:[{t0:98.2,t1:101,h:'Әуежай → Нұрлы жол • 22,4 км • 18 бекет'},{t0:101.2,t1:107,h:'799 тірек • Биіктігі 5–18 м'},{t0:107.2,t1:111,h:'16 мамыр 2026<small>Алғашқы желі іске қосылды</small>'}],
 photo:{t0:108.6,pos:'bl'},build:'lrt'});
seg({id:'final',t0:111,t1:120,custom:'final'});

// ---------- overlay ----------
let lastKey={};
function setHTML(id,html){if(lastKey[id]!==html){$(id).innerHTML=html;lastKey[id]=html}}
function fade(el,a){el.style.opacity=a}
function header(sp,t){
 if(!sp||!sp.num){setHTML('hdr','');return}
 const k=EP(t,sp.t0+0.05,sp.t0+0.5);
 const n=sp.path.length;const steps=sp.path.map((p,i)=>{const ti=sp.t0+0.25+i*((sp.tSwitch+0.9-sp.t0)/n);return t>=ti?(i==n-1?`<b>${p}</b>`:p):null}).filter(Boolean);
 setHTML('hdr',`<span class="num">${sp.num}</span><span class="name">${sp.name}</span><div class="path">${steps.join(' → ')}</div>${YR[sp.id]?`<div class="yr">Құрылысы басталған жыл: <b>${YR[sp.id]}</b></div>`:''}`);
 fade($('hdr'),k*(1-EP(t,sp.t1-0.3,sp.t1)));
}
function chips(sp,t){const a=(sp&&sp.chips||[]).filter(c=>t>=c.t0&&t<c.t1);setHTML('chips',a.map(c=>`<div class="chip ${c.cls||''}">${c.text}</div>`).join(''))}
function titr(list,t){const c=(list||[]).find(c=>t>=c.t0&&t<c.t1);if(!c){setHTML('titr','');return}
 setHTML('titr',`<div class="box" style="${c.h.replace(/<small>.*<\/small>/,'').length>30?'font-size:32px':''}">${c.h}</div>`);const b=$('titr').firstChild;const k=eo(P(t,c.t0,c.t0+0.3))*(1-P(t,c.t1-0.2,c.t1));b.style.opacity=k;b.style.transform=`translateY(${(1-k)*18}px)`}
function subs(t){const c=CUES.find(c=>t>=c.s&&t<c.e);if(!c){setHTML('sub','');return}
 let i=0;const html=c.lines.map(l=>l.split(' ').map(w=>{const wd=c.words[i++];return `<span class="w${wd&&t>=wd.s?' on':''}">${w}</span>`}).join(' ')).join('<br>');
 setHTML('sub','<div>'+html+'</div>')}
function photo(sp,t){const el=$('photo');if(!sp||!sp.photo||t<sp.photo.t0||t>=sp.t1){el.style.display='none';return}
 const p=PH[sp.id];el.style.display='block';
 el.querySelector('.img').style.backgroundImage=`url(/assets/photos/${p[0]})`;el.querySelector('.cap').innerHTML=`${p[1]}<span>${p[2]}</span>`;
 const k=eo(P(t,sp.photo.t0,sp.photo.t0+0.45))*(1-P(t,sp.t1-0.25,sp.t1));el.style.opacity=k;const bl=sp.photo.pos==='bl';el.style.left=bl?'60px':'470px';el.style.top=bl?'780px':'345px';el.style.transformOrigin=bl?'0% 100%':'100% 0%';el.style.transform=`scale(${0.6+0.4*k})`}
// labels: [{p:[x,y,z],text,cls,dx,dy,a}] projected through cam
function labels(cam,list){
 const L=$('labels'),svg=$('lines');let html='',lines='';
 for(const l of list){if(l.a<=0.01)continue;const s=proj(cam,l.p);if(!s.vis)continue;
  const x=s.x+(l.dx||0),y=s.y+(l.dy||0);
  if(l.dx||l.dy)lines+=`<line x1="${s.x}" y1="${s.y}" x2="${x}" y2="${y}" stroke="rgba(255,255,255,${0.85*l.a})" stroke-width="3"/><circle cx="${s.x}" cy="${s.y}" r="6" fill="rgba(255,255,255,${l.a})"/>`;
  html+=`<div class="lab ${l.cls||''}" style="left:${x}px;top:${y}px;opacity:${l.a}">${l.text}</div>`}
 L.innerHTML=html;svg.innerHTML=lines}

// ---------- scenes ----------
const cam=makeCam(38,1,30000);
let KZ;const built={};
async function getKZ(){if(KZ)return KZ;const m=await loadMap('kz');const s=mapScene(m);KZ={m,s,markers:{}};return KZ}
async function getRegion(sp){
 if(built['map_'+sp.id])return built['map_'+sp.id];
 const m=await loadMap(sp.region);const s=mapScene(m);const o={m,s,routes:[],dots:[],markers:[]};
 for(const r of sp.routes||[]){const l=fatLine(m.drape(r.ll,sp.region==='rail'||sp.region==='kz'?3:1.2,sp.region==='rail'?6:3),r.color,r.w,{dashed:!!r.dashed});s.add(l);o.routes.push([l,r])}
 for(const d of sp.dots||[]){let ll=d.ll;if(d.lrt){const pts=m.drape(G.LRT,1.2,2);const n=d.lrt;ll=null;const g=new THREE.Group();const {polyAt}=await import('./core.js');
   for(let i=0;i<n;i++){const p=polyAt(pts,i/(n-1));const o2=new THREE.Mesh(new THREE.SphereGeometry(2.6,14,10),new THREE.MeshBasicMaterial({color:0x0b1a2a}));o2.position.set(...p);g.add(o2);const o3=new THREE.Mesh(new THREE.SphereGeometry(1.8,14,10),new THREE.MeshBasicMaterial({color:0xffffff}));o3.position.set(...p);o3.renderOrder=7;g.add(o3)}
   s.add(g);o.dots.push([g,d]);continue}
  const g=dotsAt(m,ll,0xffffff,sp.region==='rail'?5:1.1,sp.region==='rail'?4:1.2);s.add(g);o.dots.push([g,d])}
 for(const mk of sp.markers||[]){const g=marker(m,mk.ll,0xe1251b,sp.region==='rail'?18:7);s.add(g);o.markers.push([g,mk])}
 built['map_'+sp.id]=o;return o}

function kzKeys(sp){const p=KZ.m.W3(...sp.site);const c=KZ.m.W3(...KZC);
 return [{t:sp.t0,target:c,dist:2900,yaw:0,pitch:66},{t:sp.tSwitch,target:p,dist:sp.region==='rail'?900:260,yaw:0,pitch:58}]}
function camLL(m,keys){return keys.map(k=>({t:k.t,target:k.target||m.W3(...k.ll),dist:k.dist,yaw:k.yaw,pitch:k.pitch}))}

async function renderMapPhase(sp,t){
 const labs=[];cam.fov=38;
 if(t<sp.tSwitch){
  const kz=await getKZ();if(!kz.markers[sp.id]){const g=marker(kz.m,sp.site,0xe1251b,sp.region==='rail'?30:12);kz.s.add(g);kz.markers[sp.id]=g}
  for(const k in kz.markers)kz.markers[k].visible=false;if(kz.fin)kz.fin.visible=false;
  const mk=kz.markers[sp.id];mk.userData.upd(t,eo(P(t,sp.t0+0.2,sp.t0+0.6)));
  camKeys(cam,kzKeys(sp),t);renderer.render(kz.s,cam);
  labels(cam,[{p:mk.userData.head,text:sp.path.at(-1),cls:'r',dx:0,dy:-60,a:P(t,sp.t0+0.4,sp.t0+0.7)}]);
 } else {
  const o=await getRegion(sp);
  for(const [l,r] of o.routes)drawPart(l,P(t,r.a,r.b));
  for(const [g,d] of o.dots)g.visible=t>=d.t;
  for(const [g,mk] of o.markers)g.userData.upd(t,eo(P(t,mk.t,mk.t+0.4)));
  camKeys(cam,camLL(o.m,sp.keys),t);renderer.render(o.s,cam);
  for(const l of sp.labels||[])labs.push({p:o.m.W3(...l.ll,2),text:l.text,cls:l.cls,dx:l.dx,dy:l.dy,a:P(t,l.t0,l.t0+0.3)*(1-P(t,l.t1-0.15,l.t1))});
  labels(cam,labs);
 }
}
async function renderBuild(sp,t){
 if(!built[sp.id]){built[sp.id]=await BUILDS[sp.build]({cam,sp,loadMap})}
 const b=built[sp.id];cam.fov=56;const r=b.upd(t)||{};renderer.render(b.scene,cam);labels(cam,r.labels||[]);
 b.chip=r.chip;
}
// ---------- hook & final ----------
async function renderHook(t){
 const sp=S[0];cam.fov=t<6.3?56:38;
 if(t<6.3){if(!built.hook)built.hook=await BUILDS.hook({cam,loadMap});const b=built.hook;const r=b.upd(t);renderer.render(b.scene,cam);labels(cam,r.labels||[]);setHTML('chips',r.chip?`<div class="chip r">${r.chip}</div>`:'');setHTML('center','');}
 else{const kz=await getKZ();for(const k in kz.markers)kz.markers[k].visible=false;if(kz.fin)kz.fin.visible=false;
  const c=KZ.m.W3(67,54.2);camKeys(cam,[{t:6.3,target:c,dist:1900,yaw:-25,pitch:46},{t:8,target:c,dist:2900,yaw:0,pitch:66}],t);renderer.render(kz.s,cam);labels(cam,[]);
  setHTML('chips','');
  setHTML('center','');}
 setHTML('hdr','');titr([],t);
}
async function renderFinal(t){
 const kz=await getKZ();cam.fov=38;
 if(!kz.fin){kz.fin=new THREE.Group();kz.s.add(kz.fin);
  const add=(ll,c,w)=>{const l=fatLine(kz.m.drape(ll,4,3),c,w);kz.fin.add(l);return l};
  add(G.RAIL_NEW1,0xe1251b,5);add(G.RAIL_OLD,0xd8d8d8,3);add(G.RAIL_NEW2,0xe1251b,5);
  add(G.BAKAD,0xffb020,4);add(G.LRT,0x1fa2ff,4);add(G.METRO.map(s=>[s[1],s[2]]),0xe1251b,4);
  kz.finM=Object.keys(G.SITES).map(k=>{const g=marker(kz.m,G.SITES[k],0xe1251b,13);kz.fin.add(g);return [k,g]});}
 for(const k in kz.markers)kz.markers[k].visible=false;kz.fin.visible=true;
 const c=kz.m.W3(...KZC);
 camKeys(cam,[{t:111,target:c,dist:1500,yaw:0,pitch:62},{t:114,target:c,dist:2800,yaw:0,pitch:80},{t:120,target:c,dist:2850,yaw:0,pitch:80}],t);
 kz.finM.forEach(([k,g],i)=>g.userData.upd(t,eo(P(t,111.3+i*0.22,111.6+i*0.22))));
 renderer.render(kz.s,cam);
 const NM={rail:['4 Жезқазған–Бейнеу',180,420],mosque:['8 Бас мешіт',330,360],adp:['9 Abu Dhabi Plaza',560,420],lrt:['10 Tarlan Astana',720,360],semey:['6 Семей',840,470],bukh:['7 Бұқтырма',830,540],
  koksaray:['2 Көксарай',190,1060],metro:['1 Алматы метросы',420,1125],bakad:['5 ҮАААЖ',640,1060],moinak:['3 Мойнақ СЭС',820,1125]};
 const labs=Object.keys(G.SITES).map((k,i)=>{const s=proj(cam,kz.m.W3(...G.SITES[k],8));const [txt,x,y]=NM[k];
  return{p:kz.m.W3(...G.SITES[k],8),text:txt,cls:'',dx:x-s.x,dy:y-s.y,a:P(t,113.4+i*0.15,113.7+i*0.15)*(1-P(t,115.6,116))}});
 labels(cam,labs);
 const e=$('end');const k=eo(P(t,115.8,116.4));e.style.opacity=k;e.style.transform=`translateY(${(1-k)*30}px)`;
 setHTML('hdr',t<115.8?'<span class="num">35</span><span class="name">10 құрылыс картада</span><div class="path">Алматы мен Астанадағы нысандар — ілеспе сызықпен</div>':'');fade($('hdr'),1-P(t,115.5,115.8));
 setHTML('chips',t<115.8?'<div class="chip y">Бағыт сызбалары</div>':'');setHTML('center','');titr([],t);
}

// ---------- intro ----------
async function renderIntro(T){
 const kz=await getKZ();for(const k in kz.markers)kz.markers[k].visible=false;if(kz.fin)kz.fin.visible=false;cam.fov=38;
 const c=kz.m.W3(...KZC),I=TM.I;
 camKeys(cam,[{t:0,target:c,dist:2900,yaw:-14,pitch:72},{t:I,target:c,dist:2150,yaw:5,pitch:58}],T);renderer.render(kz.s,cam);labels(cam,[]);
 setHTML('hdr','');setHTML('chips','');titr([],T);setHTML('sub','');$('photo').style.display='none';
 const k1=eo(P(T,0.35,1.0)),k2=eo(P(T,2.3,2.9)),out=1-P(T,I-0.35,I);
 setHTML('center',`<div id="it1" style="font:800 50px/1.1 M;color:#ffe9a0;letter-spacing:1px;text-shadow:0 4px 20px rgba(0,0,0,.8)">Тәуелсіздіктің 35 жылы</div><div id="it2" style="font:800 70px/1.04 M;margin-top:20px;text-shadow:0 4px 24px rgba(0,0,0,.8)">Қазақстанды<br>өзгерткен<br><span style="color:#ff4a3d">10 құрылыс</span></div>`);
 const C=$('center');C.style.top='1120px';C.style.opacity=out;C.style.transform='';
 $('it1').style.opacity=k1;$('it1').style.transform=`translateY(${(1-k1)*24}px)`;$('it2').style.opacity=k2;$('it2').style.transform=`scale(${0.92+0.08*k2})`;
 $('end').style.opacity=0;
 $('flash').style.opacity=0.85*(1-P(T,0,0.5))+0.85*clamp(1-Math.abs(T-I)/0.12);
}
// ---------- frame ----------
window.renderFrame=async T=>{
 if(T<TM.I){await renderIntro(T);renderer.getContext().finish();return true}
 const t=toU(T);$('center').style.top='330px';
 const sp=S.find(s=>t>=s.t0&&t<s.t1)||S.at(-1);
 $('end').style.opacity=0;$('center').style.opacity=sp.id==='hook'?$('center').style.opacity:0;
 if(sp.custom==='hook')await renderHook(t);
 else if(sp.custom==='final')await renderFinal(t);
 else{
  if(t<sp.tMapEnd)await renderMapPhase(sp,t);else await renderBuild(sp,t);
  header(sp,t);chips(sp,t);if(built[sp.id]&&built[sp.id].chip&&t>=sp.tMapEnd)setHTML('chips',`<div class="chip a">${built[sp.id].chip}</div>`);titr(adjT(sp),t);
 }
 photo(sp,t);subs(T);
 // flash dips at cuts
 const cuts=[2.4,4.8,6.3,...S.filter(s=>s.tSwitch).flatMap(s=>[s.tSwitch,s.tMapEnd]),...S.map(s=>s.t0)];
 let f=0;for(const c of cuts)f=Math.max(f,1-Math.abs(t-c)/0.12);$('flash').style.opacity=clamp(f)*0.85;
 renderer.getContext().finish();
 return true;
};
await document.fonts.load('800 40px M','ӘҒҚҢӨҰҮІҺ');await document.fonts.load('700 40px M','ӘҒҚҢӨҰҮІҺ');await document.fonts.load('600 40px M','ӘҒҚҢӨҰҮІҺ');
await document.fonts.ready;
window.ready=true;
