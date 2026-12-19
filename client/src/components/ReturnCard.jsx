import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';
import { api } from '../lib/api.js';
import { errorMessage, fmtDate, localDay } from '../lib/helpers.js';
import { useToast } from '../context/ToastContext.jsx';
import Marked from './Marked.jsx';
import MarginNotes from './MarginNotes.jsx';
import { Shuffle } from './Icons.jsx';

// The signature moment: one old entry resurfaces each day, with the marker sweeping in.
export default function ReturnCard({ state, onChange, onReplace }) {
  const { t, i18n } = useTranslation();
  const toast = useToast();
  const [marginOpen, setMarginOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const lang = i18n.resolvedLanguage;
  const entry = state.entry;

  const another = async () => {
    setBusy(true);
    try {
      const { entry: next } = await api.entries.anotherReturn(localDay());
      if (next) {
        setMarginOpen(false);
        onReplace(next);
      }
    } catch (err) {
      toast(errorMessage(t, err), 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="sheet return" aria-labelledby="return-title">
      <div className="sheet__grid">
        <div className="return__main">
          <h2 id="return-title" className="return__title">
            <mark className="hl hl--sweep">{t('library.returnTitle')}</mark>
          </h2>

          {state.loading ? (
            <div className="skeleton" aria-hidden="true"><span /><span /><span /></div>
          ) : entry ? (
            <motion.div key={entry._id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.3 }}>
              <p className="return__text" lang={entry.lang}>
                <Marked text={entry.text} />
              </p>
              {entry.source && <p className="entry__source">{entry.source}</p>}
              <p className="return__meta">{t('library.returnFirstSaved', { date: fmtDate(lang, entry.createdAt) })}</p>
              <button type="button" className="btn btn--ghost btn--sm" onClick={another} disabled={busy}>
                <Shuffle width={15} height={15} /> {t('library.another')}
              </button>
            </motion.div>
          ) : (
            <p className="return__empty">{t('library.returnEmpty')}</p>
          )}
        </div>

        {entry && !state.loading && (
          <MarginNotes entry={entry} onChange={onChange} open={marginOpen} onOpenChange={setMarginOpen} />
        )}
      </div>
    </section>
  );
}
