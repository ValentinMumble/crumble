import {describe, expect, it} from 'vitest';
import type {Recipe, Words} from '../api/_lib/recipe';
import {guessLanguage, shownIn, withLines, withWords, wordsIn} from './words';

const words = (...ingredients: string[]): Words => ({ingredients, steps: [], notes: ''});
const recipe = (rest: Partial<Recipe>) => ({title: 'Soupe', ...words(), ...rest}) as Recipe;
const both = recipe({...words('leeks'), language: 'en', other: words('poireaux')});

describe('a recipe told in both languages', () => {
  it('is read in the wanted one', () => {
    expect(wordsIn(both, 'en').ingredients).toEqual(['leeks']);
    expect(wordsIn(both, 'fr').ingredients).toEqual(['poireaux']);
    expect([shownIn(both, 'en'), shownIn(both, 'fr')]).toEqual(['en', 'fr']);
  });

  it('changes one text and leaves the other', () => {
    expect(withWords(both, 'fr', words('ail'))).toEqual({other: words('ail'), ingredients: ['leeks']});
    expect(withWords(both, 'en', words('garlic'))).toEqual({
      ...words('garlic'),
      language: 'en',
      other: words('poireaux'),
    });
  });

  it('changes the amounts in both', () => {
    const counted = recipe({
      ...words('2 leeks', '1.2 kg rice'),
      language: 'en',
      other: words('2 poireaux', '1,2 kg de riz'),
    });
    expect(withWords(counted, 'en', words('3 leeks', '1.3 kg rice')).other?.ingredients).toEqual([
      '3 poireaux',
      '1,3 kg de riz',
    ]);
    expect(withWords(counted, 'fr', words('3 poireaux', '1,3 kg de riz')).ingredients).toEqual([
      '3 leeks',
      '1.3 kg rice',
    ]);
  });

  it('gets new steps in both', () => {
    const {steps, other} = withLines(both, 'en', 'steps', ['Chop.', 'Cook.']);
    expect([steps, other?.steps, other?.ingredients]).toEqual([['Chop.', 'Cook.'], ['Chop.', 'Cook.'], ['poireaux']]);
  });

  it('gets a new ingredient in both', () => {
    expect(withLines(both, 'fr', 'ingredients', ['sel'])).toEqual({
      ingredients: ['leeks', 'sel'],
      language: 'en',
      other: words('poireaux', 'sel'),
    });
  });
});

it('shows the only text a recipe has, whichever is wanted', () => {
  const french = recipe({...words('ail'), language: 'fr'});
  expect(shownIn(french, 'en')).toBe('fr');
  expect(wordsIn(french, 'en').ingredients).toEqual(['ail']);
  // Saved before there were two languages: English.
  expect(shownIn(recipe(words('garlic')), 'fr')).toBe('en');
});

it('starts a recipe with no text yet in the wanted language', () => {
  const empty = recipe({language: 'en'});
  expect(shownIn(empty, 'fr')).toBe('fr');
  expect(withLines(empty, 'fr', 'ingredients', ['riz'])).toEqual({ingredients: ['riz'], language: 'fr'});
});

it('tells French from English, and trusts the app when the words do not say', () => {
  const french = {ingredients: ['200 g de riz', 'sel'], steps: ['Cuire dans la poêle.'], notes: ''};
  const english = {ingredients: ['200 g rice'], steps: ['Fry in the pan, then rest.'], notes: ''};
  expect(guessLanguage(french, 'en')).toBe('fr');
  expect(guessLanguage(english, 'fr')).toBe('en');
  expect(guessLanguage(words('lardons', 'reblochon'), 'fr')).toBe('fr');
  expect(guessLanguage(words('lardons', 'crème fraîche'), 'en')).toBe('en');
});
