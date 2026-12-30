import {describe, expect, it} from 'vitest';
import type {Recipe} from '../api/_lib/recipe';
import {guessTags, hasTags, sortTags, tagNamed, tagsUsed, tagText} from './tags';

const tagged = (tags?: string[]) => ({tags}) as Recipe;

describe('guessTags', () => {
  it('reads what is in the dish and what it needs, in French and English', () => {
    expect(guessTags('Tartiflette\n1 kg de pommes de terre\n200 g de lardons\nCuire au four 20 min')).toEqual([
      'pork',
      'potatoes',
      'oven',
    ]);
    expect(guessTags('Salmon with rice\nPreheat the oven')).toEqual(['fish', 'rice', 'oven']);
    expect(guessTags('Bœuf bourguignon')).toEqual(['beef']);
    expect(guessTags('Chicken curry')).toEqual(['chicken']);
    expect(guessTags('Pâtes au pesto')).toEqual(['pasta']);
    expect(guessTags('Croque-monsieur')).toEqual(['grill']);
  });

  it('is not fooled by a number, a dough, a sauce or a stock', () => {
    expect(guessTags('Four eggs\n1 pâte brisée\n1 tbsp fish sauce\nvinaigre de riz\nbouillon de poulet')).toEqual([]);
    expect(guessTags('2 patates douces\n500 ml chicken stock\nsweet potatoes')).toEqual([]);
  });
});

it('asks for every wanted tag, and takes recipes saved before tags', () => {
  expect(hasTags(tagged(['pork', 'oven']), ['pork', 'oven'])).toBe(true);
  expect(hasTags(tagged(['pork']), ['pork', 'oven'])).toBe(false);
  expect(hasTags(tagged(), ['pork'])).toBe(false);
  expect(hasTags(tagged(), [])).toBe(true);
});

it('lists the tags in use once each, own ones last', () => {
  expect(tagsUsed([tagged(['soup', 'oven']), tagged(), tagged(['rice', 'oven', 'apéro'])])).toEqual([
    'rice',
    'oven',
    'apéro',
    'soup',
  ]);
  expect(sortTags(['grill', 'pork', 'grill'])).toEqual(['pork', 'grill']);
});

it('shows the tags in French, and knows them when typed in French', () => {
  expect(['beef', 'grill', 'apéro'].map(tag => tagText(tag, 'fr'))).toEqual(['bœuf', 'grill', 'apéro']);
  expect(tagText('beef', 'en')).toBe('beef');
  expect(['boeuf', 'pâtes', 'four', 'apéro'].map(tagNamed)).toEqual(['beef', 'pasta', 'oven', 'apéro']);
});
