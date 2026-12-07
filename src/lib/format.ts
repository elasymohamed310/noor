const AR_DIGITS = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];

export function toArabicDigits(value: number | string): string {
  return String(value).replace(/\d/g, (d) => AR_DIGITS[Number(d)]);
}

const LATIN_DIGIT: Record<string, string> = {
  '٠': '0', '١': '1', '٢': '2', '٣': '3', '٤': '4', '٥': '5', '٦': '6', '٧': '7', '٨': '8', '٩': '9',
  '۰': '0', '۱': '1', '۲': '2', '۳': '3', '۴': '4', '۵': '5', '۶': '6', '۷': '7', '۸': '8', '۹': '9',
};

/** Arabic-Indic (٠-٩) and Persian (۰-۹) digits to Latin, everything else untouched. */
export function toLatinDigits(value: string): string {
  return value.replace(/[٠-٩۰-۹]/g, (d) => LATIN_DIGIT[d]);
}

/** A number typed on any Arabic keyboard, or null when there is no digit in it. */
export function parseArabicNumber(input: string): number | null {
  const latin = toLatinDigits(input).replace(/[^\d]/g, '');
  if (!latin) return null;
  const value = Number(latin);
  return Number.isSafeInteger(value) ? value : null;
}

const clock = new Intl.DateTimeFormat('ar-EG', {
  hour: 'numeric',
  minute: '2-digit',
  hour12: true,
});

/** LRI … PDI around the digits only. Isolating the whole string makes the
 *  meridiem the first strong character, so the RTL paragraph flips the clock to
 *  "ص ٦:٠٦". Isolating just the numbers keeps them left-to-right and leaves the
 *  meridiem where an Arabic reader expects it: "٦:٠٦ ص". */
const lri = (text: string) => `\u2066${text}\u2069`;

export function formatClock(date: Date): string {
  const parts = clock.formatToParts(date);
  const pick = (type: string) => parts.find((part) => part.type === type)?.value ?? '';
  const time = `${pick('hour')}:${pick('minute')}`;
  const meridiem = pick('dayPeriod');
  return meridiem ? `${lri(time)} ${meridiem}` : lri(time);
}

export interface CountdownParts {
  hours: string;
  minutes: string;
  seconds: string;
  text: string;
  label: string;
}

export function countdown(ms: number): CountdownParts {
  const total = Math.max(0, Math.floor(ms / 1000));
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const seconds = total % 60;
  const pad = (n: number) => toArabicDigits(String(n).padStart(2, '0'));
  // Spoken-style label: no leading zero groups, because a Kufi "٠" is a square
  // dot and a wall of them reads as missing glyphs.
  const label =
    hours > 0
      ? `${toArabicDigits(hours)} س ${toArabicDigits(minutes)} د`
      : minutes > 0
        ? `${toArabicDigits(minutes)} د ${toArabicDigits(seconds)} ث`
        : `${toArabicDigits(seconds)} ث`;
  return {
    hours: pad(hours),
    minutes: pad(minutes),
    seconds: pad(seconds),
    text: `\u2066${pad(hours)}:${pad(minutes)}:${pad(seconds)}\u2069`,
    label,
  };
}
