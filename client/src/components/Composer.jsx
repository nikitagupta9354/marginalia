import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';
import { detectLang, errorMessage } from '../lib/helpers.js';
import { LANGUAGES } from '../i18n/index.js';
import Spinner from './Spinner.jsx';
import { X } from './Icons.jsx';

const KINDS = ['quote', 'idea', 'word'];

export default function Composer({ entry, onClose, onSave }) {
  const { t, i18n } = useTranslation();
  const editing = Boolean(entry);
  const ui = i18n.resolvedLanguage;

  const [form, setForm] = useState({
    kind: entry?.kind || 'quote',
    text: entry?.text || '',
    source: entry?.source || '',
    lang: entry?.lang || ui,
    tags: (entry?.tags || []).join(', '),
  });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const langTouched = useRef(editing);
  const panel = useRef(null);
  const textRef = useRef(null);

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const onText = (e) => {
    const text = e.target.value;
    setForm((f) => ({ ...f, text, lang: langTouched.current ? f.lang : detectLang(text, ui) }));
  };

  // Dialog behaviour: focus, Escape, focus trap, scroll lock, restore focus.
  useEffect(() => {
    const previous = document.activeElement;
    const { overflow } = document.body.style;
    document.body.style.overflow = 'hidden';
    textRef.current?.focus();

    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
      if (e.key !== 'Tab' || !panel.current) return;
      const f = panel.current.querySelectorAll('button:not([disabled]), input, textarea, select, [href]');
      if (!f.length) return;
      const first = f[0];
      const last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = overflow;
      previous?.focus?.();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const submit = async (e) => {
    e.preventDefault();
    if (!form.text.trim()) {
      setError(t('entry.composer.errText'));
      textRef.current?.focus();
      return;
    }
    setBusy(true);
    setError('');
    try {
      await onSave({
        kind: form.kind,
        text: form.text.trim(),
        source: form.source.trim(),
        lang: form.lang,
        tags: form.tags.split(/[,،\n]/).map((s) => s.trim()).filter(Boolean),
      });
    } catch (err) {
      setError(errorMessage(t, err));
      setBusy(false);
    }
  };

  return (
    <motion.div
      className="overlay"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.15 }}
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <motion.form
        ref={panel}
        className="dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="composer-title"
        onSubmit={submit}
        initial={{ opacity: 0, y: 24, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 16 }}
        transition={{ type: 'spring', stiffness: 380, damping: 32 }}
      >
        <div className="dialog__head">
          <h2 id="composer-title">{editing ? t('entry.composer.titleEdit') : t('entry.composer.titleNew')}</h2>
          <button type="button" className="icon-btn" onClick={onClose} aria-label={t('entry.composer.close')}><X /></button>
        </div>

        <fieldset className="kinds">
          <legend className="sr-only">{t('entry.composer.kind')}</legend>
          {KINDS.map((k) => (
            <label key={k} className={`kinds__opt${form.kind === k ? ' is-on' : ''}`}>
              <input type="radio" name="kind" value={k} checked={form.kind === k} onChange={set('kind')} />
              {t(`entry.kinds.${k}`)}
            </label>
          ))}
        </fieldset>

        <div className="field">
          <label htmlFor="c-text">{t('entry.composer.text')}</label>
          <textarea
            id="c-text"
            ref={textRef}
            rows={5}
            maxLength={2000}
            value={form.text}
            onChange={onText}
            placeholder={t('entry.composer.textPlaceholder')}
           
            aria-invalid={!!error && !form.text.trim()}
            aria-describedby="c-hint"
          />
          <p className="field__hint" id="c-hint">{t('entry.composer.hint')}</p>
        </div>

        <div className="field-row">
          <div className="field">
            <label htmlFor="c-source">{t('entry.composer.source')}</label>
            <input id="c-source" value={form.source} onChange={set('source')} maxLength={120} placeholder={t('entry.composer.sourcePlaceholder')} />
          </div>
          <div className="field">
            <label htmlFor="c-lang">{t('entry.composer.language')}</label>
            <select
              id="c-lang"
              value={form.lang}
              onChange={(e) => { langTouched.current = true; set('lang')(e); }}
            >
              {LANGUAGES.map((l) => <option key={l.code} value={l.code}>{l.label}</option>)}
            </select>
          </div>
        </div>

        <div className="field">
          <label htmlFor="c-tags">{t('entry.composer.tags')}</label>
          <input id="c-tags" value={form.tags} onChange={set('tags')} placeholder={t('entry.composer.tagsPlaceholder')} />
        </div>

        {error && <p className="alert" role="alert">{error}</p>}

        <div className="dialog__foot">
          <button type="button" className="btn btn--ghost" onClick={onClose}>{t('entry.composer.cancel')}</button>
          <button type="submit" className="btn btn--primary" disabled={busy}>
            {busy && <Spinner />}
            {editing ? t('entry.composer.saveChanges') : t('entry.composer.save')}
          </button>
        </div>
      </motion.form>
    </motion.div>
  );
}
