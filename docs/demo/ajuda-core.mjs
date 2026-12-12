export const DRAFT_KEY='escalou.support.diagnostic.v1';
const fields=['edição','modelo','referência','consulta','fuso','regra','resultadoBase','ajuste','resultadoAjustado'];
export function cleanDiagnostic(value){
 return Object.fromEntries(fields.flatMap(k=>typeof value?.[k]==='string'&&value[k].length>0?[[k,value[k].slice(0,160)]]:[]));
}
export function maskedName(input){
 const parts=input.trim().split(/\s+/u).filter(Boolean);
 if(parts.length<2)return parts[0]||'';
 return parts[0]+(parts.length>2?' ••• ':' ')+parts.at(-1);
}
export function makeText({protocol,reason,description,name,diagnostic}){
 const lines=['Protocolo: '+protocol,'Categoria: '+reason];
 if(name.trim())lines.push('Nome informado: '+maskedName(name));
 if(description.trim())lines.push('',description.trim());
 const d=cleanDiagnostic(diagnostic);
 if(Object.keys(d).length){
  const labels={edição:'Edição do app',modelo:'Modelo',referência:'Início do ciclo',consulta:'Data consultada',fuso:'Fuso do dispositivo',regra:'Regra do ciclo',resultadoBase:'Resultado calculado',ajuste:'Houve ajuste pessoal?',resultadoAjustado:'Status ajustado'};
  lines.push('','Diagnóstico da consulta (gerado neste dispositivo):',...Object.entries(d).map(([k,v])=>labels[k]+': '+v));
 }
 return lines.join('\n');
}
export function mailDraft(address,subject,body){
 if(!/^[^?&\s@]+@[^?&\s@]+$/u.test(address))return null;
 return 'mailto:'+address+'?subject='+encodeURIComponent(subject)+'&body='+encodeURIComponent(body.replace(/\r?\n/g,'\r\n'));
}
