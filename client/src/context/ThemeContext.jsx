import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

const KEY = 'mg-theme';
const META_COLOR = { light: '#F1F3EF', dark: '#0F141B' };
const ThemeContext = createContext(null);

export function ThemeProvider({ children }) {
  const [theme, setThemeState] = useState(() => document.documentElement.dataset.theme || 'light');

  const setTheme = useCallback((next, { persist = true } = {}) => {
    const root = document.documentElement;
    root.classList.add('theme-anim'); // enables a short colour transition, removed right after
    root.dataset.theme = next;
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', META_COLOR[next]);
    if (persist) {
      try { localStorage.setItem(KEY, next); } catch { /* storage unavailable */ }
    }
    setThemeState(next);
    window.setTimeout(() => root.classList.remove('theme-anim'), 450);
  }, []);

  // Follow the OS setting until the person picks a theme themselves.
  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = (e) => {
      if (!localStorage.getItem(KEY)) setTheme(e.matches ? 'dark' : 'light', { persist: false });
    };
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, [setTheme]);

  const value = useMemo(() => ({ theme, setTheme }), [theme, setTheme]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export const useTheme = () => useContext(ThemeContext);
