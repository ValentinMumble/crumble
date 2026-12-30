import type {Menu} from './dishes';

const KEY = 'crumble.menus';

/** The evening's menus, one for each choice of tags. */
export type Menus = Record<string, Menu>;

/** The menus this device showed that evening. */
export function readMenus(evening: string): Menus {
  try {
    const kept = JSON.parse(localStorage.getItem(KEY) ?? 'null') as {evening: string; menus: Menus} | null;
    return kept?.evening === evening ? kept.menus : {};
  } catch {
    return {};
  }
}

export function keepMenus(evening: string, menus: Menus): void {
  try {
    localStorage.setItem(KEY, JSON.stringify({evening, menus}));
  } catch {
    // Private browsing: they last as long as the page.
  }
}
