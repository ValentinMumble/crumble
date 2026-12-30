import {useEffect, useState, type ClipboardEvent} from 'react';
import {COURSES, type Course, type Draft, type Recipe} from '../api/_lib/recipe';
import {parseMinutes, parseServings, timeText, toLines} from './format';
import {IngredientLines} from './IngredientLines';
import {splitRecipe} from './split';
import {TagPicker} from './TagPicker';
import {guessTags, sortTags, tagNamed, TAGS, toggleTag} from './tags';
import {useLanguage, useText} from './text';
import {guessLanguage, shownIn, withWords, wordsIn} from './words';

/** The form as typed: a line per ingredient and per step, and numbers as text so "1 h" can be on its way to "1 h 10". */
type Fields = {
  title: string;
  course: Course;
  minutes: string;
  servings: string;
  ingredients: string;
  steps: string;
  notes: string;
  tags?: string[];
};
/** A new recipe starts as text to paste, then becomes fields. */
type Typed = {text: string; fields: Fields | null};

const toFields = (draft: Draft): Fields => ({
  title: draft.title,
  course: draft.course,
  minutes: draft.minutes ? timeText(draft.minutes) : '',
  servings: draft.servings ? String(draft.servings) : '',
  ingredients: draft.ingredients.join('\n'),
  steps: draft.steps.join('\n'),
  notes: draft.notes,
  tags: draft.tags,
});

/** Switching to another app to copy the rest can close this one: what was typed is kept until it is saved. */
const TYPED_KEY = 'crumble.typed';
const EMPTY: Typed = {text: '', fields: null};

const readTyped = (): Typed => {
  try {
    return {...EMPTY, ...(JSON.parse(localStorage.getItem(TYPED_KEY) ?? '{}') as Partial<Typed>)};
  } catch {
    return EMPTY;
  }
};
const keepTyped = (typed: Typed) => {
  try {
    if (typed.text || typed.fields) localStorage.setItem(TYPED_KEY, JSON.stringify(typed));
    else localStorage.removeItem(TYPED_KEY);
  } catch {
    // Storage blocked: the text lasts as long as the page.
  }
};

type Props = {
  recipe?: Recipe;
  ownTags: string[];
  onSave: (draft: Draft) => Promise<void>;
  onRemove?: () => Promise<void>;
};

export function RecipeForm({recipe, ownTags, onSave, onRemove}: Props) {
  const language = useLanguage();
  const say = useText();
  /** The language of the text opened to edit: switching the app's does not change it under the fingers. */
  const [writtenIn] = useState(() => (recipe ? shownIn(recipe, language) : language));
  const [typed, setTyped] = useState<Typed>(() =>
    recipe ? {text: '', fields: toFields({...recipe, ...wordsIn(recipe, writtenIn)})} : readTyped(),
  );
  const [newTag, setNewTag] = useState('');
  const [problem, setProblem] = useState('');
  const [busy, setBusy] = useState(false);
  const {text, fields} = typed;

  useEffect(() => {
    if (!recipe) keepTyped(typed);
  }, [recipe, typed]);

  const split = (pasted: string) => {
    setTyped({text: pasted, fields: toFields({...splitRecipe(pasted), tags: guessTags(pasted)})});
    window.scrollTo({top: 0});
  };

  if (!fields) {
    const onPaste = (event: ClipboardEvent) => {
      const pasted = event.clipboardData.getData('text/plain');
      // A whole recipe pasted in the empty box needs no other tap.
      if (text.trim() || toLines(pasted).length < 3) return;
      event.preventDefault();
      split(pasted);
    };

    return (
      <div className="page form">
        <h1>{say.addRecipe}</h1>
        <label>
          {say.paste}
          <textarea
            className="paste"
            value={text}
            onChange={event => setTyped({text: event.target.value, fields: null})}
            onPaste={onPaste}
          />
        </label>
        <button className="button" disabled={!text.trim()} onClick={() => split(text)}>
          {say.sortOut}
        </button>
        <p className="actions">
          <button className="link" onClick={() => setTyped({text, fields: toFields(splitRecipe(''))})}>
            {say.typeIt}
          </button>
        </p>
      </div>
    );
  }

  const change = (changed: Partial<Fields>) => setTyped({text, fields: {...fields, ...changed}});
  const minutes = parseMinutes(fields.minutes);
  const servings = parseServings(fields.servings);
  const {tags = []} = fields;
  /** The picked tags with the one being typed, so it is saved even when "Add" was not tapped. */
  const withNewTag = () => sortTags([...tags, tagNamed(newTag.trim().toLowerCase())].filter(Boolean));
  const addTag = () => {
    change({tags: withNewTag()});
    setNewTag('');
  };

  const save = async () => {
    if (!fields.title.trim()) return setProblem('Give the recipe a name');
    if (undefined === minutes) return setProblem('Write the time as 35 or 1 h 10');
    if (undefined === servings) return setProblem('Write the number of people as a number');
    const words = {ingredients: toLines(fields.ingredients), steps: toLines(fields.steps), notes: fields.notes.trim()};
    setBusy(true);
    setProblem('');
    try {
      await onSave({
        // Told in both languages, the text that was open changes, and the amounts in both; in one, the text itself says
        // which it is.
        ...(recipe?.other
          ? {...recipe, ...withWords(recipe, writtenIn, words)}
          : {...words, language: guessLanguage(words, writtenIn)}),
        title: fields.title,
        course: fields.course,
        minutes,
        servings,
        tags: withNewTag(),
      });
      if (!recipe) keepTyped(EMPTY);
    } catch (error) {
      setProblem((error as Error).message);
      setBusy(false);
    }
  };

  const remove = async () => {
    if (!recipe || !onRemove || !window.confirm(say.reallyDelete(recipe.title))) return;
    setBusy(true);
    setProblem('');
    try {
      await onRemove();
    } catch (error) {
      setProblem((error as Error).message);
      setBusy(false);
    }
  };

  const rows = (value: string, least: number) => Math.max(least, value.split('\n').length + 1);

  return (
    <form
      className="page form"
      noValidate
      onSubmit={event => {
        event.preventDefault();
        save();
      }}
    >
      <h1>{recipe ? say.editRecipe : say.looksRight}</h1>
      {recipe?.other && <p className="quiet">{say.editing[writtenIn]}</p>}
      <label>
        {say.name}
        <input value={fields.title} onChange={event => change({title: event.target.value})} />
      </label>
      <div className="row">
        <label>
          {say.course}
          <select value={fields.course} onChange={event => change({course: event.target.value as Course})}>
            {COURSES.map(course => (
              <option key={course} value={course}>
                {say.courses[course].one}
              </option>
            ))}
          </select>
        </label>
        <label>
          {say.time}
          <input
            value={fields.minutes}
            placeholder="1 h 10"
            aria-invalid={undefined === minutes}
            onChange={event => change({minutes: event.target.value})}
          />
        </label>
        <label>
          {say.people}
          <input
            inputMode="numeric"
            value={fields.servings}
            placeholder="4"
            aria-invalid={undefined === servings}
            onChange={event => change({servings: event.target.value})}
          />
        </label>
      </div>
      <fieldset>
        <legend>{say.tags}</legend>
        <TagPicker
          label={say.tags}
          tags={sortTags([...TAGS, ...ownTags, ...tags])}
          picked={tags}
          onToggle={tag => change({tags: sortTags(toggleTag(tags, tag))})}
        />
        <div className="new-tag">
          <input
            value={newTag}
            maxLength={30}
            placeholder={say.ownTag}
            aria-label={say.ownTag}
            onChange={event => setNewTag(event.target.value)}
            onKeyDown={event => {
              if ('Enter' !== event.key) return;
              event.preventDefault();
              addTag();
            }}
          />
          <button className="link" type="button" disabled={!newTag.trim()} onClick={addTag}>
            {say.add}
          </button>
        </div>
      </fieldset>
      <fieldset>
        <legend>{say.ingredients}</legend>
        <IngredientLines
          value={fields.ingredients}
          language={writtenIn}
          onChange={ingredients => change({ingredients})}
        />
      </fieldset>
      <label>
        {say.stepLines}
        <textarea
          rows={rows(fields.steps, 5)}
          value={fields.steps}
          onChange={event => change({steps: event.target.value})}
        />
      </label>
      <label>
        {say.notes}
        <textarea
          rows={rows(fields.notes, 2)}
          value={fields.notes}
          onChange={event => change({notes: event.target.value})}
        />
      </label>
      {problem && (
        <p className="problem" role="alert">
          {say.problems[problem] ?? problem}
        </p>
      )}
      <button className="button" type="submit" disabled={busy}>
        {busy ? say.saving : say.save}
      </button>
      {onRemove && (
        <p className="actions">
          <button className="link delete" type="button" disabled={busy} onClick={remove}>
            {say.delete}
          </button>
        </p>
      )}
      {!recipe && (
        <p className="actions">
          <button className="link" type="button" onClick={() => setTyped({text, fields: null})}>
            {say.backToText}
          </button>
        </p>
      )}
    </form>
  );
}
