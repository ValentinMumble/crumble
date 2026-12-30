import {useState} from 'react';
import type {Recipe} from '../api/_lib/recipe';
import {DishBlock} from './DishBlock';
import {dishesFor, lastMade, menuAt, MENU_SIZE} from './dishes';
import {weekdayText} from './format';
import {PickAgain} from './PickAgain';
import {follow, type Go} from './route';
import {TagPicker} from './TagPicker';
import {hasTags, sortTags, tagsUsed, tagText, toggleTag} from './tags';
import {useLanguage, useText} from './text';

type Props = {recipes: Recipe[]; evening: string; go: Go; wanted: string[]; onWanted: (tags: string[]) => void};

export function Tonight({recipes, evening, go, wanted, onWanted}: Props) {
  const language = useLanguage();
  const text = useText();
  const [page, setPage] = useState(0);
  const mains = recipes.filter(({course}) => 'main' === course);
  const dishes = dishesFor(
    recipes.filter(recipe => hasTags(recipe, wanted)),
    evening,
  );
  const made = recipes.filter(recipe => lastMade(recipe) === evening);

  return (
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
          setPage(0);
        }}
      />

      {dishes.length > 0 ? (
        <ul className={`menu${page ? ' served' : ''}`} aria-live="polite">
          {menuAt(dishes, page).map((recipe, index) => (
            <DishBlock key={recipe.id} recipe={recipe} evening={evening} go={go} isFirst={!index} />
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

      {dishes.length > MENU_SIZE && <PickAgain onPick={() => setPage(current => current + 1)} />}
    </div>
  );
}
