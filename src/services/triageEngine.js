export const LEVELS = Object.freeze({
  RED: Object.freeze({ code: 'RED', label: 'Vermelho - Emergência', maxWaitMinutes: 0, rank: 0 }),
  ORANGE: Object.freeze({ code: 'ORANGE', label: 'Laranja - Muito Urgente', maxWaitMinutes: 10, rank: 1 }),
  YELLOW: Object.freeze({ code: 'YELLOW', label: 'Amarelo - Urgente', maxWaitMinutes: 60, rank: 2 }),
  GREEN: Object.freeze({ code: 'GREEN', label: 'Verde - Pouco Urgente', maxWaitMinutes: 120, rank: 3 }),
  BLUE: Object.freeze({ code: 'BLUE', label: 'Azul - Não Urgente', maxWaitMinutes: 240, rank: 4 }),
});

export const CRITICAL_LIMITS = Object.freeze({
  spo2: { min: 90, unit: '%', label: 'SatO2' },
  sbp: { min: 90, max: 180, unit: 'mmHg', label: 'PAS' },
  hr: { min: 50, max: 130, unit: 'bpm', label: 'FC' },
  temp: { min: 35, max: 39.5, unit: '°C', label: 'Temperatura' },
});

// Non-critical but abnormal ranges used to differentiate YELLOW/GREEN.
const WARNING_LIMITS = Object.freeze({
  spo2: { min: 94 },
  sbp: { min: 100, max: 160 },
  hr: { min: 60, max: 110 },
  temp: { min: 35.5, max: 38 },
});

const isNumber = (value) => typeof value === 'number' && Number.isFinite(value);

const isOutOfRange = (value, limits) =>
  (limits.min !== undefined && value < limits.min) ||
  (limits.max !== undefined && value > limits.max);

export function validateVitals(vitals = {}) {
  const errors = [];
  Object.keys(CRITICAL_LIMITS).forEach((field) => {
    if (!isNumber(vitals[field])) {
      errors.push(`${CRITICAL_LIMITS[field].label} ausente ou inválido.`);
    }
  });
  return { valid: errors.length === 0, errors };
}

export function getCriticalAlerts(vitals = {}) {
  return Object.entries(CRITICAL_LIMITS)
    .filter(([field, limits]) => isNumber(vitals[field]) && isOutOfRange(vitals[field], limits))
    .map(([field, limits]) => ({
      field,
      value: vitals[field],
      message: `${limits.label} crítico: ${vitals[field]} ${limits.unit}`,
    }));
}

function countWarnings(vitals) {
  return Object.entries(WARNING_LIMITS)
    .filter(([field, limits]) => isNumber(vitals[field]) && isOutOfRange(vitals[field], limits))
    .length;
}

/*
 * Simplified Manchester decision:
 * RED    -> unresponsive, or 2+ critical triggers
 * ORANGE -> 1 critical trigger, or severe pain (>= 8)
 * YELLOW -> 2+ warnings, or moderate-high pain (>= 5)
 * GREEN  -> 1 warning, or mild pain (>= 1)
 * BLUE   -> everything normal
 */
export function calculateRisk({ vitals = {}, painScale = 0, consciousness = 'alert' } = {}) {
  const validation = validateVitals(vitals);
  if (!validation.valid) {
    return { valid: false, errors: validation.errors };
  }

  const alerts = getCriticalAlerts(vitals);
  const warnings = countWarnings(vitals);
  let level;

  if (consciousness === 'unresponsive' || alerts.length >= 2) level = LEVELS.RED;
  else if (alerts.length === 1 || painScale >= 8) level = LEVELS.ORANGE;
  else if (warnings >= 2 || painScale >= 5) level = LEVELS.YELLOW;
  else if (warnings === 1 || painScale >= 1) level = LEVELS.GREEN;
  else level = LEVELS.BLUE;

  return {
    valid: true,
    level: level.code,
    label: level.label,
    maxWaitMinutes: level.maxWaitMinutes,
    isCritical: alerts.length > 0,
    alerts,
  };
}

export function compareByPriority(a, b) {
  const rankDiff = LEVELS[a.level].rank - LEVELS[b.level].rank;
  return rankDiff !== 0 ? rankDiff : new Date(a.arrivedAt) - new Date(b.arrivedAt);
}
