import {useState, type KeyboardEvent} from 'react';
import {toLines} from './format';
import {useText} from './text';

type TitleProps = {title: string; onRename: (title: string) => void};

/** A dish's name, changed where it stands: Enter or a tap elsewhere saves it, Escape puts it back. */
export function EditableTitle({title, onRename}: TitleProps) {
  const {name} = useText();
  const onKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if ('Escape' === event.key) event.currentTarget.textContent = title;
    if ('Escape' !== event.key && 'Enter' !== event.key) return;
    event.preventDefault();
    event.currentTarget.blur();
  };
  const save = (field: HTMLElement) => {
    const typed = (field.textContent ?? '').replace(/\s+/g, ' ').trim();
    if (typed && typed !== title) onRename(typed);
    else field.textContent = title;
  };

  return (
    <span
      className="editable"
      role="textbox"
      aria-label={name}
      contentEditable="plaintext-only"
      suppressContentEditableWarning
      spellCheck={false}
      enterKeyHint="done"
      onKeyDown={onKeyDown}
      onBlur={event => save(event.currentTarget)}
    >
      {title}
    </span>
  );
}

type LineProps = {label: string; hint: string; onAdd: (lines: string[]) => Promise<boolean>};

/**
 * One more ingredient or step: Enter saves it and waits for the next, and a pasted list gives one a line. What could
 * not be saved comes back.
 */
export function NewLine({label, hint, onAdd}: LineProps) {
  const [text, setText] = useState('');

  const add = async () => {
    const lines = toLines(text);
    if (!lines.length) return;
    setText('');
    if (!(await onAdd(lines))) setText(current => current || text);
  };

  return (
    <textarea
      className="new-line"
      rows={1}
      value={text}
      placeholder={`+ ${hint}`}
      aria-label={label}
      enterKeyHint="done"
      autoComplete="off"
      onChange={event => setText(event.target.value)}
      onKeyDown={event => {
        if ('Escape' === event.key) setText('');
        // Enter also ends a word being composed (accents, Japanese): that one is not ours.
        if ('Enter' !== event.key || event.nativeEvent.isComposing) return;
        event.preventDefault();
        add();
      }}
      onBlur={add}
    />
  );
}
