import test from 'node:test';
import assert from 'node:assert/strict';
import {dayStore,normalizeDay} from '../../docs/demo/day-store.mjs';
test('ajuste não altera outro dia ou escala; pode ser recuperado e removido',()=>{
 let data=null;
 const backend={getItem:()=>data,setItem:(_,value)=>{data=value}};
 const before=dayStore(backend);
 before.set('A','2027-03-05',{status:'off',note:' troca de plantão '});
 const after=dayStore(backend);
 assert.deepEqual(after.get('A','2027-03-05'),{status:'off',note:'troca de plantão'});
 assert.deepEqual(after.get('B','2027-03-05'),{status:'',note:''});
 assert.deepEqual(after.get('A','2027-03-06'),{status:'',note:''});
 after.set('A','2027-03-05',{status:'',note:''});
 assert.equal(data,'{}');
});
test('observação não exige alteração e respeita limite; status desconhecido é ignorado',()=>{
 assert.deepEqual(normalizeDay({status:'constructor',note:'a'.repeat(255)}),{status:'',note:'a'.repeat(240)});
});
test('armazenamento indisponível nunca finge salvar',()=>{
 const store=dayStore({getItem(){throw new Error('disabled')},setItem(){throw new Error('disabled')}});
 assert.deepEqual(store.get('A','2027-03-08'),{status:'',note:''});
 assert.throws(()=>store.set('A','2027-03-08',{status:'morning'}),/disabled/);
});

test('migra somente anotações da referência exata e preserva outras escalas e horários',()=>{
 const d='2026-12-16';
 const key=(scope)=>JSON.stringify([scope,d]);
 let raw=JSON.stringify({[key('São Paulo')]:{status:'off',note:'troca'},[key('Outro horário')]:{status:'night',note:'outra escala'}});
 const s=dayStore({getItem:()=>raw,setItem:(_,v)=>{raw=v}});
 s.adopt('2026-12-07T18:00','Manaus');
 assert.equal(s.get('2026-12-07T18:00',d,'Manaus').note,'');
 s.adopt('2026-12-07T18:00','São Paulo');
 assert.equal(s.get('2026-12-07T18:00',d,'Manaus').note,'troca');
 assert.equal(s.get('Outro horário',d).note,'outra escala');
 assert.equal(Object.hasOwn(JSON.parse(raw),key('São Paulo')),false);
});
test('não sobrescreve anotação atual nem restaura uma anotação que foi apagada',()=>{
 const d='2026-12-16',key=(scope)=>JSON.stringify([scope,d]);
 let raw=JSON.stringify({[key('Velha 1')]:{note:'de manhã'},[key('Velha 2')]:{note:'à noite'}});
 const s=dayStore({getItem:()=>raw,setItem:(_,v)=>{raw=v}});
 s.adopt('Estável','Velha 1');
 s.adopt('Estável','Velha 2');
 assert.equal(s.get('Estável',d,'Velha 2').note,'de manhã');
 s.set('Estável',d,{},'Velha 1');
 s.adopt('Estável','Velha 2');
 assert.equal(s.get('Estável',d,'Velha 2').note,'');
 assert.equal(s.get('Velha 2',d).note,'à noite');
});
test('se o armazenamento falhar, a anotação exata continua legível na chave anterior',()=>{
 const d='2026-12-16',key=JSON.stringify(['Anterior',d]);
 const raw=JSON.stringify({[key]:{note:'temporária'}});
 const s=dayStore({getItem:()=>raw,setItem:()=>{throw Error('quota')}});
 s.adopt('Estável','Anterior');
 assert.equal(s.get('Estável',d,'Anterior').note,'temporária');
});
