import { useEffect, useRef, useState } from 'react';
import { FiCamera, FiImage, FiMaximize2, FiX } from 'react-icons/fi';
import { useUiText } from '../../lib/i18n';
import { usePopover } from '../../hooks/usePopover';
import { usePopoverSide } from '../../hooks/usePopoverSide';
import { initials } from '../../lib/initials';
import { IconButton } from '../IconButton';
import { Modal } from '../Modal';
import { Button } from '../Button';
import { MenuPanel } from '../OverflowMenu/OverflowMenu';
import { StatusBadge } from '../StatusBadge';
import { FieldError } from '../FieldError';

export interface PhotoPickerLabels {
  // Over an empty frame, and the item of the menu that picks another photo.
  choose: string;
  change: string;
  // The item of the menu that opens the photo large, and the button that closes it.
  view: string;
  close: string;
  // The X on the corner of the photo: takes the picked photo back (or the saved one, with onRemoveCurrent).
  remove: string;
  // Under the frame: what may be picked.
  hint: string;
  // Over the frame while a photo is dragged on it.
  drop: string;
  // A photo that was picked and not saved yet.
  notSaved: string;
  wrongType: (name: string) => string;
  tooLarge: (name: string, mb: number) => string;
}

export interface PhotoPickerProps {
  // The photo picked and not saved yet (a form that saves it later), or null.
  value?: File | null;
  onChange?: (file: File | null) => void;
  // Saves the photo as soon as it is picked, instead of value and onChange: it is shown as picked while it goes up, then
  // dropped when it resolves (the caller shows the saved one through currentSrc). When it throws, the picked photo stays
  // so another can be tried; the caller says why.
  onUpload?: (file: File) => Promise<void>;
  // On the frame, for a FormLabel's htmlFor.
  id?: string;
  // The photo already saved, shown until another is picked.
  currentSrc?: string | null;
  // Give this when the saved photo may be taken off from here: the X then also shows for it.
  onRemoveCurrent?: () => void;
  // Whose or what photo it is: the image's alt text, and the initials when there is none.
  name: string;
  // A person's photo is round; equipment and other things are a rounded square.
  shape?: 'circle' | 'tile';
  // The frame's side in pixels.
  size?: number;
  maxSizeMB?: number;
  // Saving: nothing can be picked or taken off meanwhile.
  busy?: boolean;
  labels?: Partial<PhotoPickerLabels>;
  className?: string;
}

const ACCEPT = 'image/jpeg,image/png,image/webp,image/gif';

const TEXT: { en: PhotoPickerLabels; fr: PhotoPickerLabels } = {
  en: {
    choose: 'Choose photo',
    change: 'Change photo',
    view: 'View full size',
    close: 'Close',
    remove: 'Remove photo',
    hint: 'JPG, PNG, WebP or GIF. Click the frame or drag a photo onto it.',
    drop: 'Drop the photo',
    notSaved: 'Not saved yet',
    wrongType: name => `${name} is not a photo (JPG, PNG, WebP or GIF).`,
    tooLarge: (name, mb) => `${name} is over ${mb} MB.`,
  },
  fr: {
    choose: 'Choisir une photo',
    change: 'Changer la photo',
    view: 'Voir en grand',
    close: 'Fermer',
    remove: 'Retirer la photo',
    hint: 'JPG, PNG, WebP ou GIF. Cliquez sur le cadre ou glissez-y une photo.',
    drop: 'Déposez la photo',
    notSaved: 'Pas encore enregistrée',
    wrongType: name => `${name} n'est pas une photo (JPG, PNG, WebP ou GIF).`,
    tooLarge: (name, mb) => `${name} dépasse ${mb} Mo.`,
  },
};

// Picks one photo and shows it before it is saved: the photo picked, else the one already saved, else the initials.
// An empty frame opens the file picker when clicked; a frame with a photo opens a menu to change it or see it full size.
// A photo can also be dragged onto the frame, and the X on its corner takes it off. It never saves anything itself: the
// caller sends `value` when it saves (a form), or sends it at once in onChange (a page that saves as soon as one is picked).
export function PhotoPicker({
  value: valueIn, onChange: onChangeIn, onUpload, id, currentSrc, onRemoveCurrent, name, shape = 'circle', size = 128, maxSizeMB = 10,
  busy: busyIn = false, labels, className = '',
}: PhotoPickerProps) {
  const tx = { ...useUiText(TEXT), ...labels };
  // Saved at once (onUpload): the picked photo and the saving are kept here.
  const [uploading, setUploading] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);
  const value = onUpload ? uploading : (valueIn ?? null);
  const busy = busyIn || saving;
  async function onChange(file: File | null) {
    if (!onUpload) { onChangeIn?.(file); return; }
    setUploading(file);
    if (!file) return;
    setSaving(true);
    try {
      await onUpload(file);
      setUploading(null);
    } catch {
      // The caller said why; the picked photo stays shown so another one can be tried.
    } finally {
      setSaving(false);
    }
  }
  const input = useRef<HTMLInputElement>(null);
  const frame = useRef<HTMLButtonElement>(null);
  const { open: menuOpen, setOpen: setMenuOpen, ref: menuRef } = usePopover<HTMLDivElement>();
  const { side, panelRef } = usePopoverSide(menuOpen, menuRef, 'left');
  const [viewing, setViewing] = useState(false);
  const [over, setOver] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [brokenSrc, setBrokenSrc] = useState<string | null>(null);

  // A preview of the picked file, released when it changes or the picker goes.
  useEffect(() => {
    if (!value) { setPreview(null); return; }
    const url = URL.createObjectURL(value);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [value]);

  function take(list: FileList | null) {
    const file = list?.[0];
    if (!file) return;
    if (!ACCEPT.split(',').includes(file.type.toLowerCase())) { setError(tx.wrongType(file.name)); return; }
    if (file.size > maxSizeMB * 1024 * 1024) { setError(tx.tooLarge(file.name, maxSizeMB)); return; }
    setError(null);
    onChange(file);
  }

  const shown = preview ?? (currentSrc && brokenSrc !== currentSrc ? currentSrc : null);
  const hasPhoto = !!shown;
  const round = shape === 'circle' ? 'rounded-full' : 'rounded-2xl';
  const canRemove = !busy && (!!value || (!!currentSrc && !!onRemoveCurrent));

  // From the menu: the item unmounts with it, so the focus goes back to the frame.
  function pickAnother() {
    setMenuOpen(false);
    frame.current?.focus();
    input.current?.click();
  }
  function viewLarge() {
    setMenuOpen(false);
    setViewing(true);
  }

  return (
    <div className={`flex flex-wrap items-center gap-5 ${className}`}>
      <div ref={menuRef} className="relative shrink-0" style={{ width: size, height: size }}>
        <button
          ref={frame}
          id={id}
          type="button"
          disabled={busy}
          onClick={() => (hasPhoto ? setMenuOpen(o => !o) : input.current?.click())}
          onDragOver={e => { e.preventDefault(); if (!busy) setOver(true); }}
          onDragLeave={() => setOver(false)}
          onDrop={e => { e.preventDefault(); setOver(false); if (!busy) take(e.dataTransfer.files); }}
          aria-label={hasPhoto ? `${tx.change} / ${tx.view}` : tx.choose}
          aria-haspopup={hasPhoto ? 'menu' : undefined}
          aria-expanded={hasPhoto ? menuOpen : undefined}
          className={`group relative h-full w-full overflow-hidden ${round} border-2 transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--premium-red) disabled:cursor-wait ${
            over ? 'border-(--premium-red) border-dashed' : hasPhoto ? 'border-transparent' : 'border-dashed border-gray-300 dark:border-white/20 hover:border-gray-400 dark:hover:border-white/30'
          } bg-gray-50 dark:bg-white/5 cursor-pointer`}
        >
          {shown ? (
            <img src={shown} alt={name} onError={() => { if (!preview && currentSrc) setBrokenSrc(currentSrc); }} className="h-full w-full object-cover" />
          ) : (
            <span className="flex h-full w-full items-center justify-center text-gray-400 dark:text-gray-500">
              {name.trim()
                ? <span className="font-heading text-2xl font-black text-gray-500 dark:text-gray-400">{initials(name)}</span>
                : <FiImage size={size / 4} aria-hidden="true" />}
            </span>
          )}
          {/* What a click does, over the frame while the pointer is on it (or a photo is dragged onto it). */}
          <span
            aria-hidden="true"
            className={`absolute inset-0 flex flex-col items-center justify-center gap-1 bg-black/50 px-2 text-center text-xs font-semibold text-white transition ${over ? 'opacity-100' : 'opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100'}`}
          >
            <FiCamera size={18} />
            {over ? tx.drop : hasPhoto ? tx.change : tx.choose}
          </span>
        </button>

        {/* The X on the corner: takes the picked photo back, or the saved one when the caller allows it. */}
        {hasPhoto && canRemove && (
          <IconButton
            aria-label={tx.remove}
            size="xs"
            onClick={() => { setError(null); setMenuOpen(false); if (value) onChange(null); else onRemoveCurrent?.(); }}
            className={`absolute ${shape === 'circle' ? 'top-0 right-0' : '-top-2 -right-2'} rounded-full! bg-white text-gray-600! shadow-md ring-1 ring-gray-200 hover:bg-gray-50! dark:bg-(--premium-steel-grey) dark:text-gray-200! dark:ring-white/20`}
          >
            <FiX />
          </IconButton>
        )}

        {menuOpen && (
          <MenuPanel
            menuRoles
            side={side}
            panelRef={panelRef}
            className="w-56"
            items={[
              { icon: FiCamera, label: tx.change, onClick: pickAnother },
              { icon: FiMaximize2, label: tx.view, onClick: viewLarge },
            ]}
            onPick={it => it.onClick()}
          />
        )}
      </div>

      <div className="min-w-0 flex-1 space-y-1.5">
        {value && <StatusBadge tone="attention" label={tx.notSaved} />}
        <p className="text-xs text-gray-500 dark:text-gray-400">{tx.hint}</p>
        <FieldError message={error ?? undefined} className="text-xs text-(--premium-red)" />
      </div>

      <input
        ref={input}
        type="file"
        accept={ACCEPT}
        className="sr-only"
        tabIndex={-1}
        aria-hidden="true"
        onChange={e => { take(e.target.files); e.target.value = ''; }}
      />

      {viewing && shown && (
        <Modal onClose={() => setViewing(false)} ariaLabel={name || tx.view} maxWidth="max-w-lg">
          <div className="p-4">
            <img src={shown} alt={name} className="mx-auto max-h-[70vh] w-full rounded-xl object-contain" />
            {name && <p className="mt-3 text-center font-heading text-sm font-semibold text-gray-900 dark:text-gray-100">{name}</p>}
            <div className="mt-4 flex justify-end">
              <Button variant="secondary" onClick={() => setViewing(false)}>{tx.close}</Button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
