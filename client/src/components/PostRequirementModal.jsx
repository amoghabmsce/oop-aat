import React, { useState } from 'react';
import Dialog from './Dialog.jsx';
import RequirementComposer from './RequirementComposer.jsx';

export default function PostRequirementModal({ open, onClose, onPost }) {
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handlePost = async (post) => {
    setSubmitting(true);
    setError('');
    try {
      await onPost(post);
      onClose();
    } catch (postError) {
      setError(postError.message || 'Unable to post this requirement. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog
      open={Boolean(open)}
      onClose={onClose}
      title="Post a requirement"
      description="Describe the team help you need and share it with your campus community."
      size="form"
      busy={submitting}
      closeOnBackdrop={false}
      showCloseButton
    >
      <RequirementComposer
        onPost={handlePost}
        onCancel={onClose}
        submitting={submitting}
        error={error}
      />
      {error && (
        <p id="requirement-submit-error" className="requirement-submit-error" role="alert">
          {error}
        </p>
      )}
    </Dialog>
  );
}
