import { useEffect, useRef, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { usePwaInstall } from '../context/PwaContext';
import { getRoleLabel } from '../utils/date';

const BASE_NAV_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', mobileLabel: 'Home', railLabel: 'DASHBOARD', icon: 'home' },
  { id: 'jadwal', label: 'Jadwal Pelajaran', mobileLabel: 'Jadwal', railLabel: 'JADWAL', icon: 'schedule' },
  { id: 'kalender', label: 'Kalender Akademik', mobileLabel: 'Kalender', railLabel: 'KALENDER', icon: 'calendar_month' },
  { id: 'notifikasi', label: 'Notifikasi', mobileLabel: 'Notif', railLabel: 'NOTIFIKASI', icon: 'notifications' },
  { id: 'profil', label: 'Profil & Sesi', mobileLabel: 'Profil', railLabel: 'PROFIL', icon: 'person' },
];

export default function Layout({
  activeTab,
  onSelectTab,
  unreadCount = 0,
  momentumCount = 0,
  pergantianAktif = false,
  searchQuery = '',
  onSearchSubmit,
  toast,
  onDismissToast,
  children,
}) {
  const { user, logout } = useAuth();
  const { triggerInstall, installed, isMobileDevice } = usePwaInstall();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [localSearch, setLocalSearch] = useState(searchQuery);
  const [collapsed, setCollapsed] = useState(() => {
    try {
      return localStorage.getItem('ksjp_sidebar_collapsed') === '1';
    } catch {
      return false;
    }
  });
  const [brandHovered, setBrandHovered] = useState(false);
  const [dragPos, setDragPos] = useState(null); // continuous float position while swiping
  const sidebarSearchRef = useRef(null);
  const bottomNavRef = useRef(null);
  const pointerSwipeRef = useRef({ active: false, startX: 0, didSwipe: false });

  useEffect(() => {
    setLocalSearch(searchQuery);
  }, [searchQuery]);

  const isStaff = user?.role === 'guru' || user?.role === 'admin_organisasi';
  const isAdminTab = activeTab === 'admin' && isStaff;
  const navItems = isStaff
    ? [
        ...BASE_NAV_ITEMS.slice(0, 4),
        { id: 'admin', label: 'Halaman Admin', mobileLabel: 'Admin', railLabel: 'ADMIN', icon: 'admin_panel_settings' },
        BASE_NAV_ITEMS[4],
      ]
    : BASE_NAV_ITEMS;

  const activeNavIndex = Math.max(
    0,
    navItems.findIndex((item) => item.id === activeTab)
  );
  const dropletPos = dragPos !== null ? dragPos : activeNavIndex;
  const highlightedIndex = dragPos !== null ? Math.round(dragPos) : activeNavIndex;

  const resolveSwipeFloat = (clientX) => {
    const rect = bottomNavRef.current?.getBoundingClientRect();
    if (!rect || rect.width <= 0) return activeNavIndex;
    const trackWidth = Math.max(1, rect.width - 8);
    const slotWidth = trackWidth / navItems.length;
    const raw = (clientX - rect.left - 4 - slotWidth / 2) / slotWidth;
    return Math.min(navItems.length - 1, Math.max(0, raw));
  };

  const toggleCollapsed = () => {
    setCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('ksjp_sidebar_collapsed', next ? '1' : '0');
      } catch {
        // Abaikan error localStorage
      }
      return next;
    });
  };

  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'b') {
        e.preventDefault();
        toggleCollapsed();
      } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCollapsed(false);
        try {
          localStorage.setItem('ksjp_sidebar_collapsed', '0');
        } catch {
          // Abaikan
        }
        setTimeout(() => {
          sidebarSearchRef.current?.focus();
        }, 120);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const initials = (user?.nama_lengkap || 'KS')
    .split(' ')
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase();

  const adminUrl =
    import.meta.env.VITE_ADMIN_URL ||
    (import.meta.env.DEV
      ? 'http://127.0.0.1:8000/admin'
      : 'https://ksjp-stematel-api.vercel.app/admin');

  const activeNavMeta = navItems.find((n) => n.id === activeTab) || navItems[0];

  const handleSearch = (e) => {
    e.preventDefault();
    if (onSearchSubmit) {
      onSearchSubmit(localSearch);
    }
  };

  const quickStatusDots = [
    {
      id: 'kalender',
      label: 'T.A. 2026/2027',
      badge: 'Live',
      dotClass: 'bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.85)]',
    },
    {
      id: 'jadwal',
      label: 'Jadwal Hari Ini',
      badge: momentumCount > 0 ? `${momentumCount} Mom` : 'Aktif',
      dotClass: 'bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.85)]',
    },
    {
      id: 'notifikasi',
      label: 'Bel Real-Time',
      badge: pergantianAktif ? 'Dekat' : 'Siaga',
      dotClass: 'bg-[#F59E0B] shadow-[0_0_8px_rgba(245,158,11,0.85)]',
    },
  ];

  // Contextual icons on the attached right white utility rail (adapts per active tab)
  const railActions = (() => {
    if (activeTab === 'jadwal') {
      return [
        { icon: 'calendar_month', label: 'Kalender Akademik', onClick: () => onSelectTab('kalender') },
        { icon: 'notifications', label: 'Notifikasi', onClick: () => onSelectTab('notifikasi') },
        { icon: 'person', label: 'Profil & Akun', onClick: () => onSelectTab('profil') },
      ];
    }
    if (activeTab === 'kalender') {
      return [
        {
          icon: 'search',
          label: 'Cari Agenda (⌘K)',
          onClick: () => sidebarSearchRef.current?.focus(),
        },
        { icon: 'schedule', label: 'Jadwal Pelajaran', onClick: () => onSelectTab('jadwal') },
        { icon: 'home', label: 'Dashboard', onClick: () => onSelectTab('dashboard') },
      ];
    }
    return [
      { icon: 'schedule', label: 'Jadwal Pelajaran', onClick: () => onSelectTab('jadwal') },
      { icon: 'calendar_month', label: 'Kalender Akademik', onClick: () => onSelectTab('kalender') },
      { icon: 'tune', label: 'Ciutkan (⌘B)', onClick: toggleCollapsed },
    ];
  })();

  return (
    <div
      className={`min-h-screen w-full overflow-x-clip flex transition-colors duration-300 ${
        isAdminTab ? 'bg-[#061222] text-white' : 'bg-[#FAFBFD] text-[#061222]'
      }`}
    >
      {/* Desktop Floating Glassy Sidebar V10 */}
      <aside
        className={`hidden lg:flex fixed top-3.5 left-3.5 bottom-3.5 z-30 glassy-sidebar-shell select-none ${
          collapsed
            ? 'w-[68px] rounded-full overflow-visible'
            : 'w-[272px] xl:w-[300px] rounded-[30px] overflow-hidden'
        }`}
      >
        {/* Left Translucent Glass Pane */}
        <div
          className={`flex-1 min-w-0 flex flex-col h-full ${
            collapsed ? 'items-center py-2.5 px-2 overflow-visible' : 'py-2.5 pl-0 pr-0'
          }`}
        >
          {/* Brand Header */}
          {collapsed ? (
            <div className="relative flex justify-center w-full mb-2.5">
              <button
                type="button"
                onClick={toggleCollapsed}
                onMouseEnter={() => setBrandHovered(true)}
                onMouseLeave={() => setBrandHovered(false)}
                aria-label="Perluas Sidebar (⌘B)"
                className="glassy-tip-trigger relative w-[42px] h-[42px] rounded-full glassy-circle-btn flex items-center justify-center cursor-pointer"
              >
                {brandHovered ? (
                  <span className="material-symbols-outlined text-[20px] text-white transition-transform duration-200">
                    dock_to_right
                  </span>
                ) : (
                  <img
                    src="/images/ksjp-logo-v3.png"
                    alt="Logo KSJP"
                    className="w-8 h-8 rounded-full object-cover border border-[#2D5B75]"
                  />
                )}
                <span className="glassy-tooltip flex items-center gap-2">
                  <span>Expand</span>
                  <kbd className="px-1.5 py-0.5 rounded bg-white/15 text-[10px] font-mono text-white/90">
                    ⌘B
                  </kbd>
                </span>
              </button>
            </div>
          ) : (
            <div className="px-3.5 pb-3 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <img
                  src="/images/ksjp-logo-v3.png"
                  alt="Logo KSJP"
                  className="w-9 h-9 rounded-xl border border-[#2D5B75] shadow-sm object-cover shrink-0"
                />
                <div className="min-w-0 glassy-stagger-item">
                  <div className="text-[13px] font-extrabold tracking-tight text-white truncate">
                    KSJP Stematel
                  </div>
                  <div className="text-[10px] font-medium text-[#EBF3F9]/80 truncate">
                    Portal Siswa &amp; Jadwal
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={toggleCollapsed}
                title="Ciutkan Sidebar (⌘B)"
                aria-label="Ciutkan Sidebar"
                className="w-7 h-7 rounded-full glassy-circle-btn flex items-center justify-center shrink-0 cursor-pointer"
              >
                <span className="material-symbols-outlined text-[16px]">chevron_left</span>
              </button>
            </div>
          )}

          {/* Search Pill */}
          {collapsed ? (
            <div className="relative flex justify-center w-full mb-2">
              <button
                type="button"
                onClick={() => {
                  setCollapsed(false);
                  try {
                    localStorage.setItem('ksjp_sidebar_collapsed', '0');
                  } catch {
                    // Abaikan
                  }
                  setTimeout(() => sidebarSearchRef.current?.focus(), 140);
                }}
                aria-label="Cari Agenda"
                className="glassy-tip-trigger relative w-[40px] h-[40px] rounded-full glassy-circle-btn flex items-center justify-center cursor-pointer"
              >
                <span className="material-symbols-outlined text-[18px]">search</span>
                <span className="glassy-tooltip flex items-center gap-2">
                  <span>Cari agenda</span>
                  <kbd className="px-1.5 py-0.5 rounded bg-white/15 text-[10px] font-mono text-white/90">
                    ⌘K
                  </kbd>
                </span>
              </button>
            </div>
          ) : (
            <form onSubmit={handleSearch} className="px-3.5 pb-1">
              <div className="relative flex items-center rounded-full bg-white/12 border border-white/20 px-3 py-1.5 shadow-inner focus-within:bg-white/20 focus-within:border-white/40 transition">
                <span className="material-symbols-outlined text-[16px] text-white/75 mr-2 shrink-0">
                  search
                </span>
                <input
                  ref={sidebarSearchRef}
                  type="search"
                  value={localSearch}
                  onChange={(e) => setLocalSearch(e.target.value)}
                  placeholder="Search agenda..."
                  className="w-full bg-transparent text-xs text-white placeholder:text-white/65 focus:outline-none"
                />
                <kbd className="ml-1.5 px-1.5 py-0.5 rounded-md bg-white/15 text-[9px] font-bold text-white/85 shrink-0">
                  ⌘K
                </kbd>
              </div>
            </form>
          )}

          {/* Navigation Items (Supports Seamless Cutout Active Tab) */}
          <nav
            className={`flex-1 ${
              collapsed
                ? 'flex flex-col items-center gap-1 py-1 overflow-visible w-full'
                : 'pl-3 pr-0 py-2 space-y-1 overflow-y-auto no-scrollbar'
            }`}
          >
            {navItems.map((item, idx) => {
              const isActive = activeTab === item.id;

              if (collapsed) {
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onSelectTab(item.id)}
                    aria-label={item.label}
                    className={`glassy-tip-trigger relative w-[40px] h-[40px] rounded-full flex items-center justify-center cursor-pointer ${
                      isActive ? 'glassy-circle-active' : 'glassy-circle-btn'
                    }`}
                  >
                    <span
                      className={`material-symbols-outlined text-[19px] ${
                        isActive ? 'material-symbols-fill text-[#061222]' : 'text-white'
                      }`}
                    >
                      {item.icon}
                    </span>

                    {item.id === 'notifikasi' && unreadCount > 0 && (
                      <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-[#F59E0B] ring-2 ring-[#061222]" />
                    )}

                    <span className="glassy-tooltip">
                      {item.label}
                      {item.id === 'notifikasi' && unreadCount > 0 ? ` (${unreadCount})` : ''}
                    </span>
                  </button>
                );
              }

              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectTab(item.id)}
                  style={{ animationDelay: `${idx * 30}ms` }}
                  className={`glassy-stagger-item flex items-center justify-between px-3.5 py-2 text-[13px] font-semibold cursor-pointer ${
                    isActive
                      ? 'w-full glassy-tab-active pr-4'
                      : 'w-[calc(100%-12px)] rounded-full glassy-pill'
                  }`}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <span
                      className={`material-symbols-outlined text-[18px] shrink-0 ${
                        isActive ? 'material-symbols-fill text-[#061222]' : 'text-white/95'
                      }`}
                    >
                      {item.icon}
                    </span>
                    <span className="truncate">{item.label}</span>
                  </span>

                  {item.id === 'notifikasi' && unreadCount > 0 && (
                    <span className="w-5 h-5 rounded-full bg-[#F59E0B] text-[#061222] text-[10px] font-extrabold flex items-center justify-center shrink-0 shadow-xs">
                      {unreadCount}
                    </span>
                  )}

                  {item.id === 'jadwal' && momentumCount > 0 && (
                    <span
                      className={`px-2 py-0.5 rounded-full text-[9px] font-extrabold shrink-0 ${
                        isActive ? 'bg-[#123249] text-white' : 'bg-[#F59E0B] text-[#061222]'
                      }`}
                    >
                      {momentumCount} Mom
                    </span>
                  )}
                </button>
              );
            })}

            {/* Divider + Ringkasan Hari Ini */}
            <div
              className={`${
                collapsed ? 'w-6 my-1 border-t border-[#2D5B75]' : 'mr-3 my-2 pt-2 border-t border-[#2D5B75]'
              }`}
            >
              {!collapsed && (
                <div className="flex items-center justify-between px-1 mb-2 glassy-stagger-item">
                  <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#EBF3F9]/75">
                    Ringkasan
                  </span>
                  {isStaff && (
                    <button
                      type="button"
                      onClick={() => onSelectTab('admin')}
                      title="Buka Halaman Admin"
                      className="w-5 h-5 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition cursor-pointer"
                    >
                      <span className="material-symbols-outlined text-[13px]">admin_panel_settings</span>
                    </button>
                  )}
                </div>
              )}

              <div className={collapsed ? 'flex flex-col items-center gap-2.5 pt-1' : 'space-y-1'}>
                {quickStatusDots.map((dot) =>
                  collapsed ? (
                    <button
                      key={dot.id}
                      type="button"
                      onClick={() => onSelectTab(dot.id)}
                      aria-label={dot.label}
                      className="glassy-tip-trigger relative w-6 h-5 flex items-center justify-center cursor-pointer"
                    >
                      <span className={`w-2 h-2 rounded-full ${dot.dotClass}`} />
                      <span className="glassy-tooltip">
                        {dot.label} • {dot.badge}
                      </span>
                    </button>
                  ) : (
                    <button
                      key={dot.id}
                      type="button"
                      onClick={() => onSelectTab(dot.id)}
                      className="w-full flex items-center justify-between px-2 py-1.5 rounded-xl text-[12px] text-[#EBF3F9] hover:bg-white/10 hover:text-white transition cursor-pointer"
                    >
                      <span className="flex items-center gap-2.5 min-w-0">
                        <span className={`w-2 h-2 rounded-full shrink-0 ${dot.dotClass}`} />
                        <span className="truncate font-medium">{dot.label}</span>
                      </span>
                      <span className="px-2 py-0.5 rounded-full bg-white/12 border border-[#2D5B75]/60 text-[10px] font-bold text-[#EBF3F9] shrink-0">
                        {dot.badge}
                      </span>
                    </button>
                  )
                )}
              </div>
            </div>
          </nav>

          {/* Footer: PWA Card (mobile only) + User Avatar Row */}
          {collapsed ? (
            <div className="flex flex-col items-center gap-2 pt-2 border-t border-white/15 w-full">
              {isMobileDevice && (
                <button
                  type="button"
                  onClick={triggerInstall}
                  aria-label="Install Aplikasi Android & iOS"
                  className="glassy-tip-trigger relative w-[38px] h-[38px] rounded-full border-2 border-amber-400/80 bg-white/10 text-amber-300 flex items-center justify-center cursor-pointer hover:scale-105 transition"
                >
                  <span className="material-symbols-outlined text-[17px]">
                    {installed ? 'verified' : 'install_mobile'}
                  </span>
                  <span className="glassy-tooltip">
                    {installed ? 'PWA Terpasang' : 'Install App (Android & iOS)'}
                  </span>
                </button>
              )}

              <button
                type="button"
                onClick={() => onSelectTab('profil')}
                aria-label={user?.nama_lengkap || 'Profil'}
                className="glassy-tip-trigger relative w-[38px] h-[38px] rounded-full bg-[#F59E0B] text-[#061222] text-xs font-extrabold flex items-center justify-center cursor-pointer shadow-md"
              >
                {user?.foto_profil ? (
                  <img
                    src={user.foto_profil}
                    alt={user.nama_lengkap || 'Foto Profil'}
                    className="w-full h-full rounded-full object-cover"
                  />
                ) : (
                  initials
                )}
                <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-emerald-400 ring-2 ring-[#061222]" />
                <span className="glassy-tooltip">
                  {user?.nama_lengkap} • {user?.kelas?.nama_kelas || getRoleLabel(user?.role)}
                </span>
              </button>
            </div>
          ) : (
            <div className="px-3 pt-2 border-t border-[#2D5B75] space-y-2.5 glassy-stagger-item">
              {isMobileDevice && (
                <div className="rounded-2xl bg-white/10 border border-[#2D5B75] p-2.5 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-8 h-8 rounded-full border-2 border-[#F59E0B] bg-[#061222] text-[#F59E0B] flex items-center justify-center shrink-0">
                      <span className="material-symbols-outlined text-[16px]">
                        {installed ? 'verified' : 'install_mobile'}
                      </span>
                    </div>
                    <div className="min-w-0">
                      <div className="text-[11px] font-bold text-white leading-tight truncate">
                        {installed ? 'App Terpasang' : 'PWA Mobile'}
                      </div>
                      <div className="text-[10px] text-[#EBF3F9]/80 leading-tight truncate">
                        {installed ? 'Android & iOS OK' : 'Notif Real-Time'}
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={triggerInstall}
                    className="px-2.5 py-1 rounded-full bg-[#F59E0B] hover:bg-[#FBBF24] text-[#061222] text-[10px] font-extrabold transition shrink-0 cursor-pointer"
                  >
                    {installed ? 'Aktif' : 'Install'}
                  </button>
                </div>
              )}

              <div className="flex items-center justify-between gap-2 px-1 pb-0.5">
                <button
                  type="button"
                  onClick={() => onSelectTab('profil')}
                  className="flex items-center gap-2.5 min-w-0 text-left cursor-pointer group"
                >
                  <div className="relative w-8 h-8 rounded-full bg-[#F59E0B] text-[#061222] text-xs font-extrabold flex items-center justify-center shrink-0 shadow-sm">
                    {user?.foto_profil ? (
                      <img
                        src={user.foto_profil}
                        alt={user.nama_lengkap || 'Foto Profil'}
                        className="w-full h-full rounded-full object-cover"
                      />
                    ) : (
                      initials
                    )}
                    <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-emerald-400 ring-2 ring-[#061222]" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-white truncate max-w-[125px] group-hover:text-[#F59E0B] transition">
                      {user?.nama_lengkap}
                    </div>
                    <div className="text-[10px] text-[#EBF3F9]/75 truncate">
                      {user?.kelas?.nama_kelas || getRoleLabel(user?.role)}
                    </div>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={logout}
                  title="Keluar Akun"
                  aria-label="Keluar Akun"
                  className="w-7 h-7 rounded-full hover:bg-white/15 text-[#EBF3F9]/85 hover:text-white flex items-center justify-center transition shrink-0 cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[16px]">logout</span>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Right Attached White Utility Rail (Expanded Only) */}
        <div
          className={`bg-white flex flex-col items-center justify-between transition-all duration-300 ${
            collapsed
              ? 'w-0 opacity-0 pointer-events-none overflow-hidden py-0'
              : 'w-[48px] opacity-100 py-3.5 shrink-0'
          }`}
        >
          <div className="flex flex-col items-center gap-3">
            {/* Vibrant Coastal Navy Top Action Square */}
            <button
              type="button"
              onClick={() => onSelectTab('jadwal')}
              title="Buka Jadwal Hari Ini"
              className="w-9 h-9 rounded-xl bg-[#123249] hover:bg-[#0D2638] text-white border border-[#2D5B75]/40 shadow-md flex items-center justify-center transition cursor-pointer"
            >
              <span className="material-symbols-outlined text-[18px]">event_note</span>
            </button>

            {/* 3 Contextual White Rail Utility Icons */}
            <div className="flex flex-col items-center gap-1.5 pt-1">
              {railActions.map((act) => (
                <button
                  key={act.label}
                  type="button"
                  onClick={act.onClick}
                  title={act.label}
                  aria-label={act.label}
                  className="w-8 h-8 rounded-full text-slate-600 hover:bg-slate-100 hover:text-slate-900 flex items-center justify-center transition cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[18px]">{act.icon}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Vertical Rotated Active Tab Label */}
          <div className="glassy-vertical-label text-[10px] font-extrabold text-[#123249]/70 select-none pb-1">
            {activeNavMeta.railLabel}
          </div>
        </div>
      </aside>

      {/* Mobile Drawer (Coastal Midnight Theme) */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-[#061222]/65 backdrop-blur-xs"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative w-72 max-w-[85vw] glassy-sidebar-shell rounded-r-[28px] h-full flex flex-col z-10 p-4 text-white">
            <div className="flex items-center justify-between pb-4 border-b border-[#2D5B75]">
              <div className="flex items-center gap-2.5">
                <img
                  src="/images/ksjp-logo-v3.png"
                  alt="Logo KSJP"
                  className="w-9 h-9 rounded-xl border border-[#2D5B75] object-cover shrink-0"
                />
                <div>
                  <div className="text-sm font-extrabold text-white">KSJP STEMATEL</div>
                  <div className="text-[10px] text-[#EBF3F9]/80">Portal Siswa &amp; Jadwal</div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="p-1.5 rounded-full bg-white/10 hover:bg-white/20 text-white"
              >
                <span className="material-symbols-outlined text-[18px]">close</span>
              </button>
            </div>
            <div className="flex-1 py-4 space-y-1.5 overflow-y-auto">
              {navItems.map((item) => {
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      onSelectTab(item.id);
                      setMobileMenuOpen(false);
                    }}
                    className={`w-full flex items-center justify-between px-4 py-2.5 rounded-full text-sm font-semibold transition ${
                      isActive ? 'bg-[#FAFBFD] text-[#061222] shadow-md' : 'glassy-pill'
                    }`}
                  >
                    <span className="flex items-center gap-3">
                      <span
                        className={`material-symbols-outlined text-[20px] ${
                          isActive ? 'material-symbols-fill text-[#123249]' : 'text-white'
                        }`}
                      >
                        {item.icon}
                      </span>
                      {item.label}
                    </span>
                    {item.id === 'notifikasi' && unreadCount > 0 && (
                      <span className="w-5 h-5 rounded-full text-[11px] bg-[#F59E0B] text-[#061222] font-extrabold flex items-center justify-center">
                        {unreadCount}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
            <div className="space-y-2 pt-3 border-t border-[#2D5B75]">
              {isMobileDevice && (
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    triggerInstall();
                  }}
                  className="w-full rounded-full bg-[#F59E0B] text-[#061222] py-2.5 px-3 text-sm font-extrabold flex items-center justify-center gap-2 cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[18px]">install_mobile</span>
                  {installed ? 'Aplikasi Terpasang' : 'Install App (Android & iOS)'}
                </button>
              )}
              <button
                type="button"
                onClick={logout}
                className="w-full rounded-full bg-[#123249] border border-[#2D5B75] text-white py-2.5 text-sm font-semibold cursor-pointer hover:bg-[#0D2638]"
              >
                Keluar Akun
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Content Wrapper (Dynamic Padding Matching Floating Sidebar Width) */}
      <div
        className={`flex-1 flex flex-col min-w-0 w-full overflow-x-clip transition-[padding] duration-300 ease-out ${
          collapsed ? 'lg:pl-[94px]' : 'lg:pl-[298px] xl:pl-[326px]'
        }`}
      >
        {/* iOS Liquid Glass Topbar (Grey Glass + Black Typography) */}
        <header className="mx-3 sm:mx-6 mt-3.5 h-16 sticky top-3.5 z-20 ios-liquid-glass-nav px-3 sm:px-5 flex items-center justify-between gap-2 sm:gap-3 min-w-0 max-w-full">
          <div className="relative z-10 flex items-center gap-2 sm:gap-2.5 flex-1 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 rounded-full bg-white/45 border border-white/60 text-[#111827] hover:bg-white/65 transition cursor-pointer shrink-0 flex items-center justify-center"
              aria-label="Buka menu"
            >
              <span className="material-symbols-outlined text-[20px]">menu</span>
            </button>

            <div className="flex sm:hidden items-center gap-2 min-w-0">
              <img
                src="/images/ksjp-logo-v3.png"
                alt="Logo KSJP"
                className="w-8 h-8 rounded-xl object-cover border border-[#2D5B75]/40 shrink-0"
              />
              <span className="text-xs font-extrabold text-[#061222] truncate">KSJP</span>
            </div>

            <form onSubmit={handleSearch} className="hidden sm:flex flex-1 max-w-md relative">
              <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-[#111827] text-[19px]">
                search
              </span>
              <input
                type="search"
                value={localSearch}
                onChange={(e) => setLocalSearch(e.target.value)}
                placeholder="Cari agenda kalender, PSTS, UKK, libur..."
                className="w-full rounded-full bg-white/45 border border-white/65 pl-10 pr-4 py-1.5 text-sm font-semibold text-[#111827] placeholder:text-[#111827]/60 focus:outline-none focus:bg-white/65 focus:ring-2 focus:ring-slate-900/20 transition"
              />
            </form>
          </div>

          <div className="relative z-10 flex items-center gap-1.5 sm:gap-2.5 shrink-0">
            {isMobileDevice && !installed && (
              <button
                type="button"
                onClick={triggerInstall}
                className="lg:hidden inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-white/50 border border-white/70 text-[#111827] text-[11px] font-bold shadow-xs cursor-pointer whitespace-nowrap shrink-0"
              >
                <span className="material-symbols-outlined text-[15px]">install_mobile</span>
                <span>Install</span>
              </button>
            )}
            <span className="hidden md:inline-flex items-center px-3 py-1.5 rounded-full bg-white/45 border border-white/65 text-xs font-extrabold text-[#111827]">
              T.A. 2026/2027
            </span>

            <button
              type="button"
              onClick={() => onSelectTab('notifikasi')}
              className="relative p-2 rounded-full bg-white/45 border border-white/65 hover:bg-white/70 transition cursor-pointer"
              aria-label="Notifikasi"
            >
              <span className="material-symbols-outlined text-[20px] text-[#061222]">
                notifications
              </span>
              {(unreadCount > 0 || pergantianAktif) && (
                <span className="absolute top-1.5 right-1.5 w-2.5 h-2.5 rounded-full bg-[#F59E0B] ring-2 ring-[#061222] animate-pulse" />
              )}
            </button>

            <button
              type="button"
              onClick={() => onSelectTab('profil')}
              className="flex items-center gap-2 pl-1.5 pr-3 py-1 rounded-full bg-white/45 border border-white/65 hover:bg-white/70 transition cursor-pointer"
            >
              <div className="w-8 h-8 rounded-full bg-[#123249] text-white text-xs font-bold flex items-center justify-center shadow-xs overflow-hidden shrink-0">
                {user?.foto_profil ? (
                  <img
                    src={user.foto_profil}
                    alt={user.nama_lengkap || 'Foto Profil'}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  initials
                )}
              </div>
              <div className="hidden sm:block text-left">
                <div className="text-xs font-extrabold text-[#111827] leading-tight max-w-[150px] truncate">
                  {user?.nama_lengkap}
                </div>
                <div className="text-[11px] font-semibold text-[#111827]/75 leading-tight">
                  {user?.kelas?.nama_kelas || getRoleLabel(user?.role)}
                  {user?.nis ? ` • ${user.nis}` : ''}
                </div>
              </div>
            </button>
          </div>
        </header>

        {/* Page Body */}
        <main
          className={
            isAdminTab
              ? 'flex-1 min-w-0 w-full flex flex-col p-2.5 sm:p-4 lg:p-5 pb-24 lg:pb-5'
              : 'flex-1 min-w-0 p-4 sm:p-5 lg:p-6 pb-28 lg:pb-8 max-w-[1440px] w-full mx-auto flex flex-col'
          }
        >
          {children}
        </main>
      </div>

      {/* Mobile iOS Liquid Glass Bottom Navigation Bar (Zero-Delay Smooth Sliding Droplet Pill) */}
      <nav
        ref={bottomNavRef}
        onPointerDown={(e) => {
          if (e.pointerType === 'mouse' && e.button !== 0) return;
          pointerSwipeRef.current = { active: true, startX: e.clientX, didSwipe: false };
        }}
        onPointerMove={(e) => {
          if (!pointerSwipeRef.current.active) return;
          if (!pointerSwipeRef.current.didSwipe && Math.abs(e.clientX - pointerSwipeRef.current.startX) < 6) {
            return;
          }
          pointerSwipeRef.current.didSwipe = true;
          setDragPos(resolveSwipeFloat(e.clientX));
        }}
        onPointerUp={(e) => {
          if (!pointerSwipeRef.current.active) return;
          const wasSwipe = pointerSwipeRef.current.didSwipe;
          pointerSwipeRef.current.active = false;
          setDragPos(null);
          if (wasSwipe) {
            const finalIdx = Math.round(resolveSwipeFloat(e.clientX));
            const targetItem = navItems[finalIdx];
            if (targetItem && targetItem.id !== activeTab) {
              onSelectTab(targetItem.id);
            }
          }
        }}
        onPointerCancel={() => {
          pointerSwipeRef.current.active = false;
          pointerSwipeRef.current.didSwipe = false;
          setDragPos(null);
        }}
        className="lg:hidden fixed bottom-3 inset-x-2.5 sm:inset-x-3.5 z-30 ios-liquid-glass-nav p-1 grid items-center select-none touch-pan-y"
        style={{ gridTemplateColumns: `repeat(${navItems.length}, minmax(0, 1fr))` }}
      >
        {/* Exact Slot-Aligned Liquid Droplet Pill */}
        <span
          aria-hidden="true"
          className={`ios-liquid-droplet ${dragPos !== null ? 'is-dragging' : ''}`}
          style={{
            width: `calc((100% - 8px) / ${navItems.length})`,
            transform: `translate3d(${dropletPos * 100}%, 0, 0)`,
          }}
        />

        {navItems.map((item, idx) => {
          const isActiveItem = highlightedIndex === idx;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                if (pointerSwipeRef.current.didSwipe) {
                  pointerSwipeRef.current.didSwipe = false;
                  return;
                }
                if (item.id !== activeTab) {
                  onSelectTab(item.id);
                }
              }}
              className={`relative z-10 flex flex-col items-center justify-center gap-0.5 py-2 rounded-full cursor-pointer min-w-0 ${
                navItems.length > 5 ? 'text-[9.5px] sm:text-[10px]' : 'text-[10px]'
              } ${
                isActiveItem ? 'text-[#123249] font-extrabold' : 'text-[#061222] font-semibold'
              }`}
            >
              <span
                className={`material-symbols-outlined text-[19px] sm:text-[20px] ${
                  isActiveItem ? 'material-symbols-fill text-[#123249]' : 'text-[#061222]'
                }`}
              >
                {item.icon}
              </span>
              <span className="leading-none tracking-tight truncate max-w-full px-0.5">
                {item.mobileLabel || item.label.split(' ')[0]}
              </span>
              {item.id === 'notifikasi' && unreadCount > 0 && (
                <span className="absolute top-1.5 right-3 w-2 h-2 rounded-full bg-[#F59E0B] ring-1 ring-[#061222]" />
              )}
            </button>
          );
        })}
      </nav>

      {/* Real-time Notification / Sync Toast (Coastal Navy + #2D5B75 border + Warm Amber badge) */}
      {toast && (
        <div className="fixed bottom-20 lg:bottom-6 right-4 sm:right-6 z-40 max-w-sm w-[calc(100vw-2rem)] sm:w-full bg-[#123249] text-white rounded-2xl shadow-2xl border border-[#2D5B75] p-4 flex items-start gap-3">
          <div className="w-9 h-9 rounded-xl bg-[#F59E0B] text-[#061222] flex items-center justify-center shrink-0 shadow-xs">
            <span className="material-symbols-outlined text-[20px] font-bold">notifications_active</span>
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-sm font-bold text-white">{toast.title}</div>
            <div className="text-xs text-[#EBF3F9]/90 mt-0.5 leading-relaxed">{toast.message}</div>
          </div>
          <button
            type="button"
            onClick={onDismissToast}
            className="text-[#EBF3F9]/80 hover:text-white p-1 cursor-pointer"
            aria-label="Tutup"
          >
            <span className="material-symbols-outlined text-[18px]">close</span>
          </button>
        </div>
      )}
    </div>
  );
}
