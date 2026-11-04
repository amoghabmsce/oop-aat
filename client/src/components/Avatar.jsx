import React, { useEffect, useState } from 'react';
import {
  getInitials,
  requiresCredentialedAvatarRequest,
  resolveProfileAvatar,
} from '../utils/profileAvatar.js';

export default function Avatar({
  src,
  name = '',
  alt = '',
  className = '',
  loading = 'lazy',
}) {
  const imageSource = resolveProfileAvatar(src);
  const [loadedSource, setLoadedSource] = useState('');
  const [failedSource, setFailedSource] = useState('');
  const initials = getInitials(name);

  useEffect(() => {
    setLoadedSource('');
    setFailedSource('');
  }, [imageSource]);

  const showImage = imageSource && failedSource !== imageSource;
  const isImageLoaded = Boolean(imageSource && loadedSource === imageSource);
  const classes = [
    'avatar',
    className,
    isImageLoaded ? 'is-loaded' : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <span
      className={classes}
      role={alt ? 'img' : undefined}
      aria-label={alt || undefined}
      aria-hidden={alt ? undefined : true}
    >
      <span className="avatar__fallback" aria-hidden="true">
        {initials || (
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.7"
            aria-hidden="true"
          >
            <circle cx="12" cy="8" r="3.5" />
            <path d="M5 20a7 7 0 0 1 14 0" />
          </svg>
        )}
      </span>
      {showImage && (
        <img
          key={imageSource}
          className={`avatar__image${isImageLoaded ? ' is-loaded' : ''}`}
          src={imageSource}
          alt=""
          loading={loading}
          decoding="async"
          referrerPolicy="no-referrer"
          crossOrigin={
            requiresCredentialedAvatarRequest(imageSource)
              ? 'use-credentials'
              : undefined
          }
          onLoad={() => setLoadedSource(imageSource)}
          onError={() => {
            setLoadedSource('');
            setFailedSource(imageSource);
          }}
        />
      )}
    </span>
  );
}
