import type {Course, Recipe} from '../api/_lib/recipe';
import {lastMade} from './dishes';

/** `2026-12-29` as "29 December", with the year when it is another one than `today`'s. */
export function dayText(day: string, today: string): string {
  return new Date(`${day}T12:00:00`).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'long',
    year: day.slice(0, 4) === today.slice(0, 4) ? undefined : 'numeric',
  });
}

/** `2026-12-29` as "Tue 29 Dec". */
export const shortDay = (day: string) =>
  new Date(`${day}T12:00:00`).toLocaleDateString('en-GB', {weekday: 'short', day: 'numeric', month: 'short'});

/** How long a dish's name is: the shorter, the bigger it is written. */
export const lengthOf = (title: string) => (title.length <= 12 ? 'short' : title.length <= 20 ? 'medium' : 'long');

export function timeText(minutes: number): string {
  if (minutes < 60) return `${minutes} min`;
  const rest = minutes % 60;

  return `${Math.floor(minutes / 60)} h${rest ? ` ${String(rest).padStart(2, '0')}` : ''}`;
}

export function madeText(recipe: Recipe, evening: string): string {
  const last = lastMade(recipe);
  if (!last) return 'never made';

  return last === evening ? 'made tonight' : `last made ${dayText(last, evening)}`;
}

export const COURSE_NAMES: Record<Course, {one: string; many: string}> = {
  main: {one: 'Main', many: 'Mains'},
  starter: {one: 'Starter', many: 'Starters'},
  dessert: {one: 'Dessert', many: 'Desserts'},
  other: {one: 'Other', many: 'Everything else'},
};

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
