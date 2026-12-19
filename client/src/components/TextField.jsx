import { useId } from 'react';

export default function TextField({ label, error, type = 'text', ltr = false, ...rest }) {
  const id = useId();
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <input
        id={id}
        type={type}
        aria-invalid={!!error}
        aria-describedby={error ? `${id}-err` : undefined}
        dir={ltr ? 'ltr' : undefined}
        {...rest}
      />
      {error && <p className="field__error" id={`${id}-err`}>{error}</p>}
    </div>
  );
}
