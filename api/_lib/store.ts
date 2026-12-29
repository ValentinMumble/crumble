import {mkdir, readFile, writeFile} from 'node:fs/promises';
import {dirname} from 'node:path';
import {Redis} from '@upstash/redis';
import {env} from './http.js';
import type {Recipe, RecipeList} from './recipe.js';
import {countTraffic} from './traffic.js';

/** Where the recipes live. Every write goes through `save` or `remove`, so the version always moves with them. */
export type Store = {
  version: () => Promise<string>;
  list: () => Promise<RecipeList>;
  save: (recipe: Recipe) => Promise<void>;
  remove: (id: string) => Promise<void>;
};

/** Never a plain number, which the Redis client would hand back as one. */
const newVersion = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
const NOTHING_YET = 'none';

/** `npm run dev`: a file on this Mac, so trying things never touches the real recipes. */
export function fileStore(file: string): Store {
  const list = async (): Promise<RecipeList> => {
    try {
      return JSON.parse(await readFile(file, 'utf8')) as RecipeList;
    } catch (error) {
      if ('ENOENT' === (error as NodeJS.ErrnoException).code) return {version: NOTHING_YET, recipes: []};
      throw error;
    }
  };
  const write = async (recipes: Recipe[]) => {
    await mkdir(dirname(file), {recursive: true});
    await writeFile(file, JSON.stringify({version: newVersion(), recipes}, null, 2));
  };
  const others = async (id: string) => (await list()).recipes.filter(recipe => recipe.id !== id);

  return {
    version: async () => (await list()).version,
    list,
    save: async recipe => write([...(await others(recipe.id)), recipe]),
    remove: async id => write(await others(id)),
  };
}

const RECIPES = 'crumble:recipes';
/** Recipe id to the version that last changed it: what a server reads to know which recipes to read again. */
const VERSIONS = 'crumble:versions';
const VERSION = 'crumble:version';

/** The shared Redis, with the recipes kept in this server's memory: only the changed ones are read again. */
export function redisStore(redis: Redis): Store {
  let held = {version: '', versions: {} as Record<string, string>, recipes: new Map<string, Recipe>()};
  const version = async () => (await redis.get<string>(VERSION)) ?? NOTHING_YET;

  const list = async (): Promise<RecipeList> => {
    if ((await version()) !== held.version) {
      const [live, versions] = await redis
        .multi()
        .get<string>(VERSION)
        .hgetall<Record<string, string>>(VERSIONS)
        .exec<[string | null, Record<string, string> | null]>();
      const wanted = versions ?? {};
      const changed = Object.keys(wanted).filter(id => wanted[id] !== held.versions[id]);
      const read = changed.length ? await redis.hmget<Record<string, Recipe | null>>(RECIPES, ...changed) : null;
      const recipes = new Map<string, Recipe>();
      for (const id of Object.keys(wanted)) {
        const recipe = changed.includes(id) ? read?.[id] : held.recipes.get(id);
        if (recipe) recipes.set(id, recipe);
      }
      held = {version: live ?? NOTHING_YET, versions: wanted, recipes};
    }

    return {version: held.version, recipes: [...held.recipes.values()]};
  };

  return {
    version,
    list,
    save: async recipe => {
      const next = newVersion();
      await redis
        .multi()
        .hset(RECIPES, {[recipe.id]: recipe})
        .hset(VERSIONS, {[recipe.id]: next})
        .set(VERSION, next)
        .exec();
    },
    remove: async id => {
      await redis.multi().hdel(RECIPES, id).hdel(VERSIONS, id).set(VERSION, newVersion()).exec();
    },
  };
}

let opened: Store | null = null;

export function store(): Store {
  if (process.env.CRUMBLE_LOCAL) return fileStore(process.env.CRUMBLE_LOCAL);
  if (!opened) {
    const url = env('KV_REST_API_URL');
    const token = env('KV_REST_API_TOKEN');
    countTraffic('crumble', url, token);
    opened = redisStore(new Redis({url, token, responseEncoding: false}));
  }

  return opened;
}
