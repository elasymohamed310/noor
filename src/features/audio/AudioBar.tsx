import { createPortal } from 'react-dom';
import { Icon } from '../../components/ui/Icon';
import { toArabicDigits } from '../../lib/format';
import { reciterById } from '../../lib/reciters';
import { useSettings } from '../../app/store';

const REPEATS = [1, 2, 3, 5];
const REPEAT_LABELS: Record<number, string> = { 1: 'مرة', 2: 'مرتين', 3: '٣ مرات', 5: 'خمس مرات' };

interface Props {
  surahName: string;
  ayah: number | null;
  ayahCount: number;
  playing: boolean;
  loading: boolean;
  error: string;
  onToggle: () => void;
  onNext: () => void;
  onPrev: () => void;
  onStop: () => void;
}

/** شريط تشغيل صغير ثابت فوق التاب بار */
export function AudioBar({
  surahName,
  ayah,
  ayahCount,
  playing,
  loading,
  error,
  onToggle,
  onNext,
  onPrev,
  onStop,
}: Props) {
  const reciter = useSettings((s) => s.reciter);
  const repeat = useSettings((s) => s.repeat);
  const setRepeat = useSettings((s) => s.setRepeat);
  const name = reciterById(reciter).name;

  return createPortal(
    <div className="fixed inset-x-0 bottom-[64px] z-30 mx-auto w-full max-w-[560px] px-2 pb-1">
      <div className="rounded-[16px] border border-line bg-card/95 px-3 py-2 shadow-[0_-4px_18px_rgba(0,0,0,0.08)] backdrop-blur">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onToggle}
            aria-label={playing ? 'إيقاف مؤقت' : 'تشغيل'}
            className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-accent text-white"
          >
            <Icon name={playing ? 'pause' : 'play'} size={18} />
          </button>

          <div className="min-w-0 flex-1">
            <p className="truncate text-[12px] font-semibold">
              {loading ? 'بيحمّل…' : error || `${surahName} · آية ${toArabicDigits(ayah ?? 1)}`}
            </p>
            <p className="truncate text-[10.5px] text-muted">
              {name} · من {toArabicDigits(ayahCount)} آية
            </p>
          </div>

          <button type="button" onClick={onPrev} aria-label="الآية السابقة" className="p-1 text-muted">
            <Icon name="back" size={18} />
          </button>
          <button
            type="button"
            onClick={onNext}
            aria-label="الآية اللي بعدها"
            className="rotate-180 p-1 text-muted"
          >
            <Icon name="back" size={18} />
          </button>
          <button type="button" onClick={onStop} aria-label="إغلاق" className="p-1 text-muted">
            <Icon name="close" size={16} />
          </button>
        </div>

        <div className="mt-1.5 flex items-center gap-1.5">
          <span className="text-[10.5px] text-muted">تكرار الآية</span>
          {REPEATS.map((value) => (
            <button
              key={value}
              type="button"
              onClick={() => setRepeat(value)}
              className={
                'num rounded-full px-2 py-0.5 text-[10.5px] ' +
                (repeat === value
                  ? 'bg-accent-soft font-semibold text-accent'
                  : 'text-muted')
              }
            >
              {REPEAT_LABELS[value]}
            </button>
          ))}
        </div>
      </div>
    </div>,
    document.body,
  );
}
