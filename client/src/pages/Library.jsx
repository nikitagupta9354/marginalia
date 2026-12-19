import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AnimatePresence } from 'framer-motion';
import { api } from '../lib/api.js';
import { download, entriesToMarkdown, errorMessage, fmtNum, localDay, timeZone } from '../lib/helpers.js';
import { useToast } from '../context/ToastContext.jsx';
import ReturnCard from '../components/ReturnCard.jsx';
import EntryItem from '../components/EntryItem.jsx';
import Composer from '../components/Composer.jsx';
import ActivityStrip from '../components/ActivityStrip.jsx';
import Spinner from '../components/Spinner.jsx';
import { Plus, Search, Star, Download } from '../components/Icons.jsx';

const KINDS = ['', 'quote', 'idea', 'word'];

export default function Library() {
  const { t, i18n } = useTranslation();
  const toast = useToast();
  const lang = i18n.resolvedLanguage;
  const searchRef = useRef(null);

  const [filters, setFilters] = useState({ q: '', kind: '', tag: '', favorite: false });
  const [debouncedQ, setDebouncedQ] = useState('');
  const [list, setList] = useState({ items: [], page: 1, pages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [ret, setRet] = useState({ loading: true, entry: null });
  const [stats, setStats] = useState(null);
  const [composer, setComposer] = useState({ open: false, entry: null });
  const reqId = useRef(0);

  useEffect(() => {
    const id = setTimeout(() => setDebouncedQ(filters.q.trim()), 250);
    return () => clearTimeout(id);
  }, [filters.q]);

  const query = useMemo(
    () => ({ q: debouncedQ, kind: filters.kind, tag: filters.tag, favorite: filters.favorite ? 'true' : '' }),
    [debouncedQ, filters.kind, filters.tag, filters.favorite]
  );
  const isFiltered = Boolean(query.q || query.kind || query.tag || query.favorite);

  /* ---------- data loading ---------- */

  const fetchList = useCallback(
    async (page = 1) => {
      const id = ++reqId.current;
      if (page === 1) setLoading(true); else setLoadingMore(true);
      try {
        const r = await api.entries.list({ ...query, page });
        if (id !== reqId.current) return;
        setList((prev) => ({ ...r, items: page === 1 ? r.items : [...prev.items, ...r.items] }));
      } catch (err) {
        if (id === reqId.current) toast(errorMessage(t, err), 'error');
      } finally {
        if (id === reqId.current) { setLoading(false); setLoadingMore(false); }
      }
    },
    [query, t, toast]
  );

  const loadReturn = useCallback(async () => {
    try {
      const { entry } = await api.entries.todayReturn(localDay());
      setRet({ loading: false, entry });
    } catch {
      setRet({ loading: false, entry: null });
    }
  }, []);

  const loadStats = useCallback(async () => {
    try { setStats(await api.entries.stats(timeZone())); } catch { /* non-critical */ }
  }, []);

  useEffect(() => { fetchList(1); }, [fetchList]);
  useEffect(() => { loadReturn(); loadStats(); }, [loadReturn, loadStats]);

  /* ---------- keyboard shortcuts: n = new entry, / = search ---------- */

  useEffect(() => {
    const onKey = (e) => {
      const el = document.activeElement;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (el && (/^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName) || el.isContentEditable)) return;
      if (composer.open) return;
      if (e.key === 'n') { e.preventDefault(); setComposer({ open: true, entry: null }); }
      if (e.key === '/') { e.preventDefault(); searchRef.current?.focus(); }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [composer.open]);

  /* ---------- mutations ---------- */

  const replaceEntry = useCallback((updated) => {
    setList((l) => ({ ...l, items: l.items.map((e) => (e._id === updated._id ? updated : e)) }));
    setRet((r) => (r.entry?._id === updated._id ? { ...r, entry: updated } : r));
  }, []);

  const saveEntry = async (payload) => {
    if (composer.entry) {
      const { entry } = await api.entries.update(composer.entry._id, payload);
      replaceEntry(entry);
      loadStats();
      toast(t('toast.updated'));
    } else {
      await api.entries.create(payload);
      toast(t('toast.saved'));
      fetchList(1);
      loadStats();
      if (!ret.entry) loadReturn();
    }
    setComposer({ open: false, entry: null });
  };

  const removeEntry = async (entry) => {
    try {
      await api.entries.remove(entry._id);
      setList((l) => ({ ...l, total: l.total - 1, items: l.items.filter((e) => e._id !== entry._id) }));
      toast(t('toast.deleted'));
      loadStats();
      if (ret.entry?._id === entry._id) loadReturn();
    } catch (err) {
      toast(errorMessage(t, err), 'error');
    }
  };

  const exportAll = async () => {
    try {
      const { items } = await api.entries.exportAll();
      download(`marginalia-${localDay()}.md`, entriesToMarkdown(items, lang));
      toast(t('toast.exported'));
    } catch (err) {
      toast(errorMessage(t, err), 'error');
    }
  };

  const setFilter = (patch) => setFilters((f) => ({ ...f, ...patch }));
  const openNew = () => setComposer({ open: true, entry: null });

  /* ---------- render ---------- */

  const isEmptyLibrary = !loading && !isFiltered && list.total === 0;

  return (
    <div className="container library">
      <div className="library__head">
        <h1>{t('library.title')}</h1>
        <button type="button" className="btn btn--primary" onClick={openNew}>
          <Plus width={18} height={18} /> {t('library.newEntry')}
        </button>
      </div>

      <div className="library__grid">
        <div className="library__main">
          <ReturnCard state={ret} onChange={replaceEntry} onReplace={(entry) => setRet({ loading: false, entry })} />

          <div className="toolbar">
            <div className="search">
              <Search />
              <input
                ref={searchRef}
                type="search"
                value={filters.q}
                onChange={(e) => setFilter({ q: e.target.value })}
                placeholder={t('library.search')}
                aria-label={t('library.search')}
               
              />
            </div>

            <div className="chips" role="group" aria-label={t('entry.composer.kind')}>
              {KINDS.map((k) => (
                <button key={k || 'all'} type="button" className="chip" aria-pressed={filters.kind === k} onClick={() => setFilter({ kind: k })}>
                  {k ? t(`entry.kinds.${k}`) : t('library.filterAll')}
                </button>
              ))}
              <button type="button" className="chip" aria-pressed={filters.favorite} onClick={() => setFilter({ favorite: !filters.favorite })}>
                <Star width={14} height={14} fill={filters.favorite ? 'currentColor' : 'none'} /> {t('library.favorites')}
              </button>
            </div>

            {stats?.tags?.length > 0 && (
              <div className="chips chips--tags" role="group" aria-label={t('library.tags')}>
                {stats.tags.map(({ tag }) => (
                  <button key={tag} type="button" className="chip chip--tag" aria-pressed={filters.tag === tag} onClick={() => setFilter({ tag: filters.tag === tag ? '' : tag })}>
                    #{tag}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="sheet entries" aria-busy={loading}>
            {loading ? (
              <div className="entries__state"><Spinner /></div>
            ) : isEmptyLibrary ? (
              <div className="entries__state entries__state--empty">
                <h2>{t('library.emptyTitle')}</h2>
                <p>{t('library.emptyBody')}</p>
                <button type="button" className="btn btn--primary" onClick={openNew}>{t('library.emptyCta')}</button>
              </div>
            ) : list.items.length === 0 ? (
              <div className="entries__state"><p>{t('library.noResults')}</p></div>
            ) : (
              <ul className="entries__list">
                <AnimatePresence initial={false}>
                  {list.items.map((entry) => (
                    <EntryItem
                      key={entry._id}
                      entry={entry}
                      onChange={replaceEntry}
                      onEdit={(e) => setComposer({ open: true, entry: e })}
                      onDelete={removeEntry}
                      onTag={(tag) => { setFilter({ tag }); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
                    />
                  ))}
                </AnimatePresence>
              </ul>
            )}
          </div>

          {list.page < list.pages && !loading && (
            <div className="loadmore">
              <button type="button" className="btn btn--ghost" onClick={() => fetchList(list.page + 1)} disabled={loadingMore}>
                {loadingMore && <Spinner />} {t('library.loadMore')}
              </button>
            </div>
          )}
        </div>

        <aside className="library__aside" aria-label="Stats">
          <dl className="numbers">
            <div>
              <dt>{t('library.entries')}</dt>
              <dd>{fmtNum(lang, stats?.total ?? 0)}</dd>
            </div>
            <div>
              <dt>{t('library.streak')}</dt>
              <dd>{fmtNum(lang, stats?.streak ?? 0)}</dd>
            </div>
          </dl>
          <p className="aside__label">{t('library.last12')}</p>
          <ActivityStrip days={stats?.days} />
          <button type="button" className="btn btn--ghost btn--sm btn--block" onClick={exportAll}>
            <Download width={16} height={16} /> {t('library.export')}
          </button>
        </aside>
      </div>

      <AnimatePresence>
        {composer.open && (
          <Composer
            key={composer.entry?._id || 'new'}
            entry={composer.entry}
            onClose={() => setComposer({ open: false, entry: null })}
            onSave={saveEntry}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
