import {isTool, tagText} from './tags';
import {useLanguage} from './text';

/** A recipe's tags, as small chips to read. The ones to tap are in TagPicker. */
export function TagChips({tags}: {tags: string[]}) {
  const language = useLanguage();
  if (!tags.length) return null;

  return (
    <span className="tags">
      {tags.map(tag => (
        <span key={tag} className={isTool(tag) ? 'tool' : undefined}>
          {tagText(tag, language)}
        </span>
      ))}
    </span>
  );
}
