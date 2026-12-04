import React, { useRef } from 'react';
import Dialog from '../../../components/Dialog.jsx';
import InlineAlert from '../../../components/InlineAlert.jsx';

export default function ConfirmModal({
  open,
  title,
  message,
  detail,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  busyLabel,
  danger = false,
  busy = false,
  error = null,
  onRetry,
  onConfirm,
  onCancel,
}) {
  const safeBtnRef = useRef(null);

  return (
    <Dialog
      open={open}
      onClose={onCancel}
      title={title}
      description={message}
      size="sm"
      role={danger ? 'alertdialog' : 'dialog'}
      busy={busy}
      closeOnBackdrop={!busy}
      initialFocusRef={danger ? safeBtnRef : undefined}
      footer={
        <>
          <button
            ref={safeBtnRef}
            type="button"
            className="cc-dialog__btn cc-dialog__btn--secondary"
            onClick={onCancel}
            disabled={busy}
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            className={`cc-dialog__btn ${
              danger ? 'cc-dialog__btn--danger' : 'cc-dialog__btn--primary'
            }`}
            onClick={onConfirm}
            disabled={busy}
          >
            {busy ? busyLabel || `${confirmLabel}...` : confirmLabel}
          </button>
        </>
      }
    >
      {detail && <div className="cc-dialog__detail">{detail}</div>}
      {error && (
        <InlineAlert
          variant="error"
          message={typeof error === 'string' ? error : error.message || 'Action failed. Please try again.'}
          action={onRetry ? { label: 'Retry', onClick: onRetry } : undefined}
        />
      )}
    </Dialog>
  );
}
