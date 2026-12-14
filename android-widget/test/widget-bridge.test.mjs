import assert from 'node:assert/strict';
import test from 'node:test';
import {payloadForWidget} from '../web/widget-bridge.mjs';

const active = {version:1, flow:'hours', source:null, scale:{nome:'12x36',tipo:'ciclo_horas',horas_trabalho:12,horas_folga:36}, start:'2026-12-01T18:00',queryTime:'03:00'};
const key = (date, name='12x36') => JSON.stringify([JSON.stringify(['hours',name,'ciclo_horas',active.start,12,36,null]), date]);

test('keeps the real anchor, not the last queried time', () => {
  assert.deepEqual(payloadForWidget(active,{}), {scale:active.scale,start:active.start,adjusted:false,adjustedDates:[]});
});
test('clears a removed selection and rejects API-linked selections', () => {
  assert.deepEqual(payloadForWidget(null,{}),{clear:true});
  assert.deepEqual(payloadForWidget({...active,source:'api'},{}),{clear:true});
});
test('only a status adjustment to this active cycle pauses the summary; notes are excluded', () => {
  assert.equal(payloadForWidget(active,{[key('2026-12-04','other')]:{status:'off'}}).adjustedDates.length,0);
  assert.equal(payloadForWidget(active,{[key('2026-12-04')]:{note:'local secret'}}).adjustedDates.length,0);
  const payload = payloadForWidget(active,{[key('2026-12-04')]:{status:'off',note:'local secret'}});
  assert.deepEqual(payload.adjustedDates,['2026-12-04']);
  assert.ok(!JSON.stringify(payload).includes('local secret'));
});

test('uma segunda manhã confirmada inicia o widget na posição correta sem alterar o registro salvo', () => {
  const record = {version:1,flow:'custom',scale:{nome:'Minha sequência',tipo:'turno_rotativo',sequencia_turnos:['Manhã','Manhã','Noite','Folga']},start:'2026-12-28',knownAnchor:{date:'2026-12-29',index:1}};
  const scope=JSON.stringify(['custom','Minha sequência','turno_rotativo','2026-12-28',null,null,record.scale.sequencia_turnos]);
  const edits = {[JSON.stringify([scope,'2026-12-30'])]:{status:'off'}};
  const {scale,start,adjustedDates}=payloadForWidget(record,edits);
  assert.equal(start,'2026-12-29');
  assert.deepEqual(scale.sequencia_turnos,['Manhã','Noite','Folga','Manhã']);
  assert.deepEqual(adjustedDates,['2026-12-30']);
  assert.deepEqual(record.scale.sequencia_turnos,['Manhã','Manhã','Noite','Folga']);
});
