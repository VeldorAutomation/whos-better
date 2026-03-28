export function convertWeight(
  value: number,
  from: 'metric' | 'imperial',
  to: 'metric' | 'imperial'
): number {
  if (from === to) return value;

  if (from === 'imperial' && to === 'metric') {
    return value * 0.453592;
  }

  return value * 2.20462;
}

export function formatWeight(value: number, units: 'metric' | 'imperial'): string {
  return `${Math.round(value)} ${units === 'metric' ? 'kg' : 'lbs'}`;
}

export function convertHeight(
  value: number,
  from: 'metric' | 'imperial',
  to: 'metric' | 'imperial'
): number {
  if (from === to) return value;

  if (from === 'imperial' && to === 'metric') {
    return value * 2.54;
  }

  return value * 0.393701;
}

export function formatHeight(value: number, units: 'metric' | 'imperial'): string {
  if (units === 'metric') {
    return `${Math.round(value)} cm`;
  }

  const totalInches = value;
  const feet = Math.floor(totalInches / 12);
  const inches = Math.round(totalInches % 12);
  return `${feet}'${inches}"`;
}

export function convertDistance(
  value: number,
  from: 'metric' | 'imperial',
  to: 'metric' | 'imperial'
): number {
  if (from === to) return value;

  if (from === 'metric' && to === 'imperial') {
    return value * 0.621371;
  }

  return value * 1.60934;
}

export function formatDistance(value: number, units: 'metric' | 'imperial'): string {
  const rounded = units === 'metric' ? value.toFixed(2) : value.toFixed(2);
  return `${rounded} ${units === 'metric' ? 'km' : 'mi'}`;
}

export function getDistanceUnit(units: 'metric' | 'imperial'): string {
  return units === 'metric' ? 'km' : 'mi';
}

export function calculatePace(
  distanceKm: number,
  durationMinutes: number,
  units: 'metric' | 'imperial'
): string {
  if (!distanceKm || !durationMinutes || distanceKm === 0) {
    return '';
  }

  const distance = units === 'imperial'
    ? convertDistance(distanceKm, 'metric', 'imperial')
    : distanceKm;

  const paceMinutesPerUnit = durationMinutes / distance;
  const paceMinutes = Math.floor(paceMinutesPerUnit);
  const paceSeconds = Math.round((paceMinutesPerUnit - paceMinutes) * 60);

  const unit = units === 'metric' ? 'km' : 'mi';
  return `${paceMinutes}:${paceSeconds.toString().padStart(2, '0')}/${unit}`;
}
