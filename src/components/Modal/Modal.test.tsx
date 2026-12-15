import { describe, expect, test, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { createPortal } from 'react-dom';
import { Modal } from './Modal';
import { usePopover } from '../../hooks/usePopover';

describe('Modal', () => {
  test('renders children', () => {
    render(<Modal onClose={() => {}}>content</Modal>);
    expect(screen.getByText('content')).toBeInTheDocument();
  });

  test('clicking the backdrop calls onClose', async () => {
    const onClose = vi.fn();
    const { container } = render(
      <Modal onClose={onClose}>
        <div data-testid="panel">content</div>
      </Modal>,
    );
    await userEvent.click(container.firstChild as Element);
    expect(onClose).toHaveBeenCalled();
  });

  test('clicking inside the panel does not call onClose', async () => {
    const onClose = vi.fn();
    render(<Modal onClose={onClose}>content</Modal>);
    await userEvent.click(screen.getByText('content'));
    expect(onClose).not.toHaveBeenCalled();
  });

  test('a text selection dragged from the panel out past the backdrop does not call onClose', () => {
    const onClose = vi.fn();
    const { container } = render(
      <Modal onClose={onClose}>
        <div data-testid="panel">selectable content</div>
      </Modal>,
    );
    const overlay = container.firstChild as Element;
    const panel = screen.getByTestId('panel');
    fireEvent.mouseDown(panel);
    fireEvent.click(overlay);
    expect(onClose).not.toHaveBeenCalled();
  });

  test('pressing Escape calls onClose', async () => {
    const onClose = vi.fn();
    render(<Modal onClose={onClose}>content</Modal>);
    await userEvent.keyboard('{Escape}');
    expect(onClose).toHaveBeenCalled();
  });

  test('renders title and description, and still renders children under them', () => {
    render(
      <Modal onClose={() => {}} title="Delete this employee?" description="This cannot be undone.">
        <button>Delete</button>
      </Modal>,
    );
    expect(screen.getByText('Delete this employee?')).toBeInTheDocument();
    expect(screen.getByText('This cannot be undone.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Delete' })).toBeInTheDocument();
  });

  test('title alone (no description) gets the looser bottom margin', () => {
    render(<Modal onClose={() => {}} title="Manage Companies" showClose={false} />);
    expect(screen.getByText('Manage Companies').className).toContain('mb-4');
  });

  test('title with a description gets the tighter bottom margin', () => {
    render(<Modal onClose={() => {}} title="Delete this?" description="No undo." showClose={false} />);
    expect(screen.getByText('Delete this?').className).toContain('mb-1');
  });

  test('is a named modal dialog', () => {
    render(<Modal onClose={() => {}} title="Delete this?" description="No undo." />);
    const dialog = screen.getByRole('dialog', { name: 'Delete this?' });
    expect(dialog).toHaveAttribute('aria-modal', 'true');
    expect(dialog).toHaveAccessibleDescription('No undo.');
  });

  test('without a title it takes the ariaLabel', () => {
    render(<Modal onClose={() => {}} ariaLabel="Custom form" />);
    expect(screen.getByRole('dialog', { name: 'Custom form' })).toBeInTheDocument();
  });

  test('focus moves in, wraps with Tab, and returns to the opener on close', async () => {
    function Host() {
      const [open, setOpen] = useState(false);
      return (
        <>
          <button onClick={() => setOpen(true)}>open</button>
          {open && <Modal onClose={() => setOpen(false)} showClose={false}><button>first</button><button>last</button></Modal>}
        </>
      );
    }
    render(<Host />);
    const opener = screen.getByRole('button', { name: 'open' });
    await userEvent.click(opener);
    expect(screen.getByRole('dialog')).toHaveFocus();
    await userEvent.tab();
    expect(screen.getByRole('button', { name: 'first' })).toHaveFocus();
    await userEvent.tab();
    expect(screen.getByRole('button', { name: 'last' })).toHaveFocus();
    await userEvent.tab();
    expect(screen.getByRole('button', { name: 'first' })).toHaveFocus();
    await userEvent.keyboard('{Escape}');
    expect(opener).toHaveFocus();
  });

  // The link dialog of the editor, a time picker: opened from inside the modal, drawn at the end of the page. The modal
  // used to pull the focus back to its own first field on the first Tab, so they could not be filled in by keyboard.
  test('Tab goes round inside a layer drawn over the modal, not back to the modal', async () => {
    function Layer() {
      return createPortal(
        <div data-pmg-layer="">
          <input aria-label="Web address" />
          <input aria-label="Text to show" />
          <button>Insert</button>
        </div>,
        document.body,
      );
    }
    render(<Modal onClose={() => {}} showClose={false}><button>save</button><Layer /></Modal>);
    screen.getByLabelText('Web address').focus();
    await userEvent.tab();
    expect(screen.getByLabelText('Text to show')).toHaveFocus();
    await userEvent.tab();
    expect(screen.getByRole('button', { name: 'Insert' })).toHaveFocus();
    await userEvent.tab();
    expect(screen.getByLabelText('Web address')).toHaveFocus();
  });

  test('only the top modal answers Escape', async () => {
    const outer = vi.fn();
    const inner = vi.fn();
    render(<Modal onClose={outer}>under</Modal>);
    render(<Modal onClose={inner}>over</Modal>);
    await userEvent.keyboard('{Escape}');
    expect(inner).toHaveBeenCalledTimes(1);
    expect(outer).not.toHaveBeenCalled();
  });

  test('a modal opened inside another in the same render is the one that answers Escape', async () => {
    const outer = vi.fn();
    const inner = vi.fn();
    render(<Modal onClose={outer}>under<Modal onClose={inner}>over</Modal></Modal>);
    await userEvent.keyboard('{Escape}');
    expect(inner).toHaveBeenCalledTimes(1);
    expect(outer).not.toHaveBeenCalled();
  });

  test('an Escape a widget inside already used for itself does not close the modal', async () => {
    const onClose = vi.fn();
    const onEscape = vi.fn();
    render(
      <Modal onClose={onClose}>
        <input aria-label="Name" onKeyDown={(e) => { if (e.key === 'Escape') { e.preventDefault(); onEscape(); } }} />
      </Modal>,
    );
    await userEvent.type(screen.getByLabelText('Name'), '{Escape}');
    expect(onEscape).toHaveBeenCalled();
    expect(onClose).not.toHaveBeenCalled();
  });

  test('dismissable={false} ignores Escape and the backdrop', async () => {
    const onClose = vi.fn();
    const { container } = render(<Modal onClose={onClose} dismissable={false}>x</Modal>);
    await userEvent.keyboard('{Escape}');
    await userEvent.click(container.firstChild as Element);
    expect(onClose).not.toHaveBeenCalled();
  });

  test('Escape closes an open popover inside the modal and leaves the modal (and its form) open', async () => {
    function WithPopover() {
      const { open, setOpen } = usePopover();
      return (
        <div>
          <button onClick={() => setOpen(true)}>open picker</button>
          {open && <div>picker list</div>}
        </div>
      );
    }
    const onClose = vi.fn();
    render(<Modal onClose={onClose}><WithPopover /></Modal>);
    await userEvent.click(screen.getByText('open picker'));
    expect(screen.getByText('picker list')).toBeInTheDocument();

    await userEvent.keyboard('{Escape}');
    expect(screen.queryByText('picker list')).not.toBeInTheDocument();
    expect(onClose).not.toHaveBeenCalled();

    // with nothing left open, the next Escape is the modal's own
    await userEvent.keyboard('{Escape}');
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  test('the page behind does not scroll while a modal is open, and is released when the last one closes', () => {
    document.body.style.overflow = '';
    const first = render(<Modal onClose={() => {}}>one</Modal>);
    expect(document.body.style.overflow).toBe('hidden');
    const second = render(<Modal onClose={() => {}}>two</Modal>);
    first.unmount();
    expect(document.body.style.overflow).toBe('hidden');
    second.unmount();
    expect(document.body.style.overflow).toBe('');
  });

  test('the overlay scrolls, so a modal taller than the screen can still be reached', () => {
    const { container } = render(<Modal onClose={() => {}}>tall</Modal>);
    expect(container.firstChild).toHaveClass('overflow-y-auto');
  });
  test('every modal has an X that closes it, titled or not', () => {
    const onClose = vi.fn();
    const { unmount } = render(<Modal onClose={onClose} title="Edit">form</Modal>);
    fireEvent.click(screen.getByRole('button', { name: 'Close' }));
    expect(onClose).toHaveBeenCalledTimes(1);
    unmount();
    render(<Modal onClose={onClose} ariaLabel="Photo">own header</Modal>);
    fireEvent.click(screen.getByRole('button', { name: 'Close' }));
    expect(onClose).toHaveBeenCalledTimes(2);
  });
  test('the X is disabled while the modal is not dismissable, and showClose={false} leaves it to the modal own header', () => {
    const { unmount } = render(<Modal onClose={() => {}} title="Saving" dismissable={false}>x</Modal>);
    expect(screen.getByRole('button', { name: 'Close' })).toBeDisabled();
    unmount();
    render(<Modal onClose={() => {}} title="Own X" showClose={false}>x</Modal>);
    expect(screen.queryByRole('button', { name: 'Close' })).not.toBeInTheDocument();
  });
});
