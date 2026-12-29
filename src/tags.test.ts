import {describe, expect, it} from 'vitest';
import type {Recipe} from '../api/_lib/recipe';
import {guessTags, hasTags, sortTags, tagsUsed} from './tags';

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
    expect(guessTags('Chicken curry, or lamb')).toEqual(['chicken', 'meat']);
    expect(guessTags('Pâtes au pesto')).toEqual(['pasta']);
    expect(guessTags('Croque-monsieur')).toEqual(['grill']);
  });

  it('is not fooled by a number, a dough, a sauce or a stock', () => {
    expect(guessTags('Four eggs\n1 pâte brisée\n1 tbsp fish sauce\nvinaigre de riz\nbouillon de poulet')).toEqual([]);
    expect(guessTags('2 patates douces\n500 ml chicken stock\nsweet potatoes')).toEqual([]);
  });
});

it('asks for every wanted tag, and takes recipes saved before tags', () => {
  expect(hasTags(tagged(['meat', 'oven']), ['meat', 'oven'])).toBe(true);
  expect(hasTags(tagged(['meat']), ['meat', 'oven'])).toBe(false);
  expect(hasTags(tagged(), ['meat'])).toBe(false);
  expect(hasTags(tagged(['chicken']), ['meat'])).toBe(true);
  expect(hasTags(tagged(['meat']), ['chicken'])).toBe(false);
  expect(hasTags(tagged(), [])).toBe(true);
});

it('lists the tags in use once each, own ones last', () => {
  expect(tagsUsed([tagged(['soup', 'oven']), tagged(), tagged(['rice', 'oven', 'apéro'])])).toEqual([
    'rice',
    'oven',
    'apéro',
    'soup',
  ]);
  expect(sortTags(['grill', 'meat', 'grill'])).toEqual(['meat', 'grill']);
});
