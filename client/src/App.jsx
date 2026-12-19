import { useEffect } from 'react';
import { Routes, Route, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';
import Navbar from './components/Navbar.jsx';
import { Protected, GuestOnly } from './components/RouteGuards.jsx';
import Landing from './pages/Landing.jsx';
import AuthForm from './pages/AuthForm.jsx';
import Library from './pages/Library.jsx';
import NotFound from './pages/NotFound.jsx';

export default function App() {
  const { t, i18n } = useTranslation();
  const { pathname } = useLocation();

  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  useEffect(() => { document.title = `${t('brand')} · ${t('library.title')}`; }, [t, i18n.resolvedLanguage]);

  return (
    <>
      <a href="#main" className="skip">{t('nav.skip')}</a>
      <Navbar />
      <motion.main
        id="main"
        key={pathname}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.18 }}
      >
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/login" element={<GuestOnly><AuthForm mode="login" /></GuestOnly>} />
          <Route path="/register" element={<GuestOnly><AuthForm mode="register" /></GuestOnly>} />
          <Route path="/library" element={<Protected><Library /></Protected>} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </motion.main>
    </>
  );
}
