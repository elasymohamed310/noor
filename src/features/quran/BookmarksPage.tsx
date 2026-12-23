import { Link } from 'react-router-dom';
import { ayahHref } from '../../lib/links';
import { Icon } from '../../components/ui/Icon';
import { Card } from '../../components/ui/Card';
import { PageHeader } from '../../components/ui/PageHeader';
import { toArabicDigits } from '../../lib/format';
import { useSettings } from '../../app/store';
import { useQuran } from './useQuran';

export function BookmarksPage() {
  const { data } = useQuran();
  const bookmarks = useSettings((s) => s.bookmarks);
  const toggleBookmark = useSettings((s) => s.toggleBookmark);

  return (
    <div className="fade-up space-y-3">
      <PageHeader
        to="/quran"
        title="العلامات المرجعية"
        subtitle={bookmarks.length === 0 ? 'مفيش علامات محفوظة' : `${toArabicDigits(bookmarks.length)} علامة محفوظة`}
      />

      {bookmarks.length === 0 && (
        <Card className="space-y-3 py-8 text-center">
          <span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-accent-soft text-accent">
            <Icon name="bookmark" size={22} />
          </span>
          <p className="text-[13px] leading-relaxed text-muted">
            مفيش علامات لسه. دوس مطول على أي آية واختار «حط علامة».
          </p>
          <Link
            to="/quran"
            className="inline-flex min-h-[44px] items-center rounded-[var(--radius-md)] border border-accent px-4 text-[12.5px] font-semibold text-accent"
          >
            افتح قائمة السور
          </Link>
        </Card>
      )}

      <ul className="space-y-2.5">
        {bookmarks.map((bookmark) => {
          const surah = data?.surahs.find((s) => s.n === bookmark.surah);
          return (
            <li
              key={`${bookmark.surah}-${bookmark.ayah}`}
              className="rounded-[var(--radius-lg)] border border-line bg-card p-3.5 shadow-[var(--shadow-1)]"
            >
              <p className="line-clamp-3 text-[15px] leading-[2.05]">
                {surah?.ayahs[bookmark.ayah - 1] ?? ''}
              </p>
              <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-line pt-2">
                <Link
                  to={ayahHref(bookmark.surah, bookmark.ayah)}
                  className="inline-flex min-h-[44px] items-center gap-1.5 text-[12px] font-medium text-accent"
                >
                  <Icon name="book" size={14} />
                  سورة {surah?.name ?? bookmark.surah} · آية {toArabicDigits(bookmark.ayah)}
                </Link>
                <button
                  type="button"
                  onClick={() => toggleBookmark({ surah: bookmark.surah, ayah: bookmark.ayah })}
                  aria-label={`شيل علامة سورة ${surah?.name ?? bookmark.surah} آية ${toArabicDigits(bookmark.ayah)}`}
                  className="grid h-11 w-11 place-items-center rounded-[var(--radius-sm)] text-muted active:bg-surface-2"
                >
                  <Icon name="trash" size={16} />
                </button>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
