export const localDay = (d = new Date()) => {
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${mm}-${dd}`;
};

export const timeZone = () => Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';

export const fmtDate = (lang, value) =>
  new Intl.DateTimeFormat(lang, { dateStyle: 'medium' }).format(new Date(value));

export const fmtNum = (lang, n) => new Intl.NumberFormat(lang).format(n);

export const errorMessage = (t, err) =>
  t(`errors.${err?.code || 'SERVER_ERROR'}`, { defaultValue: t('errors.SERVER_ERROR') });

// Guess the language of a note so it gets the right font.
export function detectLang(text, uiLang = 'en') {
  if (/[\u0900-\u097F]/.test(text)) return 'hi';
  return ['en', 'fr'].includes(uiLang) ? uiLang : 'en';
}

export function entriesToMarkdown(items, lang) {
  const lines = ['# Marginalia export', ''];
  for (const e of items) {
    lines.push(`## ${fmtDate(lang, e.createdAt)} (${e.kind}, ${e.lang})`, '');
    lines.push(...e.text.split('\n').map((l) => `> ${l}`), '');
    if (e.source) lines.push(`Source: ${e.source}`, '');
    if (e.tags?.length) lines.push(`Tags: ${e.tags.map((t) => `#${t}`).join(' ')}`, '');
    if (e.margins?.length) {
      lines.push('Margin notes:');
      for (const m of e.margins) lines.push(`- ${fmtDate(lang, m.createdAt)}: ${m.text}`);
      lines.push('');
    }
  }
  return lines.join('\n');
}

export function download(filename, content, type = 'text/markdown;charset=utf-8') {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const a = Object.assign(document.createElement('a'), { href: url, download: filename });
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
