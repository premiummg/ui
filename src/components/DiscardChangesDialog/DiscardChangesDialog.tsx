import { FiAlertTriangle } from 'react-icons/fi';
import { ConfirmDialog } from '../ConfirmDialog';
import { useUiText } from '../../lib/i18n';

export interface DiscardChangesDialogProps {
  open: boolean;
  onKeepEditing: () => void;
  onDiscard: () => void;
  // The words, when the defaults ("Discard unsaved changes?" and the rest, French in French) do not fit.
  title?: string;
  message?: string;
  discardLabel?: string;
  keepEditingLabel?: string;
}

const TEXT = {
  en: {
    title: 'Discard unsaved changes?',
    message: 'You have unsaved changes here. Leaving now will discard them.',
    discard: 'Discard',
    keepEditing: 'Keep editing',
  },
  fr: {
    title: 'Abandonner les modifications non enregistrées?',
    message: 'Vous avez des modifications non enregistrées ici. Si vous quittez maintenant, elles seront perdues.',
    discard: 'Abandonner',
    keepEditing: 'Continuer la modification',
  },
};

// Asks before throwing away what was typed in a form or a dialog: shown by useConfirmDiscard or useUnsavedChanges when
// whatever closes it finds unsaved changes. Pass the hook's confirmOpen, keepEditing and confirmDiscard.
export function DiscardChangesDialog({ open, onKeepEditing, onDiscard, title, message, discardLabel, keepEditingLabel }: DiscardChangesDialogProps) {
  const tx = useUiText(TEXT);
  return (
    <ConfirmDialog
      open={open}
      onClose={onKeepEditing}
      onConfirm={onDiscard}
      tone="caution"
      icon={FiAlertTriangle}
      title={title ?? tx.title}
      message={message ?? tx.message}
      confirmLabel={discardLabel ?? tx.discard}
      cancelLabel={keepEditingLabel ?? tx.keepEditing}
    />
  );
}
