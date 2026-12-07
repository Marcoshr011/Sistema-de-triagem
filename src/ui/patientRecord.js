import { LEVELS, CRITICAL_LIMITS } from '../services/triageEngine.js';
import { getPatientById, getQueue, getAuditLogs } from '../services/storageService.js';
import { escapeHtml, calculateAge, formatDuration, minutesSince } from '../utils/format.js';
import { formatRole, formatAction, formatDateTime } from '../utils/auditFormat.js';

const CONSCIOUSNESS = Object.freeze({ alert: 'Alerta', unresponsive: 'Não responsivo' });
const STATUS = Object.freeze({ WAITING: 'Aguardando médico', IN_CARE: 'Em atendimento', DISCHARGED: 'Finalizado' });

function createDialog() {
  const dialog = document.createElement('dialog');
  dialog.id = 'recordModal';
  dialog.className = 'modal';
  dialog.setAttribute('aria-labelledby', 'recordTitle');
  dialog.innerHTML = `
    <header class="modal-header">
      <h2 id="recordTitle">Ficha Clínica Resumida</h2>
      <button type="button" class="btn btn--icon no-print" data-action="close" aria-label="Fechar">×</button>
    </header>
    <div class="record-body"></div>
    <div class="form-actions no-print">
      <button type="button" class="btn btn--primary" data-action="print">Imprimir</button>
      <button type="button" class="btn btn--ghost" data-action="close">Fechar</button>
    </div>`;
  document.body.append(dialog);
  return dialog;
}

const row = (label, value) => `<dt>${label}</dt><dd>${escapeHtml(value ?? '—')}</dd>`;

function renderVitals(vitals = {}, alerts = []) {
  const critical = new Set(alerts.map((a) => a.field));
  return Object.entries(CRITICAL_LIMITS).map(([field, { label, unit }]) =>
    `<li class="vital${critical.has(field) ? ' vital--critical' : ''}">
      <span class="vital-label">${label}</span> ${escapeHtml(vitals[field] ?? '—')} ${unit}
      ${critical.has(field) ? '<strong>(crítico)</strong>' : ''}</li>`).join('');
}

function renderRecord(patient, entry, logs) {
  const level = entry ? LEVELS[entry.level] : null;
  const age = calculateAge(patient.birthDate);
  const arrived = patient.arrivedAt ?? patient.createdAt;
  const history = logs.map((l) =>
    `<li><time datetime="${escapeHtml(l.timestamp)}">${formatDateTime(l.timestamp)}</time> —
      ${escapeHtml(formatAction(l.action))} <small>(${escapeHtml(formatRole(l.role))})</small></li>`).join('');

  return `
    <section><h3>Identificação</h3><dl class="record-grid">
      ${row('Nome', patient.name)}${row('ID', patient.id)}
      ${row('Idade', age !== null ? `${age} anos` : null)}${row('Documento', patient.document || null)}
      ${row('Chegada', arrived ? formatDateTime(arrived) : null)}
      ${row('Espera', arrived ? formatDuration(minutesSince(arrived)) : null)}
    </dl></section>
    <section><h3>Classificação Manchester</h3>
      ${level
        ? `<p><span class="badge badge--${level.code.toLowerCase()}">${level.label}</span>
           Tempo-alvo: ${formatDuration(level.maxWaitMinutes)} · ${STATUS[entry.status] ?? entry.status}</p>`
        : '<p>Aguardando triagem.</p>'}
      ${entry?.alerts?.length
        ? `<ul class="alert-box">${entry.alerts.map((a) => `<li>${escapeHtml(a.message ?? a.field)}</li>`).join('')}</ul>`
        : ''}
    </section>
    <section><h3>Avaliação</h3><dl class="record-grid">
      ${row('Queixa principal', patient.complaint || null)}
      ${row('Dor', patient.painScale != null ? `${patient.painScale}/10` : null)}
      ${row('Consciência', CONSCIOUSNESS[patient.consciousness] ?? null)}
    </dl><ul class="vitals-list" aria-label="Sinais vitais">${renderVitals(patient.vitals, entry?.alerts)}</ul></section>
    <section><h3>Histórico</h3>
      ${history ? `<ol class="record-history">${history}</ol>` : '<p>Sem registros.</p>'}
    </section>`;
}

export function createPatientRecord() {
  const dialog = createDialog();
  const body = dialog.querySelector('.record-body');

  dialog.addEventListener('click', (e) => {
    const action = e.target.closest('[data-action]')?.dataset.action;
    if (action === 'close') dialog.close();
    if (action === 'print') window.print();
  });

  return {
    open(patientId) {
      const patient = getPatientById(patientId);
      if (!patient) throw new Error('Paciente não encontrado.');
      const entry = getQueue(null).find((e) => e.patientId === patientId) ?? null;
      body.innerHTML = renderRecord(patient, entry, getAuditLogs(patientId));
      dialog.showModal();
    },
  };
}
