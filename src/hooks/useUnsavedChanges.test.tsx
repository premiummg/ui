import { afterEach, describe, expect, test, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { useUnsavedChanges } from './useUnsavedChanges';

afterEach(() => cleanup());

// A form that fills itself after it opens (like a page loading its record), then is typed in.
function Harness({ leave, other }: { leave: () => void; other?: () => void }) {
  const [name, setName] = useState('');
  const unsaved = useUnsavedChanges(() => ({ name }), leave);
  return (
    <div>
      <button onClick={() => setName('Loaded')}>fill</button>
      <form {...unsaved.touchProps}>
        <label htmlFor="name">Name</label>
        <input id="name" value={name} onChange={e => setName(e.target.value)} />
      </form>
      <button onClick={unsaved.requestLeave}>back</button>
      <button onClick={() => unsaved.leaveTo(other ?? (() => {}))}>history</button>
      <button onClick={unsaved.reset}>saved</button>
      {unsaved.confirmOpen && (
        <div role="dialog">
          <button onClick={unsaved.keepEditing}>keep</button>
          <button onClick={unsaved.confirmDiscard}>discard</button>
        </div>
      )}
    </div>
  );
}

const typeInto = (text: string) => {
  const input = screen.getByLabelText('Name');
  fireEvent.keyDown(input, { key: 'a' });
  fireEvent.change(input, { target: { value: text } });
};

describe('leaving a form with unsaved changes', () => {
  test('what the form filled by itself before being touched is not a change', () => {
    const leave = vi.fn();
    render(<Harness leave={leave} />);
    fireEvent.click(screen.getByText('fill'));
    fireEvent.click(screen.getByText('back'));
    expect(leave).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  test('something typed asks first; keeping stays, discarding leaves', () => {
    const leave = vi.fn();
    render(<Harness leave={leave} />);
    typeInto('Pump');
    fireEvent.click(screen.getByText('back'));
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    fireEvent.click(screen.getByText('keep'));
    expect(leave).not.toHaveBeenCalled();
    fireEvent.click(screen.getByText('back'));
    fireEvent.click(screen.getByText('discard'));
    expect(leave).toHaveBeenCalledTimes(1);
  });

  test('typed and then put back as it was: nothing to ask', () => {
    const leave = vi.fn();
    render(<Harness leave={leave} />);
    typeInto('Pump');
    typeInto('');
    fireEvent.click(screen.getByText('back'));
    expect(leave).toHaveBeenCalledTimes(1);
  });

  test('a link elsewhere asks the same way and, when discarded, goes there', () => {
    const leave = vi.fn();
    const other = vi.fn();
    render(<Harness leave={leave} other={other} />);
    typeInto('Pump');
    fireEvent.click(screen.getByText('history'));
    fireEvent.click(screen.getByText('discard'));
    expect(other).toHaveBeenCalledTimes(1);
    expect(leave).not.toHaveBeenCalled();
  });

  test('once saved, leaving does not ask', () => {
    const leave = vi.fn();
    render(<Harness leave={leave} />);
    typeInto('Pump');
    act(() => { fireEvent.click(screen.getByText('saved')); });
    fireEvent.click(screen.getByText('back'));
    expect(leave).toHaveBeenCalledTimes(1);
  });
});
