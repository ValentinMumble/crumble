import type {Draft, Language, Recipe, Words} from '../api/_lib/recipe';
import {plain} from './format';

const isBlank = ({ingredients, steps, notes}: Words) => !ingredients.length && !steps.length && !notes;

/** The language of a recipe's own words: its other ones, if any, are in the second language. */
const ownLanguage = (recipe: Recipe, wanted: Language): Language =>
  isBlank(recipe) && !recipe.other ? wanted : (recipe.language ?? 'en');

/** The language a recipe can be read in: the wanted one, or the only one it has. */
export const shownIn = (recipe: Recipe, wanted: Language): Language =>
  recipe.other ? wanted : ownLanguage(recipe, wanted);

export const wordsIn = (recipe: Recipe, wanted: Language): Words =>
  recipe.other && wanted !== ownLanguage(recipe, wanted) ? recipe.other : recipe;

/** The change that gives a recipe new words in one language. Those in the other stay. */
export const withWords = (recipe: Recipe, language: Language, words: Words): Partial<Draft> =>
  recipe.other && language !== ownLanguage(recipe, language) ? {other: words} : {...words, language};

/** The change that adds an ingredient, to both languages: better one in the wrong language than one forgotten. */
export const withIngredient = (recipe: Recipe, wanted: Language, line: string): Partial<Draft> => ({
  ingredients: [...recipe.ingredients, line],
  language: ownLanguage(recipe, wanted),
  ...(recipe.other && {other: {...recipe.other, ingredients: [...recipe.other.ingredients, line]}}),
});

const FRENCH =
  /\b(?:les?|la|des?|du|une?|et|aux?|en|dans|avec|sans|sur|puis|pour|sel|poivre|ail|oignons?|oeufs?|beurre|huile|farine|sucre|lait|eau|riz)\b/g;
const ENGLISH =
  /\b(?:the|an?|of|and|with|without|in|into|then|until|for|or|to|salt|pepper|garlic|onions?|eggs?|butter|oil|flour|sugar|milk|water|rice)\b/g;

/** The language words are written in, told by the small words and the staples; the given one when they do not say. */
export function guessLanguage({ingredients, steps, notes}: Words, otherwise: Language): Language {
  const text = plain([...ingredients, ...steps, notes].join('\n'));
  const lead = (text.match(FRENCH)?.length ?? 0) - (text.match(ENGLISH)?.length ?? 0);
  if (!lead) return otherwise;

  return lead > 0 ? 'fr' : 'en';
}
