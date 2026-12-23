import { useCallback, useEffect, useMemo, useState } from 'react';
import { Icon } from '../../components/ui/Icon';
import { Card, SectionTitle } from '../../components/ui/Card';
import { PageHeader } from '../../components/ui/PageHeader';
import { toArabicDigits } from '../../lib/format';
import { useSettings } from '../../app/store';
import { reciterById, RECITERS } from '../../lib/reciters';
import { useQuran } from '../quran/useQuran';
import { useDownloadQueue } from './queue';
import { TAFSIR_EDITIONS } from '../tafsir/useTafsir';
import { isNative } from '../../lib/notifications';
import {
  cacheFiles,
  clearFiles,
  countCached,
  mushafUrls,
  offlineLabel,
  tafsirUrls,
} from '../../lib/offlineData';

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
  const [offline, setOffline] = useState<{ mushaf: number; tafsir: number } | null>(null);
  const [offlineBusy, setOfflineBusy] = useState<'' | 'mushaf' | 'tafsir'>('');
  const [offlineMsg, setOfflineMsg] = useState('');

  const tafsirFiles = useMemo(() => tafsirUrls(TAFSIR_EDITIONS.map((e) => e.id)), []);
  const mushafFiles = useMemo(() => mushafUrls(), []);

  const refreshOffline = useCallback(async () => {
    const [mushaf, tafsir] = await Promise.all([countCached(mushafFiles), countCached(tafsirFiles)]);
    setOffline({ mushaf, tafsir });
  }, [mushafFiles, tafsirFiles]);

  useEffect(() => {
    void refreshOffline();
  }, [refreshOffline]);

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

  const downloadOffline = async (id: 'mushaf' | 'tafsir', files: string[]) => {
    setOfflineBusy(id);
    setOfflineMsg('');
    const run = await cacheFiles(files, (saved, total) => {
      setOfflineMsg(`بيحمّل… ${toArabicDigits(saved)} من ${toArabicDigits(total)}`);
    });
    setOfflineBusy('');
    await refreshOffline();
    // the mushaf layout is one file: counting it as "1 ملف" reads like a page, so say it plainly
    const single = run.total === 1;
    setOfflineMsg(
      run.ok
        ? single
          ? 'تمام، اتحفظ أوفلاين'
          : `تمام، ${toArabicDigits(run.saved)} ملف محفوظ فعليًا أوفلاين`
        : single
          ? 'مش قادر أحفظه — اتأكد من النت وجرّب تاني'
          : `وقف عند ${toArabicDigits(run.saved)} من ${toArabicDigits(run.total)} — اتأكد من النت وجرّب تاني`,
    );
  };

  const removeOffline = async (id: 'mushaf' | 'tafsir', files: string[]) => {
    setOfflineBusy(id);
    await clearFiles(files);
    setOfflineBusy('');
    setOfflineMsg('');
    await refreshOffline();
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
        <SectionTitle>بيانات أوفلاين</SectionTitle>
        <Card className="space-y-2.5">
          {(
            [
              {
                id: 'mushaf' as const,
                title: 'صفحات المصحف (٦٠٤ صفحة)',
                note: '١٫٦ ميجا · شكل الصفحة المطبوعة',
                saved: offline?.mushaf ?? 0,
                files: mushafFiles,
              },
              {
                id: 'tafsir' as const,
                title: 'التفاسير الثلاثة',
                note: '٢٢ ميجا · المنتخب والميسر والوسيط',
                saved: offline?.tafsir ?? 0,
                files: tafsirFiles,
              },
            ] as const
          ).map((row) => {
            const full = row.files.length > 0 && row.saved >= row.files.length;
            const busy = offlineBusy === row.id;
            return (
              <div
                key={row.id}
                className="flex items-start justify-between gap-2 rounded-[var(--radius-md)] border border-line bg-surface-2 p-3"
              >
                <div className="min-w-0">
                  <p className="text-[13px] font-semibold">{row.title}</p>
                  <p className="mt-0.5 text-[11px] text-muted">{row.note}</p>
                  <p className={'mt-1 text-[11.5px] ' + (full ? 'text-accent' : 'text-muted')}>
                    {busy ? 'بيتحمّل…' : offlineLabel(row.saved, row.files.length)}
                  </p>
                </div>
                {full ? (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void removeOffline(row.id, [...row.files])}
                    aria-label={`امسح ${row.title} من أوفلاين`}
                    className="grid h-11 w-11 shrink-0 place-items-center rounded-[var(--radius-sm)] text-muted active:bg-bg disabled:opacity-40"
                  >
                    <Icon name="trash" size={16} />
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={busy || offlineBusy !== ''}
                    onClick={() => void downloadOffline(row.id, [...row.files])}
                    className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-[var(--radius-md)] border border-accent px-3 text-[12.5px] font-semibold text-accent active:bg-accent-soft disabled:opacity-40"
                  >
                    <Icon name="download" size={15} />
                    حمّل
                  </button>
                )}
              </div>
            );
          })}
          {offlineMsg && <p className="text-[12px] text-muted">{offlineMsg}</p>}
          {isNative() && (
            <p className="text-[11.5px] leading-relaxed text-muted">
              جوه التطبيق الملفات دي متضمّنة أصلًا، فالتحميل هنا للمتصفح بس.
            </p>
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
