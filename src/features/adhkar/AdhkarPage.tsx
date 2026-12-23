import { useEffect, useMemo, useRef, useState } from 'react';
import { Icon } from '../../components/ui/Icon';
import { toArabicDigits } from '../../lib/format';
import { useSettings } from '../../app/store';
import type { AdhkarSection } from '../../types';
import { useShareImage } from '../share/ShareImage';
import { adhkarNote } from '../../lib/adhkarRulings';
import { sectionFromHash } from '../../lib/notifDest';
import {
  ADHKAR_SOURCE_SUBTITLE,
  ADHKAR_SOURCE_TITLE,
  adhkarSource,
  formatSource,
} from '../../lib/adhkarSources';

interface Row {
  id: string;
  text: string;
  count: number;
  section: string;
  sectionIndex: number;
  itemIndex: number;
  custom?: boolean;
}

export function AdhkarPage() {
  const [sections, setSections] = useState<AdhkarSection[] | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const [open, setOpen] = useState<number | null>(0);
  const [tab, setTab] = useState<'all' | 'favorites'>('all');
  // a notification tap opens the section it was about: "#/adhkar?section=3"
  const [focusSection, setFocusSection] = useState<number | null>(() => sectionFromHash(window.location.hash));
  const [highlight, setHighlight] = useState<number | null>(null);
  const sectionRefs = useRef<Record<number, HTMLDivElement | null>>({});
  const [adding, setAdding] = useState(false);
  const [draft, setDraft] = useState('');
  const [draftCount, setDraftCount] = useState(1);

  const progress = useSettings((s) => s.adhkarProgress);
  const favorites = useSettings((s) => s.favorites);
  const showRulings = useSettings((s) => s.adhkarRulings);
  const custom = useSettings((s) => s.custom);
  const countDhikr = useSettings((s) => s.countDhikr);
  const resetDhikr = useSettings((s) => s.resetDhikr);
  const toggleFavorite = useSettings((s) => s.toggleFavorite);
  const addCustom = useSettings((s) => s.addCustom);
  const removeCustom = useSettings((s) => s.removeCustom);
  const { share: shareImage, overlay: shareOverlay } = useShareImage();

  useEffect(() => {
    const onHash = () => setFocusSection(sectionFromHash(window.location.hash));
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  // open and briefly mark the section a notification asked for
  useEffect(() => {
    if (focusSection === null || !sections || focusSection >= sections.length) return;
    setTab('all');
    setOpen(focusSection);
    setHighlight(focusSection);
    const timer = window.setTimeout(() => setHighlight(null), 2600);
    return () => window.clearTimeout(timer);
  }, [focusSection, sections]);

  // Scroll only once the section is open: opening it collapses another one, so
  // scrolling in the effect above would land on a layout that is about to move.
  useEffect(() => {
    if (highlight === null) return;
    // scroll-mt on the section keeps it clear of the sticky header
    sectionRefs.current[highlight]?.scrollIntoView?.({ block: 'start' });
  }, [highlight]);

  useEffect(() => {
    fetch(`${import.meta.env.BASE_URL}data/adhkar.json`)
      .then((res) => res.json())
      .then((data: AdhkarSection[]) => setSections(data))
      .catch(() => {
        setSections([]);
        setLoadFailed(true);
      });
  }, []);

  const customRows: Row[] = useMemo(
    () =>
      custom.map((item) => ({
        id: item.id,
        text: item.text,
        count: item.count,
        section: 'أذكاري',
        sectionIndex: -1,
        itemIndex: 0,
        custom: true,
      })),
    [custom],
  );

  const rowsBySection = useMemo(() => {
    if (!sections) return [];
    return sections.map((section, sectionIndex) => ({
      section,
      rows: section.items.map((item, itemIndex) => ({
        id: `${section.t}#${itemIndex}`,
        text: item.x,
        count: item.r,
        section: section.t,
        sectionIndex,
        itemIndex,
      })) as Row[],
    }));
  }, [sections]);

  const favoriteRows = useMemo(() => {
    const all = [...customRows, ...rowsBySection.flatMap((group) => group.rows)];
    return all.filter((row) => favorites.includes(row.id));
  }, [customRows, rowsBySection, favorites]);

  const totalToday = Object.values(progress).reduce((a, b) => a + b, 0);

  const renderRow = (row: Row) => {
    const done = progress[row.id] ?? 0;
    const complete = done >= row.count;
    const isFav = favorites.includes(row.id);
    const note = row.custom ? null : adhkarNote(row.sectionIndex, row.itemIndex);
    const source = row.custom ? null : adhkarSource(row.sectionIndex, row.itemIndex);
    return (
      <li key={row.id} className="rounded-[var(--radius-md)] border-s-2 border-accent/30 bg-bg px-3.5 py-3">
        <p className="text-[15px] leading-[2.1]">{row.text}</p>
        {note && showRulings && (
          <div className="mt-1.5">
            <p className="flex flex-wrap items-center gap-1.5 text-[11.5px] leading-relaxed">
              <span className="rounded-full bg-accent-soft px-2 py-0.5 text-[11px] font-semibold text-accent">
                {note.verdict}
              </span>
              {note.lean && <span className="text-muted">{note.lean}</span>}
            </p>
            <details className="mt-1 rounded-[10px] border border-line bg-bg p-2 text-[11px] leading-relaxed text-muted">
              <summary className="cursor-pointer text-[11.5px]">المصادر والكلام</summary>
              <div className="mt-1 space-y-1">
                <p>المصدر: {note.refs.join(' ، ')}</p>
                {note.caveat && <p className="text-ink">{note.caveat}</p>}
                <ul className="space-y-1">
                  {note.quotes.map((q) => (
                    <li key={`${q.who}-${q.source}`}>
                      <span className="font-medium text-ink">{q.who}</span> — {q.source}: «{q.verdict}»
                    </li>
                  ))}
                </ul>
              </div>
            </details>
          </div>
        )}
        {source && (
          <p className="mt-1 text-[10.5px] text-muted">
            {formatSource(source)}
            {source.note ? ` — ${source.note}` : ''}
          </p>
        )}
        <div className="mt-2 flex items-center justify-between gap-2">
          <span className="text-[11px] text-muted">
            {row.count > 1 ? `تتقال ${toArabicDigits(row.count)} مرات` : 'تتقال مرة'}
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => shareImage({ text: row.text, reference: row.section, kind: 'dhikr' })}
              aria-label="مشاركة كصورة"
              className="grid h-11 w-11 shrink-0 place-items-center rounded-full text-muted"
            >
              <Icon name="share" size={15} />
            </button>
            <button
              type="button"
              onClick={() => toggleFavorite(row.id)}
              aria-label="مفضلة"
              className={'grid h-11 w-11 shrink-0 place-items-center rounded-full ' + (isFav ? 'text-gold' : 'text-muted')}
            >
              <Icon name="bookmark" size={16} />
            </button>
            {row.custom && (
              <button
                type="button"
                onClick={() => removeCustom(row.id)}
                aria-label="حذف"
                className="grid h-11 w-11 shrink-0 place-items-center rounded-full text-muted"
              >
                <Icon name="close" size={15} />
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                countDhikr(row.id);
                if (navigator.vibrate && (done + 1) % row.count === 0) navigator.vibrate(20);
              }}
              className={
                'min-h-[44px] min-w-[76px] rounded-[11px] px-3 py-1.5 text-[12.5px] font-semibold ' +
                (complete ? 'bg-accent text-white' : 'border border-accent/40 text-accent')
              }
            >
              {complete ? 'تم ✓' : `${toArabicDigits(done)} من ${toArabicDigits(row.count)}`}
            </button>
            {done > 0 && (
              <button
                type="button"
                onClick={() => resetDhikr(row.id)}
                aria-label="تصفير"
                className="text-[11px] text-muted"
              >
                صفّر
              </button>
            )}
          </div>
        </div>
      </li>
    );
  };

  if (!sections) return <p className="p-4 text-center text-muted">بتحمّل…</p>;
  if (loadFailed)
    return (
      <div className="space-y-3 p-4 text-center">
        <p className="text-[13.5px] text-danger">مش قادر أحمّل الأذكار. اتأكد من الاتصال وجرب تاني.</p>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="rounded-[12px] border border-accent/40 px-4 py-2 text-[13px] text-accent"
        >
          إعادة المحاولة
        </button>
      </div>
    );

  return (
    <div className="fade-up space-y-3">
      <div className="rounded-[14px] border border-line bg-card px-3.5 py-2.5">
        <p className="text-[12.5px] font-semibold">{ADHKAR_SOURCE_TITLE}</p>
        <p className="mt-0.5 text-[11px] leading-relaxed text-muted">{ADHKAR_SOURCE_SUBTITLE}</p>
      </div>

      <div className="flex items-center justify-between rounded-[14px] border border-line bg-card px-3.5 py-2.5">
        <span className="text-[12.5px] text-muted">أذكار النهارده</span>
        <span className="num text-[12px] font-semibold text-accent">
          {toArabicDigits(totalToday)} مرة
        </span>
      </div>

      <div className="flex gap-1.5 rounded-[14px] border border-line bg-card p-1">
        {(
          [
            { id: 'all', label: 'الأقسام' },
            { id: 'favorites', label: 'المفضلة' },
          ] as const
        ).map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={
              'flex-1 min-h-[44px] rounded-[11px] px-3 py-1.5 text-[12.5px] ' +
              (tab === item.id ? 'bg-accent-soft font-semibold text-accent' : 'text-muted')
            }
          >
            {item.label}
          </button>
        ))}
      </div>

      {tab === 'all' && (
        <>
          <div className="rounded-[16px] border border-line bg-card p-3">
            <button
              type="button"
              onClick={() => setAdding((v) => !v)}
              className="flex min-h-[44px] w-full items-center justify-between text-[13px] font-semibold"
            >
              <span>أذكاري الخاصة</span>
              <span className="text-accent">{adding ? '−' : '+'}</span>
            </button>
            {adding && (
              <div className="mt-2 space-y-2">
                <textarea
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  rows={3}
                  placeholder="اكتب الذكر هنا…"
                  className="w-full rounded-[12px] border border-line bg-bg p-2.5 text-[13.5px] outline-none"
                />
                <div className="flex items-center gap-2">
                  <label className="flex items-center gap-2 text-[12px] text-muted">
                    عدد المرات
                    <input
                      type="number"
                      min={1}
                      max={1000}
                      value={draftCount}
                      onChange={(e) => setDraftCount(Math.max(1, Number(e.target.value)))}
                      className="num w-16 rounded-[10px] border border-line bg-bg px-2 py-1 text-center"
                    />
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      if (!draft.trim()) return;
                      addCustom(draft.trim(), draftCount);
                      setDraft('');
                      setDraftCount(1);
                      setAdding(false);
                    }}
                    className="ms-auto rounded-[11px] bg-accent px-4 py-1.5 text-[12.5px] font-semibold text-white"
                  >
                    أضف
                  </button>
                </div>
              </div>
            )}
            {customRows.length > 0 && <ul className="mt-2 space-y-2">{customRows.map(renderRow)}</ul>}
          </div>

          {rowsBySection.map((group, i) => {
            const isOpen = open === i;
            return (
              <div
                key={group.section.t}
                ref={(node) => {
                  sectionRefs.current[i] = node;
                }}
                className={
                  'scroll-mt-[84px] rounded-[16px] border border-line bg-card' +
                  (highlight === i ? ' ring-2 ring-accent' : '')
                }
              >
                <button
                  type="button"
                  onClick={() => setOpen(isOpen ? null : i)}
                  className="flex w-full items-center justify-between gap-2 px-4 py-3.5 text-start"
                >
                  <span className="flex items-center gap-2">
                    <span className="text-[14.5px] font-semibold">{group.section.t}</span>
                    <span className="num rounded-full bg-accent-soft px-2 py-0.5 text-[10.5px] text-accent">
                      {toArabicDigits(group.rows.length)}
                    </span>
                  </span>
                  <span className={'text-[13px] text-muted transition-transform ' + (isOpen ? 'rotate-90' : '')}>
                    ‹
                  </span>
                </button>
                {isOpen && <ul className="space-y-2.5 border-t border-line px-4 py-3">{group.rows.map(renderRow)}</ul>}
              </div>
            );
          })}
        </>
      )}

      {tab === 'favorites' && (
        <div className="rounded-[16px] border border-line bg-card p-3">
          {favoriteRows.length === 0 ? (
            <p className="py-4 text-center text-[13px] text-muted">
              مفيش مفضلة لسه. دوس على أيقونة العلامة جنب أي ذكر.
            </p>
          ) : (
            <ul className="space-y-2">{favoriteRows.map(renderRow)}</ul>
          )}
        </div>
      )}
      {shareOverlay}
    </div>
  );
}

