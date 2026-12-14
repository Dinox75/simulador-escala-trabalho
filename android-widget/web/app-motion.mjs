import {dayStore, labels} from './day-store.mjs';
import {dateKey} from './escala-clara-core.mjs';

const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const palette={
 morning:{name:'Manhã',photo:'options',sub:'O dia começa'}, afternoon:{name:'Tarde',photo:'admin',sub:'Turno da tarde'},
 night:{name:'Noite',photo:'rotating',sub:'Enquanto a cidade descansa'}, off:{name:'Folga',photo:'alternative',sub:'Tempo para você'},
 vacation:{name:'Férias',photo:'alternative',sub:'Tempo para você'}, work:{name:'Trabalho',photo:'hours',sub:'Dia de trabalho'},
 neutral:{name:'Antes da referência',photo:null,sub:'Dia apenas projetado'}
};
const toneOf={Manhã:'morning',Tarde:'afternoon',Noite:'night',Folga:'off',Férias:'vacation'};
const dateFormat=new Intl.DateTimeFormat('pt-BR',{weekday:'long',day:'numeric',month:'long'});
const gsap=window.gsap;

function mountWeek(){
 const grid=document.querySelector('#calendarGrid');
 if(!grid)return;
 const panel=document.createElement('div');
 panel.id='apk-week-art';panel.hidden=true;
 panel.innerHTML=`<div class="apk-week-artwork" aria-hidden="true"><div class="apk-week-sky"></div>
   <img class="apk-week-photo" alt="" decoding="async"><div class="apk-week-orbit"></div>
   <svg class="apk-week-horizon" viewBox="0 0 480 168" preserveAspectRatio="xMidYMax slice" focusable="false" aria-hidden="true">
    <path d="M0 145 110 104l57 23 70-29 51 17 75-34 117 30v57H0Z" fill="currentColor" opacity=".55"/>
    <path d="M0 151q105-26 217-11t263-25v53H0Z" fill="currentColor"/>
   </svg></div>
   <div class="apk-week-caption"><span class="apk-week-date"></span><strong class="apk-week-status"></strong><small class="apk-week-context"></small></div>`;
 grid.before(panel);
 const layer=panel.querySelector('.apk-week-artwork'), picture=panel.querySelector('img'), sky=panel.querySelector('.apk-week-sky');
 const caption=panel.querySelector('.apk-week-caption');
 const date=panel.querySelector('.apk-week-date'),statusLabel=panel.querySelector('.apk-week-status'),context=panel.querySelector('.apk-week-context');
 const store=dayStore(localStorage);
 let visualKey, photoKey, sequence=0, frame=0;

 function updateDepth(){
  frame=0;
  const bounds=panel.getBoundingClientRect(),height=window.innerHeight;
  if(panel.hidden||bounds.bottom<0||bounds.top>height)return;
  const value=reduced.matches?0:Math.max(-1,Math.min(1,((height*.5)-(bounds.top+bounds.height*.5))/(height*.5)));
  panel.style.setProperty('--week-depth',String(Math.round(value*100)/100));
 }
 function queueDepth(){if(!frame)frame=requestAnimationFrame(updateDepth);}
 window.addEventListener('scroll',queueDepth,{passive:true});
 window.addEventListener('resize',queueDepth,{passive:true});
 reduced.addEventListener?.('change',queueDepth);

 window.addEventListener('escalou:calendar-ready',({detail})=>{
  const {scope,legacyScope,spec,selectedDate}=detail;
  if(grid.dataset.view!=='7'){panel.hidden=true;visualKey=undefined;return;}
  const override=store.get(scope,selectedDate,legacyScope);
  const before=selectedDate<dateKey(spec.confirmedFrom||spec.start);
  const actual=document.querySelector('#resultTitle').textContent.trim();
  const kind=before&&!override.status?'neutral':override.status||toneOf[actual]||'work';
  const art=palette[kind]||palette.work;
  const key=[kind,selectedDate,actual].join('|');
  let file=art.photo;
  if(kind==='work'&&actual==='Plantão')file='hours';
  if(visualKey!==key||panel.hidden){
   const moved=visualKey!==undefined;
   visualKey=key;
   panel.hidden=false;
   panel.dataset.tone=kind;
   date.textContent=dateFormat.format(new Date(selectedDate+'T12:00:00'));
   statusLabel.textContent=kind==='neutral'?art.name:labels[override.status]||actual;
   context.textContent=override.status?'Ajuste pessoal':art.sub;
   if(file!==photoKey||picture.hidden!==!file){
    photoKey=file;
    const request=++sequence;
    picture.hidden=true;picture.removeAttribute('src');
    if(file){
     const src=new URL('scale-art/'+file+'.webp',import.meta.url).href;
     const pending=new Image();
     pending.onload=()=>{
      if(request!==sequence)return;
      picture.src=src;picture.hidden=false;
      if(gsap&&!reduced.matches)gsap.fromTo(picture,{opacity:0},{opacity:.92,duration:.44,overwrite:true,clearProps:'opacity'});
     };
     pending.src=src;
    }
   }
   if(gsap&&!reduced.matches&&moved){
    gsap.fromTo(sky,{opacity:.45},{opacity:1,duration:.36,overwrite:true,clearProps:'opacity'});
    gsap.fromTo(caption,{opacity:.8,y:7},{opacity:1,y:0,duration:.25,ease:'power2.out',overwrite:true,clearProps:'opacity,transform'});
   }
  }
  queueDepth();
 });
}

const svgNS='http://www.w3.org/2000/svg';
function mountLiquid(){
 const nav=document.querySelector('.app-navigation'); if(!nav)return;
 const links=[...nav.querySelectorAll('a')]; if(links.length!==3)return;
 const indicator=document.createElementNS(svgNS,'svg');
 indicator.classList.add('apk-liquid');indicator.setAttribute('aria-hidden','true');indicator.setAttribute('focusable','false');
 indicator.innerHTML=`<defs><filter id="apkLiquidGel" x="-15%" y="-40%" width="130%" height="180%" color-interpolation-filters="sRGB">
 <feGaussianBlur in="SourceGraphic" stdDeviation="4" result="blur"/><feColorMatrix in="blur" mode="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 20 -9"/>
 </filter></defs><g><rect class="apk-liquid-main" rx="16"/><rect class="apk-liquid-tail" rx="16"/></g>`;
 nav.prepend(indicator);
 const group=indicator.querySelector('g'), main=indicator.querySelector('.apk-liquid-main'),tail=indicator.querySelector('.apk-liquid-tail');
 const itemKey=link=>link.dataset.appSection||link.textContent;
 let previous,animation;
 try{previous=sessionStorage.getItem('escalou-app-liquid')}catch{}
 function position(rect,x,y,w,h){
  rect.setAttribute('x',x);rect.setAttribute('y',y);rect.setAttribute('width',Math.max(0,w));rect.setAttribute('height',h);
 }
 function sync(animate=true){
  animation?.kill();
  const current=links.find(a=>a.getAttribute('aria-current')==='page');
  if(!current||!current.offsetWidth){indicator.hidden=true;nav.classList.remove('apk-has-liquid');return;}
  indicator.hidden=false;nav.classList.add('apk-has-liquid');
  indicator.setAttribute('viewBox',`0 0 ${nav.clientWidth} ${nav.clientHeight}`);
  const pad=3,h=Math.max(12,current.offsetHeight-2*pad),y=current.offsetTop+pad;
  const x=current.offsetLeft+pad,w=Math.max(16,current.offsetWidth-2*pad);
  const key=itemKey(current);const from=links.find(a=>itemKey(a)===previous);
  previous=key;
  try{sessionStorage.setItem('escalou-app-liquid',key)}catch{}
  const settle=()=>{group.removeAttribute('filter');position(main,x,y,w,h);position(tail,x,y,0,h);};
  if(!animate||!from||from===current||reduced.matches||!gsap){settle();return;}
  const start=from.offsetLeft+pad,d=x-start;
  const state={head:start,tail:start,stretch:0,trail:w*.79};
  function draw(){
   position(main,state.head-(d<0?state.stretch:0),y,w+state.stretch,h);
   position(tail,state.tail+(d>0?w*.2:0),y+4,state.trail,Math.max(10,h-8));
  }
  group.setAttribute('filter','url(#apkLiquidGel)');draw();
  animation=gsap.timeline({onComplete:settle});
  animation.to(state,{head:x,stretch:Math.min(Math.abs(d)*.32,36),duration:.29,ease:'power2.inOut',onUpdate:draw},0)
   .to(state,{tail:x,trail:0,duration:.42,ease:'power2.inOut',onUpdate:draw},.06)
   .to(state,{stretch:0,duration:.23,ease:'power3.out',onUpdate:draw},.29);
 }
 const observer=new MutationObserver(()=>sync());
 for(const link of links)observer.observe(link,{attributes:true,attributeFilter:['aria-current']});
 window.addEventListener('resize',()=>sync(false),{passive:true});
 reduced.addEventListener?.('change',()=>sync(false));
 sync();
}

// Listen before DOMContentLoaded, when the calendar renders its saved selection.
mountWeek();
if(document.readyState==='complete')mountLiquid();else window.addEventListener('load',mountLiquid,{once:true});
