import {describe, expect, it} from 'vitest';
import type {Course, Recipe} from '../api/_lib/recipe';
import {dayText, madeText, parseMinutes, parseServings, plain, timeText, weekdayText} from './format';
import {dishesFor, eveningBefore, eveningOf, menuFor, pickAgain, type Menu} from './dishes';
import {TEXTS} from './text';

const recipe = (id: string, madeOn: string[] = [], course: Course = 'main'): Recipe => ({
  id,
  title: id,
  course,
  minutes: null,
  servings: null,
  ingredients: [],
  steps: [],
  notes: '',
  madeOn,
  addedAt: '2026-01-01T00:00:00.000Z',
});
const ids = (recipes: Recipe[]) => recipes.map(({id}) => id);
const EVENING = '2026-12-29';

describe('dishesFor', () => {
  it('puts the dishes never made first, then the ones made longest ago', () => {
    const recipes = [recipe('october', ['2026-10-04']), recipe('new'), recipe('may', ['2025-01-01', '2026-05-02'])];
    expect(ids(dishesFor(recipes, EVENING))).toEqual(['new', 'may', 'october']);
  });

  it('leaves out what was made in the last two weeks, and what is not a main', () => {
    const recipes = [recipe('old', ['2026-12-01']), recipe('fresh', ['2026-12-20']), recipe('cake', [], 'dessert')];
    expect(ids(dishesFor(recipes, EVENING))).toEqual(['old']);
  });

  it('falls back on recent dishes when there is nothing else, never the one made tonight', () => {
    const recipes = [recipe('sunday', ['2026-12-27']), recipe('tonight', [EVENING])];
    expect(ids(dishesFor(recipes, EVENING))).toEqual(['sunday']);
  });

  it('keeps the same order all evening and changes it the next', () => {
    const recipes = Array.from({length: 12}, (_, index) => recipe(`dish-${index}`));
    const tonight = ids(dishesFor(recipes, EVENING));
    expect(ids(dishesFor([...recipes].reverse(), EVENING))).toEqual(tonight);
    expect(ids(dishesFor(recipes, '2026-12-30'))).not.toEqual(tonight);
  });
});

describe('menuFor', () => {
  const recipes = Array.from({length: 7}, (_, index) => recipe(`dish-${index}`));
  const first = ids(menuFor(recipes, EVENING));
  const menu: Menu = {ids: first, seen: []};

  it('stays the same when a dish is added or made', () => {
    const more = Array.from({length: 20}, (_, index) => recipe(`more-${index}`));
    const changed = recipes.map(known => (known.id === first[1] ? {...known, madeOn: [EVENING]} : known));
    expect(ids(menuFor([...more, ...changed], EVENING, menu))).toEqual(first);
  });

  it('gives the place of a deleted dish to the next one', () => {
    const left = recipes.filter(({id}) => id !== first[0]);
    const now = ids(menuFor(left, EVENING, menu));
    expect(now.slice(0, 2)).toEqual(first.slice(1));
    expect(now).toHaveLength(3);
  });

  it('shows every dish before one comes back, then the ones seen longest ago', () => {
    const second = ids(menuFor(recipes, EVENING, pickAgain(menu)));
    const third = ids(menuFor(recipes, EVENING, pickAgain({ids: second, seen: pickAgain(menu).seen})));
    expect(new Set([...first, ...second, ...third]).size).toBe(7);
    expect(third.slice(1)).toEqual(first.slice(0, 2));
  });

  it('does not suggest again the dish made tonight', () => {
    const changed = recipes.map(known => (known.id === first[0] ? {...known, madeOn: [EVENING]} : known));
    expect(ids(menuFor(changed, EVENING, pickAgain(menu)))).not.toContain(first[0]);
  });
});

it('eveningBefore crosses months and years', () => {
  expect(eveningBefore('2026-12-29')).toBe('2026-12-28');
  expect(eveningBefore('2027-01-01')).toBe('2026-12-31');
  expect(eveningBefore('2028-03-01')).toBe('2028-02-29');
});

it('eveningOf counts the small hours as the night before', () => {
  expect(eveningOf(new Date(2026, 11, 30, 1, 30))).toBe('2026-12-29');
  expect(eveningOf(new Date(2026, 11, 30, 19, 0))).toBe('2026-12-30');
});

it('reads and writes times and servings', () => {
  expect([35, 60, 65].map(timeText)).toEqual(['35 min', '1 h', '1 h 05']);
  expect(['35', '1 h 10', '2h', '45 min', '', 'soon', '0'].map(parseMinutes)).toEqual([
    35,
    70,
    120,
    45,
    null,
    undefined,
    undefined,
  ]);
  expect(['4', '', '0', 'four'].map(parseServings)).toEqual([4, null, undefined, undefined]);
});

it('writes days as dd/mm/yyyy', () => {
  expect(dayText('2026-12-29')).toBe('29/12/2026');
  expect(weekdayText('2026-12-29', 'en')).toBe('Tue 29/12/2026');
  expect(weekdayText('2026-12-29', 'fr')).toBe('mar. 29/12/2026');
});

it('says when a dish was last made', () => {
  expect(madeText(recipe('a'), EVENING, TEXTS.en)).toBe('never made');
  expect(madeText(recipe('a', [EVENING]), EVENING, TEXTS.en)).toBe('made tonight');
  expect(madeText(recipe('a', ['2025-10-04']), EVENING, TEXTS.en)).toBe('last made 04/10/2025');
  expect(madeText(recipe('a', ['2025-10-04']), EVENING, TEXTS.fr)).toBe('fait le 04/10/2025');
  expect(plain('Bœuf à la crème')).toBe('boeuf a la creme');
});
