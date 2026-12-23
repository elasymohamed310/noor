import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';

const css = readFileSync(new URL('./index.css', import.meta.url), 'utf8');
const html = readFileSync(new URL('../../index.html', import.meta.url), 'utf8');

// A checklist that fails the build when the design system loses a piece,
// instead of a paragraph describing a look nobody can verify.
describe('design system invariants', () => {
  it('imports Tailwind first, so utilities are generated at all', () => {
    expect(css.trimStart().startsWith('@import "tailwindcss";')).toBe(true);
  });

  it('defines the semantic tokens for both themes', () => {
    for (const token of ['--bg', '--card', '--line', '--text', '--muted', '--accent', '--gold', '--danger']) {
      expect(css).toContain(token + ':');
    }
    expect(css).toContain('[data-theme="dark"]');
    expect(css).toContain('--surface-2:');
  });

  it('keeps keyboard focus visible', () => {
    expect(css).toMatch(/:focus-visible\s*\{[^}]*outline:/);
  });

  it('keeps a 44px touch target helper', () => {
    expect(css).toMatch(/--tap:\s*44px/);
    expect(css).toMatch(/\.tap\s*\{[^}]*min-height:\s*var\(--tap\)/);
  });

  it('never scrolls sideways', () => {
    expect(css).toMatch(/overflow-x:\s*hidden/);
  });

  it('respects the Android safe area', () => {
    expect(css).toContain('env(safe-area-inset-bottom)');
  });

  it('honours reduced motion', () => {
    expect(css).toContain('prefers-reduced-motion: reduce');
  });

  it('ships an RTL document', () => {
    expect(html).toMatch(/<html[^>]*dir="rtl"/);
    expect(html).toMatch(/<html[^>]*lang="ar"/);
  });
});
