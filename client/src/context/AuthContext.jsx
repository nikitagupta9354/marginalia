import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { api } from '../lib/api.js';
import { useTheme } from './ThemeContext.jsx';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const { i18n } = useTranslation();
  const { theme, setTheme } = useTheme();

  // Apply saved preferences from the account (language, theme) when someone signs in.
  const applyPrefs = useCallback(
    (u) => {
      if (u?.locale && u.locale !== i18n.resolvedLanguage) i18n.changeLanguage(u.locale);
      if (u?.theme && u.theme !== theme) setTheme(u.theme);
    },
    [i18n, theme, setTheme]
  );

  useEffect(() => {
    let alive = true;
    api.auth
      .me()
      .then(({ user: u }) => {
        if (!alive) return;
        setUser(u);
        applyPrefs(u);
      })
      .catch(() => alive && setUser(null))
      .finally(() => alive && setLoading(false));
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const drop = () => setUser(null);
    window.addEventListener('mg:unauthorized', drop);
    return () => window.removeEventListener('mg:unauthorized', drop);
  }, []);

  const login = useCallback(async (body) => {
    const { user: u } = await api.auth.login(body);
    setUser(u);
    applyPrefs(u);
    return u;
  }, [applyPrefs]);

  const register = useCallback(async (body) => {
    const { user: u } = await api.auth.register({
      ...body,
      locale: i18n.resolvedLanguage,
      theme: document.documentElement.dataset.theme,
    });
    setUser(u);
    return u;
  }, [i18n]);

  const logout = useCallback(async () => {
    await api.auth.logout().catch(() => {});
    setUser(null);
  }, []);

  // Fire-and-forget: keeps language and theme in sync across devices.
  const savePrefs = useCallback(
    (prefs) => {
      if (!user) return;
      api.auth.preferences(prefs).then(({ user: u }) => setUser(u)).catch(() => {});
    },
    [user]
  );

  const value = useMemo(
    () => ({ user, loading, login, register, logout, savePrefs }),
    [user, loading, login, register, logout, savePrefs]
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
