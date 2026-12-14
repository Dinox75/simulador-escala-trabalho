import {dayStore} from "./day-store.mjs";
import {addCalendarDays,dateKey,clock,shortDate,dayInfo,findNextOff} from "./escala-clara-core.mjs";
const panel=document.querySelector("#plain-overview");
const storage=dayStore({getItem:key=>localStorage.getItem(key),setItem:(key,value)=>localStorage.setItem(key,value)});
let animated=false;
function card(type,date,label,sub,tone,at=null){
 const button=panel.querySelector(`[data-plain-day="${type}"]`);
 button.querySelector("strong").textContent=label;
 button.querySelector("span").textContent=sub;
 button.dataset.tone=tone||"";
 button.disabled=!date;
 button.dataset.value=date?dateKey(date)+(at==null?"":"T"+clock(at)):"";
}
window.addEventListener("escalou:calendar-ready",({detail})=>{
 const {spec,scope,legacyScope}=detail;
 const core=window.ScaleCalendarCore;
 const now=new Date(), tomorrow=addCalendarDays(now,1);
 const get=d=>storage.get(scope,dateKey(d),legacyScope);
 for(const [id,day] of [["today",now],["tomorrow",tomorrow]]){
  const info=dayInfo(core,spec,day,get(day));
  card(id,day,info.label,`${shortDate(day)} · ${info.description}`,info.tone);
 }
 const next=findNextOff(core,spec,now,get);
 if(next){
  const date=shortDate(next.date), hours=spec.type==="ciclo_horas";
  card("off",next.date,date,next.at!==null?"A partir de "+clock(next.at):next.info.description,"off",
    hours?(next.at??(next.info.offAt||0)):null);
 } else card("off",null,"Não encontrada","Confira se você adicionou folgas","");
 document.querySelector("#plain-notice").textContent=spec.type==="ciclo_horas"
  ?"No plantão, o calendário mostra a situação no horário escolhido. Toque no dia para ver os períodos."
  :"Compare com a escala da empresa. Toque no mês para ajustar um dia ou escrever uma observação.";
 panel.hidden=false;
 if(!animated && window.gsap && matchMedia("(prefers-reduced-motion: no-preference)").matches){
  animated=true; window.gsap.from(panel.querySelectorAll("button"),{y:8,opacity:.7,duration:.24,stagger:.045,clearProps:"transform,opacity"});
 }
});
panel.addEventListener("click",event=>{
 const button=event.target.closest("[data-plain-day]");
 if(!button?.dataset.value)return;
 const input=document.querySelector("#reviewDate");
 input.value=input.type==="datetime-local"&&!button.dataset.value.includes("T")
  ?button.dataset.value+"T"+clock(new Date().getHours()*60+new Date().getMinutes()):button.dataset.value;
 document.querySelector("#reviewDateForm").requestSubmit();
 const heading=document.querySelector("#resultTitle");
 heading.setAttribute("tabindex","-1");
 heading.focus();
});
