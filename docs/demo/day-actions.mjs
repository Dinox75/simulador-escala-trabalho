import {dayStore,labels} from './day-store.mjs';
import {DRAFT_KEY,cleanDiagnostic} from './ajuda-core.mjs';
const grid=document.querySelector('#calendarGrid'), dialog=document.querySelector('#orbit-day-dialog');
const title=dialog.querySelector('h2'), info=dialog.querySelector('.day-dialog-info');
const menu=dialog.querySelector('#dayActionMenu'), form=dialog.querySelector('form');
const recovery=dialog.querySelector('#dayDraft'), drafts=window.EscalouDrafts;
const draftKey=()=> 'day:' + JSON.stringify([selected.scope,selected.date]);
const confirmedDay=()=>storage.get(selected.scope,selected.date,selected.legacyScope);
const status=form.elements.dayStatus, note=form.elements.dayNote, feedback=dialog.querySelector('.day-dialog-feedback');
let selected,scope,legacyScope,active,month=false,diagnostic={};
document.querySelector('#prepareDayDiagnostic').addEventListener('click',()=>{
 const item=storage.get(scope,active,legacyScope);
 try{
  sessionStorage.setItem(DRAFT_KEY,JSON.stringify(cleanDiagnostic({
   ...diagnostic,ajuste:item.status?'Sim':'Não',resultadoAjustado:labels[item.status]
  })));
 }catch{}
});
for(const [value,label] of Object.entries(labels))status.add(new Option(label,value));
const storage=dayStore({
 getItem:key=>localStorage.getItem(key),
 setItem:(key,value)=>localStorage.setItem(key,value)
});
function resetMotion(){grid.querySelectorAll('[data-near]').forEach(cell=>cell.removeAttribute('data-near'))}
const pointer=matchMedia('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)');
let near;
grid.addEventListener('pointermove',event=>{
 if(!month||!pointer.matches||event.pointerType!=='mouse')return;
 const cell=event.target.closest('[data-calendar-date]');
 if(near===cell)return;
 near=cell;resetMotion();
 if(!cell)return;
 const items=[...grid.children],index=items.indexOf(cell);
 cell.dataset.near='main';
 for(const offset of [-7,-1,1,7]){
  if(Math.abs(offset)===1&&Math.floor(index/7)!==Math.floor((index+offset)/7))continue;
  const neighbor=items[index+offset];
  if(neighbor?.hasAttribute('data-calendar-date'))neighbor.dataset.near='soft';
 }
},{passive:true});
grid.addEventListener('pointerleave',()=>{near=null;resetMotion()});
grid.addEventListener('focusin',()=>{near=null;resetMotion()});
window.addEventListener('escalou:calendar-ready',({detail})=>{
 ({scope,legacyScope,month,selectedDate:active,diagnostic}=detail);
 storage.adopt(scope,legacyScope);
 near=null;
 for(const cell of grid.querySelectorAll('[data-calendar-date]')){
  const {status,note}=storage.get(scope,cell.dataset.calendarDate,legacyScope);
  if(status){
   cell.classList.remove('trabalhando','folga','manha','tarde','noite');
   cell.classList.add(({morning:'manha',afternoon:'tarde',night:'noite',vacation:'folga',off:'folga'})[status]||'trabalhando');
   const caption=cell.querySelector('small');
   caption.textContent=labels[status];
   cell.setAttribute('aria-label',cell.dataset.calendarDate+': '+labels[status]+', ajuste pessoal');
   cell.dataset.adjusted='true';
  }
  if(note){
   cell.dataset.hasNote='true';
   cell.setAttribute('aria-label',cell.getAttribute('aria-label')+', com observação');
  }
  if(month){cell.setAttribute('aria-haspopup','dialog');cell.setAttribute('aria-controls',dialog.id)}
 }
 const summary=document.querySelector('#orbit-day-summary');
 const item=storage.get(scope,active,legacyScope);
 const baseResult=document.querySelector('#orbit-cycle-label');
 baseResult.hidden=!item.status;
 summary.hidden=!(item.status||item.note);
 summary.textContent=[item.status&&('Ajuste pessoal: '+labels[item.status]+'.'),item.note&&('Observação: '+item.note)].filter(Boolean).join(' ');
});
window.addEventListener('escalou:day-actions',({detail})=>{
 selected={...detail,scope,legacyScope};
 title.textContent=detail.label;
 const item=storage.get(scope,detail.date,legacyScope);
 info.textContent=item.status?'Ajuste pessoal: '+labels[item.status]+'.':detail.status;
 if(item.note)info.textContent+=' Observação: '+item.note;
 feedback.textContent='';form.hidden=true;
 recovery.hidden=!drafts?.read(draftKey());menu.hidden=!recovery.hidden;
 dialog.showModal();
});
menu.addEventListener('click',event=>{
 const action=event.target.closest('[data-day-action]')?.dataset.dayAction;
 if(!action||!selected)return;
 if(action==='view'){dialog.close();return}
 openEditor(confirmedDay(),action);
});
function openEditor(item,action) {
 status.value=Object.hasOwn(labels,item.status)?item.status:'';
 note.value=typeof item.note==='string'?item.note.slice(0,240):'';
 form.hidden=false;menu.hidden=true;recovery.hidden=true;
 if(action==='note')note.focus();else status.focus();
}
recovery.querySelector('#resumeDayDraft').addEventListener('click',()=>{
 const draft=drafts.read(draftKey());
 if(draft)openEditor(draft,'note');else showDayMenu();
});
recovery.querySelector('#discardDayDraft').addEventListener('click',()=>{
 if(drafts.clear(draftKey()))showDayMenu();
 else feedback.textContent='Não foi possível descartar o rascunho neste navegador.';
});
function showDayMenu() {
 form.hidden=true;
 recovery.hidden=!drafts?.read(draftKey());menu.hidden=!recovery.hidden;
 feedback.textContent='';
 (recovery.hidden?menu:recovery).querySelector('button').focus();
}
dialog.querySelector('.day-back').addEventListener('click',showDayMenu);
form.addEventListener('input',()=>{
 if(!selected||!drafts)return;
 const confirmed=confirmedDay();
 if(status.value===confirmed.status&&note.value===confirmed.note){drafts.clear(draftKey());return}
 if(!drafts.write(draftKey(),{status:status.value,note:note.value})){
  feedback.textContent='Rascunho indisponível. Salve o dia antes de sair.';
 }else feedback.textContent='';
});
dialog.querySelector('.day-close').addEventListener('click',()=>dialog.close());
form.addEventListener('submit',event=>{
 event.preventDefault();
 if(!selected)return;
 try{storage.set(selected.scope,selected.date,{status:status.value,note:note.value},selected.legacyScope)}
 catch{feedback.textContent='Não foi possível salvar neste navegador.';return}
 drafts?.clear(draftKey());
 window.dispatchEvent(new Event('escalou:day-edited'));
 document.querySelector('#orbit-save-status').textContent='Alteração salva neste navegador.';
 dialog.close();
});
dialog.addEventListener('close',()=>{
 if(selected)grid.querySelector('[data-calendar-date="'+selected.date+'"]')?.focus({preventScroll:true});
 selected=null;
});
