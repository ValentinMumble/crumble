import {handle, HttpError, json, readJson} from './_lib/http.js';
import {isOwner} from './_lib/owner.js';
import {cleanDraft, isDay, problemWith, type Draft, type Recipe} from './_lib/recipe.js';
import {store} from './_lib/store.js';

function owner(request: Request) {
  if (!isOwner(request)) throw new HttpError(401, 'These recipes are private');
}

const isId = (value: unknown): value is string => 'string' === typeof value && /^[\w-]{1,64}$/.test(value);

async function find(id: unknown): Promise<Recipe | undefined> {
  if (!isId(id)) throw new HttpError(400, 'Which recipe?');

  return (await store().list()).recipes.find(recipe => recipe.id === id);
}

/** Every recipe, or with `?since=<version>` only that version when nothing changed since. */
export function GET(request: Request) {
  return handle(async () => {
    owner(request);
    const since = new URL(request.url).searchParams.get('since');
    if (since && since === (await store().version())) return json({version: since});

    return json(await store().list());
  });
}

/** Adds a recipe, or changes the one with that id. The evenings it was made stay. */
export function PUT(request: Request) {
  return handle(async () => {
    owner(request);
    const {id, ...draft} = await readJson(request);
    const known = await find(id);
    const problem = problemWith(draft);
    if (problem) throw new HttpError(400, problem);
    const recipe: Recipe = {
      // A page opened before tags or the second language existed sends none: the recipe keeps its own.
      ...cleanDraft({tags: known?.tags, language: known?.language, other: known?.other, ...(draft as Draft)}),
      id: id as string,
      madeOn: known?.madeOn ?? [],
      addedAt: known?.addedAt ?? new Date().toISOString(),
    };
    await store().save(recipe);

    return json(recipe);
  });
}

/** `{id, day, made}`: the recipe was made that evening, or with `made: false` it was not after all. */
export function POST(request: Request) {
  return handle(async () => {
    owner(request);
    const {id, day, made} = await readJson(request);
    const recipe = await find(id);
    if (!recipe) throw new HttpError(404, 'This recipe is gone');
    if (!isDay(day)) throw new HttpError(400, 'Which day?');
    const others = recipe.madeOn.filter(known => known !== day);
    const changed = {...recipe, madeOn: (false === made ? others : [...others, day]).sort()};
    await store().save(changed);

    return json(changed);
  });
}

export function DELETE(request: Request) {
  return handle(async () => {
    owner(request);
    const recipe = await find(new URL(request.url).searchParams.get('id'));
    if (recipe) await store().remove(recipe.id);

    return json({removed: true});
  });
}
