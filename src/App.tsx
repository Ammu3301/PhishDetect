import { useCallback, useEffect, useState } from 'react';
import {
  ArrowLeft,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  WifiOff,
} from 'lucide-react';
import type { AuthUser, DashboardStats, ModelMetrics, PageRoute, ScanRecord } from '../shared/types.ts';
import { AuthGate } from './components/AuthGate.tsx';
import { Footer } from './components/Footer.tsx';
import { LanguageSwitcher } from './components/LanguageSwitcher.tsx';
import { MarqueeStrip } from './components/MarqueeStrip.tsx';
import { Navbar } from './components/Navbar.tsx';
import { OfflineIndicator } from './components/OfflineIndicator.tsx';
import { PWAInstallButton } from './components/PWAInstallButton.tsx';
import { AboutPage } from './pages/AboutPage.tsx';
import { ContactPage } from './pages/ContactPage.tsx';
import { DashboardPage } from './pages/DashboardPage.tsx';
import { HistoryPage } from './pages/HistoryPage.tsx';
import { HomePage } from './pages/HomePage.tsx';
import { ProfilePage } from './pages/ProfilePage.tsx';
import { ScannerPage } from './pages/ScannerPage.tsx';
import { api, setAuthToken } from './services/api.ts';
import {
  getOfflineModelMetrics,
  loadOfflineScans,
  removeOfflineScan,
} from './services/offlineScanner.ts';

export default function App() {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [pendingPinUser, setPendingPinUser] = useState<AuthUser | null>(null);
  const [isLocked, setIsLocked] = useState(false);
  const [checkingSession, setCheckingSession] = useState(true);

  const [activePage, setActivePage] = useState<PageRoute>('home');
  const [offlineMode, setOfflineMode] = useState(false);
  const [offlineScans, setOfflineScans] = useState<ScanRecord[]>(() => loadOfflineScans());
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [statsLoading, setStatsLoading] = useState(false);
  const [modelMetrics, setModelMetrics] = useState<ModelMetrics | null>(null);
  const [historyRefreshToken, setHistoryRefreshToken] = useState(0);

  const loadStats = useCallback(async () => {
    setStatsLoading(true);
    try {
      const data = await api.getDashboardStats();
      setStats(data);
    } catch {
      // Handled safely without crashing the UI
    } finally {
      setStatsLoading(false);
    }
  }, []);

  const loadMetrics = useCallback(async () => {
    try {
      const metrics = await api.getModelMetrics();
      setModelMetrics(metrics);
    } catch {
      setModelMetrics(getOfflineModelMetrics());
    }
  }, []);

  useEffect(() => {
    void loadMetrics();
  }, [loadMetrics]);

  // Restore persistent HttpOnly cookie session on page reload
  useEffect(() => {
    let active = true;
    api
      .getMe()
      .then((res) => {
        if (!active) return;
        if (res.stage === 'authenticated') {
          setUser(res.user);
          setPendingPinUser(null);
          setIsLocked(false);
        } else {
          setPendingPinUser(res.user);
          setUser(null);
          setIsLocked(true);
        }
      })
      .catch(() => {
        // Not signed in — stay on AuthGate cleanly
      })
      .finally(() => {
        if (active) setCheckingSession(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (user) {
      void loadStats();
    }
  }, [user, loadStats]);

  const handleAuthenticated = (authedUser: AuthUser) => {
    setUser(authedUser);
    setPendingPinUser(null);
    setIsLocked(false);
    setOfflineMode(false);
  };

  const handlePinStage = (stageUser: AuthUser) => {
    setPendingPinUser(stageUser);
    setUser(null);
    setIsLocked(false);
  };

  const handleLock = async () => {
    try {
      const res = await api.lockSession();
      setAuthToken(res.token);
      setPendingPinUser(res.user);
      setUser(null);
      setIsLocked(true);
    } catch {
      // Fall back to full sign-out if lock call fails
      await handleLogout();
    }
  };

  const handleLogout = async () => {
    try {
      await api.logout();
    } catch {
      // Clear local session regardless
    }
    setAuthToken(null);
    setUser(null);
    setPendingPinUser(null);
    setIsLocked(false);
    setStats(null);
    setActivePage('home');
  };

  const handleScanCompleted = (_record: ScanRecord) => {
    setHistoryRefreshToken((n) => n + 1);
    void loadStats();
  };

  if (checkingSession) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#070B12] text-sm text-[#94A3B8]">
        Loading PhishDetect...
      </div>
    );
  }

  const handleOfflineScanCompleted = (_record: ScanRecord) => {
    setOfflineScans(loadOfflineScans());
  };

  const handleDeleteOfflineScan = (id: string) => {
    removeOfflineScan(id);
    setOfflineScans(loadOfflineScans());
  };

  // Standalone offline scanner shell when disconnected and user chooses offline mode
  if (!user && offlineMode) {
    return (
      <div className="flex min-h-screen flex-col bg-[#070B12] text-[#F8FAFC]">
        <header className="no-print sticky top-0 z-40 border-b border-[#3B82F6]/20 bg-[#070B12]/90 backdrop-blur-xl">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6 lg:px-8">
            <div className="flex items-center gap-2.5">
              <img
                src="/icon.svg"
                alt="PhishDetect"
                className="h-9 w-9 rounded-lg border border-[#3B82F6]/35 bg-[#0F172A] p-1"
              />
              <div className="leading-tight">
                <p className="font-[Outfit] text-base font-bold tracking-tight text-white">
                  Phish<span className="text-[#3B82F6]">Detect</span>
                </p>
                <p className="inline-flex items-center gap-1 text-[11px] text-[#FBBF24]">
                  <WifiOff className="h-3 w-3" />
                  Offline Scanner
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <PWAInstallButton />
              <LanguageSwitcher />
              <button
                type="button"
                onClick={() => setOfflineMode(false)}
                className="btn-black-shadow inline-flex items-center gap-1.5 rounded-lg border border-[#3B82F6]/30 bg-[#0F172A] px-3.5 py-2 text-xs font-semibold text-[#E2E8F0] hover:border-[#60A5FA]/60 hover:text-white"
              >
                <ArrowLeft className="h-3.5 w-3.5 text-[#60A5FA]" />
                Back to Sign In
              </button>
            </div>
          </div>
        </header>

        <main className="flex-1">
          <div className="no-print mx-auto max-w-5xl px-4 pt-6 sm:px-6 lg:px-8">
            <div className="rounded-xl border border-[#F59E0B]/40 bg-[#1B1406]/70 px-4 py-3 text-xs leading-relaxed text-[#FDE68A]">
              Running the on-device Random Forest classifier directly in your browser.
              Account sync, DNS/TLS checks, and email alerts automatically require an internet connection.
            </div>
          </div>

          <ScannerPage offlineOnly onScanCompleted={handleOfflineScanCompleted} />

          <section className="no-print mx-auto max-w-5xl px-4 pb-16 sm:px-6 lg:px-8">
            <div className="glass-panel rounded-2xl border border-[#3B82F6]/20 p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-[Outfit] text-lg font-bold text-white">
                  Recent Offline Scans ({offlineScans.length})
                </h2>
                <span className="text-xs text-[#94A3B8]">
                  Stored locally on this device only
                </span>
              </div>

              {offlineScans.length === 0 ? (
                <p className="mt-4 text-sm text-[#94A3B8]">
                  No offline scans saved yet. Enter a URL above to analyze it without internet.
                </p>
              ) : (
                <ul className="mt-4 divide-y divide-[#3B82F6]/15">
                  {offlineScans.map((rec) => {
                    const isPhish = rec.prediction === 'Potentially Phishing';
                    return (
                      <li
                        key={rec.id}
                        className="flex flex-wrap items-center justify-between gap-3 py-3"
                      >
                        <div className="min-w-0 flex-1">
                          <p className="truncate font-mono text-xs text-white">{rec.url}</p>
                          <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs">
                            <span
                              className={`inline-flex items-center gap-1 font-semibold ${
                                isPhish ? 'text-[#F87171]' : 'text-[#4ADE80]'
                              }`}
                            >
                              {isPhish ? (
                                <ShieldAlert className="h-3.5 w-3.5" />
                              ) : (
                                <ShieldCheck className="h-3.5 w-3.5" />
                              )}
                              {rec.prediction}
                            </span>
                            <span className="font-mono text-[#CBD5E1] tabular-nums">
                              {Math.round(rec.phishingProbability * 100)}%
                            </span>
                            <span className="text-[#94A3B8]">
                              {new Date(rec.scannedAt).toLocaleString()}
                            </span>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleDeleteOfflineScan(rec.id)}
                          aria-label={`Delete offline scan for ${rec.url}`}
                          className="btn-black-shadow inline-flex items-center gap-1 rounded-lg border border-[#EF4444]/35 bg-[#1B0E11] px-2.5 py-1.5 text-xs font-medium text-[#FCA5A5] hover:border-[#EF4444]/65 hover:text-white"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Remove
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </section>
        </main>

        <OfflineIndicator />
      </div>
    );
  }

  // Enforce secure authentication + Security PIN gate before entering the app
  if (!user) {
    return (
      <>
        <AuthGate
          pendingUser={pendingPinUser}
          isLocked={isLocked}
          onAuthenticated={handleAuthenticated}
          onPinStage={handlePinStage}
          onFullSignOut={() => void handleLogout()}
          onEnterOfflineMode={() => setOfflineMode(true)}
        />
        <OfflineIndicator />
      </>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#070B12] text-[#F8FAFC]">
      <Navbar
        activePage={activePage}
        onNavigate={setActivePage}
        user={user}
        onLock={() => void handleLock()}
        onLogout={() => void handleLogout()}
      />
      <MarqueeStrip />

      <main className="flex-1">
        {activePage === 'home' && (
          <HomePage stats={stats} onNavigate={setActivePage} />
        )}
        {activePage === 'scanner' && (
          <ScannerPage
            onScanCompleted={handleScanCompleted}
            onNavigate={setActivePage}
          />
        )}
        {activePage === 'dashboard' && (
          <DashboardPage
            stats={stats}
            modelMetrics={modelMetrics}
            loading={statsLoading}
            onRefresh={() => void loadStats()}
            onNavigate={setActivePage}
          />
        )}
        {activePage === 'history' && (
          <HistoryPage
            refreshToken={historyRefreshToken}
            onScanDeleted={() => void loadStats()}
            onNavigate={setActivePage}
          />
        )}
        {activePage === 'about' && <AboutPage modelMetrics={modelMetrics} />}
        {activePage === 'contact' && <ContactPage user={user} />}
        {activePage === 'profile' && (
          <ProfilePage
            user={user}
            stats={stats}
            onUserUpdated={setUser}
            onLock={() => void handleLock()}
            onAccountDeleted={() => {
              setAuthToken(null);
              setUser(null);
              setPendingPinUser(null);
              setIsLocked(false);
              setStats(null);
              setActivePage('home');
            }}
          />
        )}
      </main>

      <Footer onNavigate={setActivePage} />
      <OfflineIndicator />
    </div>
  );
}
