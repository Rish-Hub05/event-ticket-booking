import { useState, type ReactNode } from 'react';
import { Modal } from './Modal';

interface ConfirmDialogProps {
  title: string;
  children: ReactNode;
  confirmLabel: string;
  cancelLabel?: string;
  destructive?: boolean;
  onConfirm: () => Promise<void>;
  onClose: () => void;
}

export function ConfirmDialog({ title, children, confirmLabel, cancelLabel = 'Keep it', destructive, onConfirm, onClose }: ConfirmDialogProps) {
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const confirm = async () => {
    setBusy(true);
    setError(null);
    try {
      await onConfirm();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'That did not work. Please try again.');
      setBusy(false);
    }
  };

  return (
    <Modal title={title} onClose={onClose}>
      <div className="text-ink-soft">{children}</div>
      {error && (
        <p role="alert" className="mt-4 rounded-lg bg-danger/10 px-3 py-2 text-sm text-danger">
          {error}
        </p>
      )}
      <div className="mt-6 flex justify-end gap-3">
        <button type="button" className="btn btn-quiet" onClick={onClose}>
          {cancelLabel}
        </button>
        <button type="button" className={`btn ${destructive ? 'btn-ink bg-danger hover:bg-danger' : 'btn-primary'}`} disabled={busy} onClick={confirm}>
          {confirmLabel}
        </button>
      </div>
    </Modal>
  );
}
