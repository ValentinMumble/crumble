import type {Recipe} from '../api/_lib/recipe';
import {lastMade} from './dishes';
import {lengthOf, madeText, timeText} from './format';
import {follow, recipePath, type Go} from './route';
import {TagChips} from './TagChips';
import {mainTag} from './tags';
import {useText} from './text';

type Props = {recipe: Recipe; evening: string; go: Go; isFirst?: boolean};

/** A dish in a list, as a block in its main tag's color. Tonight's first one is the biggest. */
export function DishBlock({recipe, evening, go, isFirst = false}: Props) {
  const {id, title, minutes, tags = []} = recipe;
  const text = useText();
  const facts = [minutes && timeText(minutes), lastMade(recipe) && madeText(recipe, evening, text)].filter(Boolean);

  return (
    <li>
      <a
        className={`block${isFirst ? ' first' : ''}`}
        data-tag={mainTag(tags)}
        href={recipePath(id)}
        onClick={follow(go, recipePath(id))}
      >
        <span className="blur" />
        <span className="dish" data-length={lengthOf(title)} lang="fr">
          {title}
        </span>
        <span className="about">
          {facts.length > 0 && <span className="facts">{facts.join(', ')}</span>}
          <TagChips tags={tags} />
        </span>
        {isFirst && (
          <svg className="arrow" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M5 12h14M13 6l6 6-6 6" />
          </svg>
        )}
      </a>
    </li>
  );
}
