import type {Draft} from '../api/_lib/recipe';

/**
 * Splits a pasted recipe, in French or English, into its parts. Rough on purpose: what it cannot place stays as a line
 * of the ingredients, the steps or the notes, never dropped, and the form shows it all before anything is saved.
 */

const BULLET = /^(?:[•·▢☐□◦‣▪●]\s*|[-–—*✓]\s+|\[ ?\]\s*)/;
const NUMBERED = /^(?:(?:[ée]tape|step)\s*\d+\s*[:.)–-]?\s*|\d{1,2}\s?[.)]\s+)/i;

const INGREDIENTS = /^(?:les\s+|the\s+|liste des\s+)?ingr[ée]dients?(?=$|[\s:(])\s*(.*)$/i;
const STEPS =
  /^(?:la\s+|les\s+)?(?:pr[ée]paration|instructions?|[ée]tapes?|m[ée]thode?|directions?|steps?|r[ée]alisation|d[ée]roulement|recette)(?:\s+de la recette)?\s*(?::\s*(.*))?$/i;
const NOTES = /^(?:notes?|astuces?|conseils?|tips?|variantes?)\s*(?::\s*(.*))?$/i;

const HOURS = String.raw`(\d+)\s*h(?:eures?|ours?|rs?)?(?![a-zà-ÿ])\.?(?:\s*(?:et\s+|and\s+)?(\d{1,2})(?!\d)\s*(?:min(?:ute)?s?|mn)?(?![a-zà-ÿ]))?`;
const MINUTES = String.raw`(\d+)\s*(?:min(?:ute)?s?|mn)(?![a-zà-ÿ])`;
const TIME_LABEL = String.raw`(?:(?:temps|dur[ée]e)\s+(?:de\s+)?)?(total|pr[ée]p(?:aration)?|cuisson|cook(?:ing)?|repos|rest(?:ing)?|baking|bake|marinade)(?:\s+time|\s+totale?)?|temps|dur[ée]e|time`;
const TIME = new RegExp(String.raw`(?:(?<![a-zà-ÿ])(?:${TIME_LABEL})\s*:?\s*)?(?:${HOURS}|${MINUTES})`, 'gi');

const PEOPLE = String.raw`(?:personnes?|pers\.?|people|persons?|servings?|portions?|parts?|convives?)(?![a-zà-ÿ])`;
const SERVINGS = new RegExp(
  String.raw`(?:pour|for|serves|servings?|portions?|personnes?)\s*:?\s*(\d+)(?:\s*(?:-|à|to)\s*\d+)?(?:\s*${PEOPLE})?|(\d+)(?:\s*(?:-|à|to)\s*\d+)?\s*${PEOPLE}`,
  'i',
);

const QUANTITY =
  /^(?:\d|[½¼¾⅓⅔]|(?:une?|deux|trois|quatre|an?|one|two|three|some|quelques|des|du|de la|de l['’]|half|demi)[\s-])/i;
/** A quantity cut from its ingredient: recipe pages often copy as "250 g", then "lentils" on the next line. */
const QUANTITY_ALONE =
  /^[\d½¼¾⅓⅔][\d\s.,/½¼¾⅓⅔-]*(?:g|kg|mg|ml|cl|dl|l|cs|cc|càs|càc|c\. à s\.?|c\. à c\.?|tbsp|tsp|cups?|oz|lb)?\.?$/i;

type Meta = {servings: number | null; total: number | null; parts: number};

/** Reads a line that holds only times and servings ("Prep: 10 min | Serves 4"); null when it says anything else. */
function readMeta(line: string): Meta | null {
  const meta: Meta = {servings: null, total: null, parts: 0};
  let found = false;
  const withoutTimes = line.replace(TIME, (_match, label, hours, extra, minutes) => {
    const length = minutes ? Number(minutes) : Number(hours) * 60 + Number(extra ?? 0);
    if (!label || /^total$/i.test(label)) meta.total = length;
    else meta.parts += length;
    found = true;

    return ' ';
  });
  const rest = withoutTimes.replace(SERVINGS, (_match, first, second) => {
    meta.servings = Number(first ?? second);
    found = true;

    return ' ';
  });

  return found && !/[\p{L}\p{N}]/u.test(rest) ? meta : null;
}

const clean = (line: string) =>
  line
    .replace(/[\u00a0\u202f]/g, ' ')
    .replace(/^\s*#+\s*/, '')
    .replace(/\*\*/g, '')
    .trim();

const isSentence = (line: string) => line.length > 100 || (line.length >= 40 && /[.!]$/.test(line));

const looksLikeIngredient = (line: string) =>
  !NUMBERED.test(line) &&
  !isSentence(line) &&
  (BULLET.test(line) || QUANTITY.test(line) || (line.length <= 40 && !/[.!]$/.test(line)));

export function splitRecipe(text: string): Draft {
  const lines = text.split(/\r?\n/).map(clean).filter(Boolean);
  const listsIngredients = lines.some(line => INGREDIENTS.test(line));
  const headsSteps = lines.some(line => STEPS.test(line) && !readMeta(line));
  const draft: Draft = {
    title: '',
    course: 'main',
    minutes: null,
    servings: null,
    ingredients: [],
    steps: [],
    notes: '',
  };
  const notes: string[] = [];
  let total: number | null = null;
  let parts = 0;
  let part: 'top' | 'ingredients' | 'steps' | 'notes' = 'top';
  let cut = '';

  const addIngredient = (line: string) => {
    const words = line.replace(BULLET, '').trim();
    if (words) draft.ingredients.push(words);
  };
  const addStep = (line: string) => {
    const words = line.replace(BULLET, '').replace(NUMBERED, '').trim();
    if (words) draft.steps.push(words);
  };
  /** Takes times and servings out of the way, wherever they stand before the steps. */
  const takeMeta = (line: string) => {
    const meta = readMeta(line);
    if (!meta) return false;
    draft.servings ??= meta.servings;
    total ??= meta.total;
    parts += meta.parts;

    return true;
  };

  for (const raw of lines) {
    let line = raw;
    if (cut) {
      line = `${cut} ${raw}`;
      cut = '';
    }
    if ('steps' !== part && 'notes' !== part && takeMeta(line.replace(BULLET, ''))) continue;

    const ingredients = INGREDIENTS.exec(line);
    if (ingredients) {
      part = 'ingredients';
      const rest = ingredients[1].replace(/^:\s*/, '').trim();
      if (!rest || takeMeta(rest)) continue;
      // "Ingredients: 2 eggs, flour" lists them on the line; "Ingrédients de la pâte :" heads the ones that follow.
      if (ingredients[1].startsWith(':')) rest.split(/[,;]\s+/).forEach(addIngredient);
      else addIngredient(line);
      continue;
    }
    const steps = STEPS.exec(line);
    if (steps) {
      part = 'steps';
      if (steps[1]) addStep(steps[1]);
      continue;
    }
    const note = NOTES.exec(line);
    if (note) {
      part = 'notes';
      if (note[1]) notes.push(note[1]);
      continue;
    }

    if ('notes' === part) {
      notes.push(line);
      continue;
    }
    if ('steps' === part) {
      addStep(line);
      continue;
    }
    if (!draft.title && 'top' === part && !BULLET.test(line) && !QUANTITY.test(line) && line.length <= 100) {
      draft.title = line.replace(/\s*:$/, '');
      continue;
    }
    if ('top' === part && listsIngredients) {
      // An introduction, before the ingredients' heading.
      notes.push(line);
      continue;
    }
    if (QUANTITY_ALONE.test(line)) {
      cut = line;
      continue;
    }
    // With no heading of their own, the steps start at the first line that reads like one.
    if (!headsSteps && !looksLikeIngredient(line)) {
      part = 'steps';
      addStep(line);
      continue;
    }
    part = 'ingredients';
    addIngredient(line);
  }
  if (cut) addIngredient(cut);

  draft.minutes = total ?? (parts || null);
  draft.notes = notes.join('\n');

  return draft;
}
