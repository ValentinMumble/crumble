/** The shortcut that adds each line it gets to a Reminders list. A web page can't write in Reminders by itself. */
const SHORTCUT = 'Crumble shopping';

/** Opens Apple's Shortcuts on the ingredients, one a line, without the names of their groups ("Sauce:"). */
export const shoppingLink = (ingredients: string[]) =>
  `shortcuts://run-shortcut?name=${encodeURIComponent(SHORTCUT)}&input=text&text=${encodeURIComponent(
    ingredients.filter(line => !line.endsWith(':')).join('\n'),
  )}`;
