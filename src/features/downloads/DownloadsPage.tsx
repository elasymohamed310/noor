import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Icon } from '../../components/ui/Icon';
import { Card, SectionTitle } from '../../components/ui/Card';
import { toArabicDigits } from '../../lib/format';
import { useSettings } from '../../app/store';
import { reciterById, RECITERS } from '../../lib/reciters';
import { useQuran } from '../quran/useQuran';
import { useDownloadQueue } from './queue';
import { TAFSIR_EDITIONS } from '../tafsir/useTafsir';
import { DATA_CACHE } from '../../lib/cacheNames';
import { isNative } from '../../lib/notifications';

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
      <div className="flex items-center gap-2">
        <Link
          to="/settings"
          aria-label="رجوع"
          className="grid h-11 w-11 place-items-center rounded-[12px] border border-line bg-card"
        >
          <Icon name="back" size={18} />
        </Link>
        <h1 className="text-[16.5px] font-bold">التحميل للاستماع أوفلاين</h1>
      </div>

      <Card className="space-y-2">
        <label className="block">
          <span className="mb-1 block text-[12.5px] text-muted">القارئ</span>
          <select
            value={reciter}
            onChange={(e) => setReciter(e.target.value)}
            className="w-full rounded-[12px] border border-line bg-bg px-3 py-2.5 text-[13.5px]"
          >
            {RECITERS.map((r) => (
              <option key={r.id} value={r.id}>
                {r.name}
              </option>
            ))}
          </select>
        </label>
        <p className="text-[12px] text-muted">
          محمّل {toArabicDigits(doneCount)} من ١١٤ سورة بصوت {reciterById(reciter).name}.
        </p>
        {usage && (
          <p className="num text-[11.5px] text-muted">
            المساحة المستخدمة: {mb(usage.used)} ميجا من {mb(usage.quota)} متاحة.
          </p>
        )}
        <p className="rounded-[10px] bg-gold/10 p-2 text-[11.5px] leading-relaxed text-muted">
          القرآن كله بصوت قارئ واحد ممكن يوصل لمئات الميجابايت. لو النت عندك محدود، حمّل على الواي فاي وابدأ بسور قليلة.
        </p>
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            disabled={running}
            onClick={() => enqueue(surahs.filter((s) => s.n >= 78).map((s) => s.n))}
            className="rounded-[12px] border border-accent px-3 py-2 text-[12.5px] text-accent disabled:opacity-50"
          >
            جزء عمّ (٧٨–١١٤)
          </button>
          <button
            type="button"
            disabled={running}
            onClick={() => enqueue(surahs.map((s) => s.n))}
            className="rounded-[12px] bg-accent px-3 py-2 text-[12.5px] text-white disabled:opacity-50"
          >
            حمّل المصحف كله
          </button>
        </div>
        {running && (
          <div className="space-y-1">
            <p className="text-[12px]">
              بيحمّل سورة {current ? surahs[current.surah - 1]?.name : ''}{' '}
              {current && (
                <span className="num text-muted">
                  ({toArabicDigits(current.done)}/{toArabicDigits(current.total)})
                </span>
              )}{' '}
              · باقي {toArabicDigits(queued.length)} سورة
            </p>
            <button type="button" onClick={cancel} className="text-[12px] text-danger">
              وقّف التحميل
            </button>
          </div>
        )}
        {error && <p className="text-[12px] text-danger">{error}</p>}
      </Card>

      <div>
        <SectionTitle>التفسير</SectionTitle>
        <Card className="space-y-2">
          {isNative() ? (
            <p className="text-[12.5px] text-muted">
              التفاسير الثلاثة (المنتخب والميسر والوسيط) متضمّنة جوه التطبيق وبتشتغل أوفلاين من غير تحميل.
            </p>
          ) : (
            <>
              <p className="text-[12.5px] text-muted">
                حمّل التفاسير الثلاثة (حوالي ٢٢ ميجا) عشان تشتغل أوفلاين في المتصفح.
              </p>
              <button
                type="button"
                onClick={() => void prefetchTafsir()}
                className="rounded-[12px] border border-accent px-3 py-2 text-[12.5px] text-accent"
              >
                حمّل كل التفاسير
              </button>
              {tafsirState && <p className="text-[12px] text-muted">{tafsirState}</p>}
            </>
          )}
        </Card>
      </div>

      <div>
        <SectionTitle>السور</SectionTitle>
        <ul className="divide-y divide-line rounded-[16px] border border-line bg-card">
          {surahs.map((s) => {
            const isDone = Boolean(downloaded[`${reciter}:${s.n}`]);
            const isCurrent = current?.surah === s.n;
            const isQueued = queued.includes(s.n);
            return (
              <li key={s.n} className="flex items-center justify-between px-3 py-2">
                <span className="text-[13px]">
                  {toArabicDigits(s.n)}. {s.name}
                </span>
                {isDone ? (
                  <button type="button" onClick={() => void remove(s.n)} className="text-[12px] text-accent">
                    محمّلة ✓ (احذف)
                  </button>
                ) : isCurrent ? (
                  <span className="num text-[12px] text-muted">
                    {toArabicDigits(current!.done)}/{toArabicDigits(current!.total)}
                  </span>
                ) : isQueued ? (
                  <span className="text-[12px] text-muted">في الانتظار</span>
                ) : (
                  <button type="button" onClick={() => enqueue([s.n])} className="text-[12px] text-muted">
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
