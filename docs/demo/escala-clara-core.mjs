export const addCalendarDays=(d,n)=>new Date(d.getFullYear(),d.getMonth(),d.getDate()+n);
export const dateKey=d=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,"0"),String(d.getDate()).padStart(2,"0")].join("-");
export const clock=m=>String(Math.floor(m/60)).padStart(2,"0")+":"+String(m%60).padStart(2,"0");
const title={off:"Folga",vacation:"Férias",work:"Trabalho",morning:"Manhã",afternoon:"Tarde",night:"Noite"};
const dateFmt=new Intl.DateTimeFormat("pt-BR",{weekday:"short",day:"2-digit",month:"2-digit"});
export const shortDate=d=>dateFmt.format(d);
export function dayInfo(core,spec,day,override){
 const base=spec.confirmedFrom||spec.start;
 if(override?.status&&Object.hasOwn(title,override.status)){
  const label=title[override.status];return {label,description:"Ajuste pessoal",tone:label==="Folga"||label==="Férias"?"off":"work"};
 }
 if(dateKey(day)<dateKey(base))return {label:"Antes da referência",description:"Projeção não confirmada"};
 if(spec.type==="ciclo_horas"){
  const confirmedMinute=dateKey(day)===dateKey(spec.start)?spec.start.getHours()*60+spec.start.getMinutes():0;
  const segments=core.cycleHoursSegments(spec.start,day,spec.work,spec.off).filter(s=>s.endMinute>confirmedMinute);
  const work=segments.filter(s=>s.status==="Trabalhando");
  if(!work.length)return {label:"Folga",description:"Sem plantão neste dia",tone:"off",offAt:confirmedMinute};
  const endAtMidnight=m=>m===1440?"00:00 do dia seguinte":clock(m);
  return {label:"Plantão",tone:"work",description:work.slice(0,2).map(s=>clock(Math.max(s.startMinute,confirmedMinute))+" às "+endAtMidnight(s.endMinute)).join(" · ")+(work.length>2?" · ver horários":""),segments};
 }
 const status=spec.type==="turno_rotativo"?core.rotativeStatus(spec.start,day,spec.turns):core.cycleDaysStatus(spec.start,day,spec.work,spec.off);
 if(status==="Folga")return {label:"Folga",description:"Dia de descanso",tone:"off"};
 return {label:status==="Trabalhando"?"Trabalho":status,description:spec.type==="turno_rotativo"?"Horário não informado":"Dia de trabalho",tone:"work"};
}
export function findNextOff(core,spec,now,overrideFor) {
 const isHours=spec.type==="ciclo_horas";
 const today=addCalendarDays(now,0);
 const reference=addCalendarDays(spec.confirmedFrom||spec.start,0);
 const first=today<reference?reference:today;
 const limit=Math.max(370,Math.ceil(spec.work+spec.off)||0,spec.turns?.length||0);
 for(let i=0;i<=limit;i++){
  const date=addCalendarDays(first,i), override=overrideFor(date), info=dayInfo(core,spec,date,override);
  if(info.tone==="off"&&(i>0||first>today||isHours||info.description==="Ajuste pessoal"))return {date,info,at:null};
  if(isHours&&!override?.status){
   const earliest=dateKey(date)===dateKey(now)?now.getHours()*60+now.getMinutes():0;
   const segment=info.segments?.find(s=>s.status==="Folga"&&s.startMinute>earliest);
   if(segment)return {date,info,at:segment.startMinute};
  }
 }
 return null;
}
