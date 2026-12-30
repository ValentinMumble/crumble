import {isTool, tagText} from './tags';
import {useLanguage} from './text';

type Props = {tags: string[]; picked: string[]; onToggle: (tag: string) => void; label: string};

/** Tags to tap on and off: what is in the dish, then the tools it needs. */
export function TagPicker({tags, picked, onToggle, label}: Props) {
  const language = useLanguage();
  const groups = [tags.filter(tag => !isTool(tag)), tags.filter(isTool)].filter(group => group.length);

  return (
    <div className="chips" role="group" aria-label={label}>
      {groups.map(group => (
        <div key={isTool(group[0]) ? 'tools' : 'food'} className="chip-group">
          {group.map(tag => (
            <button
              key={tag}
              type="button"
              className={`chip${isTool(tag) ? ' tool' : ''}`}
              data-tag={tag}
              aria-pressed={picked.includes(tag)}
              onClick={() => onToggle(tag)}
            >
              {tagText(tag, language)}
            </button>
          ))}
        </div>
      ))}
    </div>
  );
}
