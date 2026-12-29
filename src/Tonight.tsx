import {useState} from 'react';
import type {Recipe} from '../api/_lib/recipe';
import {DishBlock} from './DishBlock';
import {dishesFor, lastMade, menuAt, MENU_SIZE} from './dishes';
import {weekdayText} from './format';
import {follow, type Go} from './route';
import {TagPicker} from './TagPicker';
import {hasTags, sortTags, tagsUsed, toggleTag} from './tags';

type Props = {recipes: Recipe[]; evening: string; go: Go; wanted: string[]; onWanted: (tags: string[]) => void};

export function Tonight({recipes, evening, go, wanted, onWanted}: Props) {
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
        <h1>Tonight</h1>
        <p className="today">{weekdayText(evening)}</p>
      </header>
      {made.length > 0 && <p className="made">You made {made.map(({title}) => title).join(' and ')}.</p>}
      <TagPicker
        label="Only with"
        tags={sortTags([...tagsUsed(mains), ...wanted])}
        picked={wanted}
        onToggle={tag => {
          onWanted(toggleTag(wanted, tag));
          setPage(0);
        }}
      />

      {dishes.length > 0 ? (
        <ul className="menu" aria-live="polite">
          {menuAt(dishes, page).map((recipe, index) => (
            <DishBlock key={recipe.id} recipe={recipe} evening={evening} go={go} isFirst={!index} />
          ))}
        </ul>
      ) : wanted.length > 0 ? (
        <p className="empty">Nothing with {wanted.join(' and ')} for tonight.</p>
      ) : (
        <>
          <p className="empty">{recipes.length ? 'No other main dish in here yet.' : 'Nothing to cook yet!'}</p>
          <a className="button" href="/add" onClick={follow(go, '/add')}>
            Add a recipe
          </a>
        </>
      )}

      {dishes.length > MENU_SIZE && (
        <button className="button plain" onClick={() => setPage(current => current + 1)}>
          Pick again
        </button>
      )}
    </div>
  );
}
