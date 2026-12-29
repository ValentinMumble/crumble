/** A recipe's tags, as small chips to read. The ones to tap are in TagPicker. */
export function TagChips({tags}: {tags: string[]}) {
  if (!tags.length) return null;

  return (
    <span className="tags">
      {tags.map(tag => (
        <span key={tag}>{tag}</span>
      ))}
    </span>
  );
}
