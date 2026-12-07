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

## Last verification run

- 604 pages, 6236 ayahs, 82011 words, 114 surah bands, 112 basmalas.
- Every ayah appears exactly once, in order, and none straddles a page boundary.
- Text equals `public/data/quran.json` on 6233 / 6236 ayahs. The three differences are
  orthographic (tatweel vs alef maqsura in 11:13, 12:39, 12:41).
- Against the reference QPC2 dataset: 9046 / 9046 line types and 8820 / 8820 line texts
  agree.

## Known limits

- 56 ayahs sit on a different page than the repo's older `public/data/pages.json`. That file
  predates the QPC2 print and is stale for those ayahs; the mushaf view uses `mushaf.json`.
  `pages.json` is still used by the search results and by "go to ayah", so a jump there can
  land one page off for those 56 ayahs.
- Page 587 carries 16 lines because the API groups that page's words into 16 lines where the
  print has 15. No text is lost; the sheet grows by one line on that page only.
- Word-by-word justification uses flex space distribution, not kashida elongation, so a few
  short lines have wider word gaps than the printed page.
