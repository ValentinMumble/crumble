# How Crumble works

Crumble keeps one person's recipes and picks three for tonight. What it can do is in the [README](../README.md); this
page is about how its parts fit together.

## The parts

```
 The app, on a phone or a computer                     Vercel, in London
 ┌────────────────────────────────────┐               ┌───────────────────────────────┐
 │ the service worker (sw/sw.js)      │◀──new files───│ the site's files              │
 │   the page, its script, its fonts  │               │                               │
 │ IndexedDB                          │               │ /api/recipes                  │
 │   the recipes last read            │◀──the key,───▶│   lets the owner in           │
 │ localStorage                       │   recipes     │   checks what is saved        │
 │   the key, tonight's three dishes  │               │   keeps the list in memory    │
 └─────────────────┬──────────────────┘               └───────────────┬───────────────┘
                   │ "Add to shopping list"                           ▼
                   ▼                                       the shared Redis (crumble:*)
      Apple's Shortcuts ──▶ Reminders
```

- **The app** (`src/`) does the thinking: what to suggest, sorting a pasted recipe, both languages, the amounts.
- **The server** is one function, `api/recipes.ts`. It checks the owner's key and what is saved, and nothing else.
- **The store** (`api/_lib/store.ts`) is Redis when live. With `npm run dev` it is a file, `data/recipes.json`, so the two
  lists are apart and trying things never touches the real recipes.

No outside service sorts or translates a recipe.

## What is kept where

| What                                        | Where                                                | Seen from                 |
| ------------------------------------------- | ---------------------------------------------------- | ------------------------- |
| The recipes, and the evenings each was made | Redis, with a copy in IndexedDB                      | Every device with the key |
| The key                                     | localStorage `crumble.owner`                         | This device               |
| The language picked                         | localStorage `crumble.language`                      | This device               |
| Tonight's dishes, for each choice of tags   | localStorage `crumble.menus`, until the next evening | This device               |
| A new recipe not saved yet                  | localStorage `crumble.typed`                         | This device               |

## What happens when the app opens

1. The service worker gives the page from the device, with no network.
2. The app shows the recipes it kept in IndexedDB.
3. It asks `/api/recipes?since=<version>`. When nothing changed, the server answers with that version alone; else with the
   whole list.
4. It asks again each time it comes back to the front, at most once a minute.

The server keeps the list in memory too. It reads only the list's version from Redis and, when that moved, the recipes
that changed.

## What happens when something is saved

1. The app sends the whole recipe. An evening it was made goes alone, as a day.
2. The server refuses what is wrong, drops the fields it does not know, and keeps the evenings already there.
3. It writes the recipe and the new version to Redis in one go.
4. It answers with the recipe as saved, which is what the app then shows and keeps.

Another device sees it the next time it asks. Nothing is merged: when two devices change the same recipe, the last save
wins.

## How Tonight picks

All of it happens on the device (`src/dishes.ts`), with mains only.

1. First the dishes never made, in an order that is mixed but the same all evening.
2. Then the ones made longest ago, none from the last 14 days. When that leaves nothing, any main not made tonight.
3. The three shown stay until "Pick again", even when a recipe is added or made: only a deleted one leaves. "Pick again"
   shows the ones not seen yet.

An evening lasts until 4 in the morning. Two devices start from the same dishes, then "Pick again" changes only the one it
was tapped on.

## Two languages

A recipe holds its words (ingredients, steps, notes) in one language, and maybe a second time in the other. Its name is
kept once. The FR/EN button changes the app's own words and picks which of the two is shown.

- **A new recipe** has one language, told from its small words (`src/words.ts`). The second is only there once someone
  writes it.
- **Editing** changes the language that is open. The amounts follow in the other one (`src/amounts.ts`).
- **A line added on the recipe's page** goes in both, as typed: better in the wrong language than forgotten.

## The shopping list

A web page can't write in Reminders. "Add to shopping list" is a link that opens Apple's Shortcuts with the ingredients in
the language shown, one a line (`src/shopping.ts`). The shortcut "Crumble shopping" does the rest. It never answers, so
Crumble can't tell whether it worked, and tapping twice adds everything twice.

## When something is down

| Case                                       | What happens                                                                                    |
| ------------------------------------------ | ----------------------------------------------------------------------------------------------- |
| No network, or Vercel is down              | The app opens, shows the recipes it kept, and says so. Tonight works                            |
| A save fails                               | What was typed stays on the page, with the reason. Closing the app then keeps only a new recipe |
| Redis is down                              | "Something went wrong, try again later", above the recipes kept                                 |
| The key is wrong, or was changed           | The app asks for it, and forgets the recipes kept on that device                                |
| The browser keeps nothing (private window) | It works, but only with a network                                                               |
| The shortcut is missing                    | Nothing lands in Reminders. Crumble doesn't know                                                |

## Where each part runs, and how it is updated

| Part               | Runs on           | Updated by                                                               |
| ------------------ | ----------------- | ------------------------------------------------------------------------ |
| App and function   | Vercel            | A push to `main`                                                         |
| The app on a phone | The home screen   | By itself: it looks for a new version when it comes to the front (below) |
| The shortcut       | Apple's Shortcuts | By hand, keeping its name                                                |
| The icons          | `public/`         | `npm run icons`, then a higher `?v=` in `index.html`                     |

An open app looks for a new version each time it comes to the front, at most once a minute. It reloads into it at once if
nothing was tapped yet, else the next time it comes back.

After a deploy, `https://crumble.vumble.dev/api/recipes` answers "These recipes are private" to anyone without the key.

## When something looks wrong

| What you see                                   | Where to look                                                                  |
| ---------------------------------------------- | ------------------------------------------------------------------------------ |
| A dish is missing                              | Was it added with `npm run dev`? That list stays on the Mac                    |
| A dish is never suggested                      | It is not a main, was made in the last 14 days, or a tag is still picked       |
| A dish has an odd color                        | Its main tag decides: the first one in the order of `TAGS`, in `src/tags.ts`   |
| A pasted line lands in the wrong part          | `src/split.ts`, and its tests                                                  |
| No − and + beside an ingredient                | It has no single amount: "2 to 3 onions", "salt"                               |
| An amount did not follow in the other language | Both had to say the same before, line for line, and only the number may change |
| The function fails after a deploy              | An import in `api/` without its `.js` ending: it works in dev, not on Vercel   |
| A recipe written straight to Redis is not seen | Its version did not move (below)                                               |

## Changing it

- **Every write goes through `save` or `remove`** (`api/_lib/store.ts`): they move the versions that tell servers and apps
  to read again.
- **A new field on a recipe** goes in `Draft`, `problemWith` and `cleanDraft` (`api/_lib/recipe.ts`), else it is dropped
  when saved. An app opened before the deploy sends none: `PUT` must then keep the one it knows.
- **A new text** goes in both languages (`src/text.ts`): the build refuses a missing one, except for the server's errors,
  in `problems`.
- **A new tag to offer** goes in `src/tags.ts` (its French name, the words that give it away) and gets its color in
  `src/styles.css`, under `data-tag`.
- **At most 12 functions** fit in one deployment on this Vercel plan. There is one, and a test counts them.
