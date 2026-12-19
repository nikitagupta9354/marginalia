import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AnimatePresence, motion } from 'framer-motion';
import { api } from '../lib/api.js';
import { errorMessage, fmtDate } from '../lib/helpers.js';
import { useToast } from '../context/ToastContext.jsx';
import { Pen, X } from './Icons.jsx';

// The margin column: notes you wrote back to an entry, plus a small composer.
export default function MarginNotes({ entry, onChange, open, onOpenChange }) {
  const { t, i18n } = useTranslation();
  const toast = useToast();
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const lang = i18n.resolvedLanguage;

  const add = async (e) => {
    e.preventDefault();
    if (!text.trim() || busy) return;
    setBusy(true);
    try {
      const { entry: updated } = await api.entries.addMargin(entry._id, text.trim());
      onChange(updated);
      setText('');
      onOpenChange(false);
      toast(t('toast.marginAdded'));
    } catch (err) {
      toast(errorMessage(t, err), 'error');
    } finally {
      setBusy(false);
    }
  };

  const remove = async (marginId) => {
    try {
      const { entry: updated } = await api.entries.removeMargin(entry._id, marginId);
      onChange(updated);
    } catch (err) {
      toast(errorMessage(t, err), 'error');
    }
  };

  return (
    <div className="margin">
      <ul className="margin__list">
        <AnimatePresence initial={false}>
          {entry.margins?.map((m) => (
            <motion.li
              key={m._id}
              className="margin__note"
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.2 }}
            >
              <p>{m.text}</p>
              <span className="margin__meta">
                {fmtDate(lang, m.createdAt)}
                <button type="button" className="margin__del" onClick={() => remove(m._id)} aria-label={t('entry.margin.delete')} title={t('entry.margin.delete')}>
                  <X width={14} height={14} />
                </button>
              </span>
            </motion.li>
          ))}
        </AnimatePresence>
      </ul>

      <AnimatePresence initial={false} mode="wait">
        {open ? (
          <motion.form
            key="form"
            onSubmit={add}
            className="margin__form"
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
          >
            <label className="sr-only" htmlFor={`m-${entry._id}`}>{t('entry.margin.title')}</label>
            <textarea
              id={`m-${entry._id}`}
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder={t('entry.margin.placeholder')}
              maxLength={500}
              rows={3}
             
              autoFocus
              onKeyDown={(e) => {
                if (e.key === 'Escape') onOpenChange(false);
                if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) add(e);
              }}
            />
            <div className="margin__actions">
              <button type="submit" className="btn btn--primary btn--sm" disabled={!text.trim() || busy}>{t('entry.margin.add')}</button>
              <button type="button" className="btn btn--ghost btn--sm" onClick={() => onOpenChange(false)}>{t('entry.composer.cancel')}</button>
            </div>
          </motion.form>
        ) : (
          <motion.button
            key="btn"
            type="button"
            className="margin__open"
            onClick={() => onOpenChange(true)}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.12 }}
          >
            <Pen width={15} height={15} /> {t('library.writeBack')}
          </motion.button>
        )}
      </AnimatePresence>
    </div>
  );
}
