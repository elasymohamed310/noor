import { useMemo, useState } from 'react';
import { Card } from '../../components/ui/Card';
import { PageHeader } from '../../components/ui/PageHeader';
import { Icon } from '../../components/ui/Icon';
import { toArabicDigits } from '../../lib/format';
import { ASMA_COUNT, ASMA_NAMES, ASMA_NOTE, ASMA_SOURCE } from '../../lib/asmas';
import { useShareImage } from '../share/ShareImage';

/**
 * أسماء الله الحسنى, as one transmission prints them. The list ships with the
 * app (lib/asmas.ts), so it reads offline; tapping a name shares it as an image
 * through the same ShareImage the ayahs and adhkar use.
 */
export function AsmasPage() {
  const { share, overlay } = useShareImage();
  const [query, setQuery] = useState('');

  const shown = useMemo(() => {
    const q = query.trim();
    return ASMA_NAMES.map((name, i) => ({ name, index: i + 1 })).filter((item) =>
      q ? item.name.includes(q) : true,
    );
  }, [query]);

  return (
    <div className="fade-up space-y-3">
      <PageHeader
        to="/"
        title="أسماء الله الحسنى"
        subtitle={`${toArabicDigits(ASMA_COUNT)} اسم — ${ASMA_SOURCE}`}
      />

      <Card className="space-y-1.5 text-[11.5px] leading-relaxed text-muted">
        <p>{ASMA_NOTE}</p>
        <p>المصدر: {ASMA_SOURCE}. النص منقول زي ما هو، من غير تصرف.</p>
      </Card>

      <input
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="دوّر على اسم…"
        className="min-h-[44px] w-full rounded-[12px] border border-line bg-card px-3 text-[13px]"
      />

      <div className="grid grid-cols-3 gap-2">
        {shown.map(({ name, index }) => (
          <button
            key={`${name}-${index}`}
            type="button"
            onClick={() =>
              share({ text: name, reference: `${ASMA_SOURCE} — ${toArabicDigits(index)}`, kind: 'dhikr' })
            }
            className="flex min-h-[86px] flex-col items-center justify-center gap-1 rounded-[14px] border border-line bg-card px-1.5 py-2 active:scale-[0.99]"
          >
            <span className="text-[15px] leading-[1.9]">{name}</span>
            <span className="num flex items-center gap-1 text-[10px] text-muted">
              {toArabicDigits(index)}
              <Icon name="share" size={10} />
            </span>
          </button>
        ))}
      </div>

      {shown.length === 0 && <p className="py-6 text-center text-[13px] text-muted">مفيش اسم بالبحث ده.</p>}
      {overlay}
    </div>
  );
}
