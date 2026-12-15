import { ReactNode, useEffect, useId, useRef } from 'react';
import { FiX } from 'react-icons/fi';
import { IconButton } from '../IconButton';
import { useUiText } from '../../lib/i18n';

export interface ModalProps {
  onClose: () => void;
  // A small label above the title: what kind of thing this dialog is for, for example the catalogue it belongs to.
  eyebrow?: ReactNode;
  // The close button (an X) at the top right, on by default: every dialog can be closed the same way, whatever buttons
  // it has of its own. Beside the title when there is one; with no title it floats at the top right of the content
  // (the text wraps around it). Disabled while the modal is not dismissable (see closeDisabled). Pass false only for a
  // modal that draws its own X in its own header.
  showClose?: boolean;
  // The X greyed out. Defaults to !dismissable (a save in flight); a modal that only refuses Escape and a click
  // outside, while its X stays a deliberate way out, passes false.
  closeDisabled?: boolean;
  // The close button's accessible name. Defaults to "Close" ("Fermer" in French).
  closeLabel?: string;
  // Optional built-in heading + one line of supporting copy: the shape
  // every real confirm/edit modal in the app already hand-rolls itself (an
  // <h3>, sometimes a <p> under it, both inside a p-6 wrapper). Omit both
  // and build your own header inside `children` for anything richer.
  title?: ReactNode;
  description?: ReactNode;
  children?: ReactNode;
  maxWidth?: string;
  zIndex?: string;
  // Escape and a click outside the panel call onClose. Pass false for a modal that must not be dismissed
  // while it works (a save in flight): it then only closes through its own buttons.
  dismissable?: boolean;
  // Accessible name when there is no `title` to point at (a modal that builds its own header).
  ariaLabel?: string;
  // center (default) | sheet: from the bottom of a phone, centered from sm up, as tall as the screen allows and
  // scrolling inside | right: a full height panel on the right (the record beside a list). In both, the children lay
  // out their own header and padding.
  placement?: 'center' | 'sheet' | 'right';
}

// Only the top modal answers Escape and traps Tab, so a confirm opened over an edit modal closes alone instead
// of taking the modal underneath with it. The top one is the last panel in the document: an inner modal sits after
// the one it was opened from, and it stays so even when both mount in the same render (their effects then run
// innermost first, which a list kept in effect order would get backwards).
const MODAL_ATTRIBUTE = 'data-pmg-modal';
const isTopModal = (panel: HTMLElement | null): boolean => {
  const all = document.querySelectorAll(`[${MODAL_ATTRIBUTE}]`);
  return !!panel && all[all.length - 1] === panel;
};

// A layer opened from inside a modal but drawn at the end of the page, over it (the link and YouTube dialogs of the text
// editor, its full screen view, the panel of a time picker), carries this attribute. While the focus is in one, Tab goes
// round inside that layer: the modal used to see the focus outside its panel and pull it back to its first field, so
// with the keyboard those layers could not be filled in nor their Insert reached.
const LAYER_ATTRIBUTE = 'data-pmg-layer';

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

// While any modal is open the page behind it must not scroll with the finger or the wheel (on a phone, dragging in or
// beside the dialog moved the page underneath). Counted, so a modal opened over another one releases the page only
// when the last of them closes.
let scrollLocks = 0;
let overflowBeforeLock = '';
function lockBodyScroll(): () => void {
  if (scrollLocks++ === 0) {
    overflowBeforeLock = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
  }
  return () => {
    if (--scrollLocks === 0) document.body.style.overflow = overflowBeforeLock;
  };
}

const TEXT = { en: { close: 'Close' }, fr: { close: 'Fermer' } };

export function Modal({ onClose, eyebrow, showClose = true, closeDisabled, closeLabel, title, description, children, maxWidth = 'max-w-md', zIndex = 'z-50', dismissable = true, ariaLabel, placement = 'center' }: ModalProps) {
  const tx = useUiText(TEXT);
  const id = useId();
  const titleId = `${id}-title`;
  const descriptionId = `${id}-description`;
  const panelRef = useRef<HTMLDivElement>(null);
  // The latest callbacks, read from the key handler, so a parent that passes a new onClose on every
  // render does not re-register the listener (and does not re-run the focus handling below).
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  const dismissableRef = useRef(dismissable);
  dismissableRef.current = dismissable;

  useEffect(() => lockBodyScroll(), []);

  useEffect(() => {
    const previouslyFocused = document.activeElement as HTMLElement | null;

    // Focus moves into the panel and comes back to where it was when the modal closes. The panel itself
    // takes it, not its first field: a field that opens something on focus (a picker's list) would pop
    // open by itself. A child with autoFocus has already claimed it by now and is left alone.
    const panel = panelRef.current;
    if (panel && !panel.contains(document.activeElement)) panel.focus();

    const onKey = (e: KeyboardEvent) => {
      if (!isTopModal(panelRef.current)) return;
      if (e.key === 'Escape') {
        // A widget inside the modal that used Escape for itself (closing its own list, cancelling an inline edit)
        // marks the event as handled; the modal stays open.
        if (!e.defaultPrevented && dismissableRef.current) onCloseRef.current();
        return;
      }
      if (e.key !== 'Tab' || !panel) return;
      // Tab and Shift+Tab wrap around inside the panel instead of leaving it for the page behind, or inside the layer
      // over it that has the focus (LAYER_ATTRIBUTE).
      const active = document.activeElement;
      const layer = active instanceof Element ? active.closest<HTMLElement>(`[${LAYER_ATTRIBUTE}]`) : null;
      const scope = layer && !panel.contains(layer) ? layer : panel;
      const items = Array.from(scope.querySelectorAll<HTMLElement>(FOCUSABLE));
      if (items.length === 0) { e.preventDefault(); scope.focus(); return; }
      const first = items[0];
      const last = items[items.length - 1];
      if (e.shiftKey && (active === first || active === scope)) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && active === last) { e.preventDefault(); first.focus(); }
      else if (!scope.contains(active)) { e.preventDefault(); first.focus(); }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      if (previouslyFocused && document.contains(previouslyFocused)) previouslyFocused.focus();
    };
  }, []);

  // Selecting text near the modal's edge (mousedown inside the content,
  // mouseup outside it once the drag crosses the boundary) fires a click
  // event whose target is the overlay itself: a plain onClick={onClose}
  // on the overlay would wrongly treat that as an outside click and close
  // the modal mid-selection. Only close when BOTH the press and the release
  // happened directly on the overlay, never when either started inside.
  const pressedOverlay = useRef(false);

  const closeButton = (className: string) => (
    <IconButton aria-label={closeLabel ?? tx.close} onClick={onClose} disabled={closeDisabled ?? !dismissable} className={className}>
      <FiX size={16} />
    </IconButton>
  );

  return (
    <div
      // The overlay scrolls when a modal is taller than the screen (a long list, a small window); the panel centres
      // itself with auto margins, which, unlike items-center, never pushes its top out of reach.
      className={`fixed inset-0 ${zIndex} flex bg-black/40 dark:bg-black/60 backdrop-blur-sm ${
        placement === 'right' ? 'justify-end' : placement === 'sheet' ? 'justify-center items-end sm:items-center p-4' : 'justify-center overflow-y-auto p-4'
      }`}
      onMouseDown={e => { pressedOverlay.current = e.target === e.currentTarget; }}
      onClick={e => { if (dismissable && e.target === e.currentTarget && pressedOverlay.current) onClose(); }}
    >
      <div
        ref={panelRef}
        role="dialog"
        {...{ [MODAL_ATTRIBUTE]: '' }}
        aria-modal="true"
        aria-labelledby={title ? titleId : undefined}
        aria-label={title ? undefined : ariaLabel}
        aria-describedby={description ? descriptionId : undefined}
        tabIndex={-1}
        className={`relative bg-white dark:bg-(--premium-dark-grey) shadow-xl border-gray-100 dark:border-white/10 w-full outline-none ${maxWidth} ${
          placement === 'right'
            ? 'h-full border-l flex flex-col overflow-hidden'
            : placement === 'sheet'
              ? 'rounded-2xl border max-h-[85vh] overflow-y-auto'
              : 'rounded-2xl border my-auto'
        }`}
      >
        <div className={placement === 'right' ? 'flex flex-col h-full min-h-0' : placement === 'sheet' ? '' : 'p-6'}>
          {(eyebrow || (showClose && title)) && (
            <div className={`flex items-start justify-between gap-4 ${description ? 'mb-1' : 'mb-4'}`}>
              <div className="min-w-0">
                {eyebrow && <p className="pmg-eyebrow text-gray-400 dark:text-gray-500 mb-1">{eyebrow}</p>}
                {title && <h3 id={titleId} className="font-heading font-bold text-gray-900 dark:text-gray-100">{title}</h3>}
              </div>
              {showClose && closeButton('-mt-1 -mr-2 shrink-0')}
            </div>
          )}
          {title && !eyebrow && !showClose && (
            // Tight mb-1 when a description follows right under it, a
            // looser mb-4 when the title sits directly above whatever
            // `children` brings (a form, a confirm/cancel row) instead:
            // the same two spacings real modals already split between.
            <h3 id={titleId} className={`font-heading font-bold text-gray-900 dark:text-gray-100 ${description ? 'mb-1' : 'mb-4'}`}>
              {title}
            </h3>
          )}
          {showClose && !title && !eyebrow && closeButton(placement === 'center' ? 'float-right -mt-1 -mr-2 ml-3 relative z-10' : 'absolute top-3 right-3 z-10')}
          {description && <p id={descriptionId} className="text-sm text-gray-500 dark:text-gray-400 mb-3">{description}</p>}
          {children}
        </div>
      </div>
    </div>
  );
}
