import { useTranslation } from 'react-i18next';
import { LANGUAGES } from '../i18n/index.js';
import { useAuth } from '../context/AuthContext.jsx';
import { Globe } from './Icons.jsx';

export default function LanguageSwitcher() {
  const { t, i18n } = useTranslation();
  const { savePrefs } = useAuth();

  const onChange = (e) => {
    const code = e.target.value;
    i18n.changeLanguage(code);
    savePrefs({ locale: code });
  };

  return (
    <label className="lang">
      <Globe />
      <span className="sr-only">{t('nav.language')}</span>
      <select value={i18n.resolvedLanguage} onChange={onChange}>
        {LANGUAGES.map((l) => (
          <option key={l.code} value={l.code} lang={l.code}>{l.label}</option>
        ))}
      </select>
    </label>
  );
}
