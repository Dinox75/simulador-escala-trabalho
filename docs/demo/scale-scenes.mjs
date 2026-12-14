const track=document.querySelector("#modelButtons");
const guide=document.querySelector("#guideModels");
const tools=document.querySelector(".scale-picker-tools");
const indicator=tools.querySelector(".scale-picker-status");
const backdrop=document.querySelector(".scene-backdrop");
const layers=[document.createElement("span"),document.createElement("span")];
backdrop.append(...layers);
const reduced=matchMedia("(prefers-reduced-motion: reduce)");
const scenes=new Set(["rotating","admin","hours","alternative","options"]);
const cue={rotating:"Turnos que se repetem",admin:"5 × 2",hours:"12 × 36",alternative:"Folgas fixas",options:"Configuração sob medida"};
const requested=new URLSearchParams(location.search).get("flow");
let layer=0, cards=[], offered=0, chosen=scenes.has(requested)?requested:null, theme, before, after, tween, settle, resizing;
function skin(type){
 if(!scenes.has(type)||theme===type)return;
 theme=type;
 const old=layers[layer];layer=1-layer;
 layers[layer].dataset.scene=type;
 document.body.dataset.scene=type;
 layers[layer].classList.add("is-visible");old.classList.remove("is-visible");
}
function show(card){
 const type=card?.dataset.scene;
 if(!type)return;
 skin(type);
 const index=cards.findIndex(item=>item.dataset.scene===type);
 if(index<0)return;
 offered=index;
 cards.forEach(item=>item.toggleAttribute("data-in-view",item===cards[index]));
 const value=`${index+1} de ${cards.length}`;
 if(indicator.textContent!==value)indicator.textContent=value;
}
function clone(card){
 const ghost=document.createElement("div");
 ghost.className="model-button is-ghost";
 ghost.dataset.scene=card.dataset.scene;
 ghost.setAttribute("aria-hidden","true");
 ghost.inert=true;
 ghost.append(...[...card.children].map(child=>child.cloneNode(true)));
 return ghost;
}
const offset=card=>card.offsetLeft-(track.clientLeft||0)-2;
function jump(card){track.scrollLeft=offset(card)}
function rebuild(){
 const fresh=[...track.querySelectorAll("button[data-guide-flow]")];
 if(fresh.length<2||fresh.every((card,i)=>card===cards[i]))return;
 tween?.kill();tween=null;track.classList.remove("is-tweening");
 track.querySelectorAll(".is-ghost").forEach(node=>node.remove());
 cards=fresh;
 cards.forEach(card=>{
  const type=card.dataset.guideFlow;
  card.dataset.scene=type;
  const tag=document.createElement("span");
  tag.className="card-detail";tag.textContent=cue[type];tag.setAttribute("aria-hidden","true");
  card.append(tag);
 });
 before=clone(cards.at(-1));after=clone(cards[0]);
 track.prepend(before);track.append(after,clone(cards[1]),clone(cards[2]));
 tools.hidden=false;
 if(!guide.hidden){
  const target=cards.find(c=>c.dataset.scene===chosen)||cards[offered]||cards[0];
  jump(target);show(target);
 }else if(chosen) skin(chosen);
}
function closest(){
 if(!cards.length)return;
 return [before,...cards,after].reduce((best,c)=>Math.abs(offset(c)-track.scrollLeft)<Math.abs(offset(best)-track.scrollLeft)?c:best);
}
function finish(){
 if(guide.hidden||!cards.length||tween)return;
 const target=closest();
 if(target===before||target===after){
  const real=target===before?cards.at(-1):cards[0];
  jump(real);show(real);
 }else show(target);
}
function step(direction){
 if(guide.hidden||!cards.length)return;
 clearTimeout(settle);
 if(tween){tween.kill();jump(cards[offered])}
 const next=offered+direction;
 const real=cards[(next+cards.length)%cards.length];
 const target=next<0?before:next>=cards.length?after:real;
 show(real);
 const end=()=>{
  tween=null;
  jump(real);
  track.classList.remove("is-tweening");
 };
 if(reduced.matches||!window.gsap){end();return}
 track.classList.add("is-tweening");
 tween=window.gsap.to(track,{scrollLeft:offset(target),duration:.48,ease:"power2.inOut",overwrite:true,onComplete:end,onInterrupt:()=>{
  tween=null;track.classList.remove("is-tweening");
 }});
}
guide.addEventListener("click",event=>{
 const card=event.target.closest("button[data-guide-flow]");
 if(!card)return;
 chosen=card.dataset.guideFlow;
 show(card);
},true);
track.addEventListener("focusin",event=>{
 const card=event.target.closest("button[data-guide-flow]");
 if(card)show(card);
});
track.addEventListener("pointerover",event=>{
 if(event.pointerType!=="mouse")return;
 const card=event.target.closest("button[data-guide-flow]");
 if(card)skin(card.dataset.scene);
});
track.addEventListener("pointerleave",()=>{if(!guide.hidden&&cards.length)skin(cards[offered].dataset.scene)});
track.addEventListener("pointerdown",event=>{
 if(!tween)return;
 tween.kill();
 if(event.pointerType!=="mouse")return;
 // Keep the card under the pointer until the click finishes.
 track.classList.add("is-tweening");
 function release(){
  window.removeEventListener("pointerup",release);
  window.removeEventListener("pointercancel",release);
  setTimeout(()=>{if(!tween)track.classList.remove("is-tweening")},0);
 }
 window.addEventListener("pointerup",release,{once:true});
 window.addEventListener("pointercancel",release,{once:true});
},{passive:true});
track.addEventListener("scroll",()=>{
 if(guide.hidden||tween)return;
 clearTimeout(settle);settle=setTimeout(finish,115);
},{passive:true});
tools.addEventListener("click",event=>{
 const button=event.target.closest("[data-swipe]");
 if(button)step(Number(button.dataset.swipe));
});
track.addEventListener("keydown",event=>{
 if(!["ArrowLeft","ArrowRight"].includes(event.key))return;
 event.preventDefault();
 if(event.target!==track) track.focus({preventScroll:true});
 step(event.key==="ArrowRight"?1:-1);
});
new MutationObserver(rebuild).observe(track,{childList:true});
new MutationObserver(()=>{
 if(!guide.hidden&&cards.length){
  const target=cards.find(c=>c.dataset.scene===chosen)||cards[offered]||cards[0];
  jump(target);show(target);
 }
}).observe(guide,{attributes:true,attributeFilter:["hidden"]});
window.addEventListener("resize",()=>{
 clearTimeout(resizing);
 resizing=setTimeout(()=>{if(!guide.hidden&&cards.length)jump(cards[offered])},130);
});
reduced.addEventListener("change",()=>{tween?.kill();finish()});
rebuild();
