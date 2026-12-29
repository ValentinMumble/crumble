import type {Recipe} from '../api/_lib/recipe';
import {plain} from './format';

/** The meats with their own tag; "meat" is for the others. */
const MEATS = ['pork', 'beef', 'chicken'];

/** The tags offered from the start: what is in the dish, then what it needs. Any other can be typed. */
export const TAGS = [...MEATS, 'meat', 'fish', 'veggie', 'pasta', 'rice', 'potatoes', 'oven', 'grill'];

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

/** True when the recipe has every wanted tag: "meat" and "oven" asks for both. "meat" finds every kind of it. */
export const hasTags = ({tags = []}: Recipe, wanted: string[]) =>
  wanted.every(tag => tags.includes(tag) || ('meat' === tag && MEATS.some(meat => tags.includes(meat))));

/** A meat, not the stock made of it. */
const meatSign = (words: string) => new RegExp(`(?<!bouillon de )\\b(?:${words})\\b(?! (?:stock|broth))`);

/** Words that give a tag away, in French or English, without accents. "Four" alone is also the number in English. */
const SIGNS: Record<string, RegExp> = {
  pork: meatSign('porc|lardons?|jambon|saucisses?|chorizo|bacon|pork|ham|sausages?'),
  beef: meatSign('boeuf|beef'),
  chicken: meatSign('poulet|chicken'),
  meat: meatSign('agneau|veau|canard|dinde|viande|lamb|veal|duck|turkey'),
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
