import {useState} from 'react';
import {COURSES, type Recipe} from '../api/_lib/recipe';
import {DishBlock} from './DishBlock';
import {plain} from './format';
import type {Go} from './route';
import {TagPicker} from './TagPicker';
import {hasTags, sortTags, tagsUsed, toggleTag} from './tags';
import {useText} from './text';

type Props = {recipes: Recipe[]; evening: string; go: Go; wanted: string[]; onWanted: (tags: string[]) => void};

/** Every recipe, by course. */
export function Recipes({recipes, evening, go, wanted, onWanted}: Props) {
  const text = useText();
  const [search, setSearch] = useState('');
  const words = plain(search).split(/\s+/).filter(Boolean);
  const found = recipes
    .filter(recipe => hasTags(recipe, wanted))
    .filter(recipe => {
      // In both languages: "ail" finds what "garlic" does.
      const searched = plain([recipe.title, ...recipe.ingredients, ...(recipe.other?.ingredients ?? [])].join(' '));
      return words.every(word => searched.includes(word));
    })
    .sort((one, other) => one.title.localeCompare(other.title, 'fr'));

  return (
    <div className="page">
      <h1>{text.tabs.recipes}</h1>
      {recipes.length > 0 && (
        <div className="finder">
          <input
            type="search"
            value={search}
            onChange={event => setSearch(event.target.value)}
            placeholder={text.searchFor}
            aria-label={text.search}
          />
          <TagPicker
            label={text.onlyWith}
            tags={sortTags([...tagsUsed(recipes), ...wanted])}
            picked={wanted}
            onToggle={tag => onWanted(toggleTag(wanted, tag))}
          />
        </div>
      )}
      {!found.length && <p className="empty">{recipes.length ? text.nothingFound : text.noRecipe}</p>}
      {COURSES.map(course => {
        const dishes = found.filter(recipe => recipe.course === course);

        return (
          dishes.length > 0 && (
            <section key={course}>
              <h2>{text.courses[course].many}</h2>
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
