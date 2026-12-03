import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { useState } from 'react';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

const toast = vi.fn();
vi.mock('../Toaster', async (importOriginal) => ({ ...(await importOriginal<object>()), useToast: () => ({ toast, dismiss: vi.fn(), toasts: [] }) }));
vi.mock('../../lib/download', () => ({ downloadBlob: vi.fn() }));

import { FileBrowser, type FileBrowserListing, type FileBrowserProps } from './FileBrowser';
import { downloadBlob } from '../../lib/download';
import { UiLangProvider } from '../../lib/i18n';

const ROOT: FileBrowserListing = {
  folderId: null, readOnly: false, canUpload: true, crumbs: [],
  folders: [
    { id: 'f-plans', name: 'Plans', count: 3, canEdit: true, createdByName: 'Dee' },
    { id: 'auto:pos', name: 'Purchase orders', count: 2, readOnly: true, canEdit: false },
  ],
  files: [
    { id: 'file-1', name: 'site.jpg', size: 2048, createdAt: '2026-11-30T10:00:00Z', addedByName: 'Dee', canEdit: true, previewable: true },
    { id: 'file-2', name: 'budget.xlsx', size: 1048576 * 3, createdAt: '2026-11-29T10:00:00Z', addedByName: 'Mo', canEdit: false, previewable: false },
  ],
};
const PLANS: FileBrowserListing = { folderId: 'f-plans', readOnly: false, canUpload: true, crumbs: [{ id: 'f-plans', name: 'Plans' }], folders: [], files: [] };
const POS: FileBrowserListing = { folderId: 'auto:pos', readOnly: true, canUpload: false, crumbs: [{ id: 'auto:pos', name: 'Purchase orders' }], folders: [], files: [] };

let calls: Record<string, ReturnType<typeof vi.fn>>;

// The browser as an app holds it: the folder on screen is state, and opening another reads it.
function Harness({ start = ROOT, props }: { start?: FileBrowserListing; props?: Partial<FileBrowserProps> }) {
  const [listing, setListing] = useState(start);
  return (
    <FileBrowser
      listing={listing}
      loading={false}
      failed={false}
      onOpenFolder={id => setListing(id === 'f-plans' ? PLANS : id === 'auto:pos' ? POS : ROOT)}
      onChanged={calls.onChanged}
      onUploadBatch={calls.onUploadBatch}
      getFile={calls.getFile}
      getZip={calls.getZip}
      createFolder={calls.createFolder}
      rename={calls.rename}
      move={calls.move}
      loadFolderTree={calls.loadFolderTree}
      folderSummary={calls.folderSummary}
      remove={calls.remove}
      {...props}
    />
  );
}

const card = () => screen.getByRole('heading', { name: 'Attachments' }).closest('.relative')!;
const mb = (name: string, size: number) => { const f = new File(['x'], name); Object.defineProperty(f, 'size', { value: size * 1024 * 1024 }); return f; };

beforeEach(() => {
  vi.clearAllMocks();
  URL.createObjectURL = vi.fn(() => 'blob:preview');
  URL.revokeObjectURL = vi.fn();
  calls = {
    onChanged: vi.fn(), onUploadBatch: vi.fn(async (b: { files: File[] }) => ({ files: b.files.length, folders: 0 })),
    getFile: vi.fn(async () => new Blob(['x'], { type: 'image/jpeg' })), getZip: vi.fn(async () => ({ blob: new Blob(['z']), fileName: 'all.zip' })),
    createFolder: vi.fn(async () => {}), rename: vi.fn(async () => {}), move: vi.fn(async () => {}),
    loadFolderTree: vi.fn(async () => [{ id: 'f-plans', parentId: null, name: 'Plans' }]),
    folderSummary: vi.fn(async () => ({ files: 12, folders: 2, canDelete: true })), remove: vi.fn(async () => {}),
  };
});
afterEach(() => cleanup());

describe('FileBrowser', () => {
  test('folders first, the read-only ones marked, then files with size and who added them; no path line at the top', () => {
    render(<Harness />);
    expect(screen.getByText('Automatic')).toBeInTheDocument();
    expect(screen.getByText('3 items')).toBeInTheDocument();
    expect(screen.getByText('3.0 MB')).toBeInTheDocument();
    expect(screen.queryByRole('navigation')).toBeNull();
    expect(screen.queryByText('Drag files or folders here, or click to pick files')).toBeNull();
  });

  test('each file shows the icon of its kind', () => {
    const { container } = render(<Harness />);
    expect(container.querySelector('[data-kind="image"]')).toBeInTheDocument();
    expect(container.querySelector('[data-kind="spreadsheet"]')).toBeInTheDocument();
  });

  test('an empty folder offers the drop zone and the path back; a read-only one offers nothing to change', async () => {
    render(<Harness />);
    await userEvent.click(screen.getByRole('button', { name: 'Open Plans' }));
    expect(screen.getByText('Drag files or folders here, or click to pick files')).toBeInTheDocument();
    await userEvent.click(within(screen.getByRole('navigation')).getByRole('button', { name: 'Attachments' }));
    await userEvent.click(screen.getByRole('button', { name: 'Open Purchase orders' }));
    expect(screen.getByText('Read only: these are changed where they come from.')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Upload files/ })).toBeNull();
  });

  test('dropped on the card into the folder on screen, on a folder row into that folder, never into a read-only one', async () => {
    render(<Harness />);
    const file = new File(['x'], 'a.pdf');
    const dt = { types: ['Files'], files: [file] };
    fireEvent.dragEnter(card(), { dataTransfer: dt });
    expect(screen.getByText('Drop to upload to Attachments')).toBeInTheDocument();
    fireEvent.drop(card(), { dataTransfer: dt });
    await waitFor(() => expect(calls.onUploadBatch).toHaveBeenLastCalledWith({ files: [file], paths: undefined, emptyFolders: undefined, folderId: null }));

    fireEvent.dragEnter(card(), { dataTransfer: dt });
    fireEvent.dragEnter(screen.getByText('Plans').closest('tr')!, { dataTransfer: dt });
    expect(screen.getByText('Drop to upload to Plans')).toBeInTheDocument();
    fireEvent.drop(screen.getByText('Plans').closest('tr')!, { dataTransfer: dt });
    await waitFor(() => expect(calls.onUploadBatch).toHaveBeenLastCalledWith(expect.objectContaining({ folderId: 'f-plans' })));

    fireEvent.dragEnter(card(), { dataTransfer: dt });
    fireEvent.dragEnter(screen.getByText('Purchase orders').closest('tr')!, { dataTransfer: dt });
    expect(screen.getByText('Drop to upload to Attachments')).toBeInTheDocument();
  });

  test('a dropped folder keeps its folders and its empty ones', async () => {
    render(<Harness />);
    const plan = new File(['p'], 'plan.pdf');
    const photo = new File(['f'], 'photo.jpg');
    const fileEntry = (file: File, fullPath: string) => ({ isFile: true, isDirectory: false, name: file.name, fullPath, file: (ok: (f: File) => void) => ok(file) });
    const dirEntry = (fullPath: string, children: unknown[]) => {
      let given = false;
      return { isFile: false, isDirectory: true, name: fullPath, fullPath, createReader: () => ({ readEntries: (ok: (l: unknown[]) => void) => { ok(given ? [] : children); given = true; } }) };
    };
    const site = dirEntry('/Site', [fileEntry(plan, '/Site/plan.pdf'), dirEntry('/Site/Day 1', [fileEntry(photo, '/Site/Day 1/photo.jpg')]), dirEntry('/Site/Empty', [])]);
    fireEvent.drop(card(), { dataTransfer: { types: ['Files'], files: [], items: [{ kind: 'file', webkitGetAsEntry: () => site }] } });
    await waitFor(() => expect(calls.onUploadBatch).toHaveBeenCalledWith({ files: [plan, photo], paths: ['Site/plan.pdf', 'Site/Day 1/photo.jpg'], emptyFolders: ['Site/Empty'], folderId: null }));
    expect(toast).toHaveBeenCalledWith('2 files uploaded', 'success');
    expect(calls.onChanged).toHaveBeenCalled();
  });

  test('batches of at most 20 files and 100 MB; files over the limit left out; a failed batch says how much went up', async () => {
    calls.onUploadBatch.mockResolvedValueOnce({ files: 2 }).mockRejectedValueOnce({ response: { data: { error: 'Storage is full' } } });
    render(<Harness />);
    const files = [mb('a.pdf', 40), mb('b.pdf', 40), mb('c.pdf', 40), mb('huge.zip', 60)];
    fireEvent.drop(card(), { dataTransfer: { types: ['Files'], files } });
    await waitFor(() => expect(calls.onUploadBatch).toHaveBeenCalledTimes(2));
    expect(calls.onUploadBatch.mock.calls[0][0].files).toEqual([files[0], files[1]]);
    expect(calls.onUploadBatch.mock.calls[1][0].files).toEqual([files[2]]);
    expect(toast).toHaveBeenCalledWith('Not uploaded, over 50 MB: huge.zip', 'error');
    await waitFor(() => expect(toast).toHaveBeenCalledWith('2 of 3 files uploaded. The rest did not go up: Storage is full', 'error'));
  });

  test('a second drop while one is going up waits', async () => {
    let finish!: () => void;
    calls.onUploadBatch.mockImplementation(() => new Promise(r => { finish = () => r({ files: 1 }); }));
    render(<Harness />);
    const dt = { types: ['Files'], files: [new File(['x'], 'a.pdf')] };
    fireEvent.drop(card(), { dataTransfer: dt });
    await waitFor(() => expect(calls.onUploadBatch).toHaveBeenCalledTimes(1));
    fireEvent.drop(card(), { dataTransfer: dt });
    await waitFor(() => expect(toast).toHaveBeenCalledWith('Wait for the upload in progress to finish.', 'info'));
    finish();
    expect(calls.onUploadBatch).toHaveBeenCalledTimes(1);
  });

  test('while the next folder opens, nothing acts on the one still on screen', async () => {
    render(<Harness props={{ loading: true }} />);
    for (const name of [/New folder/, /Upload files/, /Upload folder/, /Download all/]) expect(screen.getByRole('button', { name })).toBeDisabled();
    fireEvent.drop(card(), { dataTransfer: { types: ['Files'], files: [new File(['x'], 'a.pdf')] } });
    await waitFor(() => expect(toast).toHaveBeenCalledWith('Wait for the folder to open, then drop the files again.', 'info'));
    expect(calls.onUploadBatch).not.toHaveBeenCalled();
  });

  test('for somebody who cannot upload, a dropped file is not opened by the browser either', () => {
    render(<Harness start={{ ...ROOT, canUpload: false }} />);
    const drop = new Event('drop', { bubbles: true, cancelable: true });
    Object.defineProperty(drop, 'dataTransfer', { value: { types: ['Files'], files: [] } });
    card().dispatchEvent(drop);
    expect(drop.defaultPrevented).toBe(true);
    expect(calls.onUploadBatch).not.toHaveBeenCalled();
  });

  test('an image opens in place; a file that cannot be previewed downloads', async () => {
    render(<Harness />);
    await userEvent.click(screen.getByRole('button', { name: 'Preview: site.jpg' }));
    expect(calls.getFile).toHaveBeenCalledWith(ROOT.files[0], true);
    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByRole('img', { name: 'site.jpg' })).toHaveAttribute('src', 'blob:preview');
    await userEvent.click(within(dialog).getAllByRole('button', { name: 'Close' }).slice(-1)[0]);
    await userEvent.click(screen.getByRole('button', { name: 'Download: budget.xlsx' }));
    await waitFor(() => expect(downloadBlob).toHaveBeenCalledWith(expect.any(Blob), 'budget.xlsx'));
  });

  test('an image open in the preview goes to the others of the folder, with the buttons or the arrow keys', async () => {
    const pics = ['a.jpg', 'b.png', 'plan.pdf', 'c.webp'].map((name, i) => ({ id: `p${i}`, name, size: 10, createdAt: '2026-11-30', addedByName: 'Dee', canEdit: false, previewable: true }));
    render(<Harness start={{ ...ROOT, folders: [], files: pics }} />);
    await userEvent.click(screen.getByRole('button', { name: 'Preview: a.jpg' }));
    const dialog = await screen.findByRole('dialog');
    // The PDF is not one of the images gone through.
    expect(within(dialog).getByText('1 of 3')).toBeInTheDocument();
    expect(within(dialog).getByRole('button', { name: 'Previous image' })).toBeDisabled();
    await userEvent.click(within(dialog).getByRole('button', { name: 'Next image' }));
    await waitFor(() => expect(within(screen.getByRole('dialog')).getByText('2 of 3')).toBeInTheDocument());
    expect(calls.getFile).toHaveBeenLastCalledWith(pics[1], true);
    fireEvent.keyDown(window, { key: 'ArrowRight' });
    await waitFor(() => expect(within(screen.getByRole('dialog')).getByText('3 of 3')).toBeInTheDocument());
    expect(within(screen.getByRole('dialog')).getByRole('button', { name: 'Next image' })).toBeDisabled();
    fireEvent.keyDown(window, { key: 'ArrowLeft' });
    await waitFor(() => expect(within(screen.getByRole('dialog')).getByText('2 of 3')).toBeInTheDocument());
  });

  test('a new folder is named in a labelled box; deleting a folder says what goes with it', async () => {
    render(<Harness />);
    await userEvent.click(screen.getByRole('button', { name: /New folder/ }));
    await userEvent.type(screen.getByLabelText(/Folder name/), 'Contracts');
    await userEvent.click(screen.getByRole('button', { name: 'Create' }));
    expect(calls.createFolder).toHaveBeenCalledWith('Contracts', null);

    await userEvent.click(within(screen.getByText('Plans').closest('tr')!).getByRole('button', { name: 'Delete' }));
    expect(await screen.findByText('It takes 12 files and 2 folders with it, for good.')).toBeInTheDocument();
    await userEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Delete' }));
    await waitFor(() => expect(calls.remove).toHaveBeenCalledWith({ kind: 'folder', item: ROOT.folders[0] }));
  });

  test('a folder the person may not delete says so, and the dialog still closes', async () => {
    calls.folderSummary.mockResolvedValueOnce({ files: 3, folders: 0, canDelete: false });
    render(<Harness />);
    await userEvent.click(within(screen.getByText('Plans').closest('tr')!).getByRole('button', { name: 'Delete' }));
    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByText(/only an admin or manager can delete it/)).toBeInTheDocument();
    expect(within(dialog).getByRole('button', { name: 'Delete' })).toBeDisabled();
    await userEvent.click(within(dialog).getByRole('button', { name: 'Cancel' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(calls.remove).not.toHaveBeenCalled();
  });

  test('Move to starts with nothing picked, and the folder it is already in cannot be picked', async () => {
    render(<Harness />);
    await userEvent.click(within(screen.getByText('site.jpg').closest('tr')!).getByRole('button', { name: 'Move to…' }));
    const dialog = await screen.findByRole('dialog');
    const moveHere = within(dialog).getByRole('button', { name: 'Move here' });
    expect(moveHere).toBeDisabled();
    expect(within(dialog).getByRole('radio', { name: /Top level/ })).toBeDisabled();
    await userEvent.click(await within(dialog).findByRole('radio', { name: /Plans/ }));
    await userEvent.click(moveHere);
    expect(calls.move).toHaveBeenCalledWith({ kind: 'file', item: ROOT.files[0] }, 'f-plans');
  });

  test('the whole set downloads as one ZIP', async () => {
    render(<Harness />);
    await userEvent.click(screen.getByRole('button', { name: /Download all/ }));
    expect(calls.getZip).toHaveBeenCalledWith(null, 'Attachments');
    await waitFor(() => expect(downloadBlob).toHaveBeenCalledWith(expect.any(Blob), 'all.zip'));
  });

  test('speaks French under the French provider, and a label can be changed', () => {
    render(<UiLangProvider lang="fr"><Harness props={{ labels: { title: 'Documents' } }} /></UiLangProvider>);
    expect(screen.getByRole('heading', { name: 'Documents' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Nouveau dossier/ })).toBeInTheDocument();
  });
});
