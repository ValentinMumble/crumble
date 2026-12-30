import {useEffect, useState} from 'react';
import type {Draft, Recipe} from '../api/_lib/recipe';
import {lengthOf, madeText, timeText} from './format';
import {MadeOn} from './MadeOn';
import {EditableTitle, NewLine} from './QuickEdit';
import {follow, recipePath, type Go} from './route';
import {TagChips} from './TagChips';
import {mainTag} from './tags';
import {useLanguage, useText} from './text';
import {shownIn, withLines, wordsIn} from './words';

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
  onChange: (id: string, edit: (recipe: Recipe) => Partial<Draft>) => Promise<void>;
};

export function RecipePage({recipe, evening, go, onMade, onChange}: Props) {
  const language = useLanguage();
  const text = useText();
  const [ready, setReady] = useState<ReadonlySet<number>>(new Set());
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState('');
  /** Why the name or an ingredient changed here is not saved, and why a step is not. */
  const [unsaved, setUnsaved] = useState('');
  const [unsavedStep, setUnsavedStep] = useState('');
  useScreenOn();

  const {id, title, minutes, servings, madeOn, tags = []} = recipe;
  const {ingredients, steps, notes} = wordsIn(recipe, language);
  const shown = shownIn(recipe, language);
  const editPath = `${recipePath(id)}/edit`;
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
  const change = async (edit: (recipe: Recipe) => Partial<Draft>, tell = setUnsaved): Promise<boolean> => {
    tell('');
    try {
      await onChange(id, edit);
      return true;
    } catch (error) {
      tell((error as Error).message);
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
        <span className="blur" />
        <h1 className="dish" data-length={lengthOf(title)} lang="fr">
          <EditableTitle title={title} onRename={renamed => change(() => ({title: renamed}))} />
        </h1>
        <div className="summary">
          <div>
            <p className="facts">{facts.filter(Boolean).join(', ')}</p>
            <TagChips tags={tags} />
          </div>
          <a className="pencil" href={editPath} aria-label={text.editRecipe} onClick={follow(go, editPath)}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M4.5 19.5l1-4.5L16 4.5l3.5 3.5L9 18.5zM13.5 7l3.5 3.5" />
            </svg>
          </a>
        </div>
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
            <NewLine
              label={text.addIngredient}
              hint={text.newIngredient}
              onAdd={lines => change(known => withLines(known, language, 'ingredients', lines))}
            />
          </li>
        </ul>
        {unsaved && (
          <p className="unsaved" role="alert">
            {text.notSaved} {text.problems[unsaved] ?? unsaved}
          </p>
        )}
      </header>

      <div className="method">
        <ol className="steps" aria-label={text.steps} lang={shown}>
          {steps.map((line, index) => (
            <li key={index}>{line}</li>
          ))}
          <li className="next">
            <NewLine
              label={text.addStep}
              hint={text.newStep}
              onAdd={lines => change(known => withLines(known, language, 'steps', lines), setUnsavedStep)}
            />
          </li>
        </ol>
        {unsavedStep && (
          <p className="problem" role="alert">
            {text.notSaved} {text.problems[unsavedStep] ?? unsavedStep}
          </p>
        )}
        {notes && (
          <section>
            <h2>{text.notes}</h2>
            <p className="notes" lang={shown}>
              {notes}
            </p>
          </section>
        )}

        <MadeOn
          evening={evening}
          madeOn={madeOn}
          busy={busy}
          onMade={(day, made) => run(() => onMade(id, day, made))}
        />
        {problem && (
          <p className="problem" role="alert">
            {text.problems[problem] ?? problem}
          </p>
        )}
      </div>
    </article>
  );
}
