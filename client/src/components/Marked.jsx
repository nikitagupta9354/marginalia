// Renders ==highlighted== text as marker highlights. Everything else stays plain text.
export default function Marked({ text, sweep = false }) {
  const parts = text.split(/==(.+?)==/gs);
  return (
    <>
      {parts.map((part, i) =>
        i % 2 ? (
          <mark key={i} className={`hl${sweep ? ' hl--sweep' : ''}`}>{part}</mark>
        ) : (
          part
        )
      )}
    </>
  );
}
