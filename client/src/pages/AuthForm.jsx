import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { errorMessage } from '../lib/helpers.js';
import TextField from '../components/TextField.jsx';
import PasswordField from '../components/PasswordField.jsx';
import Spinner from '../components/Spinner.jsx';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function AuthForm({ mode }) {
  const isRegister = mode === 'register';
  const { t } = useTranslation();
  const { login, register } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [busy, setBusy] = useState(false);

  const set = (key) => (e) => {
    setForm((f) => ({ ...f, [key]: e.target.value }));
    if (errors[key]) setErrors((x) => ({ ...x, [key]: undefined }));
  };

  const validate = () => {
    const next = {};
    if (isRegister && !form.name.trim()) next.name = t('auth.errRequired');
    if (!form.email.trim()) next.email = t('auth.errRequired');
    else if (!EMAIL_RE.test(form.email.trim())) next.email = t('auth.errEmail');
    if (!form.password) next.password = t('auth.errRequired');
    else if (isRegister && form.password.length < 8) next.password = t('auth.errPassword');
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const submit = async (e) => {
    e.preventDefault();
    setFormError('');
    if (!validate()) return;
    setBusy(true);
    try {
      const body = { email: form.email.trim(), password: form.password };
      const user = isRegister ? await register({ ...body, name: form.name.trim() }) : await login(body);
      toast(t('toast.welcome', { name: user.name }));
      navigate(location.state?.from || '/library', { replace: true });
    } catch (err) {
      setFormError(errorMessage(t, err));
      setBusy(false);
    }
  };

  return (
    <div className="container auth">
      <form className="auth__card" onSubmit={submit} noValidate>
        <h1>{isRegister ? t('auth.registerTitle') : t('auth.loginTitle')}</h1>
        <p className="auth__lead">{isRegister ? t('auth.registerLead') : t('auth.loginLead')}</p>

        {formError && <p className="alert" role="alert">{formError}</p>}

        {isRegister && (
          <TextField label={t('auth.name')} value={form.name} onChange={set('name')} error={errors.name} autoComplete="name" maxLength={60} />
        )}
        <TextField label={t('auth.email')} type="email" ltr value={form.email} onChange={set('email')} error={errors.email} autoComplete="email" inputMode="email" />
        <PasswordField
          label={t('auth.password')}
          hint={isRegister ? t('auth.passwordHint') : undefined}
          value={form.password}
          onChange={set('password')}
          error={errors.password}
          autoComplete={isRegister ? 'new-password' : 'current-password'}
        />

        <button type="submit" className="btn btn--primary btn--lg btn--block" disabled={busy}>
          {busy && <Spinner />}
          {busy ? t('auth.submitting') : isRegister ? t('auth.register') : t('auth.login')}
        </button>

        <p className="auth__switch">
          {isRegister ? t('auth.haveAccount') : t('auth.noAccount')}{' '}
          <Link to={isRegister ? '/login' : '/register'} state={location.state}>
            {isRegister ? t('auth.login') : t('auth.register')}
          </Link>
        </p>
      </form>
    </div>
  );
}
