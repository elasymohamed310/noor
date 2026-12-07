// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { ErrorBoundary } from './ErrorBoundary';

function Boom(): never {
  throw new Error('boom');
}

describe('ErrorBoundary', () => {
  it('shows a recover screen instead of a white page', () => {
    const quiet = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    render(
      <ErrorBoundary>
        <Boom />
      </ErrorBoundary>,
    );
    expect(screen.getByText(/حصل خطأ/)).toBeTruthy();
    expect(screen.getByRole('button', { name: 'حدّث الصفحة' })).toBeTruthy();
    expect(screen.getByText('boom')).toBeTruthy();
    quiet.mockRestore();
  });

  it('renders its children when nothing throws', () => {
    render(
      <ErrorBoundary>
        <p>تمام</p>
      </ErrorBoundary>,
    );
    expect(screen.getByText('تمام')).toBeTruthy();
  });
});
