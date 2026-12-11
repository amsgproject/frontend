export type SettingUnit = 'SECONDS' | 'MINUTES' | 'DAYS' | 'CURRENCY_PER_HOUR';

export interface Setting {
  key: string;
  group: string;
  label: string;
  description: string;
  unit: SettingUnit;
  value: number;
  defaultValue: number;
  min: number;
  max: number;
  /** Vrai si l'administrateur a remplacé la valeur par défaut. */
  customized: boolean;
}

export const UNIT_LABELS: Record<SettingUnit, string> = {
  SECONDS: 'secondes',
  MINUTES: 'minutes',
  DAYS: 'jours',
  CURRENCY_PER_HOUR: 'FCFA par heure',
};

const MINUTES_PER_DAY = 1440;
const MINUTES_PER_HOUR = 60;
const SECONDS_PER_MINUTE = 60;

/** Aide à la lecture d'une grande valeur : « 10080 minutes » devient « 7 jours ». Vide quand la valeur est déjà lisible. */
export function readableDuration(value: number, unit: SettingUnit): string {
  if (unit === 'CURRENCY_PER_HOUR' || unit === 'DAYS') return '';
  const minutes = unit === 'SECONDS' ? value / SECONDS_PER_MINUTE : value;
  if (minutes >= MINUTES_PER_DAY && minutes % MINUTES_PER_DAY === 0) {
    const days = minutes / MINUTES_PER_DAY;
    return `${days} ${days > 1 ? 'jours' : 'jour'}`;
  }
  if (minutes >= MINUTES_PER_HOUR && minutes % MINUTES_PER_HOUR === 0) {
    const hours = minutes / MINUTES_PER_HOUR;
    return `${hours} ${hours > 1 ? 'heures' : 'heure'}`;
  }
  if (unit === 'SECONDS' && value >= SECONDS_PER_MINUTE && value % SECONDS_PER_MINUTE === 0) {
    return `${value / SECONDS_PER_MINUTE} min`;
  }
  return '';
}
