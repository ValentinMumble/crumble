import type {Language, Recipe} from '../api/_lib/recipe';
import {plain} from './format';

/** What a dish needs, apart from what is in it. */
const TOOLS = ['oven', 'grill'];
export const isTool = (tag: string) => TOOLS.includes(tag);

/** The tags offered from the start: what is in the dish, then what it needs. Any other can be typed. */
export const TAGS = ['pork', 'beef', 'chicken', 'fish', 'veggie', 'pasta', 'rice', 'potatoes', ...TOOLS];

const FRENCH: Record<string, string> = {
  pork: 'porc',
  beef: 'bœuf',
  chicken: 'poulet',
  fish: 'poisson',
  veggie: 'végé',
  pasta: 'pâtes',
  rice: 'riz',
  potatoes: 'patates',
  oven: 'four',
};

/** A tag as shown. Saved ones are in English, own ones as typed. */
export const tagText = (tag: string, language: Language) => ('fr' === language && FRENCH[tag]) || tag;

/** The tag typed words name: "porc" is the offered "pork", anything else is a tag of its own. */
export const tagNamed = (typed: string): string =>
  TAGS.find(tag => FRENCH[tag] && plain(FRENCH[tag]) === plain(typed)) ?? typed;

/** The offered tags first, in their order, then the others by name. */
export function sortTags(tags: string[]): string[] {
  const rank = (tag: string) => (TAGS.includes(tag) ? TAGS.indexOf(tag) : TAGS.length);

  return [...new Set(tags)].sort((one, other) => rank(one) - rank(other) || one.localeCompare(other, 'fr'));
}

/** The tag that gives a dish its color. */
export const mainTag = (tags: string[]): string | undefined => sortTags(tags)[0];

export const tagsUsed = (recipes: Recipe[]) => sortTags(recipes.flatMap(({tags = []}) => tags));

export const toggleTag = (tags: string[], tag: string) =>
  tags.includes(tag) ? tags.filter(known => known !== tag) : [...tags, tag];

/** True when the recipe has every wanted tag: "pork" and "oven" asks for both. */
export const hasTags = ({tags = []}: Recipe, wanted: string[]) => wanted.every(tag => tags.includes(tag));

/** A meat, not the stock made of it. */
const meatSign = (words: string) => new RegExp(`(?<!bouillon de )\\b(?:${words})\\b(?! (?:stock|broth))`);

/** Words that give a tag away, in French or English, without accents. "Four" alone is also the number in English. */
const SIGNS: Record<string, RegExp> = {
  pork: meatSign('porc|lardons?|jambon|saucisses?|chorizo|bacon|pork|ham|sausages?'),
  beef: meatSign('boeuf|beef'),
  chicken: meatSign('poulet|chicken'),
  fish: /(?<!sauce )\b(?:poissons?|saumon|thon|cabillaud|colin|truite|sardines?|crevettes?|fish|salmon|tuna|cod|trout|shrimps?|prawns?)\b(?! sauce)/,
  pasta: /\b(?:pates|pasta|spaghettis?|tagliatelles?|penne|lasagnes?|macaronis?|linguine|gnocchis?)\b/,
  rice: /(?<!vinaigre de )\b(?:riz|rice|risotto)\b(?! vinegar)/,
  potatoes: /\b(?:pommes? de terre|patates?(?! douces?)|(?<!sweet )potato(?:es)?)\b/,
  oven: /\b(?:(?:au|le|du) four|enfourne[rz]?|oven)\b/,
  grill: /\b(?:grill|croques?[ -]monsieur|panini)\b/,
};

/** The tags a pasted recipe seems to have, to check before saving. */
export function guessTags(text: string): string[] {
  const words = plain(text);

  return TAGS.filter(tag => SIGNS[tag]?.test(words));
}
