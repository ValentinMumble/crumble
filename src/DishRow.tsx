import type {Recipe} from '../api/_lib/recipe';
import {madeText, timeText} from './format';
import {lastMade} from './dishes';
import {follow, recipePath, type Go} from './route';

/** A dish in a list: its name, its time, its tags and when it was last made, or a "new" tag when it never was. */
export function DishRow({recipe, evening, go}: {recipe: Recipe; evening: string; go: Go}) {
  const isNew = !lastMade(recipe);
  const {minutes, tags = []} = recipe;
  const facts = [minutes && timeText(minutes), ...tags, !isNew && madeText(recipe, evening)].filter(Boolean);

  return (
    <li>
      <a href={recipePath(recipe.id)} onClick={follow(go, recipePath(recipe.id))}>
        <span>
          <span className="dish">{recipe.title}</span>
          {facts.length > 0 && <span className="quiet">{facts.join(', ')}</span>}
        </span>
        {isNew && <span className="tag">new</span>}
      </a>
    </li>
  );
}
