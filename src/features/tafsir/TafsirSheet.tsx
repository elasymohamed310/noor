import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Icon } from '../../components/ui/Icon';
import { toArabicDigits } from '../../lib/format';
import { TAFSIR_EDITIONS, entryFor, isKnownMissing, useTafsir, type TafsirEdition } from './useTafsir';

interface Props {
  surah: number;
  surahName: string;
  ayah: number;
  ayahText: string;
  onClose: () => void;
}

export function TafsirSheet({ surah, surahName, ayah, ayahText, onClose }: Props) {
  const [edition, setEdition] = useState<TafsirEdition>('muntakhab');
  const { data, loading, error } = useTafsir(edition, surah);
  const entry = entryFor(data, ayah, { missing: isKnownMissing(edition, surah, ayah) });

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return createPortal(
    <div className="fixed inset-0 z-40 flex items-end justify-center bg-black/40" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`تفسير ${surahName} آية ${ayah}`}
        className="flex max-h-[88vh] w-full max-w-[560px] flex-col rounded-t-[var(--radius-xl)] bg-card"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-line px-4 py-3">
          <div>
            <h2 className="text-[14.5px] font-bold">
              تفسير {surahName} · آية {toArabicDigits(ayah)}
            </h2>
            <p className="text-[11px] text-muted">
              الطبعة: {TAFSIR_EDITIONS.find((e) => e.id === edition)?.label} · اضغط على تبويب تاني لو التفسير مش موجود
            </p>
          </div>
          <button type="button" onClick={onClose} aria-label="إغلاق" className="grid h-11 w-11 place-items-center text-muted">
            <Icon name="close" size={18} />
          </button>
        </div>

        <div className="flex gap-1.5 px-4 pt-3">
          {TAFSIR_EDITIONS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setEdition(item.id)}
              className={
                'min-h-[48px] flex-1 rounded-[var(--radius-md)] border px-2 py-2 text-center text-[12px] ' +
                (edition === item.id
                  ? 'border-accent bg-accent-soft font-semibold text-accent'
                  : 'border-line text-muted')
              }
            >
              <span className="block">{item.label}</span>
              <span className="block text-[9.5px] font-normal opacity-80">{item.short}</span>
            </button>
          ))}
        </div>

        <div className="overflow-y-auto px-4 pb-6 pt-3">
          <p className="mb-3 rounded-[var(--radius-md)] border-s-2 border-accent/30 bg-bg p-3.5 text-[15px] leading-[2] text-ink/90">{ayahText}</p>

          {loading && <p className="py-6 text-center text-[13px] text-muted">بنجيب التفسير…</p>}
          {error && (
            <p className="py-6 text-center text-[13px] text-danger">
              مش قادر أحمّل التفسير. اتأكد من الاتصال وجرب تاني.
            </p>
          )}

          {!loading && !error && entry && (
            <>
              {!entry.exact && (
                <p className="mb-2 rounded-[10px] border border-gold/40 bg-gold/10 p-2 text-[11.5px] leading-relaxed text-ink">
                  {entry.throughAyah && entry.throughAyah > entry.sourceAyah
                    ? `المصدر فسّر الآيات من ${toArabicDigits(entry.sourceAyah)} إلى ${toArabicDigits(entry.throughAyah)} في مدخل واحد، وده نصه:`
                    : `المصدر فسّر الآية دي مع اللي قبلها (آية ${toArabicDigits(entry.sourceAyah)})، وده نصه:`}
                </p>
              )}
              <p className="whitespace-pre-line text-[14.5px] leading-[2.05]">{entry.text}</p>
            </>
          )}

          {!loading && !error && !entry && (
            <div className="py-6 text-center">
              <p className="text-[13px] text-muted">
                المصدر مفيهوش تفسير لهذه الآية في {TAFSIR_EDITIONS.find((e) => e.id === edition)?.label}.
              </p>
              <p className="mt-1 text-[12px] text-accent">جرّب تبويب الوسيط أو الميسر.</p>
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body,
  );
}
