import {describe, expect, it} from 'vitest';
import {splitRecipe} from './split';

describe('splitRecipe', () => {
  it('reads a French recipe with headings, times and servings', () => {
    expect(
      splitRecipe(`Dahl de lentilles corail
Temps total : 35 min
Préparation : 10 min
Cuisson : 25 min

Ingrédients (4 personnes) :
- 250 g de lentilles corail
- 1 oignon
- sel, poivre

Préparation
1. Émincer l'oignon et le faire revenir.
2. Ajouter les lentilles et cuire 20 min.

Astuce : encore meilleur le lendemain`),
    ).toEqual({
      title: 'Dahl de lentilles corail',
      course: 'main',
      minutes: 35,
      servings: 4,
      ingredients: ['250 g de lentilles corail', '1 oignon', 'sel, poivre'],
      steps: ["Émincer l'oignon et le faire revenir.", 'Ajouter les lentilles et cuire 20 min.'],
      notes: 'encore meilleur le lendemain',
    });
  });

  it('adds up the times when no total is given', () => {
    const draft = splitRecipe('Leek tart\nPrep: 20 min | Cook time: 1 h 10 | Serves 6\nIngredients\n3 leeks');
    expect(draft).toMatchObject({title: 'Leek tart', minutes: 90, servings: 6, ingredients: ['3 leeks']});
  });

  it('splits a recipe with no headings at all', () => {
    expect(
      splitRecipe(`Omelette
3 eggs
butter
a pinch of salt
Beat the eggs with the salt until they foam a little.
Cook in the butter for 2 minutes.`),
    ).toMatchObject({
      title: 'Omelette',
      minutes: null,
      ingredients: ['3 eggs', 'butter', 'a pinch of salt'],
      steps: ['Beat the eggs with the salt until they foam a little.', 'Cook in the butter for 2 minutes.'],
    });
  });

  it('joins a quantity to the ingredient on the next line', () => {
    expect(splitRecipe('Crêpes\nIngrédients\n250 g\nde farine\n4\nœufs').ingredients).toEqual([
      '250 g de farine',
      '4 œufs',
    ]);
  });

  it('starts the steps at the first numbered line when they have no heading', () => {
    const draft = splitRecipe('Soup\nIngredients:\n1 onion\n1.5 l water\n1. Chop.\n2. Boil.');
    expect(draft).toMatchObject({ingredients: ['1 onion', '1.5 l water'], steps: ['Chop.', 'Boil.']});
  });

  it('keeps headings inside the ingredients', () => {
    const draft = splitRecipe('Tarte\nIngrédients de la pâte :\n200 g de farine\nPour la garniture :\n3 poireaux');
    expect(draft.ingredients).toEqual([
      'Ingrédients de la pâte :',
      '200 g de farine',
      'Pour la garniture :',
      '3 poireaux',
    ]);
  });

  it('reads ingredients listed on one line, with a decimal comma', () => {
    expect(splitRecipe('Rice\nIngredients: 1,5 l water, 300 g rice; salt').ingredients).toEqual([
      '1,5 l water',
      '300 g rice',
      'salt',
    ]);
  });

  it('never takes a line that says more than a time', () => {
    const draft = splitRecipe('Gratin\nCuisson 40 min à 180 °C\nIngrédients\n1 kg de pommes de terre');
    expect(draft).toMatchObject({minutes: null, notes: 'Cuisson 40 min à 180 °C'});
  });

  it('drops the numbers of the steps, "Étape 1" on its own line included', () => {
    expect(splitRecipe('Riz\nÉtapes :\nÉtape 1\nRincer le riz.\nÉtape 2 : Cuire.').steps).toEqual([
      'Rincer le riz.',
      'Cuire.',
    ]);
  });

  it('gives an empty recipe for empty text', () => {
    expect(splitRecipe('  \n ')).toMatchObject({title: '', ingredients: [], steps: [], notes: ''});
  });
});
