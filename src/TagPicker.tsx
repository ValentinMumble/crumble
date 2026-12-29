type Props = {tags: string[]; picked: string[]; onToggle: (tag: string) => void; label: string};

/** Tags to tap on and off. */
export function TagPicker({tags, picked, onToggle, label}: Props) {
  return (
    <div className="chips" role="group" aria-label={label}>
      {tags.map(tag => (
        <button
          key={tag}
          type="button"
          className="chip"
          data-tag={tag}
          aria-pressed={picked.includes(tag)}
          onClick={() => onToggle(tag)}
        >
          {tag}
        </button>
      ))}
    </div>
  );
}
