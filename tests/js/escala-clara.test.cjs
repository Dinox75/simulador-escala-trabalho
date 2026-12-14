const test=require('node:test'), assert=require('node:assert/strict');
global.window={};require('../../docs/demo/calendar-core.js');
const c=window.ScaleCalendarCore,d=(y,m,day,h=0,min=0)=>new Date(y,m-1,day,h,min);
test('produção: domingo abre os sete dias de uma semana iniciada na segunda',()=>assert.equal(c.viewDates(d(2026,12,13),'7')[0].getDate(),7));
test('5×2 em feriado e na virada de ano calcula o padrão, não inventa feriado',()=>{
 const s=d(2026,12,28);
 assert.deepEqual([31,32,33,34,35].map(day=>c.cycleDaysStatus(s,d(2026,12,day),5,2)),['Trabalhando','Trabalhando','Folga','Folga','Trabalhando']);
});
test('12×36 de 18h às 6h: minuto antes e hora exata da saída',()=>{
 const s=d(2026,12,31,18);
 assert.equal(c.cycleHoursStatus(s,d(2027,1,1,5,59),12,36),'Trabalhando');
 assert.equal(c.cycleHoursStatus(s,d(2027,1,1,6),12,36),'Folga');
 assert.deepEqual(c.cycleHoursSegments(s,d(2027,1,1),12,36),[{status:'Trabalhando',startMinute:0,endMinute:360},{status:'Folga',startMinute:360,endMinute:1440}]);
});
test('dois turnos com o mesmo nome não são a mesma posição',()=>{
 const s=d(2026,12,28), p=['Manhã','Manhã','Noite','Folga'];
 assert.deepEqual([28,29,30,31,32].map(day=>c.rotativeStatus(s,d(2026,12,day),p)),['Manhã','Manhã','Noite','Folga','Manhã']);
});
test('sequência sem folga não inventa próxima mudança',()=>{
 assert.equal(c.nextChange({type:'turno_rotativo',start:d(2026,12,28),turns:['Noite','Noite']},d(2026,12,30)),null);
});
test('resumo do plantão descreve o trabalho de madrugada e não chama o dia inteiro de folga',async()=>{
 const ux=await import('../../docs/demo/escala-clara-core.mjs');const spec={type:'ciclo_horas',start:d(2026,12,31,18),work:12,off:36};
 assert.equal(ux.dayInfo(c,spec,d(2027,1,1)).description,'00:00 às 06:00');
 assert.equal(ux.findNextOff(c,spec,d(2027,1,1,5,59),()=>null).at,360);
 assert.equal(ux.dayInfo(c,spec,d(2026,12,31)).description,'18:00 às 00:00 do dia seguinte');
});
test('dia de folga ajustado aparece como pessoal e tem prioridade',async()=>{
 const ux=await import('../../docs/demo/escala-clara-core.mjs');const spec={type:'ciclo_dias',start:d(2026,12,28),work:5,off:2};
 const off=ux.findNextOff(c,spec,d(2026,12,28),day=>day.getDate()===29?{status:'off'}:null);
 assert.equal(off.date.getDate(),29);assert.equal(off.info.description,'Ajuste pessoal');
});
test('antes da data que a pessoa reconheceu não é apresentado como confirmado',async()=>{
 const ux=await import('../../docs/demo/escala-clara-core.mjs');const spec={type:'turno_rotativo',start:d(2026,12,28),confirmedFrom:d(2026,12,29),turns:['Manhã','Manhã','Noite','Folga']};
 assert.equal(ux.dayInfo(c,spec,d(2026,12,28)).label,'Antes da referência');
 assert.equal(ux.findNextOff(c,spec,d(2026,12,29),()=>null).date.getDate(),31);
});
