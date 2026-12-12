const at=(offset,hour=12)=>new Date(2027,2,1+offset,hour);
const clock=n=>String(Math.floor(n/60)).padStart(2,'0')+'h'+(n%60?String(n%60).padStart(2,'0'):'');
export function demoWeek(model,core){
 return Array.from({length:7},(_,i)=>{
  const date=at(i);
  let periods;
  if(model==='12x36'){
   periods=core.cycleHoursSegments(at(0,6),date,12,36).filter(p=>p.status==='Trabalhando').map(p=>clock(p.startMinute)+' às '+clock(p.endMinute));
  }else{
   periods=core.rotativeStatus(at(0),date,['Trabalho','Trabalho','Trabalho','Trabalho','Trabalho','Folga','Folga'])==='Folga'?[]:['08h às 17h'];
  }
  return {date,working:periods.length>0,periods};
 });
}
