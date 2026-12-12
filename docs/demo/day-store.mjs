export const labels={work:'Trabalho',off:'Folga',morning:'Manhã',afternoon:'Tarde',night:'Noite',vacation:'Férias'};
export function normalizeDay(record){
 const status=Object.hasOwn(labels,record?.status)?record.status:'';
 const note=typeof record?.note==='string'?record.note.trim().slice(0,240):'';
 return {status,note};
}
export function dayStore(storage){
 const key='escalou.orbita.day-edits.1';
 function read(){
  try{const data=JSON.parse(storage.getItem(key));return data&&typeof data==='object'&&!Array.isArray(data)?data:{}}catch{return {}}
 }
 return {
  get(scope,date){return normalizeDay(read()[JSON.stringify([scope,date])])},
  set(scope,date,record){
   const data=read(), entry=JSON.stringify([scope,date]), value=normalizeDay(record);
   if(value.status||value.note)data[entry]=value;else delete data[entry];
   storage.setItem(key,JSON.stringify(data));
   return value;
  }
 };
}
