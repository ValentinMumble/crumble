import {useState} from 'react';
import type {Recipe} from '../api/_lib/recipe';
import {DishRow} from './DishRow';
import {dishesFor, lastMade, menuAt, MENU_SIZE} from './dishes';
import {follow, type Go} from './route';

export function Tonight({recipes, evening, go}: {recipes: Recipe[]; evening: string; go: Go}) {
  const [page, setPage] = useState(0);
  const dishes = dishesFor(recipes, evening);
  const made = recipes.filter(recipe => lastMade(recipe) === evening);

  return (
    <div className="page tonight">
      <h1>Tonight we eat</h1>
      {made.length > 0 && <p className="made">You made {made.map(({title}) => title).join(' and ')}.</p>}

      {dishes.length > 0 ? (
        <ul className="dishes" aria-live="polite">
          {menuAt(dishes, page).map(recipe => (
            <DishRow key={recipe.id} recipe={recipe} evening={evening} go={go} />
          ))}
        </ul>
      ) : (
        <>
          <p className="empty">{recipes.length ? 'No other main dish in here yet.' : 'Nothing to cook yet!'}</p>
          <a className="button" href="/add" onClick={follow(go, '/add')}>
            Add a recipe
          </a>
        </>
      )}

      {dishes.length > MENU_SIZE && (
        <button className="button" onClick={() => setPage(current => current + 1)}>
          Pick again
        </button>
      )}
    </div>
  );
}
