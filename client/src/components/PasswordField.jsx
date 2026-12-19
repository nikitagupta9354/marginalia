import { useId, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Eye, EyeOff } from './Icons.jsx';

export default function PasswordField({ label, hint, error, autoComplete, value, onChange }) {
  const { t } = useTranslation();
  const [shown, setShown] = useState(false);
  const id = useId();
  const describedBy = [hint && `${id}-hint`, error && `${id}-err`].filter(Boolean).join(' ') || undefined;

  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <div className="field__wrap">
        <input
          id={id}
          type={shown ? 'text' : 'password'}
          value={value}
          onChange={onChange}
          autoComplete={autoComplete}
          aria-invalid={!!error}
          aria-describedby={describedBy}
          dir="ltr"
        />
        <button
          type="button"
          className="field__toggle"
          onClick={() => setShown((s) => !s)}
          aria-label={shown ? t('auth.hide') : t('auth.show')}
          aria-pressed={shown}
        >
          {shown ? <EyeOff /> : <Eye />}
        </button>
      </div>
      {hint && !error && <p className="field__hint" id={`${id}-hint`}>{hint}</p>}
      {error && <p className="field__error" id={`${id}-err`}>{error}</p>}
    </div>
  );
}
