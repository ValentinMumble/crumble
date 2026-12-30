import type {Recipe} from '../api/_lib/recipe';

export const MENU_SIZE = 3;
/** A dish made this recently waits its turn, unless there is nothing else. */
const REST_DAYS = 14;
/** Until 4 in the morning it is still last night. */
const NIGHT_HOURS = 4;

const pad = (value: number) => String(value).padStart(2, '0');

/** The evening a moment belongs to, on this device's clock: `2026-12-29`. */
export function eveningOf(moment: Date): string {
  const evening = new Date(moment);
  evening.setHours(evening.getHours() - NIGHT_HOURS);

  return `${evening.getFullYear()}-${pad(evening.getMonth() + 1)}-${pad(evening.getDate())}`;
}

/** The evening before that one. */
export function eveningBefore(evening: string): string {
  const day = new Date(`${evening}T12:00:00Z`);
  day.setUTCDate(day.getUTCDate() - 1);

  return day.toISOString().slice(0, 10);
}

export const lastMade = (recipe: Recipe): string | null => recipe.madeOn.at(-1) ?? null;

/** A number that looks random but is the same all evening, so the menu does not change each time the app opens. */
function shuffleRank(text: string): number {
  let hash = 2166136261;
  for (const character of text) hash = Math.imul(hash ^ character.codePointAt(0)!, 16777619);
  // Spreads the last characters over the whole number: ids that end alike would stay side by side.
  hash = Math.imul(hash ^ (hash >>> 15), 2246822507);

  return (hash ^ (hash >>> 13)) >>> 0;
}

const daysBetween = (from: string, to: string) => (Date.parse(to) - Date.parse(from)) / 86_400_000;

/** Dishes for tonight, best first: the ones never made, in tonight's order, then the ones made longest ago. */
export function dishesFor(recipes: Recipe[], evening: string): Recipe[] {
  const mains = recipes.filter(recipe => 'main' === recipe.course);
  const never = mains
    .filter(recipe => !lastMade(recipe))
    .sort((one, other) => shuffleRank(evening + one.id) - shuffleRank(evening + other.id));
  const made = mains
    .filter(recipe => lastMade(recipe))
    .sort((one, other) => lastMade(one)!.localeCompare(lastMade(other)!));
  const rested = [...never, ...made.filter(recipe => daysBetween(lastMade(recipe)!, evening) >= REST_DAYS)];

  return rested.length ? rested : made.filter(recipe => lastMade(recipe) !== evening);
}

/** The dishes on the menu, and the ones that were on it before tonight's "Pick again". */
export type Menu = {ids: string[]; seen: string[]};

/**
 * The menu stays the same all evening, also once one of its dishes is made: only a deleted one leaves it. Free places
 * go to the dishes not seen yet, then to the ones seen longest ago.
 */
export function menuFor(recipes: Recipe[], evening: string, {ids, seen}: Menu = {ids: [], seen: []}): Recipe[] {
  const kept = recipes
    .filter(({id, course}) => 'main' === course && ids.includes(id))
    .sort((one, other) => ids.indexOf(one.id) - ids.indexOf(other.id));
  const next = dishesFor(recipes, evening)
    .filter(recipe => !kept.includes(recipe))
    .sort((one, other) => seen.lastIndexOf(one.id) - seen.lastIndexOf(other.id));

  return [...kept, ...next].slice(0, MENU_SIZE);
}

/** Clears the menu for the next dishes. */
export const pickAgain = ({ids, seen}: Menu): Menu => ({
  ids: [],
  seen: [...seen.filter(id => !ids.includes(id)), ...ids],
});
