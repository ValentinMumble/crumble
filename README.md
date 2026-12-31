# 🥘 Crumble

https://crumble.vumble.dev

My recipes, and what to cook tonight. A web app for the phone's home screen, always dark, each dish a block in
the color of its main tag.

![Tonight on a computer: one big suggestion and two smaller ones, each in its tag's color](docs/screenshots/desktop.png)

<p>
  <img src="docs/screenshots/phone-tonight.png" alt="Tonight on a phone" width="32%">
  <img src="docs/screenshots/phone-recipes.png" alt="The recipes, as a grid of color blocks" width="32%">
  <img src="docs/screenshots/phone-recipe.png" alt="A recipe: its ingredients, then numbered steps" width="32%">
</p>

The screenshots show made-up recipes.

- **Tonight** (`/`): three mains, first the ones never made, then the ones made longest ago; nothing from the last two weeks. They stay the same all day, until "Pick again", or a pull down in the home-screen app, tosses the frying pan and shows the next three. A tag narrows them down.
- **Recipes** (`/recipes`): all of them by course, searched by dish or ingredient, or by tag.
- **A recipe**: tap its name to change it, add ingredients and steps right there (a pasted list gives one a line), send the ingredients to a shopping list in Reminders, follow the steps (the screen stays on). "I made it" keeps the evenings: tonight or yesterday in one tap, another day from the calendar. The pencil opens the rest, with − and + on each amount (in both languages at once), and the way to delete it.
- **Add** (`/add`): paste a recipe's text, in French or English. `src/split.ts` sorts it into ingredients, steps, time and people, to check before saving, and picks its first tags.
- **Tags**: what is in it or what it needs (chicken, rice, oven, grill), or your own.
- **French and English**: the FR/EN button switches the app, and the recipes told in both. A dish's name stays as written.

The shopping list needs a shortcut named "Crumble shopping" in Apple's Shortcuts: it splits the text it gets by lines and
adds each one to a Reminders list.

How its parts fit together, and where to look when something is wrong: [How Crumble works](docs/how-it-works.md).

Private: the server answers only to the owner key (`OWNER_KEY`). Open the site once as `/#owner=<key>`, or paste the key
on the first screen; it stays in that browser. The recipes last read open offline.

## Run

```bash
npm install
npm run dev # http://127.0.0.1:5198, recipes in data/recipes.json, never the live ones
npm test
npm run build
npm run icons # after changing design/app-icon.svg
```

Live, the recipes are in the shared Upstash Redis (`crumble:*`), with `KV_REST_API_URL`, `KV_REST_API_TOKEN` and
`OWNER_KEY` in `papyrus/crumble/.env.local` and on Vercel.
