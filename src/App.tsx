import {useCallback, useEffect, useRef, useState, type CSSProperties, type ReactNode} from 'react';
import type {Draft, Recipe, RecipeList} from '../api/_lib/recipe';
import {fetchRecipes, LOCKED, markMade, OFFLINE, removeRecipe, saveRecipe} from './api';
import {cached, forgetAll, keep} from './cache';
import {captureOwnerKey, ownerKey, setOwnerKey} from './owner';
import {RecipeForm} from './RecipeForm';
import {RecipePage} from './RecipePage';
import {Recipes} from './Recipes';
import {follow, recipePath, TABS, useRoute, type Tab} from './route';
import {Tonight} from './Tonight';
import {eveningOf} from './dishes';
import {tagsUsed} from './tags';

const CACHE_KEY = 'recipes';
/** Coming back to the app asks for changes, at most this often. */
const REFRESH_GAP_MS = 60_000;

type Status = 'loading' | 'ready' | 'locked' | {problem: string};

export function App() {
  const [list, setList] = useState<RecipeList | null>(null);
  const [status, setStatus] = useState<Status>('loading');
  const [evening, setEvening] = useState(() => eveningOf(new Date()));
  /** The tags to filter by, kept here so they are still on when coming back from a recipe. */
  const [wanted, setWanted] = useState<string[]>([]);
  const [route, go] = useRoute();
  const latest = useRef<RecipeList | null>(null);
  const refreshedAt = useRef(0);
  const lastChange = useRef(Promise.resolve());

  const show = useCallback((next: RecipeList) => {
    latest.current = next;
    setList(next);
  }, []);

  const refresh = useCallback(async () => {
    refreshedAt.current = Date.now();
    try {
      const fresh = await fetchRecipes(latest.current?.version);
      if (fresh) {
        show(fresh);
        await keep(CACHE_KEY, fresh);
      }
      setStatus('ready');
    } catch (error) {
      const {message} = error as Error;
      if (LOCKED !== message) {
        setStatus({problem: message});
        return;
      }
      // Only a refused key forgets the recipes kept on this device.
      latest.current = null;
      setList(null);
      setStatus('locked');
      await forgetAll();
    }
  }, [show]);

  useEffect(() => {
    captureOwnerKey();
    (async () => {
      const kept = await cached<RecipeList>(CACHE_KEY);
      if (kept) show(kept);
      await refresh();
    })();
    const onReturn = () => {
      if ('visible' !== document.visibilityState) return;
      setEvening(eveningOf(new Date()));
      if (Date.now() - refreshedAt.current > REFRESH_GAP_MS) refresh();
    };
    document.addEventListener('visibilitychange', onReturn);

    return () => document.removeEventListener('visibilitychange', onReturn);
  }, [refresh, show]);

  /** Shows a recipe as the server saved it (or takes it out), and keeps the list on this device. */
  const replace = async (id: string, saved: Recipe | null) => {
    const others = (latest.current?.recipes ?? []).filter(recipe => recipe.id !== id);
    const next = {version: latest.current?.version ?? 'none', recipes: saved ? [...others, saved] : others};
    show(next);
    await keep(CACHE_KEY, next);
  };
  const save = async (id: string, draft: Draft) => {
    await replace(id, await saveRecipe(id, draft));
    go(recipePath(id), {replace: true});
  };
  /** A small change from the recipe's page. One at a time: each starts from what the one before saved. */
  const change = (id: string, edit: (recipe: Recipe) => Partial<Draft>): Promise<void> => {
    const before = lastChange.current;
    const run = async () => {
      await Promise.allSettled([before]);
      const recipe = latest.current?.recipes.find(known => known.id === id);
      if (recipe) await replace(id, await saveRecipe(id, {...recipe, ...edit(recipe)}));
    };
    lastChange.current = run();

    return lastChange.current;
  };
  const mark = async (id: string, day: string, made: boolean) => replace(id, await markMade(id, day, made));
  const remove = async (id: string) => {
    await removeRecipe(id);
    await replace(id, null);
    go('/recipes', {replace: true});
  };

  if ('locked' === status) return <Locked onKey={refresh} />;

  const open = route.id ? list?.recipes.find(recipe => recipe.id === route.id) : undefined;
  const ownTags = tagsUsed(list?.recipes ?? []);
  const tabLink = (tab: Tab, path: string) => ({
    href: path,
    'aria-current': tab === route.tab ? ('page' as const) : undefined,
    onClick: follow(go, path),
  });

  return (
    <div className="shell">
      <header className="topbar">
        <a className="wordmark" href="/" onClick={follow(go, '/')}>
          Crumble
        </a>
        <nav className="tabs" aria-label="Pages">
          {TABS.map(({tab, path, label}) => (
            <a key={tab} className={'add' === tab ? 'add' : undefined} {...tabLink(tab, path)}>
              {'add' === tab && ICONS.add}
              {label}
            </a>
          ))}
        </nav>
      </header>

      {'object' === typeof status && (
        <p className="notice" role="status">
          {status.problem}
          {OFFLINE === status.problem && list ? ', showing the recipes kept on this device. ' : '. '}
          <button className="link" onClick={refresh}>
            Try again
          </button>
        </p>
      )}

      <main>
        {'add' === route.tab ? (
          <RecipeForm key="add" ownTags={ownTags} onSave={draft => save(crypto.randomUUID(), draft)} />
        ) : !list ? (
          'loading' === status && <p className="page quiet">Setting up the stall…</p>
        ) : route.id ? (
          !open ? (
            <p className="page quiet">This recipe is not here any more.</p>
          ) : route.editing ? (
            <RecipeForm key={open.id} recipe={open} ownTags={ownTags} onSave={draft => save(open.id, draft)} />
          ) : (
            <RecipePage
              key={open.id}
              recipe={open}
              evening={evening}
              go={go}
              onMade={mark}
              onRemove={remove}
              onChange={change}
            />
          )
        ) : 'recipes' === route.tab ? (
          <Recipes recipes={list.recipes} evening={evening} go={go} wanted={wanted} onWanted={setWanted} />
        ) : (
          <Tonight recipes={list.recipes} evening={evening} go={go} wanted={wanted} onWanted={setWanted} />
        )}
      </main>

      <nav className="dock" aria-label="Pages" style={{'--count': TABS.length} as CSSProperties}>
        <span
          className="dock-lens"
          style={{'--index': TABS.findIndex(({tab}) => tab === route.tab)} as CSSProperties}
        />
        {TABS.map(({tab, path, label}) => (
          <a key={tab} className="dock-tab" {...tabLink(tab, path)}>
            {ICONS[tab]}
            <span>{label}</span>
          </a>
        ))}
      </nav>
    </div>
  );
}

const icon = (children: ReactNode) => (
  <svg
    viewBox="0 0 24 24"
    width="22"
    height="22"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    {children}
  </svg>
);

const ICONS: Record<Tab, ReactNode> = {
  // A covered dish.
  tonight: icon(<path d="M3 18h18M5 15a7 7 0 0 1 14 0zM12 8V6" />),
  // A menu that opens.
  recipes: icon(
    <path d="M12 5v15M12 5c-2.5-1.3-5.500-1.3-8 0v14c2.5-1 5.500-1 8 1 2.5-2 5.500-2 8-1V5c-2.5-1.3-5.500-1.3-8 0z" />,
  ),
  add: icon(<path d="M12 5v14M5 12h14" />),
};

/** The first screen without the key: Crumble answers only to its owner. */
function Locked({onKey}: {onKey: () => void}) {
  const [text, setText] = useState(ownerKey() ?? '');

  return (
    <main className="page locked">
      <h1>Crumble</h1>
      <p className="quiet">These recipes are private. Paste the key to open them.</p>
      <form
        onSubmit={event => {
          event.preventDefault();
          setOwnerKey(text.trim() || null);
          onKey();
        }}
      >
        <label>
          Key
          <input type="password" value={text} onChange={event => setText(event.target.value)} autoComplete="off" />
        </label>
        <button className="button" type="submit">
          Open
        </button>
      </form>
    </main>
  );
}
