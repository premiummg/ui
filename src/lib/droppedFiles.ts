// What was dropped from the computer, folders included: each file with its place inside what was dropped
// ("Plans/Electrical/plan.pdf"), and the folders with nothing in them. The browser hands a dropped folder as an entry to
// walk; a plain file is its own name. Read the entries before anything is awaited: the browser empties the drop after
// the event.

export interface DroppedFile { file: File; path: string }
export interface Dropped { files: DroppedFile[]; emptyFolders: string[] }

interface Entry { isFile: boolean; isDirectory: boolean; name: string; fullPath: string }
interface FileEntry extends Entry { file: (ok: (f: File) => void, fail: (e: unknown) => void) => void }
interface DirEntry extends Entry { createReader: () => { readEntries: (ok: (list: Entry[]) => void, fail: (e: unknown) => void) => void } }

const relative = (fullPath: string) => fullPath.replace(/^\/+/, '');

async function walk(entry: Entry, out: Dropped): Promise<void> {
  if (entry.isFile) {
    const file = await new Promise<File>((ok, fail) => (entry as FileEntry).file(ok, fail));
    out.files.push({ file, path: relative(entry.fullPath) || file.name });
    return;
  }
  if (!entry.isDirectory) return;
  const reader = (entry as DirEntry).createReader();
  const children: Entry[] = [];
  // A folder is read in batches (100 at a time in Chrome) until a batch comes back empty.
  for (;;) {
    const batch = await new Promise<Entry[]>((ok, fail) => reader.readEntries(ok, fail));
    if (!batch.length) break;
    children.push(...batch);
  }
  if (!children.length) { out.emptyFolders.push(relative(entry.fullPath)); return; }
  for (const child of children) await walk(child, out);
}

export function readDropped(dt: DataTransfer): Promise<Dropped> {
  // Taken now, while the drop is still there.
  const entries = Array.from(dt.items ?? [])
    .filter(item => item.kind === 'file')
    .map(item => (typeof item.webkitGetAsEntry === 'function' ? (item.webkitGetAsEntry() as unknown as Entry | null) : null))
    .filter((e): e is Entry => e !== null);
  const plain = Array.from(dt.files ?? []);
  return (async () => {
    // A browser that cannot walk folders gives the files as they are.
    if (!entries.length) return { files: plain.map(file => ({ file, path: file.name })), emptyFolders: [] };
    const out: Dropped = { files: [], emptyFolders: [] };
    for (const entry of entries) await walk(entry, out);
    return out;
  })();
}

// Files picked with a folder picker (<input webkitdirectory>) carry their place in webkitRelativePath.
export function pickedFolder(list: FileList | null): Dropped {
  const files = Array.from(list ?? []);
  return { files: files.map(file => ({ file, path: (file as File & { webkitRelativePath?: string }).webkitRelativePath || file.name })), emptyFolders: [] };
}
