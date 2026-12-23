// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import { AdhkarPage } from './AdhkarPage';
import { DATA_DEFAULTS, useSettings } from '../../app/store';

// Two sections, so "opens the second one" is distinguishable from the default.
const SECTIONS = [
  { t: 'الصباح والمساء', items: [{ x: 'ذكر الصباح الأول', r: 1 }] },
  { t: 'بعد الصلاة', items: [{ x: 'ذكر بعد الصلاة الأول', r: 1 }] },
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
  window.location.hash = '';
});

describe('a notification tap opens its adhkar section', () => {
  it('opens the section the deep link names', async () => {
    window.location.hash = '#/adhkar?section=1';
    render(<AdhkarPage />);
    await waitFor(() => expect(screen.getByText('ذكر بعد الصلاة الأول')).toBeTruthy());
    // the first section is collapsed, so its dhikr is not on the screen
    expect(screen.queryByText('ذكر الصباح الأول')).toBeNull();
    // both section headers are still there to choose from
    expect(screen.getByText('الصباح والمساء')).toBeTruthy();
    expect(screen.getByText('بعد الصلاة')).toBeTruthy();
  });

  it('leaves the first section open when the link names none', async () => {
    render(<AdhkarPage />);
    await waitFor(() => expect(screen.getByText('ذكر الصباح الأول')).toBeTruthy());
    expect(screen.queryByText('ذكر بعد الصلاة الأول')).toBeNull();
  });

  it('ignores a section that does not exist', async () => {
    window.location.hash = '#/adhkar?section=9';
    render(<AdhkarPage />);
    await waitFor(() => expect(screen.getByText('ذكر الصباح الأول')).toBeTruthy());
    expect(screen.queryByText('ذكر بعد الصلاة الأول')).toBeNull();
  });
});
