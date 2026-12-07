import { Link } from 'react-router-dom';
import { ayahHref } from '../../lib/links';
import { Icon } from '../../components/ui/Icon';
import { toArabicDigits } from '../../lib/format';
import { useSettings } from '../../app/store';
import { useQuran } from './useQuran';

export function BookmarksPage() {
  const { data } = useQuran();
  const bookmarks = useSettings((s) => s.bookmarks);
  const toggleBookmark = useSettings((s) => s.toggleBookmark);

  return (
    <div className="fade-up space-y-3">
      <div className="flex items-center gap-2">
        <Link
          to="/quran"
          aria-label="رجوع"
          className="grid h-11 w-11 place-items-center rounded-[12px] border border-line bg-card"
        >
          <Icon name="back" size={18} />
        </Link>
        <div>
          <h1 className="text-[16.5px] font-bold">العلامات المرجعية</h1>
          <p className="text-[11px] text-muted">{toArabicDigits(bookmarks.length)} علامة</p>
        </div>
      </div>

      {bookmarks.length === 0 && (
        <p className="rounded-[16px] border border-line bg-card p-5 text-center text-[13px] text-muted">
          مفيش علامات لسه. دوس مطول على أي آية واختار «حط علامة».
        </p>
      )}

      <ul className="space-y-2">
        {bookmarks.map((bookmark) => {
          const surah = data?.surahs.find((s) => s.n === bookmark.surah);
          return (
            <li
              key={`${bookmark.surah}-${bookmark.ayah}`}
              className="rounded-[16px] border border-line bg-card p-3 shadow-[var(--shadow-card)]"
            >
              <div className="mb-1 flex items-center justify-between">
                <Link to={ayahHref(bookmark.surah, bookmark.ayah)} className="text-[11.5px] text-accent">
                  سورة {surah?.name ?? bookmark.surah} · آية {toArabicDigits(bookmark.ayah)}
                </Link>
                <button
                  type="button"
                  onClick={() => toggleBookmark({ surah: bookmark.surah, ayah: bookmark.ayah })}
                  aria-label="شيل العلامة"
                  className="text-muted"
                >
                  <Icon name="close" size={15} />
                </button>
              </div>
              <p className="line-clamp-3 text-[14px] leading-[1.95]">
                {surah?.ayahs[bookmark.ayah - 1] ?? ''}
              </p>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
