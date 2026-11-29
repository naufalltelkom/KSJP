import { useCallback, useEffect, useRef, useState, useTransition } from 'react';
import Layout from './components/Layout';
import KsjpSplashOverlay from './components/KsjpSplashOverlay';
import LoginView from './components/LoginView';
import { AuthProvider, useAuth } from './context/AuthContext';
import DashboardPage from './pages/DashboardPage';
import JadwalPage from './pages/JadwalPage';
import KalenderPage from './pages/KalenderPage';
import NotifikasiPage from './pages/NotifikasiPage';
import ProfilPage from './pages/ProfilPage';
import AdminPortalPage from './pages/AdminPortalPage';
import {
  fetchJadwal,
  fetchKalender,
  fetchNotifikasi,
  markAllNotifikasiRead,
  markNotifikasiRead,
} from './services/api';
import {
  evaluateLocalBellAlert,
  getWibDateString,
  hasBellAlertBeenSent,
  markBellAlertSent,
  showOsPopupNotification,
  syncExistingPushSubscription,
} from './utils/notifications';

function PortalShell() {
  const { user, isAuthenticated, initializing } = useAuth();
  const [activeTab, setActiveTab] = useState(() => {
    try {
      return localStorage.getItem('ksjp_post_login_tab') || 'dashboard';
    } catch {
      return 'dashboard';
    }
  });
  const [pageTab, setPageTab] = useState(activeTab);
  const [, startTabTransition] = useTransition();
  const [kalenderSearch, setKalenderSearch] = useState('');

  const [jadwalData, setJadwalData] = useState(null);
  const [kalenderItems, setKalenderItems] = useState([]);
  const [notifikasiState, setNotifikasiState] = useState({
    unreadCount: 0,
    pengingat_pergantian_jam: null,
    items: [],
  });
  const [loadingInitial, setLoadingInitial] = useState(false);
  const [toast, setToast] = useState(null);
  const [startupStage, setStartupStage] = useState('loading'); // 'loading' | 'done' | 'hidden'

  const bootStartedAtRef = useRef(Date.now());
  const knownNotifIdsRef = useRef(new Set());
  const firstPollDoneRef = useRef(false);

  useEffect(() => {
    if (initializing || startupStage !== 'loading') return undefined;
    const elapsed = Date.now() - bootStartedAtRef.current;
    const remaining = Math.max(0, 1050 - elapsed);
    const timer = setTimeout(() => {
      setStartupStage('done');
    }, remaining);
    return () => clearTimeout(timer);
  }, [initializing, startupStage]);

  const loadNotifikasi = useCallback(async (showToastOnNew = false) => {
    try {
      const res = await fetchNotifikasi({ limit: 50 });
      const items = res?.data || [];
      const unreadCount = res?.unread_count ?? 0;

      if (showToastOnNew && firstPollDoneRef.current) {
        const newestUnread = items.find(
          (item) => !item.is_read && !knownNotifIdsRef.current.has(item.id)
        );
        if (newestUnread) {
          setToast({
            title: newestUnread.judul,
            message: newestUnread.pesan,
          });
          showOsPopupNotification(
            newestUnread.judul,
            newestUnread.pesan,
            `ksjp-notif-${newestUnread.id}`
          );
        }
      }

      const bell = res?.pengingat_pergantian_jam;
      if (bell?.pengingat_aktif && bell?.pesan_pengingat) {
        const todayStr = getWibDateString();
        const bellStage = bell.peringatan_jenis || 'bell';
        const slotRefRaw =
          bellStage === 'pergantian_pelajaran'
            ? bell.slot_berikutnya?.jam_mulai || bell.slot_aktif?.jam_selesai || 'end'
            : bell.slot_aktif?.jam_selesai || bell.slot_berikutnya?.jam_mulai || 'slot';
        const slotRef = String(slotRefRaw).replace(/[^a-zA-Z0-9]/g, '');
        const bellTag = `ksjp_bell_${todayStr}_${bellStage}_${slotRef}`;

        if (!hasBellAlertBeenSent(bellTag)) {
          markBellAlertSent(bellTag);
          const bellTitle = bell.peringatan_judul || 'Pengingat Pergantian Jam KSJP';
          if (showToastOnNew) {
            setToast({
              title: bellTitle,
              message: bell.pesan_pengingat,
            });
          }
          showOsPopupNotification(bellTitle, bell.pesan_pengingat, bellTag);
        }
      }

      items.forEach((item) => knownNotifIdsRef.current.add(item.id));
      firstPollDoneRef.current = true;

      setNotifikasiState({
        unreadCount,
        pengingat_pergantian_jam: res?.pengingat_pergantian_jam || null,
        items,
      });
    } catch {
      // Abaikan error sementara saat polling background
    }
  }, []);

  const loadAllData = useCallback(async () => {
    setLoadingInitial(true);
    try {
      const [jadwalRes, kalenderRes] = await Promise.all([
        fetchJadwal({ mode: 'harian' }),
        fetchKalender(),
      ]);

      setJadwalData({ harian: jadwalRes?.data || null, kelas: jadwalRes?.kelas || null });
      setKalenderItems(kalenderRes?.data || []);
      await loadNotifikasi(false);
    } finally {
      setLoadingInitial(false);
    }
  }, [loadNotifikasi]);

  useEffect(() => {
    if (!isAuthenticated) {
      firstPollDoneRef.current = false;
      knownNotifIdsRef.current.clear();
      return;
    }

    let cleanupTabTimer = null;
    try {
      const postTab = localStorage.getItem('ksjp_post_login_tab');
      if (postTab) {
        if (postTab === 'admin' && (user?.role === 'guru' || user?.role === 'admin_organisasi')) {
          setActiveTab('admin');
          setPageTab('admin');
        } else if (postTab !== 'admin') {
          setActiveTab(postTab);
          setPageTab(postTab);
        }
        cleanupTabTimer = setTimeout(() => {
          try {
            localStorage.removeItem('ksjp_post_login_tab');
          } catch {
            // Abaikan
          }
        }, 250);
      }
    } catch {
      // Abaikan
    }

    loadAllData();
    syncExistingPushSubscription();

    const pollNow = () => {
      loadNotifikasi(true);
      fetchJadwal({ mode: 'harian' })
        .then((res) => {
          setJadwalData({ harian: res?.data || null, kelas: res?.kelas || null });
        })
        .catch(() => {});
    };

    const interval = setInterval(pollNow, 10000);
    const handleResume = () => {
      if (document.visibilityState === 'visible') {
        pollNow();
      }
    };

    document.addEventListener('visibilitychange', handleResume);
    window.addEventListener('focus', pollNow);

    return () => {
      if (cleanupTabTimer) clearTimeout(cleanupTabTimer);
      clearInterval(interval);
      document.removeEventListener('visibilitychange', handleResume);
      window.removeEventListener('focus', pollNow);
    };
  }, [isAuthenticated, user?.role, loadAllData, loadNotifikasi]);

  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(() => setToast(null), 7000);
    return () => clearTimeout(timer);
  }, [toast]);

  // Evaluasi presisi tiap 5 detik untuk pengingat -10 menit ("Sebentar lagi selesai...") & -5 menit ("Pergantian Pelajaran & Ruangan")
  useEffect(() => {
    if (!isAuthenticated || !jadwalData?.harian) return undefined;

    const checkBell = () => {
      const alert = evaluateLocalBellAlert(jadwalData.harian);
      if (!alert) return;

      if (hasBellAlertBeenSent(alert.key)) return;

      markBellAlertSent(alert.key);
      setToast({ title: alert.title, message: alert.body });
      showOsPopupNotification(alert.title, alert.body, alert.key);
    };

    checkBell();
    const bellTimer = setInterval(checkBell, 5000);
    return () => clearInterval(bellTimer);
  }, [isAuthenticated, jadwalData]);

  const handleMarkRead = async (id) => {
    await markNotifikasiRead(id);
    await loadNotifikasi(false);
  };

  const handleMarkAllRead = async () => {
    await markAllNotifikasiRead();
    await loadNotifikasi(false);
  };

  const handleSelectTab = useCallback((nextTab) => {
    setActiveTab(nextTab);
    if (typeof window !== 'undefined' && window.scrollY > 0) {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
    startTabTransition(() => {
      setPageTab(nextTab);
    });
  }, []);

  const showSplash = startupStage !== 'hidden' || initializing;

  if (showSplash && (!isAuthenticated || initializing)) {
    return (
      <KsjpSplashOverlay
        visible
        status={!initializing && startupStage === 'done' ? 'done' : 'loading'}
        loadingLabel="Memuat Aplikasi KSJP..."
        doneLabel="Aplikasi Siap"
        onComplete={() => setStartupStage('hidden')}
      />
    );
  }

  if (!isAuthenticated) {
    return <LoginView />;
  }

  const isStaff = user?.role === 'guru' || user?.role === 'admin_organisasi';
  const momentumCount = (jadwalData?.harian?.jadwal || []).filter((s) => s.is_momentum).length;
  const pergantianAktif = Boolean(
    jadwalData?.harian?.pergantian_jam?.pengingat_aktif ||
      notifikasiState?.pengingat_pergantian_jam?.pengingat_aktif
  );

  return (
    <>
      {showSplash && (
        <KsjpSplashOverlay
          visible
          status={!initializing && startupStage === 'done' ? 'done' : 'loading'}
          loadingLabel="Memuat Aplikasi KSJP..."
          doneLabel="Aplikasi Siap"
          onComplete={() => setStartupStage('hidden')}
        />
      )}
      <Layout
        activeTab={activeTab}
        onSelectTab={handleSelectTab}
        unreadCount={notifikasiState.unreadCount}
        momentumCount={momentumCount}
        pergantianAktif={pergantianAktif}
        searchQuery={kalenderSearch}
        onSearchSubmit={(q) => {
          setKalenderSearch(q);
          handleSelectTab('kalender');
        }}
        toast={toast}
        onDismissToast={() => setToast(null)}
      >
        {pageTab !== 'admin' && (
          <div key={pageTab} className="ksjp-page-transition flex-1 flex flex-col min-w-0 w-full">
            {pageTab === 'dashboard' && (
              <DashboardPage
                jadwalData={jadwalData}
                kalenderItems={kalenderItems}
                notifikasiState={notifikasiState}
                onNavigate={handleSelectTab}
                onRefreshAll={loadAllData}
                loading={loadingInitial}
              />
            )}

            {pageTab === 'jadwal' && <JadwalPage initialHarianData={jadwalData?.harian} />}

            {pageTab === 'kalender' && (
              <KalenderPage kalenderItems={kalenderItems} externalSearch={kalenderSearch} />
            )}

            {pageTab === 'notifikasi' && (
              <NotifikasiPage
                notifikasiState={notifikasiState}
                onMarkRead={handleMarkRead}
                onMarkAllRead={handleMarkAllRead}
                onRefresh={() => loadNotifikasi(false)}
              />
            )}

            {pageTab === 'profil' && <ProfilPage />}
          </div>
        )}

        {/* Keep AdminPortalPage mounted in background for staff so Filament SSO pre-warms during splash and tab switches are instant */}
        {isStaff && (
          <div className={pageTab === 'admin' ? 'flex-1 flex flex-col min-h-0 w-full' : 'hidden'}>
            <AdminPortalPage preloadedSsoUrl={user?.filament_sso_url || ''} />
          </div>
        )}
      </Layout>
    </>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <PortalShell />
    </AuthProvider>
  );
}
