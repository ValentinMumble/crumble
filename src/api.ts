import type {Draft, Recipe, RecipeList} from '../api/_lib/recipe';
import {authHeaders} from './owner';

export const OFFLINE = 'No connection to Crumble';
export const LOCKED = 'locked';

/**
 * Calls the server. No network, or a page instead of data (a café's Wi-Fi login), is "No connection", never an empty
 * list; a wrong or missing key is "locked".
 */
async function call<Answer>(path: string, method = 'GET', body?: unknown): Promise<Answer> {
  let response: Response;
  let answer: unknown;
  try {
    response = await fetch(`/api/recipes${path}`, {
      method,
      headers: {...authHeaders(), ...(body ? {'content-type': 'application/json'} : {})},
      body: body ? JSON.stringify(body) : undefined,
      cache: 'no-store',
    });
    answer = await response.json();
  } catch {
    throw new Error(OFFLINE);
  }
  if (401 === response.status) throw new Error(LOCKED);
  if (!response.ok) throw new Error((answer as {error?: string} | null)?.error ?? OFFLINE);

  return answer as Answer;
}

/** The recipes, or null when the version held is still the last one. */
export async function fetchRecipes(since?: string): Promise<RecipeList | null> {
  const answer = await call<Partial<RecipeList>>(since ? `?since=${encodeURIComponent(since)}` : '');
  if (since && answer.version === since) return null;
  if (!answer.version || !Array.isArray(answer.recipes)) throw new Error(OFFLINE);

  return answer as RecipeList;
}

export const saveRecipe = (id: string, draft: Draft) => call<Recipe>('', 'PUT', {id, ...draft});
export const markMade = (id: string, day: string, made: boolean) => call<Recipe>('', 'POST', {id, day, made});
export const removeRecipe = (id: string) => call('?id=' + encodeURIComponent(id), 'DELETE');
