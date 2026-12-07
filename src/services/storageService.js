import { calculateRisk, compareByPriority } from './triageEngine.js';

const KEYS = Object.freeze({
  patients: 'medflow.patients',
  queue: 'medflow.queue',
  auditLogs: 'medflow.auditLogs',
});

export const QUEUE_STATUS = Object.freeze({
  WAITING: 'WAITING',
  IN_CARE: 'IN_CARE',
  DISCHARGED: 'DISCHARGED',
});

const generateId = () =>
  globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(16).slice(2)}`;

function readTable(key) {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? [];
  } catch {
    return [];
  }
}

const writeTable = (key, rows) => localStorage.setItem(key, JSON.stringify(rows));

function requireRole(role) {
  if (!role) throw new Error('Profissional responsável (role) é obrigatório.');
}

/* ---------- Audit (append-only) ---------- */

function appendLog({ role, action, patientId }) {
  const log = Object.freeze({ timestamp: new Date().toISOString(), role, action, patientId });
  writeTable(KEYS.auditLogs, [...readTable(KEYS.auditLogs), log]);
  return log;
}

export const getAuditLogs = (patientId) => {
  const logs = readTable(KEYS.auditLogs).map((log) => Object.freeze(log));
  return patientId ? logs.filter((log) => log.patientId === patientId) : logs;
};

/* ---------- Patients ---------- */

export const getPatients = () => readTable(KEYS.patients);

export const getPatientById = (id) => getPatients().find((p) => p.id === id) ?? null;

export function createPatient(data) {
  const patient = { ...data, id: data.id ?? generateId(), createdAt: new Date().toISOString() };
  writeTable(KEYS.patients, [...getPatients(), patient]);
  return patient;
}

export function updatePatient(id, changes) {
  const patients = getPatients();
  const index = patients.findIndex((p) => p.id === id);
  if (index === -1) return null;
  patients[index] = { ...patients[index], ...changes, id };
  writeTable(KEYS.patients, patients);
  return patients[index];
}

export function deletePatient(id) {
  writeTable(KEYS.patients, getPatients().filter((p) => p.id !== id));
  writeTable(KEYS.queue, readTable(KEYS.queue).filter((e) => e.patientId !== id));
}

/* ---------- Queue ---------- */

export const getQueue = (status = QUEUE_STATUS.WAITING) =>
  readTable(KEYS.queue)
    .filter((entry) => !status || entry.status === status)
    .sort(compareByPriority);

export function triagePatient(patientId, role) {
  requireRole(role);
  const patient = getPatientById(patientId);
  if (!patient) throw new Error('Paciente não encontrado.');

  const risk = calculateRisk(patient);
  if (!risk.valid) throw new Error(risk.errors.join(' '));

  const queue = readTable(KEYS.queue).filter((e) => e.patientId !== patientId);
  const entry = {
    id: generateId(),
    patientId,
    level: risk.level,
    isCritical: risk.isCritical,
    alerts: risk.alerts,
    status: QUEUE_STATUS.WAITING,
    arrivedAt: patient.arrivedAt ?? new Date().toISOString(),
    triagedAt: new Date().toISOString(),
  };
  writeTable(KEYS.queue, [...queue, entry]);
  appendLog({ role, action: `TRIAGE:${risk.level}`, patientId });
  return entry;
}

export function updateQueueStatus(patientId, status, role) {
  requireRole(role);
  if (!Object.values(QUEUE_STATUS).includes(status)) throw new Error('Status inválido.');

  const queue = readTable(KEYS.queue);
  const entry = queue.find((e) => e.patientId === patientId);
  if (!entry) throw new Error('Paciente não está na fila.');

  const previous = entry.status;
  entry.status = status;
  writeTable(KEYS.queue, queue);
  appendLog({ role, action: `STATUS:${previous}->${status}`, patientId });
  return entry;
}

/* ---------- Seed / Reset ---------- */

export function seedPatients(patients, role) {
  if (getPatients().length) return;
  patients.forEach((p) => {
    createPatient(p);
    triagePatient(p.id, role);
  });
}

export function clearData() {
  [KEYS.patients, KEYS.queue].forEach((key) => localStorage.removeItem(key));
}

/** Demo-only: wipes all tables (audit included) and reseeds; the reset itself is logged first. */
export function resetDemo(patients, role, seedRole = role) {
  requireRole(role);
  Object.values(KEYS).forEach((key) => localStorage.removeItem(key));
  appendLog({ role, action: 'DEMO_RESET', patientId: null });
  seedPatients(patients, seedRole);
}
