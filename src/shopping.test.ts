import {expect, it} from 'vitest';
import {shoppingLink} from './shopping';

it('gives the shortcut one ingredient a line, without the headings', () => {
  const link = new URL(shoppingLink(['Sauce :', "20 cl d'huile & sel", '1/2 citron']));
  expect(link.protocol).toBe('shortcuts:');
  expect(link.searchParams.get('name')).toBe('Crumble shopping');
  expect(link.searchParams.get('text')).toBe("20 cl d'huile & sel\n1/2 citron");
  // Shortcuts reads a plus as a plus, not as a space.
  expect(link.search).not.toContain('+');
});
