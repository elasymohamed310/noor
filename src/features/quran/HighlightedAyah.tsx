import { normalizeArabic } from '../../lib/arabic';

interface Props {
  text: string;
  words: string[];
}

/** Highlights the words of a query inside a verse, ignoring diacritics. */
export function HighlightedAyah({ text, words }: Props) {
  if (!words.length) return <>{text}</>;
  const tokens = text.split(/(\s+)/);
  return (
    <>
      {tokens.map((token, i) => {
        if (!token.trim()) return token;
        const norm = normalizeArabic(token);
        const hit = words.some((word) => norm.includes(word));
        return hit ? (
          <mark key={i} className="rounded-[4px] bg-accent-soft px-0.5 text-accent">
            {token}
          </mark>
        ) : (
          token
        );
      })}
    </>
  );
}
