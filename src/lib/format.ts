const AR_DIGITS = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];

export function toArabicDigits(value: number | string): string {
  return String(value).replace(/\d/g, (d) => AR_DIGITS[Number(d)]);
}

const clock = new Intl.DateTimeFormat('ar-EG', {
  hour: 'numeric',
  minute: '2-digit',
  hour12: true,
});

export function formatClock(date: Date): string {
  return clock.format(date);
}

export interface CountdownParts {
  hours: string;
  minutes: string;
  seconds: string;
  text: string;
}

export function countdown(ms: number): CountdownParts {
  const total = Math.max(0, Math.floor(ms / 1000));
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const seconds = total % 60;
  const pad = (n: number) => toArabicDigits(String(n).padStart(2, '0'));
  return {
    hours: pad(hours),
    minutes: pad(minutes),
    seconds: pad(seconds),
    text: `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`,
  };
}
