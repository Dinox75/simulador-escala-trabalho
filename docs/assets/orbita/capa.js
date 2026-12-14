import {demoWeek} from './demo.mjs';
const $=selector=>document.querySelector(selector);
const weekday=new Intl.DateTimeFormat('pt-BR',{weekday:'long'});
const dateFmt=new Intl.DateTimeFormat('pt-BR',{weekday:'long',day:'numeric',month:'long'});
const week=$('#week');
let model='5x2',index=0,days=[],desktopTrigger;
let sceneChoice='auto';
function setScene(){
 const day=days[index];
 $('#demo').dataset.scene=sceneChoice==='auto'?(day?.working?'morning':'off'):sceneChoice;
 $('.week-sky').style.setProperty('--orbit-look',String(index/3-1));
}
for(const b of document.querySelectorAll('[data-scene-choice]')){
 b.addEventListener('click',()=>{
  sceneChoice=b.dataset.sceneChoice;
  for(const option of document.querySelectorAll('[data-scene-choice]'))option.setAttribute('aria-pressed',String(option===b));
  setScene();
 });
}

function selectDay(i){
 index=i;
 const d=days[i];
 $('#selected-date').textContent=dateFmt.format(d.date);
 $('#selected-result').textContent=d.working?'Você trabalha das '+d.periods.join(' e '):'Você está de folga';
 const next=days.slice(i+1).find(day=>!day.working);
 $('#next-break').textContent=next?'Próxima folga: '+dateFmt.format(next.date)+'.':'Você chegou ao fim da semana de exemplo.';
 setScene();
 $('#day-result').classList.toggle('is-off',!d.working);
 [...week.children].forEach((button,k)=>button.setAttribute('aria-pressed',String(k===index)));
}
function paint(){
 days=demoWeek(model,window.ScaleCalendarCore);
 week.replaceChildren(...days.map((d,i)=>{
  const button=document.createElement('button');
  button.type='button';
  button.setAttribute('aria-label',dateFmt.format(d.date)+': '+(d.working?'trabalho, '+d.periods.join(' e '):'folga'));
  const short=document.createElement('span'),numeric=document.createElement('b'),state=document.createElement('span');
  short.textContent=weekday.format(d.date).slice(0,3);
  numeric.textContent=String(d.date.getDate()).padStart(2,'0');
  state.textContent=d.working?'Trab.':'Folga';
  button.classList.toggle('is-off',!d.working);
  button.append(short,numeric,state);
  button.addEventListener('click',()=>selectDay(i));
  return button;
 }));
 selectDay(index);
}
for(const button of document.querySelectorAll('[data-model]')){
 button.addEventListener('click',()=>{
  model=button.dataset.model;
  for(const button of document.querySelectorAll('[data-model]'))button.setAttribute('aria-pressed',String(button.dataset.model===model));
  paint();
 });
}
paint();

for(const a of document.querySelectorAll('a[href="#demo"]')){
 a.addEventListener('click',event=>{
  event.preventDefault();
  if(a.dataset.try)$('[data-model="'+a.dataset.try+'"]').click();
  if(desktopTrigger){
   window.scrollTo({top:desktopTrigger.end,behavior:'instant'});
  }else{
   $('#demo').scrollIntoView({block:'center',behavior:'instant'});
  }
  $('#demo-title').focus({preventScroll:true});
 });
}
const motion=matchMedia('(prefers-reduced-motion: no-preference)');
function loadScript(src){
 return new Promise((resolve,reject)=>{
  const script=document.createElement('script');
  script.src=new URL(src,import.meta.url).href;script.onload=resolve;script.onerror=reject;document.head.append(script);
 });
}
const settings=$('#cover-motion'),choice=$('#motion-choice'),motionStatus=$('#motion-status');
const motionKey='escalou.orbita.scroll-motion.v1';
const modes=new Set(['system','on','off']);
let mode='system',loadMotion,motionSession,nearby=false;
try{const saved=localStorage.getItem(motionKey);if(modes.has(saved))mode=saved}catch{}
choice.value=mode;settings.hidden=false;
const allowZoom=()=>mode!=='off'&&motion.matches;
function setMotionStatus(message){
 motionStatus.hidden=!message;motionStatus.textContent=message||'';
}
function syncMotion(){
 if(!allowZoom()){motionSession?.revert();motionSession=null;return}
 if(!(nearby||mode==='on')||motionSession)return;
 if(!loadMotion){
  loadMotion=loadEngine().then(()=>{
   if(allowZoom()&&!motionSession)configureMotion();
  }).catch(()=>{
   loadMotion=null;
   if(allowZoom())setMotionStatus('Não foi possível carregar a animação. Tente novamente ao reabrir a página.');
  });
 }else loadMotion.then(()=>{if(allowZoom()&&!motionSession&&window.gsap&&window.ScrollTrigger&&window.Flip)configureMotion()});
}
choice.addEventListener('change',()=>{
 if(!modes.has(choice.value))return;
 mode=choice.value;
 setMotionStatus('');
 try{
  if(mode==='system')localStorage.removeItem(motionKey);
  else localStorage.setItem(motionKey,mode);
 }catch{setMotionStatus('A escolha vale só até fechar esta página.')}
 syncMotion();
});
motion.addEventListener('change',syncMotion);
let enginePromise;
async function loadEngine(){
 if(!enginePromise) enginePromise=(async()=>{
  if(!window.gsap) await loadScript('../../demo/vendor/gsap.min.js');
  await Promise.all([loadScript('../../demo/vendor/ScrollTrigger.min.js'),loadScript('../../demo/vendor/Flip.min.js')]);
 })().catch(error=>{enginePromise=null;throw error});
 return enginePromise;
}
export {loadEngine};
function configureMotion(){
 const {gsap,ScrollTrigger,Flip}=window;
 gsap.registerPlugin(ScrollTrigger,Flip);
 motionSession=gsap.matchMedia();
 motionSession.add({
  desktop:'(min-width: 960px) and (min-height: 580px)',
  mobile:'(max-width: 959px), (max-height: 579px)'
 },context=>{
  const desktop=context.conditions.desktop;
  const mosaic=$('#mosaic'),tiles=mosaic.querySelectorAll('.tile');
  function endLayout(){
   mosaic.classList.add('is-expanded');
   const state=Flip.getState(tiles);
   mosaic.classList.remove('is-expanded');
   return state;
  }
  let flip,timeline,trigger;
  function prepare(){
   if(timeline){
    trigger.kill(true);timeline.revert();flip.revert();
   }
   flip=Flip.to(endLayout(),{simple:true,ease:'expoScale(1, 2)'});
   timeline=gsap.timeline({scrollTrigger:{
    trigger:mosaic,
    start:desktop?'top top':'top 88%',
    end:desktop?'+=90%':'top 23%',
    scrub:true,
    onUpdate:self=>$('.week-sky').style.setProperty('--orbit-progress',self.progress.toFixed(3)),
    pin:desktop?mosaic.parentElement:false,
    anticipatePin:desktop?1:0
   }}).add(flip);
   trigger=timeline.scrollTrigger;
   desktopTrigger=desktop?trigger:null;
  }
  prepare();
  document.documentElement.classList.toggle('has-scroll-motion',desktop);
  const resized=context.add(null,()=>{prepare();ScrollTrigger.refresh()});
  let timer;
  function resize(){clearTimeout(timer);timer=setTimeout(resized,140)}
  window.addEventListener('resize',resize);
  return ()=>{
   clearTimeout(timer);window.removeEventListener('resize',resize);
   $('.week-sky').style.removeProperty('--orbit-progress');
   desktopTrigger=null;document.documentElement.classList.remove('has-scroll-motion');
  };
 });
}
if('IntersectionObserver' in window){
 const io=new IntersectionObserver(entries=>{if(entries.some(e=>e.isIntersecting)){nearby=true;syncMotion();io.disconnect()}},{rootMargin:'150px'});
 io.observe($('#mosaic'));
}else nearby=true;
syncMotion();

const strip=$('#story-strip'),previous=$('#story-prev'),next=$('#story-next'),play=$('#story-play');
const cards=[...strip.children];
for(const card of cards){
 const clone=card.cloneNode(true);
 clone.classList.add('story-clone');
 clone.setAttribute('aria-hidden','true');
 clone.querySelectorAll('a').forEach(link=>link.tabIndex=-1);
 strip.append(clone);
}
let storyTimer, visible=false, stopped=false, over=false, swiping=false;
const cycleWidth=()=>strip.children[cards.length].offsetLeft-cards[0].offsetLeft;
const canAuto=()=>motion.matches;
function updatePlay(){
 play.hidden=!canAuto();
 play.textContent=stopped?'Reproduzir':'Pausar';
}
function scheduleStory(){
 clearTimeout(storyTimer);
 if(!visible||!canAuto()||stopped||over||swiping||strip.contains(document.activeElement)||document.hidden)return;
 storyTimer=setTimeout(()=>{stepStory(1);scheduleStory()},4500);
}
function stepStory(direction){
 const width=cards[1].offsetLeft-cards[0].offsetLeft,loop=cycleWidth();
 if(!width||!loop)return;
 if(direction<0&&strip.scrollLeft<2)strip.scrollLeft=loop;
 const target=Math.max(0,Math.min(strip.scrollWidth-strip.clientWidth,strip.scrollLeft+direction*width));
 if(canAuto()&&window.gsap){
  strip.classList.add('gsap-sliding');
  const finish=()=>strip.classList.remove('gsap-sliding');
  gsap.to(strip,{scrollLeft:target,duration:.52,ease:'power2.inOut',overwrite:true,onComplete:finish,onInterrupt:finish});
 }else strip.scrollBy({left:direction*width,behavior:canAuto()?'smooth':'instant'});
}
play.addEventListener('click',()=>{stopped=!stopped;updatePlay();scheduleStory()});
previous.addEventListener('click',()=>{stepStory(-1);scheduleStory()});
next.addEventListener('click',()=>{stepStory(1);scheduleStory()});
let settle;
strip.addEventListener('scroll',()=>{
 clearTimeout(settle);
 settle=setTimeout(()=>{
  const loop=cycleWidth();
  if(loop>0&&strip.scrollLeft>=loop-1)strip.scrollLeft=Math.max(0,strip.scrollLeft-loop);
 },125);
},{passive:true});
strip.addEventListener('pointerenter',event=>{if(event.pointerType==='mouse'){over=true;scheduleStory()}});
strip.addEventListener('pointerleave',()=>{over=false;scheduleStory()});
strip.addEventListener('pointerdown',()=>{window.gsap?.killTweensOf(strip);swiping=true;scheduleStory()},{passive:true});
for(const type of ['pointerup','pointercancel'])window.addEventListener(type,()=>{if(swiping){swiping=false;scheduleStory()}},{passive:true});
strip.addEventListener('focusin',scheduleStory);strip.addEventListener('focusout',()=>setTimeout(scheduleStory,0));
document.addEventListener('visibilitychange',scheduleStory);
motion.addEventListener('change',()=>{updatePlay();scheduleStory()});
if('IntersectionObserver' in window){
 new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;scheduleStory()},{threshold:.4}).observe(strip);
}
previous.parentElement.hidden=false;
updatePlay();
