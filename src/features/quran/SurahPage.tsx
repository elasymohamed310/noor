import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { Icon } from '../../components/ui/Icon';
import { toArabicDigits } from '../../lib/format';
import { useSettings } from '../../app/store';
import { ayahFromHash } from '../../lib/links';
import { useQuran } from './useQuran';
import { TafsirSheet } from '../tafsir/TafsirSheet';
import { AyahMenu } from './AyahMenu';
import { useShareImage } from '../share/ShareImage';
import { useSurahAudio } from '../audio/useSurahAudio';
import { useSurahDownload } from '../audio/useSurahDownload';
import { AudioBar } from '../audio/AudioBar';

const LONG_PRESS_MS = 450;

export function SurahPage() {
  const { surah } = useParams();
  const { hash } = useLocation();
  const { data, loading, error } = useQuran();
  const fontPx = useSettings((s) => s.fontPx);
  const setFontPx = useSettings((s) => s.setFontPx);
  const setLastRead = useSettings((s) => s.setLastRead);
  const lastRead = useSettings((s) => s.lastRead);
  const bookmarks = useSettings((s) => s.bookmarks);
  const toggleBookmark = useSettings((s) => s.toggleBookmark);
  const [menuAyah, setMenuAyah] = useState<number | null>(null);
  const [tafsirAyah, setTafsirAyah] = useState<number | null>(null);
  const [toast, setToast] = useState('');
  const { share: shareImage, overlay: shareOverlay } = useShareImage();
  const timer = useRef<number | null>(null);
  const toastTimer = useRef<number | null>(null);

  const n = Number(surah);
  const current = data?.surahs.find((s) => s.n === n);

  const ayahCount = current?.ayahs.length ?? 0;
  const audio = useSurahAudio(n, ayahCount);
  const download = useSurahDownload(n, ayahCount);
  const ayahRefs = useRef<(HTMLSpanElement | null)[]>([]);

  useEffect(() => {
    if (audio.ayah === null) return;
    const node = ayahRefs.current[audio.ayah - 1];
    if (node && typeof node.scrollIntoView === 'function') {
      node.scrollIntoView({ block: 'center', behavior: 'smooth' });
    }
  }, [audio.ayah]);

  useEffect(() => {
    const ayah = ayahFromHash(hash);
    if (ayah === null || !data) return;
    const node = ayahRefs.current[ayah - 1];
    if (node && typeof node.scrollIntoView === 'function') node.scrollIntoView({ block: 'center' });
  }, [hash, data]);

  const notify = (message: string) => {
    setToast(message);
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(''), 1800);
  };

  const startPress = (ayahNo: number) => {
    if (timer.current) window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      setMenuAyah(ayahNo);
      timer.current = null;
      if (navigator.vibrate) navigator.vibrate(12);
    }, LONG_PRESS_MS);
  };

  const cancelPress = () => {
    if (timer.current) {
      window.clearTimeout(timer.current);
      timer.current = null;
    }
  };

  if (loading) return <p className="p-4 text-center text-muted">بتحمّل…</p>;
  if (error) return <p className="p-4 text-center text-danger">{error}</p>;
  if (!current) return <p className="p-4 text-center text-muted">السورة مش موجودة</p>;

  const ayahText = (ayah: number) => current.ayahs[ayah - 1];
  const reference = (ayah: number) => `سورة ${current.name} · آية ${toArabicDigits(ayah)}`;

  const copyAyah = async (ayah: number) => {
    const text = `${ayahText(ayah)} ﴿${reference(ayah)}﴾`;
    try {
      await navigator.clipboard.writeText(text);
      notify('اتنسخت الآية');
    } catch {
      notify('المتصفح مش سامح بالنسخ');
    }
  };

  const shareAyah = (ayah: number) => {
    shareImage({ text: ayahText(ayah), reference: reference(ayah), kind: 'ayah' });
  };

  return (
    <div className="fade-up space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Link
            to="/quran"
            aria-label="رجوع"
            className="grid h-11 w-11 place-items-center rounded-[12px] border border-line bg-card"
          >
            <Icon name="back" size={18} />
          </Link>
          <div>
            <h1 className="text-[16.5px] font-bold">سورة {current.name}</h1>
            <p className="text-[11px] text-muted">
              {current.type} · {toArabicDigits(current.ayahs.length)} آية
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setFontPx(Math.max(20, fontPx - 2))}
            aria-label="تصغير الخط"
            className="grid h-11 w-11 place-items-center rounded-[10px] border border-line bg-card text-[13px]"
          >
            أ−
          </button>
          <button
            type="button"
            onClick={() => setFontPx(Math.min(44, fontPx + 2))}
            aria-label="تكبير الخط"
            className="grid h-11 w-11 place-items-center rounded-[10px] border border-line bg-card text-[13px]"
          >
            أ+
          </button>
        </div>
      </div>

      {current.n !== 1 && current.n !== 9 && (
        <p className="py-1 text-center text-[17px] text-muted">بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ</p>
      )}

      <div className="rounded-[18px] border border-line bg-card p-4 shadow-[var(--shadow-card)]">
        {Array.from({ length: Math.ceil(current.ayahs.length / 25) }, (_, c) => c).map((chunk) => (
        <p
          key={chunk}
          className="select-none text-right leading-[2.1]"
          style={{
            fontSize: fontPx,
            contentVisibility: 'auto',
            containIntrinsicSize: `auto ${Math.round(fontPx * 2.1 * 14)}px`,
          }}
        >
          {current.ayahs.slice(chunk * 25, chunk * 25 + 25).map((text, j) => {
            const i = chunk * 25 + j;
            const ayahNo = i + 1;
            const isMarked = lastRead?.surah === current.n && lastRead?.ayah === ayahNo;
            const isBookmarked = bookmarks.some((b) => b.surah === current.n && b.ayah === ayahNo);
            const isPlaying = audio.ayah === ayahNo;
            return (
              <span key={ayahNo} className="inline">
                <span
                  ref={(node) => {
                    ayahRefs.current[ayahNo - 1] = node;
                  }}
                  className={
                    'cursor-pointer rounded-[6px] transition-colors ' +
                    (isPlaying ? 'bg-accent-soft ' : '') +
                    (isMarked ? 'bg-gold/15 ' : '') +
                    (isBookmarked ? 'underline decoration-accent/40 decoration-dotted underline-offset-4' : '')
                  }
                  onPointerDown={() => startPress(ayahNo)}
                  onPointerUp={cancelPress}
                  onPointerLeave={cancelPress}
                  onPointerCancel={cancelPress}
                  onContextMenu={(e) => e.preventDefault()}
                >
                  {text}
                </span>
                <span className="mx-1.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-gold/50 align-middle text-[11px] leading-none text-gold">
                  {toArabicDigits(ayahNo)}
                </span>{' '}
              </span>
            );
          })}
        </p>
        ))}
      </div>

      <div className="flex items-center justify-between gap-2 rounded-[14px] border border-line bg-card px-3 py-2">
        <span className="text-[11px] text-muted">
          دوس مطول على أي آية للخيارات
        </span>
        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={() => audio.playFrom(audio.ayah ?? 1)}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[var(--radius-md)] border border-line px-2.5 text-[12px] text-accent"
          >
            <Icon name="play" size={14} />
            اسمع
          </button>
          {download.progress ? (
            <button
              type="button"
              onClick={download.cancel}
              className="num inline-flex min-h-[44px] items-center px-1.5 text-[11.5px] text-muted"
            >
              {toArabicDigits(download.progress.done)}/{toArabicDigits(download.progress.total)} · وقّف
            </button>
          ) : download.isDownloaded ? (
            <button
              type="button"
              onClick={download.remove}
              className="inline-flex min-h-[44px] items-center px-1.5 text-[11.5px] text-accent"
            >
              محمّلة ✓
            </button>
          ) : (
            <button
              type="button"
              onClick={download.download}
              className="inline-flex min-h-[44px] items-center px-1.5 text-[11.5px] text-muted"
            >
              حمّل السورة
            </button>
          )}
          <button
            type="button"
            onClick={() =>
              setLastRead({
                surah: current.n,
                ayah: lastRead?.surah === current.n ? lastRead.ayah : 1,
                name: current.name,
              })
            }
            aria-label="علّم موضعي"
            className="grid h-11 w-11 place-items-center rounded-[var(--radius-md)] border border-line text-accent"
          >
            <Icon name="bookmark" size={14} />
          </button>
        </div>
      </div>

      {download.error && <p className="px-1 text-[11px] text-danger">{download.error}</p>}

      {menuAyah !== null && (
        <AyahMenu
          surah={current.n}
          surahName={current.name}
          ayah={menuAyah}
          ayahText={ayahText(menuAyah)}
          bookmarked={bookmarks.some((b) => b.surah === current.n && b.ayah === menuAyah)}
          onClose={() => setMenuAyah(null)}
          onTafsir={() => setTafsirAyah(menuAyah)}
          onCopy={() => copyAyah(menuAyah)}
          onBookmark={() => {
            toggleBookmark({ surah: current.n, ayah: menuAyah });
            notify(bookmarks.some((b) => b.surah === current.n && b.ayah === menuAyah) ? 'اتشالت العلامة' : 'اتحطت علامة');
          }}
          onShare={() => shareAyah(menuAyah)}
          onListen={() => audio.playFrom(menuAyah)}
        />
      )}

      {tafsirAyah !== null && (
        <TafsirSheet
          surah={current.n}
          surahName={current.name}
          ayah={tafsirAyah}
          ayahText={ayahText(tafsirAyah)}
          onClose={() => setTafsirAyah(null)}
        />
      )}

      {audio.ayah !== null && (
        <AudioBar
          surahName={current.name}
          ayah={audio.ayah}
          ayahCount={ayahCount}
          playing={audio.playing}
          loading={audio.loading}
          error={audio.error}
          onToggle={audio.toggle}
          onNext={audio.next}
          onPrev={audio.prev}
          onStop={audio.stop}
        />
      )}

      {shareOverlay}

      {toast && (
        <div className="fixed inset-x-0 bottom-24 z-50 flex justify-center">
          <span className="rounded-full bg-ink/90 px-4 py-2 text-[12px] text-bg">{toast}</span>
        </div>
      )}
    </div>
  );
}
