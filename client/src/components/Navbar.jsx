import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import ThemeToggle from './ThemeToggle.jsx';
import LanguageSwitcher from './LanguageSwitcher.jsx';
import { Logo } from './Icons.jsx';

export default function Navbar() {
  const { t } = useTranslation();
  const { user, logout } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const onLogout = async () => {
    await logout();
    toast(t('toast.loggedOut'));
    navigate('/');
  };

  return (
    <header className="nav">
      <div className="container nav__inner">
        <Link to="/" className="brand" aria-label={t('brand')}>
          <Logo />
          <span className="brand__name">{t('brand')}</span>
        </Link>

        <nav className="nav__actions" aria-label="Main">
          {user && (
            <NavLink to="/library" className="nav__link">{t('nav.library')}</NavLink>
          )}
          <LanguageSwitcher />
          <ThemeToggle />
          {user ? (
            <button type="button" className="btn btn--ghost btn--sm" onClick={onLogout}>
              {t('nav.logout')}
            </button>
          ) : (
            <>
              <Link to="/login" className="nav__link nav__link--login">{t('nav.login')}</Link>
              <Link to="/register" className="btn btn--primary btn--sm">{t('nav.register')}</Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
