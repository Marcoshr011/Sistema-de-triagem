import { calculateRisk } from '../services/triageEngine.js';
import { getPatientById, updatePatient, triagePatient } from '../services/storageService.js';
import { escapeHtml, toNumber } from '../utils/format.js';

const VITAL_FIELDS = ['spo2', 'sbp', 'hr', 'temp'];

export function createTriageModal({ getRole, onSaved }) {
  const dialog = document.getElementById('triageModal');
  const form = document.getElementById('triageForm');
  const nameEl = document.getElementById('triagePatientName');
  const painOutput = document.getElementById('painValue');
  const suggestion = document.getElementById('triageSuggestion');
  const alertsBox = document.getElementById('triageAlerts');
  let patientId = null;

  const readForm = () => {
    const data = new FormData(form);
    return {
      vitals: Object.fromEntries(VITAL_FIELDS.map((f) => [f, toNumber(data.get(f))])),
      painScale: toNumber(data.get('painScale')),
      consciousness: data.get('consciousness'),
      complaint: String(data.get('complaint') ?? '').trim(),
    };
  };

  function showAlerts(messages, title) {
    alertsBox.hidden = messages.length === 0;
    alertsBox.innerHTML = messages.length
      ? `<p>${title}</p><ul>${messages.map((m) => `<li>${escapeHtml(m)}</li>`).join('')}</ul>`
      : '';
  }

  function updatePreview() {
    const input = readForm();
    painOutput.textContent = input.painScale;
    const risk = calculateRisk(input);

    if (!risk.valid) {
      suggestion.dataset.level = '';
      suggestion.textContent = 'Preencha todos os sinais vitais para ver a classificação sugerida.';
      showAlerts([], '');
      return risk;
    }
    suggestion.dataset.level = risk.level;
    suggestion.innerHTML = `Classificação sugerida:
      <span class="badge badge--${risk.level.toLowerCase()}">${risk.label}</span>
      · espera máx. ${risk.maxWaitMinutes} min`;
    showAlerts(risk.alerts.map((a) => a.message), 'Sinais vitais críticos:');
    return risk;
  }

  function fill(patient) {
    form.reset();
    VITAL_FIELDS.forEach((f) => { form.elements[f].value = patient.vitals?.[f] ?? ''; });
    form.elements.complaint.value = patient.complaint ?? '';
    form.elements.painScale.value = patient.painScale ?? 0;
    form.elements.consciousness.value = patient.consciousness ?? 'alert';
  }

  function open(id) {
    const patient = getPatientById(id);
    if (!patient) return;
    patientId = id;
    nameEl.textContent = patient.name;
    fill(patient);
    updatePreview();
    dialog.showModal();
    form.elements.spo2.focus();
  }

  function close() {
    patientId = null;
    dialog.close();
  }

  function handleSubmit(event) {
    event.preventDefault();
    const input = readForm();
    const risk = updatePreview();
    const errors = risk.valid ? [] : [...risk.errors];
    if (!input.complaint) errors.push('Queixa principal é obrigatória.');
    if (errors.length) {
      showAlerts(errors, 'Corrija os campos abaixo:');
      return;
    }
    try {
      updatePatient(patientId, input);
      // triagePatient recalculates the risk and appends the audit log.
      const entry = triagePatient(patientId, getRole());
      const savedId = patientId;
      close();
      onSaved?.(entry, savedId);
    } catch (error) {
      showAlerts([error.message], 'Não foi possível salvar a triagem:');
    }
  }

  form.addEventListener('input', updatePreview);
  form.addEventListener('submit', handleSubmit);
  form.addEventListener('reset', () => queueMicrotask(updatePreview));
  dialog.querySelectorAll('[data-action="close"]').forEach((btn) => btn.addEventListener('click', close));
  dialog.addEventListener('close', () => { patientId = null; });

  return { open, close };
}
