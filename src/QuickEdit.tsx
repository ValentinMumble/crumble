import {useState, type KeyboardEvent} from 'react';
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

/** One more ingredient: Enter saves it and waits for the next. A line that could not be saved comes back. */
export function NewIngredient({onAdd}: {onAdd: (line: string) => Promise<boolean>}) {
  const {newIngredient, addIngredient} = useText();
  const [text, setText] = useState('');

  const add = async () => {
    const line = text.trim();
    if (!line) return;
    setText('');
    if (!(await onAdd(line))) setText(current => current || line);
  };

  return (
    <form
      onSubmit={event => {
        event.preventDefault();
        add();
      }}
    >
      <input
        type="text"
        value={text}
        placeholder={newIngredient}
        aria-label={addIngredient}
        enterKeyHint="done"
        autoComplete="off"
        onChange={event => setText(event.target.value)}
        onKeyDown={event => 'Escape' === event.key && setText('')}
        onBlur={add}
      />
    </form>
  );
}
