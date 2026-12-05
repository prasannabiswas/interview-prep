/** Renders `backtick` spans in short plain-text strings (titles, MCQ text) as inline code. */
export function InlineCode({ text }: { text: string }) {
  const parts = text.split(/`([^`]+)`/);
  return (
    <>
      {parts.map((part, i) =>
        i % 2 ? (
          <code key={i} className="rounded-md bg-secondary px-[0.35em] py-[0.05em] font-mono text-[0.86em]">
            {part}
          </code>
        ) : (
          part
        )
      )}
    </>
  );
}
