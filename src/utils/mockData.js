// Expected outcomes: p-001 RED, p-002 YELLOW, p-003 BLUE.
export const mockPatients = Object.freeze([
  {
    id: 'p-001',
    name: 'Maria Oliveira',
    birthDate: '1948-03-12',
    complaint: 'Falta de ar intensa e dor no peito',
    vitals: { spo2: 86, sbp: 85, hr: 138, temp: 36.8 },
    painScale: 9,
    consciousness: 'alert',
    arrivedAt: '2026-12-07T10:05:00.000Z',
  },
  {
    id: 'p-002',
    name: 'João Santos',
    birthDate: '1985-07-24',
    complaint: 'Febre e dor de cabeça há 2 dias',
    vitals: { spo2: 95, sbp: 128, hr: 115, temp: 38.6 },
    painScale: 5,
    consciousness: 'alert',
    arrivedAt: '2026-12-07T10:12:00.000Z',
  },
  {
    id: 'p-003',
    name: 'Ana Costa',
    birthDate: '2001-11-02',
    complaint: 'Renovação de receita',
    vitals: { spo2: 98, sbp: 118, hr: 72, temp: 36.5 },
    painScale: 0,
    consciousness: 'alert',
    arrivedAt: '2026-12-07T10:20:00.000Z',
  },
]);
