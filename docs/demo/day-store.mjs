export const labels={work:'Trabalho',off:'Folga',morning:'Manhã',afternoon:'Tarde',night:'Noite',vacation:'Férias'};
export function normalizeDay(record){
 const status=Object.hasOwn(labels,record?.status)?record.status:'';
 const note=typeof record?.note==='string'?record.note.trim().slice(0,240):'';
 return {status,note};
}
export function dayStore(storage){
 const key='escalou.orbita.day-edits.1';
 const packed=(scope,date)=>JSON.stringify([scope,date]);
 const canAdopt=(scope,legacyScope)=>typeof legacyScope==='string'&&legacyScope!==scope;
 function read(){
  try{const data=JSON.parse(storage.getItem(key));return data&&typeof data==='object'&&!Array.isArray(data)?data:{}}catch{return {}}
 }
 return {
  adopt(scope,legacyScope){
   if(!canAdopt(scope,legacyScope))return;
   const data=read();
   let changed=false;
   for(const [entry,record] of Object.entries(data)){
    let parsed;
    try{parsed=JSON.parse(entry)}catch{continue}
    if(!Array.isArray(parsed)||parsed.length!==2||parsed[0]!==legacyScope||!/^\d{4}-\d{2}-\d{2}$/.test(parsed[1]))continue;
    const target=packed(scope,parsed[1]);
    const value=normalizeDay(record);
    if(Object.hasOwn(data,target)||!(value.status||value.note))continue;
    data[target]=value;
    delete data[entry];
    changed=true;
   }
   // Move exact matches in one write. If a write fails, leave the original intact.
   if(changed)try{storage.setItem(key,JSON.stringify(data))}catch{}
  },
  get(scope,date,legacyScope){
   const data=read(),entry=packed(scope,date);
   const record=Object.hasOwn(data,entry)?data[entry]:(canAdopt(scope,legacyScope)?data[packed(legacyScope,date)]:null);
   return normalizeDay(record);
  },
  set(scope,date,record,legacyScope){
   const data=read(),entry=packed(scope,date),value=normalizeDay(record);
   if(value.status||value.note||canAdopt(scope,legacyScope))data[entry]=value;else delete data[entry];
   if(canAdopt(scope,legacyScope))delete data[packed(legacyScope,date)];
   storage.setItem(key,JSON.stringify(data));
   return value;
  }
 };
}
