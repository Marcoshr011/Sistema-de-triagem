import { getAuditLogs, getPatientById } from '../services/storageService.js';
import { escapeHtml } from '../utils/format.js';
import { formatRole, formatAction, formatDateTime } from '../utils/auditFormat.js';

function createDialog() {
  const dialog = document.createElement('dialog');
  dialog.id = 'auditModal';
  dialog.className = 'modal modal--wide';
  dialog.setAttribute('aria-labelledby', 'auditTitle');
  dialog.innerHTML = `
    <header class="modal-header">
      <h2 id="auditTitle">Logs de Auditoria</h2>
      <button type="button" class="btn btn--icon" data-action="close" aria-label="Fechar">×</button>
    </header>
    <div class="table-wrap" tabindex="0"><table class="data-table">
      <caption class="sr-only">Ações registradas em ordem cronológica</caption>
      <thead><tr><th scope="col">Horário</th><th scope="col">Perfil</th>
        <th scope="col">Ação</th><th scope="col">Paciente</th></tr></thead>
      <tbody></tbody>
    </table></div>`;
  document.body.append(dialog);
  return dialog;
}

const renderRow = (log) => {
  const patient = log.patientId ? getPatientById(log.patientId) : null;
  const who = patient
    ? `${escapeHtml(patient.name)} <small>(${escapeHtml(patient.id)})</small>`
    : escapeHtml(log.patientId ?? '—');
  return `<tr>
    <td><time datetime="${escapeHtml(log.timestamp)}">${formatDateTime(log.timestamp)}</time></td>
    <td>${escapeHtml(formatRole(log.role))}</td>
    <td>${escapeHtml(formatAction(log.action))}</td>
    <td>${who}</td>
  </tr>`;
};

export function createAuditModal() {
  const dialog = createDialog();
  const tbody = dialog.querySelector('tbody');

  dialog.addEventListener('click', (e) => {
    if (e.target.closest('[data-action="close"]')) dialog.close();
  });

  return {
    open() {
      const logs = [...getAuditLogs()].sort((a, b) => a.timestamp.localeCompare(b.timestamp));
      tbody.innerHTML = logs.length
        ? logs.map(renderRow).join('')
        : '<tr><td colspan="4">Nenhuma ação registrada.</td></tr>';
      dialog.showModal();
    },
  };
}
