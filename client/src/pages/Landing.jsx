import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../context/AuthContext.jsx';
import Marked from '../components/Marked.jsx';

// The demo entry is deliberately French: it shows an entry keeping its own language
// whatever language the interface is in.
const DEMO = {
  text: 'Je suis moi-même ==la matière de mon livre==.',
  source: 'Montaigne, Essais',
};

export default function Landing() {
  const { t } = useTranslation();
  const { user } = useAuth();

  return (
    <>
      <section className="container hero">
        <div className="hero__copy">
          <h1>{t('landing.title')}</h1>
          <p className="hero__lead">{t('landing.lead')}</p>
          <div className="hero__cta">
            {user ? (
              <Link to="/library" className="btn btn--primary btn--lg">{t('nav.library')}</Link>
            ) : (
              <>
                <Link to="/register" className="btn btn--primary btn--lg">{t('landing.cta')}</Link>
                <Link to="/login" className="btn btn--ghost btn--lg">{t('landing.haveAccount')}</Link>
              </>
            )}
          </div>
        </div>

        <div className="sheet hero__sheet" aria-hidden="true">
          <div className="sheet__grid">
            <div className="hero__entry">
              <p className="return__meta">{t('landing.demoDate')}</p>
              <p className="return__text" lang="fr">
                <Marked text={DEMO.text} sweep />
              </p>
              <p className="entry__source" lang="fr">{DEMO.source}</p>
            </div>
            <div className="margin">
              <div className="margin__note">
                <p>{t('landing.demoMargin')}</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="container features" aria-label="Features">
        {['return', 'margin', 'language'].map((key) => (
          <div className="feature" key={key}>
            <h2>{t(`landing.features.${key}.title`)}</h2>
            <p>{t(`landing.features.${key}.body`)}</p>
          </div>
        ))}
      </section>

      <footer className="container footer">{t('landing.footer')}</footer>
    </>
  );
}
