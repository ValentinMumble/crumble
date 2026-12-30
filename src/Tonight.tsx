import {useEffect, useState} from 'react';
import type {Recipe} from '../api/_lib/recipe';
import {DishBlock} from './DishBlock';
import {dishesFor, lastMade, menuFor, pickAgain} from './dishes';
import {weekdayText} from './format';
import {keepMenus, readMenus} from './menus';
import {PickAgain} from './PickAgain';
import {PullPan} from './PullPan';
import {follow, type Go} from './route';
import {TagPicker} from './TagPicker';
import {hasTags, sortTags, tagsUsed, tagText, toggleTag} from './tags';
import {useLanguage, useText} from './text';

type Props = {recipes: Recipe[]; evening: string; go: Go; wanted: string[]; onWanted: (tags: string[]) => void};

export function Tonight({recipes, evening, go, wanted, onWanted}: Props) {
  const language = useLanguage();
  const text = useText();
  const [menus, setMenus] = useState(() => readMenus(evening));
  /** How many times "Pick again" was tapped here: each time, the dishes land anew. */
  const [turn, setTurn] = useState(0);
  const mains = recipes.filter(({course}) => 'main' === course);
  const matching = recipes.filter(recipe => hasTags(recipe, wanted));
  const choice = sortTags(wanted).join();
  const kept = menus[choice];
  const menu = menuFor(matching, evening, kept);
  const ids = menu.map(({id}) => id);
  const hasOthers = dishesFor(matching, evening).some(({id}) => !ids.includes(id));
  const made = recipes.filter(recipe => lastMade(recipe) === evening);

  // What is on the menu now stays on it, whatever is added or made later tonight.
  const shown = ids.join();
  useEffect(() => {
    if (!shown || shown === kept?.ids.join()) return;
    const next = {...menus, [choice]: {ids: shown.split(','), seen: kept?.seen ?? []}};
    setMenus(next);
    keepMenus(evening, next);
  }, [shown, kept, menus, choice, evening]);

  const repick = () => {
    setMenus(current => ({...current, [choice]: pickAgain({ids, seen: current[choice]?.seen ?? []})}));
    setTurn(current => current + 1);
  };

  return (
    <>
      {hasOthers && <PullPan onPick={repick} />}
      <div className="page tonight">
        <header className="head">
          <h1>{text.tabs.tonight}</h1>
          <p className="today">{weekdayText(evening, language)}</p>
        </header>
        {made.length > 0 && <p className="made">{text.youMade(made.map(({title}) => title))}</p>}
        <TagPicker
          label={text.onlyWith}
          tags={sortTags([...tagsUsed(mains), ...wanted])}
          picked={wanted}
          onToggle={tag => {
            onWanted(toggleTag(wanted, tag));
            setTurn(0);
          }}
        />

        {menu.length > 0 ? (
          <ul className={`menu${turn ? ' served' : ''}`} aria-live="polite">
            {menu.map((recipe, index) => (
              <DishBlock key={`${turn}-${recipe.id}`} recipe={recipe} evening={evening} go={go} isFirst={!index} />
            ))}
          </ul>
        ) : wanted.length > 0 ? (
          <p className="empty">{text.nothingWith(wanted.map(tag => tagText(tag, language)))}</p>
        ) : (
          <>
            <p className="empty">{recipes.length ? text.noOtherMain : text.nothingToCook}</p>
            <a className="button" href="/add" onClick={follow(go, '/add')}>
              {text.addRecipe}
            </a>
          </>
        )}

        {hasOthers && <PickAgain onPick={repick} />}
      </div>
    </>
  );
}
