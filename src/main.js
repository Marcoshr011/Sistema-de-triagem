import {
  getPatients, getQueue, createPatient, updateQueueStatus, seedPatients, QUEUE_STATUS,
} from './services/storageService.js';
import { mockPatients } from './utils/mockData.js';
import { ROLES, buildQueueItems, renderQueue, renderMetrics, bindQueueActions } from './ui/queueView.js';
import { createTriageModal } from './ui/triageModal.js';

const ROLE_KEY = 'medflow.activeRole';
const REFRESH_MS = 30000;

const els = {
  role: document.getElementById('activeRole'),
  registerForm: document.getElementById('registerForm'),
  queue: document.getElementById('queueList'),
  status: document.getElementById('appStatus'),
  metrics: {
    total: document.getElementById('metricTotal'),
    critical: document.getElementById('metricCritical'),
    maxWait: document.getElementById('metricMaxWait'),
  },
};

const getRole = () => els.role.value;

function announce(message) {
  els.status.textContent = message;
}

function render() {
  const items = buildQueueItems(getPatients(), getQueue(null));
  renderQueue(els.queue, items, getRole());
  renderMetrics(els.metrics, items);
}

function setRole(role) {
  const valid = Object.values(ROLES).includes(role) ? role : ROLES.RECEPTION;
  els.role.value = valid;
  document.body.dataset.activeRole = valid;
  sessionStorage.setItem(ROLE_KEY, valid);
  render();
}

function handleRegister(event) {
  event.preventDefault();
  const form = els.registerForm;
  if (!form.checkValidity()) {
    form.reportValidity();
    return;
  }
  const data = Object.fromEntries(new FormData(form));
  const patient = createPatient({
    name: data.name.trim(),
    birthDate: data.birthDate,
    document: data.document.trim(),
    sex: data.sex,
    arrivedAt: new Date().toISOString(),
  });
  form.reset();
  form.elements.name.focus();
  announce(`${patient.name} registrado(a). Aguardando triagem.`);
  render();
}

function handleQueueAction(action, patientId) {
  const role = getRole();
  try {
    if (action === 'triage') return triageModal.open(patientId);
    if (action === 'startCare') updateQueueStatus(patientId, QUEUE_STATUS.IN_CARE, role);
    if (action === 'discharge') updateQueueStatus(patientId, QUEUE_STATUS.DISCHARGED, role);
    announce(action === 'startCare' ? 'Atendimento iniciado.' : 'Atendimento finalizado.');
    render();
  } catch (error) {
    announce(error.message);
  }
}

const triageModal = createTriageModal({
  getRole,
  onSaved: (entry) => {
    announce(`Triagem registrada: ${entry.level}.`);
    render();
  },
});

function init() {
  seedPatients(mockPatients, ROLES.NURSE);
  els.role.addEventListener('change', (e) => setRole(e.target.value));
  els.registerForm.addEventListener('submit', handleRegister);
  bindQueueActions(els.queue, handleQueueAction);
  window.addEventListener('storage', render);
  setInterval(render, REFRESH_MS);
  setRole(sessionStorage.getItem(ROLE_KEY));
}

init();
