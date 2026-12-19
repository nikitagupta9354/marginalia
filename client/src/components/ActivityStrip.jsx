import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { localDay, fmtDate } from '../lib/helpers.js';

// 12 weeks of capture days, drawn with the same marker yellow as everything else.
export default function ActivityStrip({ days }) {
  const { t, i18n } = useTranslation();
  const cells = useMemo(() => {
    const now = new Date();
    return Array.from({ length: 84 }, (_, i) => {
      const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - (83 - i));
      const n = days?.[localDay(d)] || 0;
      return { key: i, d, n, level: n === 0 ? 0 : n === 1 ? 1 : n <= 3 ? 2 : 3 };
    });
  }, [days]);

  return (
    <div className="strip" role="img" aria-label={t('library.last12')}>
      {cells.map((c) => (
        <span key={c.key} className="strip__cell" data-level={c.level} title={`${fmtDate(i18n.resolvedLanguage, c.d)}: ${c.n}`} />
      ))}
    </div>
  );
}
