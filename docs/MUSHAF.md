# Mushaf page layout (604 pages)

The mushaf screen shows the Quran the way the printed Madani mushaf looks: 604 pages,
15 lines per page, words broken at the printed line ends, surah headers and basmalas in
place, and the ayah number inside a rosette at the end of each ayah.

## Where the layout comes from

- **Text and line breaks**: Quran.com API v4, `GET /verses/by_page/{page}` with
  `word_fields=text_uthmani,v1_page,line_v1,v2_page,line_v2`.
  `v2_page` / `line_v2` are the QPC2 (Madinah print) page and line numbers for each word.
- **Cross-check**: [zonetecde/mushaf-layout](https://github.com/zonetecde/mushaf-layout)
  QPC2 page files, used only for verification. Nothing from that repo is shipped.
- **Font**: Amiri Quran, SIL Open Font License 1.1
  (`src/assets/amiri-quran-arabic.woff2`, licence in `src/assets/amiri-quran-OFL.txt`).

The QPC / KFGQPC Madani glyph fonts are **not** bundled: their licence reads
"King Fahad Complex, All rights reserved", which does not allow redistribution. The page
geometry is the same printed layout; the glyphs are Amiri Quran instead. Text is never
drawn from the font, only from the data files.

## Files

| Path | What it is |
| --- | --- |
| `scripts/fetch-mushaf-pages.mjs` | Downloads the 604 page responses into `.cache/mushaf-pages/` |
| `scripts/build-mushaf.mjs` | Builds `public/data/mushaf.json` from the cache |
| `scripts/verify-mushaf.mjs` | Hard checks on the built file (see below) |
| `public/data/mushaf.json` | 604 pages, each a list of line slots |
| `src/lib/mushaf.ts` | Types, loader, `pageOfAyah`, `surahStartPages`, helpers |
| `src/features/quran/MushafPage.tsx` | The page view |

Line encoding inside `mushaf.json`:

- `["h", surah]` — surah header band
- `["b"]` — basmala line
- `["t", [surah, ayah, text, ends], ...]` — a text line; `ends` is 1 when the ayah ends on this line

## Rebuilding

```bash
node scripts/fetch-mushaf-pages.mjs   # ~604 requests, cached; safe to re-run
node scripts/build-mushaf.mjs
node scripts/verify-mushaf.mjs        # add --ref .cache/mushaf-ref for the cross-check
```

`verify-mushaf.mjs` fails on any of: page count ≠ 604, an ayah missing or duplicated or out
of order, an ayah split across two pages, wrong surah band count (114), wrong basmala count
(112: all surahs except 1 and 9), text mismatch against `public/data/quran.json`, page
boundaries disagreeing with `public/data/pages.json`, or (with `--ref`) a line-type or
line-text disagreement with the reference dataset.

## Page numbers: one source of truth

The first `public/data/pages.json` (commit `89170c2`) was built separately from the layout and
disagreed with the printed pages on **56 ayahs** — for example 5:77 was 121 in the index and 120 in
the print, 5:83 was 122 vs 121, 55:17 was 532 vs 531, 68:16 was 565 vs 564 — and on 16 juz values.
Since `00cb659`, `scripts/build-pages.mjs` generates `pages.json` from `mushaf.json`, so the mushaf
layout is the only source. `src/lib/pages.test.ts` compares the two ayah by ayah, `src/lib/mushaf.test.ts`
locks every ayah to exactly one page, and search, the surah jump, the page jump field, bookmarks and
the khatma all read that same index through `pageOfAyah`. `scripts/verify-mushaf.mjs` reports 0
disagreements with `pages.json` today.

## Sajdah marks

The prostration mark (۩) is part of the ayah text, and the page header says "بها سجدة" only on
pages that carry it. `scripts/build-mushaf.mjs` derives the page flag from the mark itself: the
API's per-verse `sajdah` field misses 22:77 and 96:19, which the print marks, so the flag used to
disagree with the text on two pages. `scripts/verify-mushaf.mjs` now fails if the flags and the
marks drift apart, and `src/lib/mushaf.test.ts` checks the same thing (15 ayahs on 15 pages).

## Surah names on a page

A surah band can be printed on the last line of the page before the surah starts (al-Mu'minun's
band sits at the foot of page 341, whose text is al-Hajj 73-78). The page header therefore names
the surahs whose *text* is on the page (`surahsWithTextOnPage`), and "انتقل لسورة" jumps to the
page holding the surah's first ayah (`pageOfAyah`), not to the page carrying its band.

## Last verification run

- 604 pages, 6236 ayahs, 82011 words, 114 surah bands, 112 basmalas.
- Every ayah appears exactly once, in order, and none straddles a page boundary.
- Text equals `public/data/quran.json` on 6236 / 6236 ayahs. Three ayahs used to differ in rasm
  (11:13, 12:39, 12:41: tatweel and alef-maqsura forms); on 2026-12-07 the owner chose to unify
  the reading screen on the printed text («وحدها»), so those three were changed to the page's
  spelling and the check has no exemption list any more.
- Against the reference QPC2 dataset: 9046 / 9046 line types and 8820 / 8820 line texts
  agree.

## Line grouping, checked against the print

Every page has exactly 15 line slots, and the grouping matches the QPC2 layout on all 604
pages: comparing page by page against the independent QPC2 dataset gives 0 pages where the
line count or the normalised text of any line differs.

Spot checks against photographed print pages (Madinah mushaf, 15-line print) agree on page 2
and page 50, line for line. That includes page 2 line 1, where "الٓمٓ" is not alone: the print
puts it at the start of the first line with the rest of ayah 1 filling the line.

One known difference between print editions: on page 587 the QPC2 grouping breaks the first
line after "وَإِذَا ٱلْبِحَارُ" and puts "فُجِّرَتْ" at the start of line 2, while the older
Madinah print keeps "فُجِّرَتْ" on line 1. The page still has 15 lines and the same text in
the same order; only that break differs. Following the older print would need a layout
dataset for that edition, which the current source does not provide.

## Justification

One flex row per printed line, words as separate spans, `justify-content: space-between`, so
the leftover width is split into equal gaps between words. Waqf signs and standalone marks
are attached to the word they follow instead of becoming their own flex items; splitting them
out was what made some lines look unevenly spaced.

The print also uses kashida (letter elongation) to fill lines. CSS cannot do that, and Amiri
Quran would need a kashida-aware layout engine, so lines that the print fills by stretching
letters are filled here by wider word gaps instead.

## Known limits

- `public/data/pages.json` used to disagree with `mushaf.json` on 56 ayahs. It is now
  **generated from `mushaf.json`** by `node scripts/build-pages.mjs`, so `mushaf.json` is the
  single source of page and juz numbers. `src/lib/pages.test.ts` compares the two files ayah by
  ayah and fails on any difference, so they cannot drift apart again. Rebuild it whenever
  `mushaf.json` changes.
- No kashida justification (see above), so some short lines have wider word gaps than print.
