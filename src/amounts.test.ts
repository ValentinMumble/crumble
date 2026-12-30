import {describe, expect, it} from 'vitest';
import {followAmounts, stepped} from './amounts';

const more = (line: string) => stepped(line, 1, 'en');
const less = (line: string) => stepped(line, -1, 'en');

describe('one tap on an amount', () => {
  it('counts things and spoons one by one, down to a half', () => {
    expect([more('1 onion'), more('2 tbsp sugar'), more('12 slices of ham')]).toEqual([
      '2 onion',
      '3 tbsp sugar',
      '13 slices of ham',
    ]);
    expect([less('2 eggs'), less('1 lemon'), less('juice of 1/2 lemon'), more('juice of 1/2 lemon')]).toEqual([
      '1 eggs',
      '1/2 lemon',
      null,
      'juice of 1 lemon',
    ]);
    expect([more('1 1/2 lemons'), less('1 1/2 lemons')]).toEqual(['2 lemons', '1 lemons']);
  });

  it('goes by round steps that fit the size', () => {
    expect([more('400 g pasta'), less('400 g pasta')]).toEqual(['450 g pasta', '350 g pasta']);
    expect([more('160 g tomatoes'), less('160 g tomatoes')]).toEqual(['200 g tomatoes', '150 g tomatoes']);
    expect([more('25g nuts'), less('100 g butter'), more('600 g fish')]).toEqual([
      '30g nuts',
      '90 g butter',
      '700 g fish',
    ]);
    expect([more('12 cl oil'), less('6 cl oil'), less('5 g salt')]).toEqual(['15 cl oil', '5 cl oil', null]);
  });

  it('writes a decimal as its language does', () => {
    expect(more('1.2 kg potatoes')).toBe('1.3 kg potatoes');
    expect(stepped('1,2 kg de patates', 1, 'fr')).toBe('1,3 kg de patates');
    expect(stepped('1 kg de patates', -1, 'fr')).toBe('0,9 kg de patates');
    expect(stepped('0,3 l de lait', 1, 'fr')).toBe('0,4 l de lait');
  });

  it('comes back to where it was', () => {
    for (const line of ['50 g flour', '100 g flour', '500 g flour', '2 kg flour', '10 cl milk', '50 cl milk', '1 egg'])
      expect(less(more(line)!)).toBe(line);
  });

  it('leaves alone what has no single amount', () => {
    for (const line of ['salt', 'Sauce:', '2 to 3 onions', '2-3 onions', '2 à 3 oignons', '30 % cream', 'T45 flour'])
      expect(more(line)).toBeNull();
  });

  it('takes the first amount when there are two', () => {
    expect(more('1 squash, about 1.2 kg')).toBe('2 squash, about 1.2 kg');
  });
});

describe('the other language', () => {
  const before = ['400 g rice', '2 eggs', 'salt'];
  const other = ['400 g de riz', '2 oeufs', 'sel'];
  const follow = (after: string[]) => followAmounts(before, after, other, 'fr');

  it('gets the new amounts', () => {
    expect(follow(['450 g rice', '3 eggs', 'salt'])).toEqual(['450 g de riz', '3 oeufs', 'sel']);
  });

  it('gets them when lines were added, moved or taken out', () => {
    expect(follow(['3 eggs', '1 lemon', '450 g rice'])).toEqual(['450 g de riz', '3 oeufs', 'sel']);
  });

  it('stays as it is for a line whose words changed', () => {
    expect(follow(['450 g brown rice', '2 eggs', 'salt'])).toEqual(other);
  });

  it('stays as it is when the two did not say the same', () => {
    expect(followAmounts(['400 g rice'], ['450 g rice'], ['1 bol de riz'], 'fr')).toEqual(['1 bol de riz']);
    expect(followAmounts(before, ['450 g rice'], ['400 g de riz'], 'fr')).toEqual(['400 g de riz']);
  });

  it('tells two lines with the same words apart by their order', () => {
    const oil = ['2 tbsp oil', '6 tbsp oil'];
    const huile = ["2 c. à soupe d'huile", "6 c. à soupe d'huile"];
    expect(followAmounts(oil, ['2 tbsp oil', '7 tbsp oil'], huile, 'fr')).toEqual([huile[0], "7 c. à soupe d'huile"]);
  });
});
