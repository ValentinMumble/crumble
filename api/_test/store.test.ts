import type {Redis} from '@upstash/redis';
import {expect, it} from 'vitest';
import type {Recipe} from '../_lib/recipe.js';
import {redisStore} from '../_lib/store.js';

/** Just the commands the store uses, in memory, noting which recipes are read. */
function fakeRedis() {
  const values = new Map<string, unknown>();
  const hashes = new Map<string, Map<string, unknown>>();
  const hash = (key: string) => hashes.get(key) ?? hashes.set(key, new Map()).get(key)!;
  const read: string[][] = [];
  const commands = {
    get: (key: string) => values.get(key) ?? null,
    set: (key: string, value: unknown) => void values.set(key, value),
    hgetall: (key: string) => (hash(key).size ? Object.fromEntries(hash(key)) : null),
    hset: (key: string, fields: Record<string, unknown>) =>
      Object.entries(fields).forEach(([field, value]) => hash(key).set(field, value)),
    hdel: (key: string, field: string) => void hash(key).delete(field),
  };
  const multi = () => {
    const answers: unknown[] = [];
    const chain: Record<string, unknown> = {exec: async () => answers};
    for (const [name, run] of Object.entries(commands)) {
      chain[name] = (...parts: never[]) => {
        answers.push((run as (...parts: never[]) => unknown)(...parts));
        return chain;
      };
    }
    return chain;
  };
  const redis = {
    get: async (key: string) => commands.get(key),
    hmget: async (key: string, ...fields: string[]) => {
      read.push(fields);
      return Object.fromEntries(fields.map(field => [field, hash(key).get(field) ?? null]));
    },
    multi,
  };

  return {redis: redis as unknown as Redis, read};
}

const recipe = (id: string, title = id): Recipe => ({
  id,
  title,
  course: 'main',
  minutes: null,
  servings: null,
  ingredients: [],
  steps: [],
  notes: '',
  madeOn: [],
  addedAt: '2026-12-29T18:00:00.000Z',
});

it('reads only the recipes another server changed, and forgets the ones it removed', async () => {
  const {redis, read} = fakeRedis();
  const [one, other] = [redisStore(redis), redisStore(redis)];
  expect(await one.list()).toEqual({version: 'none', recipes: []});
  await one.save(recipe('dahl'));
  await one.save(recipe('tart'));
  expect((await other.list()).recipes.map(({id}) => id)).toEqual(['dahl', 'tart']);
  await one.save(recipe('tart', 'Leek tart'));
  expect((await other.list()).recipes.map(({title}) => title)).toEqual(['dahl', 'Leek tart']);
  await other.list();
  expect(read).toEqual([['dahl', 'tart'], ['tart']]);
  await one.remove('dahl');
  const {version, recipes} = await other.list();
  expect(recipes.map(({id}) => id)).toEqual(['tart']);
  expect(await one.version()).toBe(version);
  expect(read).toHaveLength(2);
});
