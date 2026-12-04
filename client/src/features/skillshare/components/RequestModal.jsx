import React, { useState, useEffect } from 'react';
import { createSkillRequest } from '../api.js';
import { getErrorMessage } from '../constants.js';
import Dialog from '../../../components/Dialog.jsx';
import InlineAlert from '../../../components/InlineAlert.jsx';

export default function RequestModal({ open, post, onClose, onSuccess }) {
  const isLearnPost = post?.type === 'learn';
  const defaultMessage = isLearnPost
    ? "Hi! I saw your post and I'd be happy to help you with this."
    : "Hi! I'd love to connect and learn more about this skill.";

  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (open && post) {
      setMessage(defaultMessage);
      setError(null);
      setSubmitting(false);
    }
  }, [open, post, defaultMessage]);

  const handleSubmit = async (e) => {
    if (e?.preventDefault) e.preventDefault();
    if (!post || submitting) return;

    try {
      setSubmitting(true);
      setError(null);
      const req = await createSkillRequest({
        postId: post.id,
        message: message.trim(),
      });
      onSuccess?.(req);
      onClose();
    } catch (err) {
      setError(err);
    } finally {
      setSubmitting(false);
    }
  };

  if (!post) return null;

  const errorCode = error?.data?.error?.code || error?.code;
  const isLimit = errorCode === 'LIMIT';
  const isDuplicate = errorCode === 'DUPLICATE';
  const fieldLabel = isLearnPost ? 'How can you help?' : 'What would you like help with?';
  const hasTypedCustom = message.trim() !== '' && message !== defaultMessage;

  return (
    <Dialog
      open={Boolean(open)}
      onClose={onClose}
      title={`Request to connect with ${post.author?.name || 'User'}`}
      size="sm"
      busy={submitting}
      closeOnBackdrop={!hasTypedCustom}
      showCloseButton
      footer={
        <>
          <button
            type="button"
            className="cc-dialog__btn cc-dialog__btn--secondary"
            onClick={onClose}
            disabled={submitting}
          >
            Cancel
          </button>
          <button
            type="submit"
            form="skill-request-form"
            className="cc-dialog__btn cc-dialog__btn--primary"
            disabled={submitting}
          >
            {submitting ? 'Sending...' : 'Send request'}
          </button>
        </>
      }
    >
      <div className="skill-dialog__post-preview">
        <span className="skill-dialog__post-label">Skill</span>
        <p className="skill-dialog__post-title">{post.title}</p>
      </div>

      {error && (
        <div className="skill-dialog__alert">
          <InlineAlert
            variant={isLimit ? 'warning' : 'error'}
            message={
              isLimit
                ? 'You have too many pending requests. Wait for a reply or cancel one.'
                : isDuplicate
                  ? 'You already requested a connection for this post.'
                  : getErrorMessage(error)
            }
            action={
              !isLimit && !isDuplicate
                ? { label: 'Retry', onClick: handleSubmit }
                : undefined
            }
          />
        </div>
      )}

      <form id="skill-request-form" onSubmit={handleSubmit} className="skill-dialog__form">
        <div className="skill-form-group">
          <div className="skill-form-label-row">
            <label htmlFor="request-message" className="skill-form-label">
              {fieldLabel}
            </label>
            <span className="skill-form-char-count">{message.length}/100</span>
          </div>
          <textarea
            id="request-message"
            className="skill-textarea skill-textarea--short"
            rows={3}
            maxLength={100}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            disabled={submitting}
            placeholder="Add a friendly note..."
          />
        </div>
      </form>
    </Dialog>
  );
}
