import React, { useRef } from 'react';
import Dialog from './Dialog.jsx';

/**
 * UnsavedChangesModal - Built on the shared Dialog component.
 */
export default function UnsavedChangesModal({
  isOpen,
  title = 'Discard changes?',
  message = "Your edits to your profile won't be saved.",
  onKeepEditing,
  onDiscard,
}) {
  const keepBtnRef = useRef(null);

  return (
    <Dialog
      open={isOpen}
      onClose={onKeepEditing}
      title={title}
      description={message}
      size="sm"
      role="alertdialog"
      initialFocusRef={keepBtnRef}
      footer={
        <>
          <button
            ref={keepBtnRef}
            type="button"
            className="cc-dialog__btn cc-dialog__btn--secondary"
            onClick={onKeepEditing}
          >
            Keep editing
          </button>
          <button
            type="button"
            className="cc-dialog__btn cc-dialog__btn--danger"
            onClick={onDiscard}
          >
            Discard
          </button>
        </>
      }
    />
  );
}
