import { useCallback, useRef, useState } from 'react';

// Whether a whole-page form holds something the person changed and did not save, and a guard for leaving it: `leave`
// runs at once when nothing changed, else after they confirm in DiscardChangesDialog.
//
// A page form fills itself in steps as it loads (the record, then its options, then defaults that depend on them), so
// "different from how it loaded" would ask about changes nobody made. The starting point is what the form holds when the
// person first touches it (a key or a pointer inside the element given `touchProps`); from then on anything different
// from that point is unsaved. `read` gives everything the form would send, in any plain shape. It is read only then and
// when leaving, never on a render: typing in a long form does not draw the page again because of this.
export function useUnsavedChanges(read: () => unknown, leave: () => void) {
  const readRef = useRef(read);
  readRef.current = read;
  const leaveRef = useRef(leave);
  leaveRef.current = leave;
  const snapshot = () => JSON.stringify(readRef.current() ?? null);

  const baseline = useRef<string | null>(null);
  const markTouched = useCallback(() => {
    if (baseline.current === null) baseline.current = JSON.stringify(readRef.current() ?? null);
  }, []);
  const isDirty = () => baseline.current !== null && snapshot() !== baseline.current;

  const [confirmOpen, setConfirmOpen] = useState(false);
  // Where leaving goes: `leave`, or the place a `leaveTo` asked for.
  const destination = useRef<(() => void) | null>(null);
  const go = () => {
    const to = destination.current ?? leaveRef.current;
    destination.current = null;
    to();
  };
  const ask = (to: (() => void) | null) => {
    destination.current = to;
    if (isDirty()) setConfirmOpen(true);
    else go();
  };

  return {
    // Spread on the form's container: what happens inside it is the person's doing.
    touchProps: { onPointerDownCapture: markTouched, onKeyDownCapture: markTouched },
    // Leave the page (Cancel, the header's back arrow): asks first when something changed.
    requestLeave: () => ask(null),
    // Leave somewhere else than `leave` (a link in the header): asks first the same way.
    leaveTo: (to: () => void) => ask(to),
    // Saved, or started over: what the form holds from the next touch on is the new starting point.
    reset: useCallback(() => { baseline.current = null; }, []),
    // For DiscardChangesDialog.
    confirmOpen,
    keepEditing: () => { destination.current = null; setConfirmOpen(false); },
    confirmDiscard: () => { setConfirmOpen(false); go(); },
  };
}
