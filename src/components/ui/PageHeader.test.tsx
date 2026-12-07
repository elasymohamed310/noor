// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { PageHeader } from './PageHeader';

afterEach(cleanup);

describe('PageHeader', () => {
  it('renders the back link, title and subtitle', () => {
    render(
      <MemoryRouter>
        <PageHeader to="/settings" title="التحميل أوفلاين" subtitle="محمد صديق المنشاوي" />
      </MemoryRouter>,
    );
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('التحميل أوفلاين');
    expect(screen.getByText('محمد صديق المنشاوي')).toBeTruthy();
    const back = screen.getByLabelText('رجوع');
    expect(back.getAttribute('href')).toBe('/settings');
    expect(back.className).toContain('h-11');
    expect(back.className).toContain('w-11');
  });
});
