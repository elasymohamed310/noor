import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Icon } from '../../components/ui/Icon';
import { toArabicDigits } from '../../lib/format';
import { useSettings } from '../../app/store';
import { useQuran } from './useQuran';
import {
  TOTAL_PAGES,
  juzOfPage,
  loadPageMeta,
  sectionsForPage,
} from '../../lib/pages';

export function MushafPage() {
  const params = useParams();
  const navigate = useNavigate();
  const page = Math.min(TOTAL_PAGES, Math.max(1, Number(params.page) || 1));
  const { data } = useQuran();
  const [meta, setMeta] = useState<Awaited<ReturnType<typeof loadPageMeta>> | null>(null);
  const [jump, setJump] = useState('');
  const fontPx = useSettings((s) => s.fontPx);
  const setFontPx = useSettings((s) => s.setFontPx);
  const setLastRead = useSettings((s) => s.setLastRead);
  const lastPage = useSettings((s) => s.mushafPage);
  const setMushafPage = useSettings((s) => s.setMushafPage);
  const khatma = useSettings((s) => s.khatma);
  const markPageRead = useSettings((s) => s.markPageRead);
  const unmarkPageRead = useSettings((s) => s.unmarkPageRead);

  useEffect(() => {
    loadPageMeta().then(setMeta).catch(() => setMeta(null));
  }, []);

  useEffect(() => {
    setMushafPage(page);
  }, [page, setMushafPage]);

  const sections = useMemo(() => (meta ? sectionsForPage(meta, page) : []), [meta, page]);
  const juz = meta ? juzOfPage(meta, page) : 1;
  const isRead = !!khatma && khatma.read.includes(page);

  useEffect(() => {
    if (sections.length) setLastRead({ surah: sections[0].surah, ayah: sections[0].ayahs[0] });
    window.scrollTo({ top: 0 });
  }, [sections, setLastRead]);

  const go = (p: number) => navigate(`/mushaf/${Math.min(TOTAL_PAGES, Math.max(1, p))}`);

  if (!data || !meta) return <p className="p-4 text-center text-muted">بتحمّل…</p>;

  // RTL book: "next" (higher page) is to the left.
  return (
    <div className="fade-up space-y-3">
      <div className="flex items-center justify-between gap-2">
        <Link
          to="/quran"
          aria-label="رجوع"
          className="grid h-9 w-9 place-items-center rounded-[12px] border border-line bg-card"
        >
          <Icon name="back" size={18} />
        </Link>
        <div className="text-center">
          <h1 className="text-[15px] font-bold">صفحة {toArabicDigits(page)}</h1>
          <p className="text-[11px] text-muted">الجزء {toArabicDigits(juz)}</p>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setFontPx(Math.max(20, fontPx - 2))}
            aria-label="تصغير الخط"
            className="grid h-8 w-8 place-items-center rounded-[10px] border border-line bg-card text-[13px]"
          >
            أ−
          </button>
          <button
            type="button"
            onClick={() => setFontPx(Math.min(44, fontPx + 2))}
            aria-label="تكبير الخط"
            className="grid h-8 w-8 place-items-center rounded-[10px] border border-line bg-card text-[13px]"
          >
            أ+
          </button>
        </div>
      </div>

      <div
        className="rounded-[18px] border border-line bg-card p-4 shadow-[var(--shadow-card)]"
        onTouchStart={(e) => {
          (e.currentTarget as HTMLElement).dataset.x = String(e.touches[0].clientX);
        }}
        onTouchEnd={(e) => {
          const start = Number((e.currentTarget as HTMLElement).dataset.x);
          const dx = e.changedTouches[0].clientX - start;
          if (Math.abs(dx) > 70) go(dx > 0 ? page + 1 : page - 1);
        }}
      >
        {sections.map((sec) => {
          const surah = data.surahs[sec.surah - 1];
          return (
            <div key={sec.surah + '-' + sec.ayahs[0]}>
              {sec.startsSurah && (
                <>
                  <div className="my-2 rounded-[12px] border border-gold/40 bg-gold/10 py-1.5 text-center text-[15px] font-bold">
                    سورة {surah.name}
                  </div>
                  {sec.surah !== 1 && sec.surah !== 9 && (
                    <p className="py-1 text-center text-[17px] text-muted">
                      بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ
                    </p>
                  )}
                </>
              )}
              <p className="text-justify leading-[2.1]" style={{ fontSize: fontPx }}>
                {sec.ayahs.map((n) => (
                  <span key={n}>
                    <Link to={`/quran/${sec.surah}#a${n}`} className="text-inherit">
                      {surah.ayahs[n - 1]}
                    </Link>
                    <span className="mx-1.5 inline-flex h-6 w-6 items-center justify-center rounded-full border border-gold/50 align-middle text-[11px] leading-none text-gold">
                      {toArabicDigits(n)}
                    </span>{' '}
                  </span>
                ))}
              </p>
            </div>
          );
        })}
      </div>

      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => go(page + 1)}
          disabled={page >= TOTAL_PAGES}
          className="rounded-[12px] border border-line bg-card px-4 py-2 text-[13px] disabled:opacity-40"
        >
          ‹ التالية
        </button>
        {khatma ? (
          <button
            type="button"
            onClick={() => (isRead ? unmarkPageRead(page) : markPageRead(page))}
            className={
              'rounded-[12px] px-3 py-2 text-[12.5px] ' +
              (isRead ? 'bg-accent text-white' : 'border border-accent text-accent')
            }
          >
            {isRead ? 'اتقرأت ✓' : 'علّم إني قريتها'}
          </button>
        ) : (
          <Link to="/khatma" className="text-[12px] text-accent">
            ابدأ ختمة
          </Link>
        )}
        <button
          type="button"
          onClick={() => go(page - 1)}
          disabled={page <= 1}
          className="rounded-[12px] border border-line bg-card px-4 py-2 text-[13px] disabled:opacity-40"
        >
          السابقة ›
        </button>
      </div>

      <form
        className="flex items-center gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          const n = Number(jump);
          if (n >= 1 && n <= TOTAL_PAGES) go(n);
          setJump('');
        }}
      >
        <input
          inputMode="numeric"
          value={jump}
          onChange={(e) => setJump(e.target.value.replace(/\D/g, '').slice(0, 3))}
          placeholder={`روح لصفحة (١–${toArabicDigits(TOTAL_PAGES)})`}
          className="num min-w-0 flex-1 rounded-[12px] border border-line bg-card px-3 py-2 text-[13px]"
        />
        <button type="submit" className="rounded-[12px] bg-accent px-4 py-2 text-[13px] text-white">
          روح
        </button>
        {lastPage !== page && (
          <button
            type="button"
            onClick={() => go(lastPage)}
            className="text-[12px] text-accent"
          >
            آخر صفحة
          </button>
        )}
      </form>
    </div>
  );
}
