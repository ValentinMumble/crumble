/** What a recipe is, for the server and the app. */

export const COURSES = ['main', 'starter', 'dessert', 'other'] as const;
export type Course = (typeof COURSES)[number];

export const LANGUAGES = ['en', 'fr'] as const;
export type Language = (typeof LANGUAGES)[number];

/** The part told in a language. A dish's name is not in it: it stays as it was written. */
export type Words = {
  /** One a line; a line ending with a colon ("For the sauce:") heads the ones after it. */
  ingredients: string[];
  steps: string[];
  notes: string;
};

/** The part that is typed or pasted. */
export type Draft = Words & {
  title: string;
  course: Course;
  /** From start to plate. */
  minutes: number | null;
  servings: number | null;
  /** The language of its words. Missing on a recipe saved before there were two: English. */
  language?: Language;
  /** The same words in the other language, once it has them. */
  other?: Words | null;
  /** What is in it or what it needs: rice, pork, oven. Missing on a recipe saved before tags. */
  tags?: string[];
};

export type Recipe = Draft & {
  id: string;
  /** The evenings it was made, `2026-12-29`, oldest first. */
  madeOn: string[];
  addedAt: string;
};

export type RecipeList = {version: string; recipes: Recipe[]};

const LINES_MAX = 100;
const LINE_MAX = 3000;
const TAGS_MAX = 20;
const TAG_MAX = 30;

const wholeNumber = (value: unknown, most: number) =>
  null === value || (Number.isInteger(value) && (value as number) >= 1 && (value as number) <= most);

const lines = (value: unknown) =>
  Array.isArray(value) &&
  value.length <= LINES_MAX &&
  value.every(line => 'string' === typeof line && line.trim() && line.length <= LINE_MAX);

const areTags = (value: unknown) =>
  undefined === value ||
  (Array.isArray(value) &&
    value.length <= TAGS_MAX &&
    value.every(tag => 'string' === typeof tag && tag.trim() && tag.trim().length <= TAG_MAX));

/** What is wrong with a recipe's words, or null. */
function problemWithWords({ingredients, steps, notes}: Partial<Record<keyof Words, unknown>>): string | null {
  if (!lines(ingredients)) return 'The ingredients are too long';
  if (!lines(steps)) return 'The steps are too long';

  return 'string' !== typeof notes || notes.length > 10_000 ? 'The notes are too long' : null;
}

/** The first thing wrong with a recipe, in words to show, or null. */
export function problemWith(draft: Partial<Record<keyof Draft, unknown>>): string | null {
  const {title, course, minutes, servings, tags, language, other} = draft;
  if ('string' !== typeof title || !title.trim()) return 'Give the recipe a name';
  if (title.length > 200) return 'The name is too long';
  if (!COURSES.includes(course as Course)) return 'Pick a course';
  if (!wholeNumber(minutes, 10_000)) return 'The time must be a whole number of minutes';
  if (!wholeNumber(servings, 100)) return 'The number of people must be from 1 to 100';
  if (!areTags(tags)) return `Use at most ${TAGS_MAX} tags, of ${TAG_MAX} letters each`;
  if (undefined !== language && !LANGUAGES.includes(language as Language)) return 'Pick French or English';

  return problemWithWords(draft) ?? (other ? problemWithWords(other) : null);
}

const cleanWords = ({ingredients, steps, notes}: Words): Words => ({
  ingredients: ingredients.map(line => line.trim()),
  steps: steps.map(line => line.trim()),
  notes: notes.trim(),
});

/** Only a recipe's own fields, trimmed: whatever else was sent is dropped. */
export const cleanDraft = (draft: Draft): Draft => ({
  title: draft.title.trim(),
  course: draft.course,
  minutes: draft.minutes,
  servings: draft.servings,
  ...cleanWords(draft),
  language: draft.language ?? 'en',
  ...(draft.other && {other: cleanWords(draft.other)}),
  tags: [...new Set((draft.tags ?? []).map(tag => tag.trim().toLowerCase()))],
});

export const isDay = (value: unknown): value is string =>
  'string' === typeof value && /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value));
