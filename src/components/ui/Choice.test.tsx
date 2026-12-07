// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { ChoiceGroup, Stepper } from './Choice';

afterEach(cleanup);

describe('Stepper', () => {
  it('shows the zero label instead of an Arabic-Indic zero dot', () => {
    render(<Stepper label="الفجر" value={0} min={-30} max={30} unit=" د" zeroLabel="مضبوط" onChange={() => {}} />);
    expect(screen.getByText('مضبوط')).toBeTruthy();
  });

  it('signs and units non-zero values with Arabic-Indic digits', () => {
    render(<Stepper label="الفجر" value={2} min={-30} max={30} unit=" د" zeroLabel="مضبوط" onChange={() => {}} />);
    expect(screen.getByText('+٢ د')).toBeTruthy();
    cleanup();
    render(<Stepper label="الفجر" value={-3} min={-30} max={30} unit=" د" zeroLabel="مضبوط" onChange={() => {}} />);
    expect(screen.getByText('−٣ د')).toBeTruthy();
  });

  it('steps up and down and clamps at the bounds', () => {
    const onChange = vi.fn();
    render(<Stepper label="الفجر" value={30} min={-30} max={30} onChange={onChange} />);
    fireEvent.click(screen.getByLabelText('زوّد الفجر'));
    expect(onChange).toHaveBeenCalledWith(30);
    fireEvent.click(screen.getByLabelText('أنقص الفجر'));
    expect(onChange).toHaveBeenCalledWith(29);
  });
});

describe('ChoiceGroup', () => {
  it('marks only the selected option as pressed and reports clicks', () => {
    const onChange = vi.fn();
    render(
      <ChoiceGroup
        value={1}
        onChange={onChange}
        options={[
          { id: -1, label: '−١ يوم' },
          { id: 0, label: 'مطابق' },
          { id: 1, label: '+١ يوم' },
        ]}
      />,
    );
    expect(screen.getByText('+١ يوم').getAttribute('aria-pressed')).toBe('true');
    expect(screen.getByText('مطابق').getAttribute('aria-pressed')).toBe('false');
    fireEvent.click(screen.getByText('مطابق'));
    expect(onChange).toHaveBeenCalledWith(0);
  });
});
