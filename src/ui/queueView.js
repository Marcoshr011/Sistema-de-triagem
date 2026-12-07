import { LEVELS, CRITICAL_LIMITS } from '../services/triageEngine.js';
import { QUEUE_STATUS } from '../services/storageService.js';
import { escapeHtml, minutesSince, formatDuration, formatTime, calculateAge } from '../utils/format.js';

export const ROLES = Object.freeze({
  RECEPTION: 'RECEPTION',
  NURSE: 'NURSE',
  DOCTOR: 'DOCTOR',
});

const STATUS_LABELS = Object.freeze({
  PENDING: 'Aguardando triagem',
  [QUEUE_STATUS.WAITING]: 'Aguardando médico',
  [QUEUE_STATUS.IN_CARE]: 'Em atendimento',
});

// Role -> available actions for each queue state.
const ACTIONS = Object.freeze({
  [ROLES.NURSE]: {
    PENDING: [{ action: 'triage', label: 'Triar', variant: 'primary' }],
    [QUEUE_STATUS.WAITING]: [{ action: 'triage', label: 'Reclassificar', variant: 'ghost' }],
  },
  [ROLES.DOCTOR]: {
    [QUEUE_STATUS.WAITING]: [{ action: 'startCare', label: 'Iniciar atendimento', variant: 'primary' }],
    [QUEUE_STATUS.IN_CARE]: [{ action: 'discharge', label: 'Finalizar atendimento', variant: 'primary' }],
  },
});

/**
 * Builds the active queue view model: untriaged patients first (by arrival),
 * followed by triaged entries sorted by severity then arrival (service order).
 */
export function buildQueueItems(patients, queueEntries) {
  const byId = new Map(patients.map((p) => [p.id, p]));
  const queuedIds = new Set(queueEntries.map((e) => e.patientId));

  const pending = patients
    .filter((p) => !queuedIds.has(p.id))
    .sort((a, b) => new Date(a.arrivedAt) - new Date(b.arrivedAt))
    .map((patient) => ({ patient, entry: null, state: 'PENDING' }));

  const triaged = queueEntries
    .filter((e) => e.status !== QUEUE_STATUS.DISCHARGED && byId.has(e.patientId))
    .map((entry) => ({ patient: byId.get(entry.patientId), entry, state: entry.status }));

  return [...pending, ...triaged];
}

function renderVitals(vitals, alerts = []) {
  if (!vitals) return '';
  const criticalFields = new Set(alerts.map((a) => a.field));
  const items = Object.entries(CRITICAL_LIMITS).map(([field, { label, unit }]) => {
    const critical = criticalFields.has(field);
    const value = vitals[field] ?? '—';
    return `<li class="vital${critical ? ' vital--critical' : ''}">
      ${critical ? '<span aria-hidden="true">⚠</span>' : ''}
      <span class="vital-label">${label}</span> ${escapeHtml(value)} ${unit}
      ${critical ? '<span class="sr-only">(crítico)</span>' : ''}
    </li>`;
  });
  return `<ul class="vitals-list" aria-label="Sinais vitais">${items.join('')}</ul>`;
}

function renderActions(role, item) {
  const buttons = [...(ACTIONS[role]?.[item.state] ?? []), { action: 'record', label: 'Ficha', variant: 'ghost' }];
  return buttons
    .map(({ action, label, variant }) =>
      `<button type="button" class="btn btn--${variant}" data-action="${action}"
        data-patient-id="${escapeHtml(item.patient.id)}">${label}</button>`)
    .join('');
}

function renderItem(item, role, now) {
  const { patient, entry, state } = item;
  const level = entry ? LEVELS[entry.level] : null;
  const waited = minutesSince(patient.arrivedAt ?? patient.createdAt, now);
  const overdue = level && state === QUEUE_STATUS.WAITING && waited > level.maxWaitMinutes;
  const age = calculateAge(patient.birthDate);
  const classes = ['queue-item', entry?.isCritical && 'is-critical', overdue && 'is-overdue']
    .filter(Boolean).join(' ');

  return `<li class="${classes}" data-level="${level?.code ?? 'PENDING'}">
    <div class="queue-info">
      <p class="queue-name">
        ${level ? `<span class="badge badge--${level.code.toLowerCase()}">${level.label}</span>` : ''}
        <strong>${escapeHtml(patient.name)}</strong>${age !== null ? `, ${age} anos` : ''}
      </p>
      <p class="queue-meta">
        ${STATUS_LABELS[state]} · Chegada ${formatTime(patient.arrivedAt ?? patient.createdAt)} ·
        <span class="queue-wait">Espera ${formatDuration(waited)}${overdue ? ' (acima do limite)' : ''}</span>
      </p>
      ${patient.complaint ? `<p class="queue-complaint">${escapeHtml(patient.complaint)}</p>` : ''}
      ${entry ? renderVitals(patient.vitals, entry.alerts) : ''}
    </div>
    <div class="queue-actions">${renderActions(role, item)}</div>
  </li>`;
}

export function renderQueue(container, items, role, now = Date.now()) {
  container.innerHTML = items.length
    ? items.map((item) => renderItem(item, role, now)).join('')
    : '<li class="queue-empty">Nenhum paciente na fila.</li>';
}

export function renderMetrics({ total, critical, maxWait }, items, now = Date.now()) {
  const active = items.filter((i) => i.state !== QUEUE_STATUS.IN_CARE);
  const waits = active.map((i) => minutesSince(i.patient.arrivedAt ?? i.patient.createdAt, now));
  total.textContent = active.length;
  critical.textContent = active.filter((i) => i.entry?.isCritical).length;
  maxWait.textContent = formatDuration(waits.length ? Math.max(...waits) : 0);
}

/** Delegates clicks on action buttons to handler(action, patientId). */
export function bindQueueActions(container, handler) {
  container.addEventListener('click', (event) => {
    const button = event.target.closest('button[data-action]');
    if (button) handler(button.dataset.action, button.dataset.patientId);
  });
}
