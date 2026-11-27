import React from 'react';

export default function FormField({
  id,
  label,
  required = false,
  error,
  helperText,
  counter,
  className = '',
  children,
}) {
  const helperId = helperText ? `${id}-helper` : undefined;
  const errorId = error ? `${id}-error` : undefined;
  const describedBy = [errorId, helperId].filter(Boolean).join(' ') || undefined;

  return (
    <div className={`team-form-field ${className}`.trim()}>
      <div className="team-field-label-row">
        <label htmlFor={id} className="team-field-label">
          {label}
          {required && <span className="team-field-required" aria-hidden="true"> *</span>}
        </label>
        {counter && (
          <span className="team-field-counter" aria-live="polite">
            {counter}
          </span>
        )}
      </div>

      <div className="team-field-control">
        {typeof children === 'function'
          ? children({ id, describedBy, hasError: !!error })
          : React.cloneElement(React.Children.only(children), {
              id: children.props.id || id,
              'aria-describedby': describedBy,
              'aria-invalid': error ? 'true' : undefined,
              className: `${children.props.className || ''} ${error ? 'has-error' : ''}`.trim(),
            })}
      </div>

      {helperText && !error && (
        <p id={helperId} className="team-field-helper">
          {helperText}
        </p>
      )}

      {error && (
        <p id={errorId} className="team-field-error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

