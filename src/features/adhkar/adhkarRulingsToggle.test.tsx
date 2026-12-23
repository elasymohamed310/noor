// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import { AdhkarPage } from './AdhkarPage';
import { DATA_DEFAULTS, useSettings } from '../../app/store';
import { STORE_VERSION, migrateState } from '../../lib/migrate';

// One section, with the dhikr at 0:5 (the 6th item) carrying a status line.
const SECTIONS = [
  {
    t: 'الصباح والمساء',
    items: Array.from({ length: 15 }, (_, i) => ({
      x: i === 5 ? 'اللَّهُمَّ إِنِّي أَصْبَحْتُ أُشْهِدُكَ' : `ذكر ${i + 1}`,
      r: 1,
    })),
  },
];

beforeEach(() => {
  localStorage.clear();
  useSettings.setState({ ...DATA_DEFAULTS });
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => ({ json: async () => SECTIONS })),
  );
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe('adhkar status line preference', () => {
  it('is on by default and the line is on the screen', async () => {
    expect(useSettings.getState().adhkarRulings).toBe(true);
    render(<AdhkarPage />);
    await waitFor(() => expect(screen.getAllByText('حديث حسن').length).toBeGreaterThan(0));
  });

  it('hides every line when it is turned off', async () => {
    render(<AdhkarPage />);
    await waitFor(() => expect(screen.getAllByText('حديث حسن').length).toBeGreaterThan(0));
    useSettings.getState().setAdhkarRulings(false);
    await waitFor(() => expect(screen.queryAllByText('حديث حسن')).toHaveLength(0));
    expect(screen.queryAllByText('المصادر والكلام')).toHaveLength(0);
    expect(screen.getByText(/أَصْبَحْتُ أُشْهِدُكَ/)).toBeTruthy();
    // the source of the wording stays on the screen, the ruling is what hides
    expect(screen.getAllByText(/النووي، الأذكار ص١٥١/).length).toBeGreaterThan(0);
  });

  it('persists the choice to the stored settings', () => {
    useSettings.getState().setAdhkarRulings(false);
    const raw = localStorage.getItem('noor-settings');
    expect(raw).toBeTruthy();
    expect(JSON.parse(raw!).state.adhkarRulings).toBe(false);
  });

  it('keeps an old payload working and turns the line on for it', () => {
    const v5 = { theme: 'dark', fontPx: 30, favorites: ['a'] }; // no adhkarRulings
    const migrated = migrateState(v5, 5, DATA_DEFAULTS as unknown as Record<string, unknown>) as Record<string, unknown>;
    expect(migrated.adhkarRulings).toBe(true);
    expect(migrated.theme).toBe('dark');
    expect(migrated.fontPx).toBe(30);
    expect(migrated.favorites).toEqual(['a']);
    // 8 added notif.prePrayer and notif.fasting; nothing this payload touches changed
    expect(STORE_VERSION).toBe(9);
  });

  it('does not turn the line back on for someone who turned it off', () => {
    const migrated = migrateState(
      { adhkarRulings: false },
      5,
      DATA_DEFAULTS as unknown as Record<string, unknown>,
    ) as Record<string, unknown>;
    expect(migrated.adhkarRulings).toBe(false);
  });
});
