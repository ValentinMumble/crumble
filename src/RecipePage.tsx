import {useEffect, useState} from 'react';
import type {Draft, Recipe} from '../api/_lib/recipe';
import {eveningBefore} from './dishes';
import {dayText, lengthOf, madeText, timeText} from './format';
import {EditableTitle, NewIngredient} from './QuickEdit';
import {follow, recipePath, type Go} from './route';
import {TagChips} from './TagChips';
import {mainTag} from './tags';
import {useLanguage, useText} from './text';
import {shownIn, withIngredient, wordsIn} from './words';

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
  onChange: (id: string, edit: (recipe: Recipe) => Partial<Draft>) => Promise<void>;
};

export function RecipePage({recipe, evening, go, onMade, onRemove, onChange}: Props) {
  const language = useLanguage();
  const text = useText();
  const [ready, setReady] = useState<ReadonlySet<number>>(new Set());
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState('');
  /** Why the name or an ingredient changed here is not saved. */
  const [unsaved, setUnsaved] = useState('');
  useScreenOn();

  const {id, title, minutes, servings, madeOn, tags = []} = recipe;
  const {ingredients, steps, notes} = wordsIn(recipe, language);
  const shown = shownIn(recipe, language);
  const madeTonight = madeOn.includes(evening);
  const facts = [minutes && timeText(minutes), servings && text.forPeople(servings), madeText(recipe, evening, text)];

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
  const change = async (edit: (recipe: Recipe) => Partial<Draft>): Promise<boolean> => {
    setUnsaved('');
    try {
      await onChange(id, edit);
      return true;
    } catch (error) {
      setUnsaved((error as Error).message);
      return false;
    }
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
          <EditableTitle title={title} onRename={renamed => change(() => ({title: renamed}))} />
        </h1>
        <p className="facts">{facts.filter(Boolean).join(', ')}</p>
        <TagChips tags={tags} />
        {shown !== language && <p className="only-in">{text.onlyInOther}</p>}
        <ul className="ingredients" aria-label={text.ingredients} lang={shown}>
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
          <li>
            <NewIngredient onAdd={line => change(known => withIngredient(known, language, line))} />
          </li>
        </ul>
        {unsaved && (
          <p className="unsaved" role="alert">
            {text.notSaved} {text.problems[unsaved] ?? unsaved}
          </p>
        )}
      </header>

      <div className="method">
        {steps.length > 0 && (
          <ol className="steps" aria-label={text.steps} lang={shown}>
            {steps.map((line, index) => (
              <li key={index}>{line}</li>
            ))}
          </ol>
        )}
        {notes && (
          <section>
            <h2>{text.notes}</h2>
            <p className="notes" lang={shown}>
              {notes}
            </p>
          </section>
        )}

        <button
          className={`button${madeTonight ? ' done' : ''}`}
          disabled={busy}
          onClick={() => run(() => onMade(id, evening, !madeTonight))}
        >
          {madeTonight ? text.takeBack : text.makeIt}
        </button>
        {problem && (
          <p className="problem" role="alert">
            {text.problems[problem] ?? problem}
          </p>
        )}

        <section className="history">
          <h2>{text.madeOn}</h2>
          {madeOn.length > 0 && (
            <ul>
              {[...madeOn].reverse().map(day => (
                <li key={day}>
                  {dayText(day)}
                  <button className="link" disabled={busy} onClick={() => run(() => onMade(id, day, false))}>
                    {text.remove}
                    <span className="sr-only"> {dayText(day)}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
          <AnotherDay evening={evening} busy={busy} madeOn={madeOn} onAdd={day => run(() => onMade(id, day, true))} />
        </section>

        <p className="actions">
          <a href={`${recipePath(id)}/edit`} onClick={follow(go, `${recipePath(id)}/edit`)}>
            {text.edit}
          </a>
          <button
            className="link"
            disabled={busy}
            onClick={() => window.confirm(text.reallyDelete(title)) && run(() => onRemove(id))}
          >
            {text.delete}
          </button>
        </p>
      </div>
    </article>
  );
}

type AnotherDayProps = {evening: string; busy: boolean; madeOn: string[]; onAdd: (day: string) => void};

function AnotherDay({evening, busy, madeOn, onAdd}: AnotherDayProps) {
  const text = useText();
  const [day, setDay] = useState('');
  const yesterday = eveningBefore(evening);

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
        {madeOn.length ? text.anotherDay : text.firstDay}
        {/* A date field writes its day the way the browser's language does (12/29/2026): ours is drawn over it.
            Digits typed would follow that order too, so the day is picked in the calendar. */}
        <span className="day-field">
          <input
            type="date"
            required
            max={evening}
            value={day}
            onChange={event => setDay(event.target.value)}
            onClick={event => event.currentTarget.showPicker?.()}
            onKeyDown={event => /^\d$/.test(event.key) && event.preventDefault()}
          />
          <span className={day ? undefined : 'unset'} aria-hidden="true">
            {day ? dayText(day) : text.dayFormat}
          </span>
        </span>
      </label>
      {!day && !madeOn.includes(yesterday) ? (
        <button className="link" type="button" disabled={busy} onClick={() => onAdd(yesterday)}>
          {text.yesterday}
        </button>
      ) : (
        <button className="link" type="submit" disabled={busy || !day}>
          {text.addDay}
        </button>
      )}
    </form>
  );
}
