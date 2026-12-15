import type { TimeRange } from '../domain/value-objects/time-range';

const DAY_FORMATTER = new Intl.DateTimeFormat('fr-FR', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
});

const TIME_FORMATTER = new Intl.DateTimeFormat('fr-FR', {
  hour: '2-digit',
  minute: '2-digit',
});

const DATE_TIME_FORMATTER = new Intl.DateTimeFormat('fr-FR', {
  dateStyle: 'long',
  timeStyle: 'short',
});

export function dayLabel(date: Date): string {
  return DAY_FORMATTER.format(date);
}

/** Même libellé, capitalisé : utilisé en tête de section. */
export function formatDay(date: Date): string {
  const label = dayLabel(date);

  return label.charAt(0).toUpperCase() + label.slice(1);
}

export function formatTime(date: Date): string {
  return TIME_FORMATTER.format(date);
}

export function formatPeriod(period: TimeRange): string {
  return `${formatTime(period.startsAt)} – ${formatTime(period.endsAt)}`;
}

export function formatDateTime(date: Date): string {
  return DATE_TIME_FORMATTER.format(date);
}
