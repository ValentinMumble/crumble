import type {Language} from '../api/_lib/recipe';

/** How far one tap goes: up to each size, its step. */
type Steps = [upTo: number, step: number][];
const SMALL: Steps = [
  [50, 5],
  [100, 10],
  [500, 50],
  [Infinity, 100],
];
const LARGE: Steps = [
  [2, 0.1],
  [Infinity, 0.5],
];
const CENTILITERS: Steps = [
  [10, 1],
  [50, 5],
  [Infinity, 10],
];
const STEPS: Record<string, Steps> = {g: SMALL, ml: SMALL, kg: LARGE, l: LARGE, cl: CENTILITERS};
/** Onions, spoons, slices: one by one, down to a half. */
const COUNTED: Steps = [
  [1, 0.5],
  [Infinity, 1],
];

const AMOUNT = /(?<![\p{L}\d.,/])(?:(?:(\d+)\s+)?(\d+)\/(\d+)|(\d+(?:[.,]\d+)?))(?:\s*(kg|g|ml|cl|l)(?!\p{L}))?/iu;
/** What tells that the number is not an amount to step: "2 to 3 onions", "30 % cream". */
const NOT_ONE = /^\s*(?:[%°]|[-–]\s*\d|(?:à|to|ou|or)\s+\d)/i;

type Amount = {value: number; unit: string; start: number; end: number};

/** The first amount in an ingredient, or null. Its start and end are the number's, without the unit. */
export function amountIn(line: string): Amount | null {
  const match = AMOUNT.exec(line);
  if (!match || NOT_ONE.test(line.slice(match.index + match[0].length))) return null;
  const [, whole = '0', over, under, plain, unit = ''] = match;
  const value = plain ? Number(plain.replace(',', '.')) : Number(whole) + Number(over) / Number(under);
  if (!Number.isFinite(value)) return null;
  const number = match[0].slice(0, match[0].length - unit.length).trimEnd();

  return {value, unit: unit.toLowerCase(), start: match.index, end: match.index + number.length};
}

function written(value: number, unit: string, language: Language): string {
  if (!unit && 0.5 === value % 1) return value > 1 ? `${Math.floor(value)} 1/2` : '1/2';
  const number = String(Number(value.toFixed(2)));

  return 'fr' === language ? number.replace('.', ',') : number;
}

const withAmount = (line: string, {start, end, unit}: Amount, value: number, language: Language) =>
  line.slice(0, start) + written(value, unit, language) + line.slice(end);

/** An ingredient with a little more (1) or a little less (-1) of it, on round numbers. Null when it can't be. */
export function stepped(line: string, way: 1 | -1, language: Language): string | null {
  const amount = amountIn(line);
  if (!amount) return null;
  const {value, unit} = amount;
  const steps = STEPS[unit] ?? COUNTED;
  const [, step] = steps.find(([upTo]) => (way > 0 ? value < upTo : value <= upTo)) ?? steps[steps.length - 1];
  // 0.3 / 0.1 is not quite 3: without the margin, a tap would do nothing.
  const count = way > 0 ? Math.floor(value / step + 1e-6) + 1 : Math.ceil(value / step - 1e-6) - 1;

  return count > 0 ? withAmount(line, amount, count * step, language) : null;
}

const withoutAmount = (line: string) => {
  const amount = amountIn(line);
  return amount ? line.slice(0, amount.start) + line.slice(amount.end) : line;
};

/**
 * The ingredients in the other language, with the amounts changed in this one: a line follows when only its number
 * changed, and when both said the same before.
 */
export function followAmounts(before: string[], after: string[], other: string[], language: Language): string[] {
  if (before.length !== other.length) return other;
  const left = [...after];

  return other.map((line, index) => {
    const at = left.findIndex(changed => withoutAmount(changed) === withoutAmount(before[index]));
    if (at < 0) return line;
    const [changed] = left.splice(at, 1);
    const [was, now, its] = [amountIn(before[index]), amountIn(changed), amountIn(line)];
    if (!was || !now || !its || was.value === now.value || was.value !== its.value || was.unit !== its.unit)
      return line;

    return withAmount(line, its, now.value, language);
  });
}
