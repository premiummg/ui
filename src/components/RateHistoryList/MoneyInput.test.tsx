import { describe, expect, test, vi } from 'vitest';
import { useState } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MoneyInput, cleanMoneyText, groupMoneyText } from './MoneyInput';

// With `grouped`, an amount shows its thousands as it is typed (25,000) and the form gets it back clean (25000).
describe('MoneyInput grouped', () => {
  test('cleaning and grouping the text', () => {
    expect(cleanMoneyText('25,000.507')).toBe('25000.50');
    expect(cleanMoneyText('$1.2.3')).toBe('1.23');
    expect(cleanMoneyText('abc')).toBe('');
    expect(groupMoneyText('25000')).toBe('25,000');
    expect(groupMoneyText('1234567.5')).toBe('1,234,567.5');
    expect(groupMoneyText('1234.')).toBe('1,234.');
    expect(groupMoneyText('.5')).toBe('0.5');
    expect(groupMoneyText('007')).toBe('7');
    expect(groupMoneyText('')).toBe('');
  });

  function Harness({ initial = '', onRaw }: { initial?: string; onRaw?: (raw: string) => void }) {
    const [value, setValue] = useState(initial);
    return (
      <>
        <label htmlFor="price">Price</label>
        <MoneyInput id="price" grouped value={value} onValueChange={raw => { setValue(raw); onRaw?.(raw); }} />
      </>
    );
  }

  test('typing shows the commas and hands back the clean amount', async () => {
    const onRaw = vi.fn();
    render(<Harness onRaw={onRaw} />);
    const input = screen.getByLabelText('Price') as HTMLInputElement;
    await userEvent.type(input, '25000.75');
    expect(input.value).toBe('25,000.75');
    expect(onRaw).toHaveBeenLastCalledWith('25000.75');
  });

  test('a saved amount opens grouped, and a third decimal is not taken', async () => {
    render(<Harness initial="2000" />);
    const input = screen.getByLabelText('Price') as HTMLInputElement;
    expect(input.value).toBe('2,000');
    await userEvent.type(input, '.509');
    expect(input.value).toBe('2,000.50');
  });

  test('the caret stays after the same digit when a comma appears before it', () => {
    render(<Harness initial="999" />);
    const input = screen.getByLabelText('Price') as HTMLInputElement;
    input.focus();
    // "9999" typed with the caret at the end: "9,999", the caret still at the end.
    input.setSelectionRange(3, 3);
    fireEvent.change(input, { target: { value: '9999', selectionStart: 4 } });
    expect(input.value).toBe('9,999');
    expect(input.selectionStart).toBe(5);
  });

  test('without grouped it is the number field it always was', () => {
    render(<><label htmlFor="rate">Rate</label><MoneyInput id="rate" defaultValue="30" /></>);
    const input = screen.getByLabelText('Rate') as HTMLInputElement;
    expect(input.type).toBe('number');
    expect(input.step).toBe('0.01');
  });
});
