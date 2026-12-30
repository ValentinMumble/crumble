import {mkdtemp, readdir, rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {afterEach, beforeEach, describe, expect, it} from 'vitest';
import type {Recipe, RecipeList} from '../_lib/recipe.js';
import {DELETE, GET, POST, PUT} from '../recipes.js';

const draft = {
  title: ' Dahl ',
  course: 'main',
  minutes: 35,
  servings: 4,
  ingredients: ['250 g lentils'],
  steps: ['Cook.'],
  notes: '',
};
const ADDRESS = 'https://crumble.test/api/recipes';
const send = (method: string, body: unknown) => new Request(ADDRESS, {method, body: JSON.stringify(body)});
const list = async (query = '') => (await (await GET(new Request(ADDRESS + query))).json()) as RecipeList;

let folder: string;
beforeEach(async () => {
  folder = await mkdtemp(join(tmpdir(), 'crumble-'));
  process.env.CRUMBLE_LOCAL = join(folder, 'recipes.json');
});
afterEach(async () => {
  delete process.env.CRUMBLE_LOCAL;
  await rm(folder, {recursive: true});
});

describe('/api/recipes', () => {
  it('adds a recipe, and only answers the version when nothing changed since', async () => {
    const saved = (await (await PUT(send('PUT', {id: 'dahl', ...draft, stray: 1}))).json()) as Recipe;
    expect(saved).toMatchObject({id: 'dahl', title: 'Dahl', madeOn: []});
    expect(saved).not.toHaveProperty('stray');
    const {version, recipes} = await list();
    expect(recipes).toEqual([saved]);
    expect(await list(`?since=${version}`)).toEqual({version});
  });

  it('remembers the evenings, through an edit too, and takes one back', async () => {
    await PUT(send('PUT', {id: 'dahl', ...draft}));
    await POST(send('POST', {id: 'dahl', day: '2026-12-29'}));
    await POST(send('POST', {id: 'dahl', day: '2026-11-02'}));
    await POST(send('POST', {id: 'dahl', day: '2026-11-02'}));
    await PUT(send('PUT', {id: 'dahl', ...draft, title: 'Dahl, better'}));
    expect((await list()).recipes[0]).toMatchObject({title: 'Dahl, better', madeOn: ['2026-11-02', '2026-12-29']});
    await POST(send('POST', {id: 'dahl', day: '2026-12-29', made: false}));
    expect((await list()).recipes[0].madeOn).toEqual(['2026-11-02']);
  });

  it('tidies the tags, and keeps them when an older page sends none', async () => {
    await PUT(send('PUT', {id: 'dahl', ...draft, tags: [' Rice ', 'rice', 'oven']}));
    expect((await list()).recipes[0].tags).toEqual(['rice', 'oven']);
    await PUT(send('PUT', {id: 'dahl', ...draft}));
    expect((await list()).recipes[0].tags).toEqual(['rice', 'oven']);
    await PUT(send('PUT', {id: 'dahl', ...draft, tags: []}));
    expect((await list()).recipes[0].tags).toEqual([]);
    expect((await PUT(send('PUT', {id: 'dahl', ...draft, tags: ['a'.repeat(31)]}))).status).toBe(400);
    expect((await PUT(send('PUT', {id: 'dahl', ...draft, tags: 'rice'}))).status).toBe(400);
  });

  it('keeps the words in the second language, through an older page too, and refuses broken ones', async () => {
    const other = {ingredients: [' 250 g de lentilles '], steps: ['Cuire.'], notes: '', stray: 1};
    await PUT(send('PUT', {id: 'dahl', ...draft, language: 'en', other}));
    const french = {ingredients: ['250 g de lentilles'], steps: ['Cuire.'], notes: ''};
    expect((await list()).recipes[0]).toMatchObject({language: 'en', ingredients: ['250 g lentils']});
    expect((await list()).recipes[0].other).toEqual(french);
    await PUT(send('PUT', {id: 'dahl', ...draft, title: 'Dal'}));
    expect((await list()).recipes[0]).toMatchObject({title: 'Dal', language: 'en', other: french});
    expect((await PUT(send('PUT', {id: 'dahl', ...draft, language: 'de'}))).status).toBe(400);
    expect((await PUT(send('PUT', {id: 'dahl', ...draft, other: {ingredients: 'riz'}}))).status).toBe(400);
  });

  it('removes a recipe', async () => {
    await PUT(send('PUT', {id: 'dahl', ...draft}));
    await DELETE(new Request(`${ADDRESS}?id=dahl`, {method: 'DELETE'}));
    expect((await list()).recipes).toEqual([]);
  });

  it('refuses a recipe with no name, a wrong day and an unknown recipe', async () => {
    expect((await PUT(send('PUT', {id: 'dahl', ...draft, title: ' '}))).status).toBe(400);
    expect((await POST(send('POST', {id: 'gone', day: '2026-12-29'}))).status).toBe(404);
    await PUT(send('PUT', {id: 'dahl', ...draft}));
    expect((await POST(send('POST', {id: 'dahl', day: 'tonight'}))).status).toBe(400);
  });

  it('answers only to the key once it is live', async () => {
    delete process.env.CRUMBLE_LOCAL;
    process.env.OWNER_KEY = 'right';
    const wrong = new Request(ADDRESS, {headers: {authorization: 'Bearer wrong'}});
    expect((await GET(new Request(ADDRESS))).status).toBe(401);
    expect((await GET(wrong)).status).toBe(401);
    delete process.env.OWNER_KEY;
  });
});

it('stays under the 12 functions a Vercel Hobby deploy may have', async () => {
  const files = await readdir(join(import.meta.dirname, '..'));
  expect(files.filter(file => file.endsWith('.ts')).length).toBeLessThanOrEqual(12);
});
