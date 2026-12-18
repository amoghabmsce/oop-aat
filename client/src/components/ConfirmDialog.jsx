import React from 'react';
import Dialog from './Dialog.jsx';

export default function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel = 'Delete',
  busy = false,
  onConfirm,
  onCancel,
}) {
  return (
    <Dialog
      open={open}
      onClose={onCancel}
      title={title}
      description={message}
      role="alertdialog"
      busy={busy}
      footer={
        <div className="dbms-actions">
          <button
            type="button"
            className="dbms-btn dbms-btn--secondary"
            onClick={onCancel}
            disabled={busy}
          >
            Cancel
          </button>
          <button
            type="button"
            className="dbms-btn dbms-btn--danger"
            onClick={onConfirm}
            disabled={busy}
          >
            {busy ? 'Working...' : confirmLabel}
          </button>
        </div>
      }
    >
      <p className="text-body">{message}</p>
    </Dialog>
  );
}
