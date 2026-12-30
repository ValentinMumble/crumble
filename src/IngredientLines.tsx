import {useRef, type KeyboardEvent} from 'react';
import {flushSync} from 'react-dom';
import type {Language} from '../api/_lib/recipe';
import {stepped} from './amounts';
import {useText} from './text';

type Props = {value: string; language: Language; onChange: (value: string) => void};

/**
 * The ingredients to edit, a field for each, with a little less and a little more beside the ones that have an amount.
 * They still type like one text: Enter starts a line, a pasted list makes several, Backspace at the start joins two.
 */
export function IngredientLines({value, language, onChange}: Props) {
  const say = useText();
  const list = useRef<HTMLDivElement>(null);
  const lines = value.split('\n');
  // Always an empty one at the end, for the next ingredient.
  if (lines[lines.length - 1].trim()) lines.push('');

  /** Drawn at once, so that the cursor moves while the keyboard is still up. */
  const change = (next: string[], row?: number, cursor = 0) => {
    flushSync(() => onChange(next.join('\n').replace(/\n{2,}$/, '\n')));
    if (undefined === row) return;
    const field = list.current?.querySelectorAll('textarea')[row];
    field?.focus();
    field?.setSelectionRange(cursor, cursor);
  };
  const withLine = (index: number, line: string) => lines.map((known, at) => (at === index ? line : known));

  const type = (index: number, {value: typed, selectionStart}: HTMLTextAreaElement) => {
    if (!typed.includes('\n')) return change(withLine(index, typed));
    const upToCursor = typed.slice(0, selectionStart).split('\n');
    change(withLine(index, typed), index + upToCursor.length - 1, upToCursor[upToCursor.length - 1].length);
  };
  const joinToPrevious = (index: number, event: KeyboardEvent<HTMLTextAreaElement>) => {
    const {selectionStart, selectionEnd} = event.currentTarget;
    if ('Backspace' !== event.key || !index || selectionStart || selectionEnd) return;
    event.preventDefault();
    const previous = lines[index - 1];
    const joined = withLine(index - 1, previous + lines[index]).filter((_, at) => at !== index);
    change(joined, index - 1, previous.length);
  };

  return (
    <div className="lines" ref={list}>
      {lines.map((line, index) => {
        const less = stepped(line, -1, language);
        const more = stepped(line, 1, language);

        return (
          <div className="line" key={index}>
            <span className="grows" data-text={line}>
              <textarea
                rows={1}
                value={line}
                placeholder={index === lines.length - 1 ? `+ ${say.newIngredient}` : ''}
                aria-label={say.ingredientNumber(index + 1)}
                onChange={event => type(index, event.currentTarget)}
                onKeyDown={event => joinToPrevious(index, event)}
              />
            </span>
            {more && (
              <>
                <button
                  type="button"
                  aria-label={say.less(line)}
                  disabled={!less}
                  onClick={() => less && change(withLine(index, less))}
                >
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M6 12h12" />
                  </svg>
                </button>
                <button type="button" aria-label={say.more(line)} onClick={() => change(withLine(index, more))}>
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M6 12h12M12 6v12" />
                  </svg>
                </button>
              </>
            )}
          </div>
        );
      })}
    </div>
  );
}
