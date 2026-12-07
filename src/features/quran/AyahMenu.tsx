import { createPortal } from 'react-dom';
import { Icon, type IconName } from '../../components/ui/Icon';
import { toArabicDigits } from '../../lib/format';

interface Props {
  surah: number;
  surahName: string;
  ayah: number;
  ayahText: string;
  bookmarked: boolean;
  onClose: () => void;
  onTafsir: () => void;
  onCopy: () => void;
  onBookmark: () => void;
  onShare: () => void;
  onListen?: () => void;
  /** opens the same ayah in the reading screen */
  onGoToAyah?: () => void;
}

export function AyahMenu({
  surahName,
  ayah,
  ayahText,
  bookmarked,
  onClose,
  onTafsir,
  onCopy,
  onBookmark,
  onShare,
  onListen,
  onGoToAyah,
}: Props) {
  const actions: { key: string; label: string; icon: IconName; onClick: () => void; disabled?: boolean; hint?: string }[] = [
    ...(onListen ? [{ key: 'listen', label: 'اسمع الآية', icon: 'play' as IconName, onClick: onListen }] : []),
    { key: 'tafsir', label: 'التفسير', icon: 'book', onClick: onTafsir },
    { key: 'copy', label: 'انسخ الآية', icon: 'copy', onClick: onCopy },
    {
      key: 'bookmark',
      label: bookmarked ? 'شيل العلامة' : 'حط علامة',
      icon: 'bookmark',
      onClick: onBookmark,
    },
    { key: 'share', label: 'شارك', icon: 'share', onClick: onShare },
    ...(onGoToAyah
      ? [{ key: 'goto', label: 'روح للآية في السورة', icon: 'back' as IconName, onClick: onGoToAyah }]
      : []),
  ];

  return createPortal(
    <div className="fixed inset-0 z-40 flex items-end justify-center bg-black/40" onClick={onClose}>
      <div
        className="w-full max-w-[560px] rounded-t-[22px] bg-card p-4 pb-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-3 flex items-center justify-between">
          <p className="text-[13px] font-semibold">
            {surahName} · آية {toArabicDigits(ayah)}
          </p>
          <button type="button" onClick={onClose} aria-label="إغلاق" className="text-muted">
            <Icon name="close" size={18} />
          </button>
        </div>

        <p className="mb-3 line-clamp-3 rounded-[12px] bg-bg p-3 text-[13.5px] leading-[1.9] text-ink/85">
          {ayahText}
        </p>

        <ul className="divide-y divide-line overflow-hidden rounded-[14px] border border-line">
          {actions.map((action) => (
            <li key={action.key}>
              <button
                type="button"
                disabled={action.disabled}
                onClick={() => {
                  action.onClick();
                  if (!action.disabled) onClose();
                }}
                className={
                  'flex w-full items-center gap-3 px-4 py-3 text-start text-[13.5px] ' +
                  (action.disabled ? 'text-muted/60' : 'active:bg-accent-soft/40')
                }
              >
                <Icon name={action.icon} size={18} className={action.disabled ? '' : 'text-accent'} />
                <span className="flex-1">{action.label}</span>
                {action.hint && (
                  <span className="rounded-full bg-line px-2 py-0.5 text-[10px] text-muted">{action.hint}</span>
                )}
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>,
    document.body,
  );
}
