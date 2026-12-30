import type {Language, Recipe} from '../api/_lib/recipe';
import {lastMade} from './dishes';
import type {Text} from './text';

/** `2026-12-29` as "29/12/2026". */
export const dayText = (day: string) => day.split('-').reverse().join('/');

/** `2026-12-29` as "Tue 29/12/2026", or "mar. 29/12/2026" in French. */
export const weekdayText = (day: string, language: Language) =>
  `${new Date(`${day}T12:00:00`).toLocaleDateString('fr' === language ? 'fr-FR' : 'en-GB', {weekday: 'short'})} ${dayText(day)}`;

/** How long a dish's name is: the shorter, the bigger it is written. */
export const lengthOf = (title: string) => (title.length <= 12 ? 'short' : title.length <= 20 ? 'medium' : 'long');

export function timeText(minutes: number): string {
  if (minutes < 60) return `${minutes} min`;
  const rest = minutes % 60;

  return `${Math.floor(minutes / 60)} h${rest ? ` ${String(rest).padStart(2, '0')}` : ''}`;
}

export function madeText(recipe: Recipe, evening: string, text: Text): string {
  const last = lastMade(recipe);
  if (!last) return text.neverMade;

  return last === evening ? text.madeTonight : text.lastMade(dayText(last));
}

/** Typed or pasted text as its lines, without the empty ones. */
export const toLines = (text: string) =>
  text
    .split('\n')
    .map(line => line.trim())
    .filter(Boolean);

/** For searching: no accents, no capitals. */
export const plain = (text: string) =>
  text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .replace(/œ/gi, 'oe')
    .toLowerCase();

/** "35" or "1 h 10" as minutes, null when empty, undefined when it is no time. */
export function parseMinutes(text: string): number | null | undefined {
  const words = text.trim();
  if (!words) return null;
  const match = /^(?:(\d+)\s*h(?:\s*(\d{1,2}))?|(\d+))\s*(?:min(?:utes?)?)?$/i.exec(words);
  const minutes = match ? Number(match[1] ?? 0) * 60 + Number(match[2] ?? 0) + Number(match[3] ?? 0) : 0;

  return minutes || undefined;
}

export function parseServings(text: string): number | null | undefined {
  const words = text.trim();
  if (!words) return null;

  return /^\d{1,3}$/.test(words) && Number(words) >= 1 && Number(words) <= 100 ? Number(words) : undefined;
}
