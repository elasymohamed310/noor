import { useEffect, useState } from 'react';
import { Icon } from '../../components/ui/Icon';
import { Card, SectionTitle } from '../../components/ui/Card';
import { PageHeader } from '../../components/ui/PageHeader';
import { toArabicDigits } from '../../lib/format';
import { useSettings } from '../../app/store';
import { reciterById, RECITERS } from '../../lib/reciters';
import { useQuran } from '../quran/useQuran';
import { useDownloadQueue } from './queue';
import { TAFSIR_EDITIONS } from '../tafsir/useTafsir';
import { DATA_CACHE } from '../../lib/cacheNames';
import { isNative } from '../../lib/notifications';

/** Counts are said in words: the Arabic-Indic zero glyph is a dot, so a bare ٠ reads as a bullet. */
export function savedLabel(count: number) {
  if (count === 0) return 'مفيش سور محمّلة';
  if (count === 1) return 'سورة واحدة';
  if (count === 2) return 'سورتين';
  if (count <= 10) return `${toArabicDigits(count)} سور`;
  return `${toArabicDigits(count)} سورة`;
}

function mb(bytes: number) {
  return toArabicDigits((bytes / 1048576).toFixed(0));
}

export function DownloadsPage() {
  const { data } = useQuran();
  const reciter = useSettings((s) => s.reciter);
  const setReciter = useSettings((s) => s.setReciter);
  const downloaded = useSettings((s) => s.downloaded);
  const { running, current, queued, error, enqueue, cancel, remove, refresh } = useDownloadQueue();
  const [usage, setUsage] = useState<{ used: number; quota: number } | null>(null);
  const [tafsirState, setTafsirState] = useState('');

  useEffect(() => {
    void refresh();
  }, [reciter, refresh]);

  useEffect(() => {
    void navigator.storage?.estimate?.().then((e) => {
      if (e.usage !== undefined && e.quota !== undefined) setUsage({ used: e.usage, quota: e.quota });
    });
  }, [running, downloaded]);

  const surahs = data?.surahs ?? [];
  const doneCount = surahs.filter((s) => downloaded[`${reciter}:${s.n}`]).length;
  const donePercent = surahs.length ? Math.round((doneCount / surahs.length) * 100) : 0;

  const prefetchTafsir = async () => {
    if (!data) return;
    if (typeof caches === 'undefined') {
      setTafsirState('المتصفح ده مش بيدعم الحفظ أوفلاين');
      return;
    }
    const files = TAFSIR_EDITIONS.flatMap((ed) =>
      surahs.map(
        (s) => `${import.meta.env.BASE_URL}data/tafsir/${ed.id}/surah-${String(s.n).padStart(3, '0')}.json`,
      ),
    );
    let saved = 0;
    try {
      const cache = await caches.open(DATA_CACHE);
      for (const url of files) {
        setTafsirState(`بيحمّل… ${toArabicDigits(saved)} من ${toArabicDigits(files.length)}`);
        const res = await fetch(url);
        if (res.ok) await cache.put(url, res.clone());
        // count what is really in the cache, not what the network answered
        if (await cache.match(url)) saved += 1;
      }
    } catch {
      setTafsirState(
        `التحميل وقف عند ${toArabicDigits(saved)} من ${toArabicDigits(files.length)} — اتأكد من النت وجرّب تاني`,
      );
      return;
    }
    setTafsirState(
      saved === files.length
        ? `تمام، ${toArabicDigits(saved)} ملف تفسير محفوظ فعليًا أوفلاين`
        : `حفظت ${toArabicDigits(saved)} من ${toArabicDigits(files.length)} — الباقي مش متحفظ، جرّب تاني`,
    );
  };

  return (
    <div className="fade-up space-y-3">
      <PageHeader
        to="/settings"
        title="التحميل أوفلاين"
        subtitle={reciterById(reciter).name}
      />

      <Card className="space-y-3">
        <div className="grid grid-cols-2 gap-2">
          <div className="rounded-[var(--radius-md)] bg-surface-2 px-3 py-2.5">
            <p className="text-[11px] text-muted">جاهز أوفلاين</p>
            <p className="mt-0.5 text-[15px] font-bold leading-tight text-accent">{savedLabel(doneCount)}</p>
            <p className="num mt-0.5 text-[10.5px] text-muted">من {toArabicDigits(surahs.length || 114)} سورة</p>
          </div>
          <div className="rounded-[var(--radius-md)] bg-surface-2 px-3 py-2.5">
            <p className="text-[11px] text-muted">المساحة المستخدمة</p>
            <p className="num mt-0.5 text-[17px] font-bold">
              {usage ? `${mb(usage.used)} ميجا` : '—'}
            </p>
          </div>
        </div>

        <div className="h-1.5 overflow-hidden rounded-full bg-line">
          <div
            className="h-full rounded-full bg-accent transition-[width] duration-300"
            style={{ width: `${donePercent}%` }}
          />
        </div>

        <label className="block">
          <span className="mb-1.5 block text-[12px] font-medium text-muted">القارئ</span>
          <select
            value={reciter}
            onChange={(e) => setReciter(e.target.value)}
            className="min-h-[44px] w-full rounded-[var(--radius-md)] border border-line bg-bg px-3 text-[13.5px]"
          >
            {RECITERS.map((r) => (
              <option key={r.id} value={r.id}>
                {r.name}
              </option>
            ))}
          </select>
        </label>

        {usage && (
          <p className="num text-[11.5px] text-muted">
            من أصل {mb(usage.quota)} ميجا متاحة للتطبيق.
          </p>
        )}

        <p className="rounded-[var(--radius-md)] border border-gold/25 bg-gold/[0.07] p-2.5 text-[11.5px] leading-relaxed text-muted">
          القرآن كله بصوت قارئ واحد ممكن يوصل لمئات الميجابايت. لو النت عندك محدود، حمّل على الواي فاي
          وابدأ بسور قليلة.
        </p>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            disabled={running}
            onClick={() => enqueue(surahs.map((s) => s.n))}
            className="min-h-[48px] rounded-[var(--radius-md)] bg-accent px-3 text-[12.5px] font-semibold text-white active:opacity-90 disabled:opacity-50"
          >
            حمّل المصحف كله
          </button>
          <button
            type="button"
            disabled={running}
            onClick={() => enqueue(surahs.filter((s) => s.n >= 78).map((s) => s.n))}
            className="min-h-[48px] rounded-[var(--radius-md)] border border-accent px-3 text-[12.5px] font-semibold text-accent active:bg-accent-soft disabled:opacity-50"
          >
            جزء عمّ (٧٨–١١٤)
          </button>
        </div>

        {running && (
          <div className="space-y-2 rounded-[var(--radius-md)] border border-line bg-surface-2 p-3">
            <p className="text-[12px]">
              بيحمّل سورة {current ? surahs[current.surah - 1]?.name : ''}{' '}
              {current && (
                <span className="num text-muted">
                  ({toArabicDigits(current.done)}/{toArabicDigits(current.total)})
                </span>
              )}{' '}
              · باقي {toArabicDigits(queued.length)} سورة
            </p>
            <button
              type="button"
              onClick={cancel}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[var(--radius-md)] border border-danger/40 px-3 text-[12px] text-danger"
            >
              <Icon name="close" size={14} />
              وقّف التحميل
            </button>
          </div>
        )}
        {error && <p className="text-[12px] text-danger">{error}</p>}
      </Card>

      <div>
        <SectionTitle>التفسير</SectionTitle>
        <Card className="space-y-2.5">
          {isNative() ? (
            <p className="text-[12.5px] leading-relaxed text-muted">
              التفاسير الثلاثة (المنتخب والميسر والوسيط) متضمّنة جوه التطبيق وبتشتغل أوفلاين من غير
              تحميل.
            </p>
          ) : (
            <>
              <p className="text-[12.5px] leading-relaxed text-muted">
                حمّل التفاسير الثلاثة (حوالي ٢٢ ميجا) عشان تشتغل أوفلاين في المتصفح.
              </p>
              <button
                type="button"
                onClick={() => void prefetchTafsir()}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[var(--radius-md)] border border-accent px-3 text-[12.5px] font-semibold text-accent active:bg-accent-soft"
              >
                <Icon name="download" size={15} />
                حمّل كل التفاسير
              </button>
              {tafsirState && <p className="text-[12px] text-muted">{tafsirState}</p>}
            </>
          )}
        </Card>
      </div>

      <div>
        <SectionTitle>السور</SectionTitle>
        <ul className="divide-y divide-line overflow-hidden rounded-[var(--radius-lg)] border border-line bg-card shadow-[var(--shadow-1)]">
          {surahs.map((s) => {
            const isDone = Boolean(downloaded[`${reciter}:${s.n}`]);
            const isCurrent = current?.surah === s.n;
            const isQueued = queued.includes(s.n);
            return (
              <li key={s.n} className="flex min-h-[56px] items-center justify-between gap-2 px-3 py-1.5">
                <span className="flex min-w-0 items-center gap-2">
                  <span className="num grid h-7 w-7 shrink-0 place-items-center rounded-full bg-surface-2 text-[11px] text-muted">
                    {toArabicDigits(s.n)}
                  </span>
                  <span className="truncate text-[13.5px]">{s.name}</span>
                </span>
                {isDone ? (
                  <span className="flex shrink-0 items-center gap-1">
                    <span className="inline-flex items-center gap-1 rounded-full bg-accent-soft px-2 py-0.5 text-[11px] text-accent">
                      <Icon name="check" size={12} />
                      محمّلة
                    </span>
                    <button
                      type="button"
                      onClick={() => void remove(s.n)}
                      aria-label={`احذف تحميل سورة ${s.name}`}
                      className="grid h-11 w-11 place-items-center rounded-[var(--radius-sm)] text-muted active:bg-surface-2"
                    >
                      <Icon name="trash" size={16} />
                    </button>
                  </span>
                ) : isCurrent ? (
                  <span className="num text-[12px] text-muted">
                    {toArabicDigits(current!.done)}/{toArabicDigits(current!.total)}
                  </span>
                ) : isQueued ? (
                  <span className="text-[11.5px] text-muted">في الانتظار</span>
                ) : (
                  <button
                    type="button"
                    onClick={() => enqueue([s.n])}
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[var(--radius-sm)] border border-line px-2.5 text-[11.5px] text-accent active:bg-accent-soft"
                  >
                    <Icon name="download" size={14} />
                    حمّل
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
