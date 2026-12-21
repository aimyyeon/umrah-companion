import { useCallback, useEffect, useState } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { BottomNav } from './components/BottomNav';
import { PwaStatus } from './components/PwaStatus';
import { SettingsSheet } from './components/SettingsSheet';
import { TopBar } from './components/TopBar';
import verifiedDuaSeeds from './data/verifiedDuas.json';
import { seedVerifiedDuas } from './db/seed';
import DuaVaultPage from './pages/DuaVaultPage';
import RitualPage from './pages/RitualPage';
import RulesPage from './pages/RulesPage';
import SeerahPage from './pages/SeerahPage';

export default function App() {
  const [settingsOpen, setSettingsOpen] = useState(false);
  const location = useLocation();

  const openSettings = useCallback(() => setSettingsOpen(true), []);
  const closeSettings = useCallback(() => setSettingsOpen(false), []);

  // Seed vetted duas (currently an empty array) into IndexedDB on first load.
  useEffect(() => {
    void seedVerifiedDuas(verifiedDuaSeeds).catch((error) => {
      console.error('[seed] verified duas failed:', error);
    });
  }, []);

  // Each tab starts at the top of its page.
  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
  }, [location.pathname]);

  return (
    <div className="min-h-dvh bg-bg text-fg">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[60] focus:rounded-xl focus:bg-accent focus:px-4 focus:py-2 focus:text-sm focus:font-bold focus:text-accent-fg"
      >
        Skip to content
      </a>

      <TopBar onOpenSettings={openSettings} />

      <main
        id="main"
        className="mx-auto w-full max-w-lg px-4 pb-[calc(92px+env(safe-area-inset-bottom,0px))] pt-5"
      >
        <Routes>
          <Route path="/" element={<Navigate to="/ritual" replace />} />
          <Route path="/ritual" element={<RitualPage />} />
          <Route path="/duas" element={<DuaVaultPage />} />
          <Route path="/rules" element={<RulesPage />} />
          <Route path="/history" element={<SeerahPage />} />
          <Route path="*" element={<Navigate to="/ritual" replace />} />
        </Routes>
      </main>

      <BottomNav />
      <SettingsSheet open={settingsOpen} onClose={closeSettings} />
      <PwaStatus />
    </div>
  );
}
