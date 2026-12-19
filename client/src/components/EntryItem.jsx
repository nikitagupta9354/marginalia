import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';
import { api } from '../lib/api.js';
import { errorMessage, fmtDate } from '../lib/helpers.js';
import { useToast } from '../context/ToastContext.jsx';
import Marked from './Marked.jsx';
import MarginNotes from './MarginNotes.jsx';
import { Star, Pencil, Trash } from './Icons.jsx';

export default function EntryItem({ entry, onChange, onEdit, onDelete, onTag }) {
  const { t, i18n } = useTranslation();
  const toast = useToast();
  const [confirming, setConfirming] = useState(false);
  const [marginOpen, setMarginOpen] = useState(false);
  const lang = i18n.resolvedLanguage;

  // Cancel the "are you sure?" state if the person doesn't follow through.
  useEffect(() => {
    if (!confirming) return undefined;
    const id = setTimeout(() => setConfirming(false), 4000);
    return () => clearTimeout(id);
  }, [confirming]);

  const toggleFavorite = async () => {
    const next = !entry.favorite;
    onChange({ ...entry, favorite: next }); // optimistic
    try {
      await api.entries.update(entry._id, { favorite: next });
    } catch (err) {
      onChange(entry);
      toast(errorMessage(t, err), 'error');
    }
  };

  return (
    <motion.li
      layout="position"
      className="entry"
      initial={{ opacity: 0, y: -8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, height: 0, overflow: 'hidden' }}
      transition={{ duration: 0.22 }}
    >
      <div className="sheet__grid">
        <article className="entry__main" aria-label={t(`entry.kinds.${entry.kind}`)}>
          <header className="entry__head">
            <span className={`kind kind--${entry.kind}`}>{t(`entry.kinds.${entry.kind}`)}</span>
            <span className="entry__date">{fmtDate(lang, entry.createdAt)}</span>
            {entry.lang !== lang && <span className="entry__lang" lang={entry.lang}>{entry.lang.toUpperCase()}</span>}
          </header>

          <p className={`entry__text entry__text--${entry.kind}`} lang={entry.lang}>
            <Marked text={entry.text} />
          </p>

          {entry.source && <p className="entry__source">{entry.source}</p>}

          {entry.tags?.length > 0 && (
            <ul className="tags">
              {entry.tags.map((tag) => (
                <li key={tag}>
                  <button type="button" className="tag" onClick={() => onTag(tag)}>#{tag}</button>
                </li>
              ))}
            </ul>
          )}

          <div className="entry__tools">
            <button
              type="button"
              className={`tool${entry.favorite ? ' tool--on' : ''}`}
              onClick={toggleFavorite}
              aria-pressed={entry.favorite}
              aria-label={entry.favorite ? t('entry.actions.unfavorite') : t('entry.actions.favorite')}
              title={entry.favorite ? t('entry.actions.unfavorite') : t('entry.actions.favorite')}
            >
              <Star fill={entry.favorite ? 'currentColor' : 'none'} />
            </button>
            <button type="button" className="tool" onClick={() => onEdit(entry)} aria-label={t('entry.actions.edit')} title={t('entry.actions.edit')}>
              <Pencil />
            </button>
            {confirming ? (
              <button type="button" className="tool tool--danger tool--text" onClick={() => onDelete(entry)} autoFocus>
                <Trash /> {t('entry.actions.confirmDelete')}
              </button>
            ) : (
              <button type="button" className="tool" onClick={() => setConfirming(true)} aria-label={t('entry.actions.delete')} title={t('entry.actions.delete')}>
                <Trash />
              </button>
            )}
          </div>
        </article>

        <MarginNotes entry={entry} onChange={onChange} open={marginOpen} onOpenChange={setMarginOpen} />
      </div>
    </motion.li>
  );
}
