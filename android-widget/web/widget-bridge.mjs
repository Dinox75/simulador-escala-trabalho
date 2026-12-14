const statuses = new Set(['work','off','morning','afternoon','night','vacation']);

export function payloadForWidget(record, dayEdits) {
  if (!record || record.version !== 1 || !record.scale || record.source === 'api') return {clear:true};
  const {scale, start, flow} = record;
  const hourly = scale.tipo === 'ciclo_horas';
  const rotating = scale.tipo === 'turno_rotativo';
  const work = rotating ? null : hourly ? scale.horas_trabalho : scale.dias_trabalho;
  const off = rotating ? null : hourly ? scale.horas_folga : scale.dias_folga;
  const turns = rotating ? scale.sequencia_turnos : null;
  const anchor = new Date(hourly ? start : start + 'T00:00');
  const scope = JSON.stringify([flow,scale.nome,scale.tipo,start,work,off,turns]);
  const legacy = JSON.stringify([flow,scale.nome,scale.tipo,+anchor,work,off,turns]);
  const dates = new Set();
  for (const [key, value] of Object.entries(dayEdits || {})) {
    if (!statuses.has(value?.status)) continue;
    try {
      const [owner, date] = JSON.parse(key);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) continue;
      const parsed = new Date(date + 'T00:00:00Z');
      if (!Number.isFinite(+parsed) || parsed.toISOString().slice(0,10) !== date) continue;
      if (owner === scope || (owner === legacy &&
          !Object.prototype.hasOwnProperty.call(dayEdits, JSON.stringify([scope,date])))) dates.add(date);
    } catch { /* Chaves de outras versões não afetam o widget. */ }
  }
  // Preserve o modo conservador se a lista não couber no armazenamento nativo.
  const edited = dates.size > 256 ? {adjusted:true} : {adjusted:false, adjustedDates:[...dates].sort()};
  // Para o widget, a data conhecida é a primeira data confirmada. Girar a
  // sequência conserva as datas calculadas e não confirma dias anteriores.
  const known = record.knownAnchor;
  if (rotating && Array.isArray(turns) && /^\d{4}-\d{2}-\d{2}$/.test(known?.date||"") &&
      Number.isInteger(known.index) && known.index >= 0 && known.index < turns.length) {
    const expected = new Date(start + "T00:00:00Z");
    expected.setUTCDate(expected.getUTCDate() + known.index);
    if (Number.isFinite(+expected) && expected.toISOString().slice(0,10) === known.date) {
      return {scale:{...scale,sequencia_turnos:[...turns.slice(known.index),...turns.slice(0,known.index)]},start:known.date,...edited};
    }
  }
  return {scale,start,...edited};
}

const widget = globalThis.window?.Capacitor?.isNativePlatform()
  ? window.Capacitor.Plugins?.EscalouWidget : null;
if (widget) {
  let sent;
  let pending = Promise.resolve();
  function sync() {
    let record, edits;
    try {
      record = JSON.parse(localStorage.getItem('simulador_escala_active_v1'));
      edits = JSON.parse(localStorage.getItem('escalou.orbita.day-edits.1'));
    } catch { return; }
    const payload = payloadForWidget(record, edits);
    if (JSON.stringify(payload) === sent) return;
    pending = pending.then(async () => {
      const serialized = JSON.stringify(payload);
      if (serialized !== sent) {
        await widget.syncSchedule(payload);
        sent = serialized;
      }
    }).catch(() => {
      sent = undefined;
      const feedback = document.querySelector('#widget-sync-feedback');
      if (feedback) feedback.textContent = 'O widget não pôde atualizar. Abra o calendário novamente.';
    });
  }
  for (const event of ['pageshow','escalou:active-saved','escalou:day-edited']) window.addEventListener(event, sync);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) sync(); });
  sync();
}
