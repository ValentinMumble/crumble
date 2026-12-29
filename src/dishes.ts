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

/** The menu on a page of the dishes; after the last page it starts over. */
export function menuAt(dishes: Recipe[], page: number): Recipe[] {
  const pages = Math.max(1, Math.ceil(dishes.length / MENU_SIZE));
  const start = (page % pages) * MENU_SIZE;

  return dishes.slice(start, start + MENU_SIZE);
}
