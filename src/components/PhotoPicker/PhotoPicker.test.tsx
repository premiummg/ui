import { afterEach, beforeAll, describe, expect, test, vi } from 'vitest';
import { useState } from 'react';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { PhotoPicker } from './PhotoPicker';
import { UiLangProvider } from '../../lib/i18n';

beforeAll(() => {
  // jsdom has no object URLs.
  URL.createObjectURL = vi.fn(() => 'blob:preview');
  URL.revokeObjectURL = vi.fn();
});
afterEach(() => cleanup());

const photo = (name = 'pump.jpg', type = 'image/jpeg', bytes = 10) => new File([new Uint8Array(bytes)], name, { type });
const fileInput = () => document.querySelector('input[type="file"]') as HTMLInputElement;

function Harness(props: { currentSrc?: string | null; onRemoveCurrent?: () => void; onPicked?: (f: File | null) => void; maxSizeMB?: number }) {
  const [file, setFile] = useState<File | null>(null);
  return <PhotoPicker name="Pump Scellant" value={file} onChange={f => { setFile(f); props.onPicked?.(f); }} currentSrc={props.currentSrc} onRemoveCurrent={props.onRemoveCurrent} maxSizeMB={props.maxSizeMB} />;
}

describe('PhotoPicker', () => {
  test('with onUpload it saves at once: shown as picked while it goes up, kept when it fails, dropped once saved', async () => {
    let finish!: () => void;
    const onUpload = vi.fn()
      .mockImplementationOnce(() => Promise.reject(new Error('nope')))
      .mockImplementationOnce(() => new Promise<void>(r => { finish = r; }));
    render(<PhotoPicker name="Pump Scellant" id="pump-photo" onUpload={onUpload} />);
    expect(document.getElementById('pump-photo')).toBe(screen.getByRole('button', { name: 'Choose photo' }));
    const file = photo();
    await userEvent.upload(fileInput(), file);
    expect(onUpload).toHaveBeenCalledWith(file);
    expect(await screen.findByText('Not saved yet')).toBeInTheDocument();
    await userEvent.upload(fileInput(), photo('other.jpg'));
    expect(onUpload).toHaveBeenCalledTimes(2);
    expect(screen.getByRole('button', { name: /Change photo/ })).toBeDisabled();
    finish();
    await vi.waitFor(() => expect(screen.queryByText('Not saved yet')).toBeNull());
  });

  test('an empty frame shows a camera, not initials, and opens the file picker straight away, with no menu and no X', async () => {
    const click = vi.spyOn(HTMLInputElement.prototype, 'click').mockImplementation(() => {});
    render(<Harness />);
    expect(screen.queryByText('PS')).toBeNull();
    expect(screen.getByRole('button', { name: 'Choose photo' }).querySelector('svg')).not.toBeNull();
    await userEvent.click(screen.getByRole('button', { name: 'Choose photo' }));
    expect(click).toHaveBeenCalled();
    expect(screen.queryByRole('menu')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Remove photo' })).toBeNull();
    click.mockRestore();
  });

  test('a picked photo is shown before it is saved, marked as not saved, and the X on its corner takes it back', async () => {
    const onPicked = vi.fn();
    render(<Harness onPicked={onPicked} />);
    const file = photo();
    await userEvent.upload(fileInput(), file);
    expect(onPicked).toHaveBeenLastCalledWith(file);
    expect(screen.getByRole('img', { name: 'Pump Scellant' })).toHaveAttribute('src', 'blob:preview');
    expect(screen.getByText('Not saved yet')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Remove photo' }));
    expect(onPicked).toHaveBeenLastCalledWith(null);
    expect(screen.queryByRole('img')).toBeNull();
  });

  test('a frame with a photo opens a menu to change it or to see it full size', async () => {
    const click = vi.spyOn(HTMLInputElement.prototype, 'click').mockImplementation(() => {});
    render(<Harness currentSrc="/photo.jpg" />);
    const frame = screen.getByRole('button', { name: 'Change photo / View full size' });
    await userEvent.click(frame);
    const menu = screen.getByRole('menu');
    await userEvent.click(within(menu).getByRole('menuitem', { name: 'View full size' }));
    const dialog = await screen.findByRole('dialog');
    expect(dialog.querySelector('img')).toHaveAttribute('src', '/photo.jpg');
    await userEvent.click(within(dialog).getAllByRole('button', { name: 'Close' }).slice(-1)[0]);
    expect(screen.queryByRole('dialog')).toBeNull();

    await userEvent.click(frame);
    await userEvent.click(within(screen.getByRole('menu')).getByRole('menuitem', { name: 'Change photo' }));
    expect(click).toHaveBeenCalled();
    expect(screen.queryByRole('menu')).toBeNull();
    click.mockRestore();
  });

  test('the X shows for the saved photo only when it may be taken off from here', async () => {
    const onRemoveCurrent = vi.fn();
    render(<Harness currentSrc="/photo.jpg" onRemoveCurrent={onRemoveCurrent} />);
    await userEvent.click(screen.getByRole('button', { name: 'Remove photo' }));
    expect(onRemoveCurrent).toHaveBeenCalled();
    cleanup();
    render(<Harness currentSrc="/photo.jpg" />);
    expect(screen.queryByRole('button', { name: 'Remove photo' })).toBeNull();
  });

  test('a photo dragged onto the frame is taken', () => {
    const onPicked = vi.fn();
    render(<Harness onPicked={onPicked} />);
    const file = photo();
    fireEvent.drop(screen.getByRole('button', { name: 'Choose photo' }), { dataTransfer: { files: [file] } });
    expect(onPicked).toHaveBeenCalledWith(file);
  });

  test('a file that is not a photo, or too large, is refused with the reason', () => {
    const onPicked = vi.fn();
    render(<Harness onPicked={onPicked} maxSizeMB={1} />);
    fireEvent.change(fileInput(), { target: { files: [photo('notes.pdf', 'application/pdf')] } });
    expect(screen.getByRole('alert')).toHaveTextContent('notes.pdf is not a photo');
    fireEvent.change(fileInput(), { target: { files: [photo('big.jpg', 'image/jpeg', 2 * 1024 * 1024)] } });
    expect(screen.getByRole('alert')).toHaveTextContent('big.jpg is over 1 MB');
    expect(onPicked).not.toHaveBeenCalled();
  });

  test('speaks French under the French provider', async () => {
    render(<UiLangProvider lang="fr"><Harness currentSrc="/photo.jpg" /></UiLangProvider>);
    await userEvent.click(screen.getByRole('button', { name: 'Changer la photo / Voir en grand' }));
    expect(within(screen.getByRole('menu')).getByRole('menuitem', { name: 'Voir en grand' })).toBeInTheDocument();
  });
});
