/** A recipe's tags, as small chips to read. The ones to tap are in TagPicker. */
export function TagChips({tags, isNew = false}: {tags: string[]; isNew?: boolean}) {
  if (!tags.length && !isNew) return null;

  return (
    <span className="tags">
      {isNew && <span className="new">new</span>}
      {tags.map(tag => (
        <span key={tag}>{tag}</span>
      ))}
    </span>
  );
}
