// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { PrivacySection } from './PrivacySection';
import { logError } from '../../lib/errorLog';

function fakeStorage() {
  const map = new Map<string, string>();
  return {
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => void map.set(k, v),
    removeItem: (k: string) => void map.delete(k),
  };
}

beforeEach(() => {
  vi.stubGlobal('localStorage', fakeStorage());
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe('the privacy note', () => {
  it('names the two services that see anything, and says the rest stays put', () => {
    render(<PrivacySection />);
    expect(screen.getByText(/nominatim\.openstreetmap\.org/)).toBeTruthy();
    expect(screen.getByText(/everyayah\.com/)).toBeTruthy();
    expect(screen.getByText(/مفيش حساب ولا تسجيل/)).toBeTruthy();
  });

  it('shows an empty error log', () => {
    render(<PrivacySection />);
    expect(screen.getByText('مفيش أخطاء مسجلة.')).toBeTruthy();
  });

  it('lists what the log caught and clears it', async () => {
    logError('حاجة كسرت', 'render');
    render(<PrivacySection />);
    expect(screen.getByText(/حاجة كسرت/)).toBeTruthy();
    screen.getByRole('button', { name: 'امسح السجل' }).click();
    expect(await screen.findByText('مفيش أخطاء مسجلة.')).toBeTruthy();
  });
});
