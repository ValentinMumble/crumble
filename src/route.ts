import {useCallback, useEffect, useState, type MouseEvent} from 'react';

export type Tab = 'tonight' | 'recipes' | 'add';
/** `/`, `/recipes`, `/add`, `/recipes/<id>` and `/recipes/<id>/edit`. */
export type Route = {tab: Tab; id: string | null; editing: boolean};

export const TABS: {tab: Tab; path: string; label: string}[] = [
  {tab: 'tonight', path: '/', label: 'Tonight'},
  {tab: 'recipes', path: '/recipes', label: 'Recipes'},
  {tab: 'add', path: '/add', label: 'Add'},
];

export const recipePath = (id: string) => `/recipes/${encodeURIComponent(id)}`;

function parse(): Route {
  const [first, id, last] = window.location.pathname.split('/').filter(Boolean);
  const tab: Tab = 'add' === first ? 'add' : 'recipes' === first ? 'recipes' : 'tonight';

  return {tab, id: 'recipes' === tab && id ? decodeURIComponent(id) : null, editing: 'edit' === last};
}

export type Go = (path: string, options?: {replace?: boolean}) => void;

/** The current route and a way to move; a new address starts at the top of its page. */
export function useRoute(): [Route, Go] {
  const [route, setRoute] = useState(parse);

  useEffect(() => {
    const onPop = () => setRoute(parse());
    window.addEventListener('popstate', onPop);

    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const go = useCallback<Go>((path, {replace = false} = {}) => {
    if (path !== window.location.pathname) window.history[replace ? 'replaceState' : 'pushState'](null, '', path);
    setRoute(parse());
    window.scrollTo({top: 0});
  }, []);

  return [route, go];
}

/** The click of a link that stays in the app; a click with a modifier key still opens a new tab. */
export const follow = (go: Go, path: string) => (event: MouseEvent) => {
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || 0 !== event.button) return;
  event.preventDefault();
  go(path);
};
