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
