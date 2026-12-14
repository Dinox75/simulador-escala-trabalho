import {loadEngine} from "./capa.js?v=movimento2";
const reduced=matchMedia("(prefers-reduced-motion: reduce)");
const fine=matchMedia("(hover: hover) and (pointer: fine)");
const preference=document.querySelector("#motion-choice");
let loaded, textObserver, clean=[], started=0;
const enabled=()=>!reduced.matches && preference.value!=="off";
function getSplit(){
 if(window.SplitText)return Promise.resolve();
 return new Promise((resolve,reject)=>{
  const script=document.createElement("script");
  script.src=new URL("../../demo/vendor/SplitText.min.js",import.meta.url).href;
  script.onload=resolve;script.onerror=reject;document.head.append(script);
 });
}
function reconcile(){
 const run=++started;
 textObserver?.disconnect();
 clean.forEach(fn=>fn()); clean=[];
 if(!enabled())return;
 loaded ||= loadEngine().then(()=>getSplit().catch(()=>{})).catch(()=>{loaded=null});
 loaded.then(()=>{
  if(run!==started || !enabled() || !window.gsap)return;
  const gsap=window.gsap;
  if(window.SplitText){
   gsap.registerPlugin(window.SplitText);
   const replay=(heading)=>{
    if(heading.dataset.escPlayed)return;
    heading.dataset.escPlayed="true";
    const label=heading.getAttribute("aria-label");
    const split=window.SplitText.create(heading,{type:"lines",tag:"span",linesClass:"esc-reveal-line",aria:"auto"});
    heading.setAttribute("aria-label",label);
    const release=()=>split.revert();
    const animation=gsap.from(split.lines,{rotationX:-72,y:22,opacity:0,transformOrigin:"50% 55% -80px",duration:.72,stagger:.13,ease:"power3.out",onComplete:release});
    clean.push(()=>{animation.kill();release()});
   };
   const headings=[...document.querySelectorAll("[data-esc-reveal]")];
   if("IntersectionObserver" in window){
    textObserver=new IntersectionObserver(entries=>entries.forEach(e=>{
     if(e.isIntersecting){textObserver.unobserve(e.target);replay(e.target)}
    }),{threshold:.25});
    headings.forEach(h=>textObserver.observe(h));
   }
  }
  if(!fine.matches)return;
  for(const zone of document.querySelectorAll(".download-magnet")){
   const link=zone.querySelector("a"), label=zone.querySelector(".download-label");
   const tracking=e=>{
    if(e.pointerType!=="mouse")return;
    const box=zone.getBoundingClientRect();
    const x=gsap.utils.clamp(-13,13,(e.clientX-box.left-box.width/2)*.28);
    const y=gsap.utils.clamp(-9,9,(e.clientY-box.top-box.height/2)*.42);
    gsap.to(link,{x,y,rotation:x*.19,duration:.3,ease:"power3.out",overwrite:true});
    gsap.to(label,{x:x*.29,y:y*.27,duration:.32,ease:"power3.out",overwrite:true});
   };
   const settle=()=>{
    gsap.to(link,{x:0,y:0,rotation:0,duration:.64,ease:"elastic.out(1,.46)",overwrite:true});
    gsap.to(label,{x:0,y:0,duration:.52,ease:"elastic.out(1,.55)",overwrite:true});
   };
   zone.addEventListener("pointermove",tracking);zone.addEventListener("pointerleave",settle);
   clean.push(()=>{
    zone.removeEventListener("pointermove",tracking);zone.removeEventListener("pointerleave",settle);
    gsap.killTweensOf([link,label]);gsap.set([link,label],{clearProps:"transform"});
   });
  }
 });
}
preference.addEventListener("change",reconcile);
reduced.addEventListener("change",reconcile);
fine.addEventListener("change",reconcile);
reconcile();
