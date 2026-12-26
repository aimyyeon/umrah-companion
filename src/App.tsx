import { Suspense, lazy, useCallback, useEffect, useState } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { BottomNav } from './components/BottomNav';
import { EmergencyDrawer } from './components/EmergencyDrawer';
import { PwaStatus } from './components/PwaStatus';
import { SettingsSheet } from './components/SettingsSheet';
import { TopBar } from './components/TopBar';
import { FocusUtilitiesBar } from './components/ritual/FocusUtilitiesBar';
import { RitualLayout } from './components/ritual/RitualLayout';
import { EmergencyDrawerProvider } from './context/EmergencyDrawerContext';
import verifiedDuaSeeds from './data/verifiedDuas.json';
import { seedVerifiedDuas } from './db/seed';
import { seedSolatSunat } from './db/solatSunatRepository';
import { useT } from './lib/i18n';
import { isKirimServiceConfigured } from './lib/kirimConfig';
import { syncKirimInbox } from './lib/kirimInbox';
import DuaVaultPage from './pages/DuaVaultPage';
import KirimDoaPage from './pages/KirimDoaPage';
import RawdahPage from './pages/RawdahPage';
import RitualPage from './pages/RitualPage';
import RulesPage from './pages/RulesPage';
import SeerahPage from './pages/SeerahPage';
import SolatSunatPage from './pages/SolatSunatPage';
import SouvenirsPage from './pages/SouvenirsPage';

const PracticePage = lazy(() => import('./pages/PracticePage'));

export default function App() {
  const [settingsOpen, setSettingsOpen] = useState(false);
  const location = useLocation();
  const { t } = useT();

  const openSettings = useCallback(() => setSettingsOpen(true), []);
  const closeSettings = useCallback(() => setSettingsOpen(false), []);

  // Standalone friend-facing Kirim Doa route: completely isolated from personal app chrome.
  const isKirimRoute =
    location.pathname === '/kirim' || location.pathname.startsWith('/kirim/');
  const isPracticeRoute = location.pathname === '/ritual/practice';

  useEffect(() => {
    if (isKirimRoute) return;
    void seedVerifiedDuas(verifiedDuaSeeds).catch((error) => {
      console.error('[seed] verified duas failed:', error);
    });
    void seedSolatSunat().catch((error) => {
      console.error('[seed] solat sunat failed:', error);
    });
    if (isKirimServiceConfigured()) {
      void syncKirimInbox().catch(() => {
        // Offline or unreachable — stays completely silent
      });
    }
  }, [isKirimRoute]);

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
  }, [location.pathname]);

  if (isKirimRoute) {
    return <KirimDoaPage />;
  }

  if (isPracticeRoute) {
    return (
      <Suspense
        fallback={
          <div className="flex min-h-dvh items-center justify-center bg-bg text-sm text-muted">
            {t('Loading Practice Mode…', 'Memuatkan Mod Latihan…')}
          </div>
        }
      >
        <PracticePage />
      </Suspense>
    );
  }

  return (
    <EmergencyDrawerProvider>
      <div className="min-h-dvh bg-bg text-fg">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[60] focus:rounded-xl focus:bg-accent focus:px-4 focus:py-2 focus:text-sm focus:font-bold focus:text-accent-fg"
        >
          {t('Skip to content', 'Langkau ke kandungan')}
        </a>

        <div className="sticky top-0 z-30">
          <TopBar onOpenSettings={openSettings} />
          <FocusUtilitiesBar />
        </div>

        <main
          id="main"
          className="mx-auto w-full max-w-lg px-4 pb-[calc(92px+env(safe-area-inset-bottom,0px))] pt-4"
        >
          <Routes>
            <Route path="/" element={<Navigate to="/ritual" replace />} />
            <Route path="/ritual" element={<RitualLayout />}>
              <Route index element={<RitualPage />} />
              <Route path="solat-sunat" element={<SolatSunatPage />} />
              <Route path="rawdah" element={<RawdahPage />} />
            </Route>
            <Route path="/duas" element={<DuaVaultPage />} />
            <Route path="/rules" element={<RulesPage />} />
            <Route path="/history" element={<SeerahPage />} />
            <Route path="/souvenirs" element={<SouvenirsPage />} />
            <Route path="/kirim" element={<KirimDoaPage />} />
            <Route path="/kirim/:boxId" element={<KirimDoaPage />} />
            <Route path="*" element={<Navigate to="/ritual" replace />} />
          </Routes>
        </main>

        <BottomNav />
        <SettingsSheet open={settingsOpen} onClose={closeSettings} />
        <EmergencyDrawer />
        <PwaStatus />
      </div>
    </EmergencyDrawerProvider>
  );
}
