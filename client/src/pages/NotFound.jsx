import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';

export default function NotFound() {
  const { t } = useTranslation();
  return (
    <div className="container auth">
      <div className="auth__card">
        <h1>{t('notFound.title')}</h1>
        <p className="auth__lead">{t('notFound.body')}</p>
        <Link to="/" className="btn btn--primary">{t('notFound.back')}</Link>
      </div>
    </div>
  );
}
