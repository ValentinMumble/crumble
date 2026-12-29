import {useEffect, useState} from 'react';
import type {Recipe} from '../api/_lib/recipe';
import {dayText, lengthOf, madeText, timeText} from './format';
import {follow, recipePath, type Go} from './route';
import {TagChips} from './TagChips';
import {mainTag} from './tags';

/** Keeps the screen on while a recipe is open: hands are busy. The phone lets go of it when the app is left. */
function useScreenOn() {
  useEffect(() => {
    let lock: WakeLockSentinel | undefined;
    let left = false;
    const hold = async () => {
      if ('visible' !== document.visibilityState) return;
      try {
        lock = await navigator.wakeLock?.request('screen');
        if (left) await lock?.release();
      } catch {
        // Low battery or an old browser: the screen goes off as usual.
      }
    };
    hold();
    document.addEventListener('visibilitychange', hold);

    return () => {
      left = true;
      document.removeEventListener('visibilitychange', hold);
      lock?.release();
    };
  }, []);
}

type Props = {
  recipe: Recipe;
  evening: string;
  go: Go;
  onMade: (id: string, day: string, made: boolean) => Promise<void>;
  onRemove: (id: string) => Promise<void>;
};

export function RecipePage({recipe, evening, go, onMade, onRemove}: Props) {
  const [ready, setReady] = useState<ReadonlySet<number>>(new Set());
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState('');
  useScreenOn();

  const {id, title, minutes, servings, ingredients, steps, notes, madeOn, tags = []} = recipe;
  const madeTonight = madeOn.includes(evening);
  const facts = [minutes && timeText(minutes), servings && `for ${servings}`, madeText(recipe, evening)];

  const run = async (work: () => Promise<void>) => {
    setBusy(true);
    setProblem('');
    try {
      await work();
    } catch (error) {
      setProblem((error as Error).message);
    }
    setBusy(false);
  };
  const toggle = (index: number) =>
    setReady(current => {
      const next = new Set(current);
      if (!next.delete(index)) next.add(index);
      return next;
    });

  return (
    <article className="page recipe">
      <header className="block" data-tag={mainTag(tags)}>
        <h1 className="dish" data-length={lengthOf(title)} lang="fr">
          {title}
        </h1>
        <p className="facts">{facts.filter(Boolean).join(', ')}</p>
        <TagChips tags={tags} />
        {ingredients.length > 0 && (
          <ul className="ingredients" aria-label="Ingredients">
            {ingredients.map((line, index) =>
              line.endsWith(':') ? (
                <li key={index} className="heading">
                  {line.replace(/\s*:$/, '')}
                </li>
              ) : (
                <li key={index}>
                  <label>
                    <input
                      className="sr-only"
                      type="checkbox"
                      checked={ready.has(index)}
                      onChange={() => toggle(index)}
                    />
                    <span>{line}</span>
                  </label>
                </li>
              ),
            )}
          </ul>
        )}
      </header>

      <div className="method">
        {steps.length > 0 && (
          <ol className="steps" aria-label="Steps">
            {steps.map((line, index) => (
              <li key={index}>{line}</li>
            ))}
          </ol>
        )}
        {notes && (
          <section>
            <h2>Notes</h2>
            <p className="notes">{notes}</p>
          </section>
        )}

        <button
          className={`button${madeTonight ? ' done' : ''}`}
          disabled={busy}
          onClick={() => run(() => onMade(id, evening, !madeTonight))}
        >
          {madeTonight ? 'Made tonight. Take it back' : 'I made it tonight'}
        </button>
        {problem && (
          <p className="problem" role="alert">
            {problem}
          </p>
        )}

        <section className="history">
          <h2>Made on</h2>
          {madeOn.length > 0 && (
            <ul>
              {[...madeOn].reverse().map(day => (
                <li key={day}>
                  {dayText(day, evening)}
                  <button className="link" disabled={busy} onClick={() => run(() => onMade(id, day, false))}>
                    Remove<span className="sr-only"> {dayText(day, evening)}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
          <AnotherDay
            evening={evening}
            busy={busy}
            isFirst={!madeOn.length}
            onAdd={day => run(() => onMade(id, day, true))}
          />
        </section>

        <p className="actions">
          <a href={`${recipePath(id)}/edit`} onClick={follow(go, `${recipePath(id)}/edit`)}>
            Edit
          </a>
          <button
            className="link"
            disabled={busy}
            onClick={() => window.confirm(`Delete "${title}" for good?`) && run(() => onRemove(id))}
          >
            Delete
          </button>
        </p>
      </div>
    </article>
  );
}

type AnotherDayProps = {evening: string; busy: boolean; isFirst: boolean; onAdd: (day: string) => void};

function AnotherDay({evening, busy, isFirst, onAdd}: AnotherDayProps) {
  const [day, setDay] = useState('');

  return (
    <form
      className="another-day"
      onSubmit={event => {
        event.preventDefault();
        onAdd(day);
        setDay('');
      }}
    >
      <label>
        {isFirst ? 'Made it before? Pick the day' : 'Another day'}
        <input type="date" required max={evening} value={day} onChange={event => setDay(event.target.value)} />
      </label>
      <button className="link" type="submit" disabled={busy || !day}>
        Add this day
      </button>
    </form>
  );
}
