import {createContext, useContext} from 'react';
import {LANGUAGES, type Course, type Language} from '../api/_lib/recipe';
import type {Tab} from './route';

/** Everything Crumble says, in both languages. A dish's name and a recipe's own words are not here (words.ts). */
const ENGLISH = {
  tabs: {tonight: 'Tonight', recipes: 'Recipes', add: 'Add'} as Record<Tab, string>,
  pages: 'Pages',
  loading: 'Setting up the stall…',
  gone: 'This recipe is not here any more.',
  keptHere: ', showing the recipes kept on this device',
  retry: 'Try again',

  locked: 'These recipes are private. Paste the key to open them.',
  key: 'Key',
  open: 'Open',

  youMade: (titles: string[]) => `You made ${titles.join(' and ')}.`,
  onlyWith: 'Only with',
  nothingWith: (tags: string[]) => `Nothing with ${tags.join(' and ')} for tonight.`,
  noOtherMain: 'No other main dish in here yet.',
  nothingToCook: 'Nothing to cook yet!',
  addRecipe: 'Add a recipe',
  pickAgain: 'Pick again',
  pullToPick: 'Pull to pick again',
  letGoToPick: 'Let go to pick again',

  searchFor: 'A dish or an ingredient',
  search: 'Search the recipes',
  nothingFound: 'Nothing like that in here.',
  noRecipe: 'No recipe yet. Add your first one!',
  courses: {
    main: {one: 'Main', many: 'Mains'},
    starter: {one: 'Starter', many: 'Starters'},
    dessert: {one: 'Dessert', many: 'Desserts'},
    other: {one: 'Other', many: 'Everything else'},
  } as Record<Course, {one: string; many: string}>,

  forPeople: (people: number) => `for ${people}`,
  neverMade: 'never made',
  madeTonight: 'made tonight',
  lastMade: (day: string) => `last made ${day}`,
  ingredients: 'Ingredients',
  steps: 'Steps',
  notes: 'Notes',
  name: 'Name',
  newIngredient: 'Add ingredient',
  ingredientNumber: (number: number) => `Ingredient ${number}`,
  less: (line: string) => `Less: ${line}`,
  more: (line: string) => `More: ${line}`,
  toShopping: 'Add to shopping list',
  addIngredient: 'Add an ingredient',
  newStep: 'Add step',
  addStep: 'Add a step',
  notSaved: 'Not saved.',
  /** On a recipe that is only told in the other language. */
  onlyInOther: 'Only in French so far.',
  madeIt: 'I made it',
  yesterday: 'Yesterday',
  anotherDay: 'Another day',
  addDay: (day: string) => `Add ${day}`,
  remove: 'Remove',
  delete: 'Delete the recipe',
  reallyDelete: (title: string) => `Delete "${title}" for good?`,

  paste: 'Paste the whole recipe, in French or English',
  sortOut: 'Sort it out',
  typeIt: 'Type it in instead',
  editRecipe: 'Edit the recipe',
  looksRight: 'Looks right?',
  /** While editing a recipe told in both languages: which of the two is open. */
  editing: {
    en: 'This is the English text. In the French one, only the amounts follow.',
    fr: 'This is the French text. In the English one, only the amounts follow.',
  } as Record<Language, string>,
  course: 'Course',
  time: 'Time',
  people: 'People',
  tags: 'Tags',
  ownTag: 'Your own tag',
  add: 'Add',
  stepLines: 'Steps, one a line',
  save: 'Save',
  saving: 'Saving…',
  backToText: 'Back to the pasted text',

  /** What went wrong, by the words the server or the app says it with. */
  problems: {} as Record<string, string>,
};

export type Text = typeof ENGLISH;

const FRENCH: Text = {
  tabs: {tonight: 'Ce soir', recipes: 'Recettes', add: 'Ajouter'},
  pages: 'Pages',
  loading: "On installe l'étal…",
  gone: "Cette recette n'est plus là.",
  keptHere: ', voici les recettes gardées sur cet appareil',
  retry: 'Réessayer',

  locked: 'Ces recettes sont privées. Colle la clé pour les ouvrir.',
  key: 'Clé',
  open: 'Ouvrir',

  youMade: titles => `Tu as fait ${titles.join(' et ')}.`,
  onlyWith: 'Seulement avec',
  nothingWith: tags => `Rien avec ${tags.join(' et ')} pour ce soir.`,
  noOtherMain: "Pas encore d'autre plat ici.",
  nothingToCook: 'Rien à cuisiner pour le moment !',
  addRecipe: 'Ajouter une recette',
  pickAgain: "D'autres idées",
  pullToPick: "Tire pour d'autres idées",
  letGoToPick: "Lâche pour d'autres idées",

  searchFor: 'Un plat ou un ingrédient',
  search: 'Chercher une recette',
  nothingFound: 'Rien de tel ici.',
  noRecipe: 'Aucune recette. Ajoute la première !',
  courses: {
    main: {one: 'Plat', many: 'Plats'},
    starter: {one: 'Entrée', many: 'Entrées'},
    dessert: {one: 'Dessert', many: 'Desserts'},
    other: {one: 'Autre', many: 'Le reste'},
  },

  forPeople: people => `pour ${people}`,
  neverMade: 'jamais fait',
  madeTonight: 'fait ce soir',
  lastMade: day => `fait le ${day}`,
  ingredients: 'Ingrédients',
  steps: 'Étapes',
  notes: 'Notes',
  name: 'Nom',
  newIngredient: 'Ingrédient',
  ingredientNumber: number => `Ingrédient ${number}`,
  less: line => `Moins : ${line}`,
  more: line => `Plus : ${line}`,
  toShopping: 'Ajouter aux courses',
  addIngredient: 'Ajouter un ingrédient',
  newStep: 'Étape',
  addStep: 'Ajouter une étape',
  notSaved: 'Pas enregistré.',
  onlyInOther: "En anglais seulement pour l'instant.",
  madeIt: "Je l'ai fait",
  yesterday: 'Hier',
  anotherDay: 'Un autre jour',
  addDay: day => `Ajouter le ${day}`,
  remove: 'Retirer',
  delete: 'Supprimer la recette',
  reallyDelete: title => `Supprimer "${title}" pour de bon ?`,

  paste: 'Colle toute la recette, en français ou en anglais',
  sortOut: 'Mettre en ordre',
  typeIt: 'La taper à la main',
  editRecipe: 'Modifier la recette',
  looksRight: "C'est bon ?",
  editing: {
    en: "C'est le texte anglais. Dans le français, seules les quantités suivent.",
    fr: "C'est le texte français. Dans l'anglais, seules les quantités suivent.",
  },
  course: 'Type',
  time: 'Temps',
  people: 'Personnes',
  tags: 'Tags',
  ownTag: 'Ton propre tag',
  add: 'Ajouter',
  stepLines: 'Étapes, une par ligne',
  save: 'Enregistrer',
  saving: 'Enregistrement…',
  backToText: 'Revenir au texte collé',

  problems: {
    'No connection to Crumble': 'Pas de connexion à Crumble',
    'Something went wrong, try again later': 'Quelque chose a raté, réessaie plus tard',
    'This recipe is gone': "Cette recette n'est plus là",
    'Give the recipe a name': 'Donne un nom à la recette',
    'The name is too long': 'Le nom est trop long',
    'Write the time as 35 or 1 h 10': 'Écris le temps comme 35 ou 1 h 10',
    'Write the number of people as a number': 'Écris le nombre de personnes en chiffres',
    'The ingredients are too long': 'Les ingrédients sont trop longs',
    'The steps are too long': 'Les étapes sont trop longues',
    'The notes are too long': 'Les notes sont trop longues',
    'Use at most 20 tags, of 30 letters each': 'Au plus 20 tags, de 30 lettres chacun',
  },
};

export const TEXTS: Record<Language, Text> = {en: ENGLISH, fr: FRENCH};

export const LanguageContext = createContext<Language>('en');
export const useLanguage = () => useContext(LanguageContext);
export const useText = () => TEXTS[useLanguage()];

const LANGUAGE_KEY = 'crumble.language';

/** The language picked on this device, English at first. */
export function readLanguage(): Language {
  try {
    return LANGUAGES.find(language => language === localStorage.getItem(LANGUAGE_KEY)) ?? 'en';
  } catch {
    return 'en';
  }
}

export function keepLanguage(language: Language) {
  document.documentElement.lang = language;
  try {
    localStorage.setItem(LANGUAGE_KEY, language);
  } catch {
    // Storage blocked: the choice lasts as long as the page.
  }
}
