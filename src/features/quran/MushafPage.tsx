import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import type { CSSProperties } from 'react';
import { Icon } from '../../components/ui/Icon';
import { parseArabicNumber, toArabicDigits, toLatinDigits } from '../../lib/format';
import { useSettings } from '../../app/store';
import { TOTAL_PAGES } from '../../lib/pages';
import {
  ayahsOnPage,
  pageData,
  pageOfAyah,
  surahsOnPage,
  surahsWithTextOnPage,
  useMushaf,
  type MushafLine,
  type MushafPart,
} from '../../lib/mushaf';
import { useQuran } from './useQuran';
import { ayahHref } from '../../lib/links';
import { AyahMenu } from './AyahMenu';
import { TafsirSheet } from '../tafsir/TafsirSheet';
import { useShareImage } from '../share/ShareImage';
import { useSurahAudio } from '../audio/useSurahAudio';
import { AudioBar } from '../audio/AudioBar';

const LONG_PRESS_MS = 450;
const BASMALA = 'بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ';

export function MushafPage() {
  const params = useParams();
  const navigate = useNavigate();
  const page = Math.min(TOTAL_PAGES, Math.max(1, Number(params.page) || 1));
  const { data: quran } = useQuran();
  const { data, error } = useMushaf();
  const [jump, setJump] = useState('');
  const fontPx = useSettings((s) => s.mushafFontPx);
  const setFontPx = useSettings((s) => s.setMushafFontPx);
  const setLastRead = useSettings((s) => s.setLastRead);
  const lastPage = useSettings((s) => s.mushafPage);
  const setMushafPage = useSettings((s) => s.setMushafPage);
  const khatma = useSettings((s) => s.khatma);
  const bookmarks = useSettings((s) => s.bookmarks);
  const toggleBookmark = useSettings((s) => s.toggleBookmark);
  const markPageRead = useSettings((s) => s.markPageRead);
  const hifz = useSettings((s) => s.hifz);
  const setHifzHideMode = useSettings((s) => s.setHifzHideMode);
  const toggleHifzWord = useSettings((s) => s.toggleHifzWord);
  const toggleHifzAyah = useSettings((s) => s.toggleHifzAyah);
  const unmarkPageRead = useSettings((s) => s.unmarkPageRead);

  const [menu, setMenu] = useState<{ surah: number; ayah: number } | null>(null);
  const [tafsir, setTafsir] = useState<{ surah: number; ayah: number } | null>(null);
  // recitation from inside the page: the surah is whatever ayah the user asked for
  const [audioSurah, setAudioSurah] = useState<number | null>(null);
  const [pendingAyah, setPendingAyah] = useState<number | null>(null);
  const [toast, setToast] = useState('');
  const pressTimer = useRef<number | null>(null);
  const toastTimer = useRef<number | null>(null);
  const touchX = useRef<number | null>(null);
  const { share: shareImage, overlay: shareOverlay } = useShareImage();

  const audioAyahCount = audioSurah ? quran?.surahs[audioSurah - 1]?.ayahs.length ?? 0 : 0;
  const audio = useSurahAudio(audioSurah ?? 1, audioAyahCount || 1);

  useEffect(() => {
    if (pendingAyah === null || audioSurah === null) return;
    audio.playFrom(pendingAyah);
    setPendingAyah(null);
  }, [pendingAyah, audioSurah]);

  const current = data ? pageData(data, page) : undefined;
  const pageSurahs = useMemo(() => (data ? surahsOnPage(data, page) : []), [data, page]);
  const textSurahs = useMemo(() => (data ? surahsWithTextOnPage(data, page) : []), [data, page]);
  const pageAyahs = useMemo(() => (data ? ayahsOnPage(data, page) : []), [data, page]);

  useEffect(() => {
    setMushafPage(page);
    window.scrollTo({ top: 0 });
    const first = data ? ayahsOnPage(data, page)[0] : null;
    if (first) setLastRead({ ...first, name: quran?.surahs[first.surah - 1]?.name });
  }, [page, data, quran, setMushafPage, setLastRead]);

  const go = useCallback(
    (p: number) => navigate(`/mushaf/${Math.min(TOTAL_PAGES, Math.max(1, p))}`),
    [navigate],
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') go(page + 1);
      if (e.key === 'ArrowRight') go(page - 1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [go, page]);

  const notify = (message: string) => {
    setToast(message);
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(''), 1800);
  };

  const startPress = (surah: number, ayah: number) => {
    if (pressTimer.current) window.clearTimeout(pressTimer.current);
    pressTimer.current = window.setTimeout(() => {
      setMenu({ surah, ayah });
      pressTimer.current = null;
      if (navigator.vibrate) navigator.vibrate(12);
    }, LONG_PRESS_MS);
  };

  const cancelPress = () => {
    if (pressTimer.current) {
      window.clearTimeout(pressTimer.current);
      pressTimer.current = null;
    }
  };

  const ayahText = (surah: number, ayah: number) => quran?.surahs[surah - 1]?.ayahs[ayah - 1] ?? '';
  const surahName = (surah: number) => quran?.surahs[surah - 1]?.name ?? '';

  if (error) return <p className="p-4 text-center text-danger">{error}</p>;
  if (!data || !quran || !current) return <p className="p-4 text-center text-muted">بتحمّل…</p>;

  const isRead = !!khatma && khatma.read.includes(page);
  const lastAyahOfSurah = (surah: number) => quran.surahs[surah - 1]?.ayahs.length ?? 0;
  const centered = (line: MushafLine) => {
    if (!line.length || line[0] !== 't') return false;
    if (pageSurahs.includes(1)) return true; // the Fatiha page is set line by line
    const parts = line.slice(1) as MushafPart[];
    const last = parts[parts.length - 1];
    return last[3] === 1 && last[1] === lastAyahOfSurah(last[0]);
  };

  const renderLine = (line: MushafLine, index: number) => {
    if (!line.length) return <div key={index} className="mline mline--empty" aria-hidden="true" />;
    if (line[0] === 'h') {
      return (
        <div key={index} className="mushaf-band">
          <span>سورة {surahName(line[1] as number)}</span>
        </div>
      );
    }
    if (line[0] === 'b') {
      return (
        <div key={index} className="mline mline--center mushaf-basmala">
          <span className="mword">{BASMALA}</span>
        </div>
      );
    }
    const parts = line.slice(1) as MushafPart[];
    return (
      <div key={index} className={'mline' + (centered(line) ? ' mline--center' : '')}>
        {parts.flatMap((part) => {
          const [surah, ayah, text, ends] = part;
          // keep standalone marks (waqf signs, sajdah marks) attached to their word,
          // otherwise each mark becomes its own flex item and the line's gaps go uneven
          const tokens = text.split(' ').filter(Boolean);
          const words: string[] = [];
          for (const token of tokens) {
            const hasLetter = /[\u0621-\u064A\u0671\u0670]/.test(token);
            if (!hasLetter && words.length) words[words.length - 1] += ' ' + token;
            else words.push(token);
          }
          const isPlaying = audioSurah === surah && audio.ayah === ayah;
          const hiddenValue = hifz.hidden[`${surah}:${ayah}`];
          const wholeHidden = hiddenValue === true;
          return words.map((word, i) => {
            const hidden = wholeHidden || (Array.isArray(hiddenValue) && hiddenValue.includes(i));
            return (
              <span
                key={`${surah}-${ayah}-${i}`}
                className={
                  'mword' +
                  (isPlaying ? ' rounded-[6px] bg-accent-soft' : '') +
                  (hidden ? ' mword--hidden' : '')
                }
                onPointerDown={() => startPress(surah, ayah)}
                onPointerUp={cancelPress}
                onPointerLeave={cancelPress}
                onPointerCancel={cancelPress}
                onContextMenu={(e) => e.preventDefault()}
                onClick={() => {
                  // in وضع الحفظ a tap hides or reveals the word; the long-press menu still works
                  if (hifz.hideMode) toggleHifzWord(surah, ayah, i);
                }}
              >
                {word}
                {i === words.length - 1 && ends === 1 && (
                  <span
                    className="ayah-badge"
                    onClick={(e) => {
                      if (!hifz.hideMode) return;
                      e.stopPropagation();
                      toggleHifzAyah(surah, ayah);
                    }}
                  >
                    {toArabicDigits(ayah)}
                  </span>
                )}
              </span>
            );
          });
        })}
      </div>
    );
  };

  return (
    <div className="fade-up space-y-3">
            <div className="space-y-2 rounded-[18px] border border-line bg-card p-2.5 shadow-[var(--shadow-1)]">
<div className="flex items-center justify-between gap-2">
        <Link
          to="/quran"
          aria-label="رجوع"
          className="grid h-11 w-11 place-items-center rounded-[12px] border border-line bg-bg"
        >
          <Icon name="back" size={18} />
        </Link>
        <div className="min-w-0 text-center">
          <h1 className="text-[15px] font-bold">
            صفحة {toArabicDigits(page)}
            <span className="text-[11px] font-normal text-muted"> · الجزء {toArabicDigits(current.juz)}</span>
          </h1>
          <p className="truncate text-[11px] text-muted">
            {textSurahs.length ? textSurahs.map((s) => `سورة ${surahName(s)}`).join(' · ') : 'المصحف الشريف'}
            {current.sajdah ? ' · بها سجدة' : ''}
          </p>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setFontPx(Math.max(16, fontPx - 1))}
            aria-label="تصغير الخط"
            className="grid h-11 w-11 place-items-center rounded-[10px] border border-line bg-bg text-[13px]"
          >
            أ−
          </button>
          <button
            type="button"
            onClick={() => setFontPx(Math.min(30, fontPx + 1))}
            aria-label="تكبير الخط"
            className="grid h-11 w-11 place-items-center rounded-[10px] border border-line bg-bg text-[13px]"
          >
            أ+
          </button>
        </div>
      </div>

      <div className="flex items-center justify-between gap-2 rounded-[14px] border border-line bg-card px-3 py-2">
        <p className="text-[11px] leading-relaxed text-muted">
          {hifz.hideMode
            ? 'دوس على أي كلمة تخفيها، وعلى رقم الآية تخفيها كلها. دوس تاني ترجعها.'
            : 'اختبر حفظك: خبّي كلمة أو آية كاملة وارجع اكشفها.'}
        </p>
        <button
          type="button"
          aria-pressed={hifz.hideMode}
          onClick={() => setHifzHideMode(!hifz.hideMode)}
          className={
            'min-h-[44px] shrink-0 rounded-[10px] border px-3 text-[12px] ' +
            (hifz.hideMode ? 'border-accent bg-accent-soft font-semibold text-accent' : 'border-line bg-bg text-muted')
          }
        >
          {hifz.hideMode ? 'وضع الحفظ ✓' : 'وضع الحفظ'}
        </button>
      </div>

      <div
        className={'mushaf-sheet' + (hifz.hideMode ? ' mushaf-sheet--hide' : '')}
        style={{ '--mushaf-fs': `${fontPx}px` } as CSSProperties}
        onTouchStart={(e) => {
          touchX.current = e.touches[0].clientX;
        }}
        onTouchEnd={(e) => {
          if (touchX.current === null) return;
          const dx = e.changedTouches[0].clientX - touchX.current;
          touchX.current = null;
          if (Math.abs(dx) > 70) go(dx > 0 ? page + 1 : page - 1);
        }}
      >
        <div className="mushaf-sheet__head">
          <span>الجزء {toArabicDigits(current.juz)}</span>
          <span className="mushaf-sheet__ornament" aria-hidden="true">
            ❖
          </span>
          <span>
            {textSurahs.length ? `سورة ${surahName(textSurahs[0])}` : 'المصحف'}
          </span>
        </div>
        <div className="mushaf-sheet__body">{current.lines.filter((l) => l.length).map(renderLine)}</div>
        <div className="mushaf-sheet__foot">
          <span className="mushaf-page-number">{toArabicDigits(page)}</span>
        </div>
      </div>

      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => go(page + 1)}
          disabled={page >= TOTAL_PAGES}
          className="min-h-[44px] rounded-[12px] border border-line bg-bg px-4 py-2.5 text-[13px] disabled:opacity-40"
        >
          ‹ التالية
        </button>
        {khatma ? (
          <button
            type="button"
            onClick={() => (isRead ? unmarkPageRead(page) : markPageRead(page))}
            className={
              'min-h-[44px] rounded-[12px] px-3 py-2 text-[12.5px] ' +
              (isRead ? 'bg-accent text-white' : 'border border-accent text-accent')
            }
          >
            {isRead ? 'اتقرأت ✓' : 'علّم إني قريتها'}
          </button>
        ) : (
          <Link to="/khatma" className="inline-flex min-h-[44px] items-center px-2 text-[12.5px] text-accent">
            ابدأ ختمة
          </Link>
        )}
        <button
          type="button"
          onClick={() => go(page - 1)}
          disabled={page <= 1}
          className="min-h-[44px] rounded-[12px] border border-line bg-bg px-4 py-2.5 text-[13px] disabled:opacity-40"
        >
          السابقة ›
        </button>
      </div>

      <form
        className="flex items-center gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          const n = parseArabicNumber(jump);
          if (n !== null && n >= 1 && n <= TOTAL_PAGES) go(n);
          setJump('');
        }}
      >
        <input
          inputMode="numeric"
          value={jump}
          onChange={(e) => {
            const latin = toLatinDigits(e.target.value).replace(/\D/g, '').slice(0, 3);
            setJump(latin ? toArabicDigits(latin) : '');
          }}
          placeholder={`روح لصفحة (١–${toArabicDigits(TOTAL_PAGES)})`}
          className="num min-h-[44px] min-w-0 flex-1 rounded-[12px] border border-line bg-bg px-3 py-2 text-[13px]"
        />
        <button type="submit" className="min-h-[44px] rounded-[12px] bg-accent px-4 py-2 text-[13px] text-white">
          روح
        </button>
      </form>

      <div className="flex items-center gap-2">
        <label className="flex min-w-0 flex-1 items-center gap-2 rounded-[12px] border border-line bg-bg px-3 py-2">
          <Icon name="book" size={15} className="shrink-0 text-muted" />
          <select
            value=""
            onChange={(e) => {
              const s = Number(e.target.value);
              // land on the page that holds the surah's first ayah: a surah band printed on the
              // page before it would otherwise open a page of the previous surah
              if (s) go(data ? pageOfAyah(data, s, 1) : 1);
            }}
            className="min-h-[44px] w-full bg-transparent text-[12.5px] outline-none"
          >
            <option value="">انتقل لسورة…</option>
            {quran.surahs.map((s) => (
              <option key={s.n} value={s.n}>
                {s.n}. {s.name}
              </option>
            ))}
          </select>
        </label>
        {lastPage !== page && (
          <button
            type="button"
            onClick={() => go(lastPage)}
            className="shrink-0 text-[12px] text-accent"
          >
            آخر صفحة
          </button>
        )}
      </div>

            </div>

<p className="px-1 text-[11px] text-muted">
        دوس مطول على أي كلمة تفتح خيارات الآية (تفسير، نسخ، علامة، مشاركة).
        {pageAyahs.length > 1 ? ` · ${toArabicDigits(pageAyahs.length)} آية في الصفحة` : ''}
      </p>

      {menu && (
        <AyahMenu
          surah={menu.surah}
          surahName={surahName(menu.surah)}
          ayah={menu.ayah}
          ayahText={ayahText(menu.surah, menu.ayah)}
          bookmarked={bookmarks.some((b) => b.surah === menu.surah && b.ayah === menu.ayah)}
          onClose={() => setMenu(null)}
          onTafsir={() => setTafsir(menu)}
          onGoToAyah={() => navigate(ayahHref(menu.surah, menu.ayah))}
          onListen={() => {
            setAudioSurah(menu.surah);
            setPendingAyah(menu.ayah);
          }}
          onCopy={async () => {
            const text = `${ayahText(menu.surah, menu.ayah)} ﴿${surahName(menu.surah)} · ${toArabicDigits(menu.ayah)}﴾`;
            try {
              await navigator.clipboard.writeText(text);
              notify('اتنسخت الآية');
            } catch {
              notify('المتصفح مش سامح بالنسخ');
            }
          }}
          onBookmark={() => {
            const marked = bookmarks.some((b) => b.surah === menu.surah && b.ayah === menu.ayah);
            toggleBookmark({ surah: menu.surah, ayah: menu.ayah });
            notify(marked ? 'اتشالت العلامة' : 'اتحطت علامة');
          }}
          onShare={() =>
            shareImage({
              text: ayahText(menu.surah, menu.ayah),
              reference: `سورة ${surahName(menu.surah)} · آية ${toArabicDigits(menu.ayah)}`,
              kind: 'ayah',
            })
          }
        />
      )}

      {tafsir && (
        <TafsirSheet
          surah={tafsir.surah}
          surahName={surahName(tafsir.surah)}
          ayah={tafsir.ayah}
          ayahText={ayahText(tafsir.surah, tafsir.ayah)}
          onClose={() => setTafsir(null)}
        />
      )}

      {audio.ayah !== null && audioSurah !== null && (
        <AudioBar
          surahName={surahName(audioSurah)}
          ayah={audio.ayah}
          ayahCount={audioAyahCount || 1}
          playing={audio.playing}
          loading={audio.loading}
          error={audio.error}
          onToggle={audio.toggle}
          onNext={audio.next}
          onPrev={audio.prev}
          onStop={() => {
            audio.stop();
            setAudioSurah(null);
          }}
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
