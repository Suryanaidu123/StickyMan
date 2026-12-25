// Accessible native <dialog> confirmation modal following modern web standards.
import { useEffect, useRef } from 'react';

export function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  destructive = false,
  onConfirm,
  onCancel,
}) {
  const dialogRef = useRef(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  const handleClose = () => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const val = dialog.returnValue;
    dialog.returnValue = '';
    if (val === 'confirm') {
      onConfirm?.();
    } else {
      onCancel?.();
    }
  };

  return (
    <dialog
      ref={dialogRef}
      className="cyber-dialog"
      aria-labelledby="confirm-dialog-title"
      closedby="any"
      onClose={handleClose}
    >
      <div className="dialog-inner">
        <h1 id="confirm-dialog-title" className="dialog-title">
          {title}
        </h1>
        <p style={{ margin: 0, color: 'var(--text-soft)', lineHeight: 1.55 }}>{message}</p>
        <form method="dialog" className="dialog-actions">
          <button
            type="submit"
            value="cancel"
            className="btn btn-ghost"
            autoFocus={destructive}
          >
            {cancelLabel}
          </button>
          <button
            type="submit"
            value="confirm"
            className={`btn ${destructive ? 'btn-danger' : 'btn-primary'}`}
            autoFocus={!destructive}
          >
            {confirmLabel}
          </button>
        </form>
      </div>
    </dialog>
  );
}

