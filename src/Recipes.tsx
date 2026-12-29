import {useState} from 'react';
import {COURSES, type Recipe} from '../api/_lib/recipe';
import {DishBlock} from './DishBlock';
import {lastMade} from './dishes';
import {COURSE_NAMES, plain} from './format';
import type {Go} from './route';
import {TagPicker} from './TagPicker';
import {hasTags, sortTags, tagsUsed, toggleTag} from './tags';

type Props = {recipes: Recipe[]; evening: string; go: Go; wanted: string[]; onWanted: (tags: string[]) => void};

/** Every recipe, by course. */
export function Recipes({recipes, evening, go, wanted, onWanted}: Props) {
  const [search, setSearch] = useState('');
  const [onlyNew, setOnlyNew] = useState(false);
  const words = plain(search).split(/\s+/).filter(Boolean);
  const found = recipes
    .filter(recipe => hasTags(recipe, wanted) && (!onlyNew || !lastMade(recipe)))
    .filter(recipe => {
      const text = plain([recipe.title, ...recipe.ingredients].join(' '));
      return words.every(word => text.includes(word));
    })
    .sort((one, other) => one.title.localeCompare(other.title, 'fr'));

  return (
    <div className="page">
      <h1>Recipes</h1>
      {recipes.length > 0 && (
        <div className="finder">
          <input
            type="search"
            value={search}
            onChange={event => setSearch(event.target.value)}
            placeholder="A dish or an ingredient"
            aria-label="Search the recipes"
          />
          <TagPicker
            label="Only with"
            tags={sortTags([...tagsUsed(recipes), ...wanted])}
            picked={wanted}
            onToggle={tag => onWanted(toggleTag(wanted, tag))}
          />
          <label className="check">
            <input type="checkbox" checked={onlyNew} onChange={event => setOnlyNew(event.target.checked)} />
            Only new ones
          </label>
        </div>
      )}
      {!found.length && (
        <p className="empty">{recipes.length ? 'Nothing like that in here.' : 'No recipe yet. Add your first one!'}</p>
      )}
      {COURSES.map(course => {
        const dishes = found.filter(recipe => recipe.course === course);

        return (
          dishes.length > 0 && (
            <section key={course}>
              <h2>{COURSE_NAMES[course].many}</h2>
              <ul className="stall">
                {dishes.map(recipe => (
                  <DishBlock key={recipe.id} recipe={recipe} evening={evening} go={go} />
                ))}
              </ul>
            </section>
          )
        );
      })}
    </div>
  );
}
