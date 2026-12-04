import React, { useRef, useState } from 'react';
import Dialog from '../../../components/Dialog.jsx';
import TeamRequirementForm from './TeamRequirementForm.jsx';
import ConfirmModal from './ConfirmModal.jsx';

export default function PostRequirementModal({ isOpen, onClose, onSuccess, initialData = {} }) {
  const [showDiscardConfirm, setShowDiscardConfirm] = useState(false);
  const formWrapRef = useRef(null);

  const handleAttemptClose = () => {
    const formEl = formWrapRef.current?.querySelector('form');
    if (formEl) {
      const titleInput = formEl.querySelector('#team-form-title');
      const descInput = formEl.querySelector('#team-form-description');
      const hasContent = (titleInput?.value || '').trim() || (descInput?.value || '').trim();
      if (hasContent) {
        setShowDiscardConfirm(true);
        return;
      }
    }
    onClose();
  };

  const handleConfirmDiscard = () => {
    setShowDiscardConfirm(false);
    onClose();
  };

  return (
    <>
      <Dialog
        open={Boolean(isOpen)}
        onClose={handleAttemptClose}
        title="Post Team Requirement"
        size="form"
        closeOnBackdrop={false}
        showCloseButton
      >
        <div ref={formWrapRef}>
          <TeamRequirementForm
            isModal={true}
            initialData={initialData}
            onCancel={handleAttemptClose}
            onSuccess={(data) => {
              if (onSuccess) onSuccess(data);
              onClose();
            }}
          />
        </div>
      </Dialog>

      <ConfirmModal
        open={showDiscardConfirm}
        title="Discard unsaved listing?"
        message="You have unsaved changes in this requirement form. If you close now, all your edits will be lost."
        confirmLabel="Discard listing"
        cancelLabel="Keep editing"
        danger={true}
        onConfirm={handleConfirmDiscard}
        onCancel={() => setShowDiscardConfirm(false)}
      />
    </>
  );
}
