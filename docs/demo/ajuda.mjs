import {DRAFT_KEY,cleanDiagnostic,makeText,mailDraft} from './ajuda-core.mjs';
const form=document.querySelector('#support-form'),status=document.querySelector('#support-status');
const preview=document.querySelector('#support-text'), result=document.querySelector('#support-result'),diagnosticBox=document.querySelector('#use-diagnostic'), email=document.querySelector('#support-email');
let selected={},protocol='';
try{
 selected=cleanDiagnostic(JSON.parse(sessionStorage.getItem(DRAFT_KEY)??'{}'));
 sessionStorage.removeItem(DRAFT_KEY);
}catch{}
document.querySelector('#support-context').hidden=!selected.consulta;
form.elements.diagnostic.disabled=!selected.consulta;
diagnosticBox.hidden=!selected.consulta;
const warn=text=>{status.textContent=text};
function showDraft(){
 protocol||='ESC-'+([...crypto.getRandomValues(new Uint8Array(5))].map(b=>b.toString(16).padStart(2,'0')).join('').toUpperCase());
 preview.value=makeText({protocol,reason:form.elements.reason.selectedOptions[0].textContent,description:form.elements.description.value,name:form.elements.name.value,diagnostic:form.elements.diagnostic.checked?selected:{}});
 email.href=mailDraft(email.dataset.address,'Escalou pessoal · '+protocol,preview.value);
 result.hidden=false;
}
form.addEventListener('submit',event=>{
 event.preventDefault();showDraft();preview.focus();warn('Prévia pronta. Confira o texto antes de baixar ou abrir seu e-mail.');
});
form.addEventListener('input',()=>{if(!result.hidden)showDraft()});
document.querySelector('#support-copy').addEventListener('click',async()=>{
 try{await navigator.clipboard.writeText(preview.value);warn('Texto copiado. Cole no seu e-mail.')}
 catch{preview.focus();preview.select();warn('Texto selecionado. Use o comando de copiar do seu dispositivo.')}
});
document.querySelector('#support-download').addEventListener('click',()=>{
 const url=URL.createObjectURL(new Blob([preview.value],{type:'text/plain;charset=utf-8'}));
 const link=document.createElement('a');link.href=url;link.download=protocol+'.txt';link.click();
 setTimeout(()=>URL.revokeObjectURL(url),1000);warn('Relatório preparado para download neste aparelho.');
});
