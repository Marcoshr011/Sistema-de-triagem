import { LEVELS } from '../services/triageEngine.js';

const ROLE_LABELS = Object.freeze({ RECEPTION: 'Recepção', NURSE: 'Enfermagem', DOCTOR: 'Médico', SYSTEM: 'Sistema' });

const STATUS_LABELS = Object.freeze({
  WAITING: 'Aguardando médico',
  IN_CARE: 'Em atendimento',
  DISCHARGED: 'Alta / Finalizado',
});

export const formatRole = (role) => ROLE_LABELS[role] ?? role ?? '—';

export function formatAction(action = '') {
  const [type, detail = ''] = action.split(':');
  if (type === 'TRIAGE') return `Triagem: ${LEVELS[detail]?.label ?? detail}`;
  if (type === 'STATUS') {
    const [from, to] = detail.split('->');
    return `Status: ${STATUS_LABELS[from] ?? from} → ${STATUS_LABELS[to] ?? to}`;
  }
  if (type === 'DEMO_RESET') return 'Demo resetada';
  return action;
}

export const formatDateTime = (isoDate) =>
  new Date(isoDate).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'medium' });
