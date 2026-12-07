// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { useSettings } from '../../app/store';

const ensurePermission = vi.fn(async () => 'ok' as const);
const sendTestNotification = vi.fn(async () => ({ ok: true }));

vi.mock('../../lib/notifications', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../lib/notifications')>();
  return {
    ...actual,
    ensurePermission: () => ensurePermission(),
    sendTestNotification: () => sendTestNotification(),
  };
});

const { FirstRun } = await import('./FirstRun');

const click = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }));

beforeEach(() => {
  ensurePermission.mockClear();
  sendTestNotification.mockClear();
  useSettings.setState({
    onboarded: false,
    city: { name: 'القاهرة', lat: 30.0444, lng: 31.2357 },
  });
});
afterEach(cleanup);

describe('first run', () => {
  it('opens on the city step, not a welcome carousel', () => {
    render(<FirstRun />);
    expect(screen.getByRole('heading', { name: 'مدينتك' })).toBeTruthy();
    expect(screen.getByText(/خطوة ١ من ٣/)).toBeTruthy();
  });

  it('skips everything without asking for any permission', () => {
    render(<FirstRun />);
    click('تخطي الآن');
    expect(useSettings.getState().onboarded).toBe(true);
    expect(ensurePermission).not.toHaveBeenCalled();
  });

  it('walks the three steps and finishes on ابدأ', async () => {
    render(<FirstRun />);
    click('التالي');
    expect(await screen.findByRole('heading', { name: 'طريقة حساب المواقيت' })).toBeTruthy();
    click('التالي');
    expect(await screen.findByRole('heading', { name: 'تنبيهات الصلاة' })).toBeTruthy();
    // still no permission prompt just because the step is on screen
    expect(ensurePermission).not.toHaveBeenCalled();
    click('ابدأ');
    expect(useSettings.getState().onboarded).toBe(true);
  });

  it('asks for the notification permission only after the enable button is tapped', async () => {
    render(<FirstRun />);
    click('التالي');
    click('التالي');
    await screen.findByRole('heading', { name: 'تنبيهات الصلاة' });
    click('شغّل التنبيهات وجرّبها');
    await waitFor(() => expect(ensurePermission).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(sendTestNotification).toHaveBeenCalledTimes(1));
    expect(screen.getByText(/هتوصلك تجربة/)).toBeTruthy();
  });
});
