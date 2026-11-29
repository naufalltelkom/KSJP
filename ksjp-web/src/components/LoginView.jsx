import { useRef, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { usePwaInstall } from '../context/PwaContext';
import KsjpSplashOverlay from './KsjpSplashOverlay';

const DEMO_ACCOUNTS = [
  {
    label: 'Naufal Azka Ilhami',
    identifier: '541251216',
    password: 'stematel2026',
    desc: 'Siswa XI PPLG 4 • NIS 541251216',
  },
  {
    label: 'Naufal Mirza Nugraha',
    identifier: '541251217',
    password: 'stematel2026',
    desc: 'Siswa XI PPLG 4 • NIS 541251217',
  },
  {
    label: 'Rafasyah Javas Nararya',
    identifier: '541251248',
    password: 'stematel2026',
    desc: 'Siswa XI PPLG 4 • NIS 541251248',
  },
];

const STAFF_ACCOUNTS = [
  {
    label: 'Firda Ayu Nirmala, S.Kom',
    identifier: 'firda@smktelkom-pwt.sch.id',
    password: 'guru123',
    desc: 'Guru / Wali Kelas XI PPLG 4',
  },
  {
    label: 'Pengurus OSIS (OSIS)',
    identifier: 'osis@smktelkom-pwt.sch.id',
    password: 'org123',
    desc: 'Organisasi Siswa • Kalender & Kegiatan',
  },
  {
    label: 'Pengurus MPK (MPK)',
    identifier: 'mpk@smktelkom-pwt.sch.id',
    password: 'org123',
    desc: 'Organisasi Siswa • Kalender & Kegiatan',
  },
  {
    label: 'Dewan Ambalan Pramuka',
    identifier: 'pramuka@smktelkom-pwt.sch.id',
    password: 'org123',
    desc: 'Organisasi Siswa • Kalender & Kegiatan',
  },
];

/**
 * Ilustrasi vektor bertema Coastal Midnight + Warm Amber untuk panel kiri Login Desktop.
 */
function LoginCoastalIllustration() {
  return (
    <div className="relative w-full max-w-[330px] mx-auto my-4 select-none">
      <svg viewBox="0 0 340 270" className="w-full h-auto overflow-visible drop-shadow-[0_18px_36px_rgba(6,18,34,0.45)]">
        {/* Soft glowing orbs & depth rings */}
        <circle cx="74" cy="64" r="32" fill="#2D5B75" opacity="0.45" />
        <circle cx="272" cy="196" r="38" fill="#F59E0B" opacity="0.22" />
        <circle cx="268" cy="56" r="14" fill="#C8DCF0" opacity="0.28" />
        <circle cx="170" cy="138" r="108" fill="none" stroke="#2D5B75" strokeWidth="1.5" strokeDasharray="6 6" opacity="0.55" />

        {/* Back Floating Schedule Card */}
        <g transform="rotate(-7 170 135)">
          <rect x="64" y="42" width="196" height="156" rx="22" fill="#0B1F34" stroke="#2D5B75" strokeWidth="2" />
          <rect x="82" y="64" width="76" height="12" rx="6" fill="#2D5B75" />
          <rect x="82" y="88" width="120" height="8" rx="4" fill="#1E4666" />
        </g>

        {/* Main Center Glass Calendar Card */}
        <g>
          <rect x="78" y="54" width="196" height="164" rx="24" fill="#FFFFFF" stroke="#061222" strokeWidth="3.5" />
          {/* Header strip */}
          <path d="M78 78a24 24 0 0 1 24-24h148a24 24 0 0 1 24 24v18H78V78Z" fill="#EBF3F9" />
          <rect x="108" y="42" width="12" height="24" rx="6" fill="#FFFFFF" stroke="#061222" strokeWidth="3" />
          <rect x="232" y="42" width="12" height="24" rx="6" fill="#FFFFFF" stroke="#061222" strokeWidth="3" />
          <rect x="132" y="68" width="88" height="12" rx="6" fill="#123249" />

          {/* Calendar cells */}
          <rect x="102" y="112" width="24" height="22" rx="6" fill="#153751" />
          <rect x="136" y="112" width="24" height="22" rx="6" fill="#153751" />
          <rect x="170" y="112" width="24" height="22" rx="6" fill="#153751" />
          <rect x="204" y="112" width="24" height="22" rx="6" fill="#153751" />

          <rect x="102" y="144" width="24" height="22" rx="6" fill="#153751" />
          <rect x="136" y="144" width="24" height="22" rx="6" fill="#153751" />
          {/* Highlighted Amber Active Class Slot */}
          <rect x="170" y="144" width="24" height="22" rx="6" fill="#F59E0B" />
          <path d="M176 155l4 4 8-8" stroke="#FFFFFF" strokeWidth="2.8" fill="none" strokeLinecap="round" strokeLinejoin="round" />
          <rect x="204" y="144" width="24" height="22" rx="6" fill="#153751" />

          {/* Open book shelf accent bar */}
          <rect x="102" y="178" width="126" height="16" rx="8" fill="#EBF3F9" />
          <rect x="110" y="183" width="54" height="6" rx="3" fill="#123249" />
        </g>

        {/* Left Floating Analog Clock Pill */}
        <g transform="translate(36, 118)">
          <circle cx="38" cy="38" r="34" fill="#FFFFFF" stroke="#061222" strokeWidth="4" />
          <circle cx="38" cy="38" r="3.2" fill="#061222" />
          <path d="M38 19v19l12-7" stroke="#061222" strokeWidth="3.5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="38" cy="11" r="2" fill="#123249" />
          <circle cx="38" cy="65" r="2" fill="#123249" />
          <circle cx="11" cy="38" r="2" fill="#123249" />
          <circle cx="65" cy="38" r="2" fill="#123249" />
        </g>

        {/* Top-Right Ringing Warm Amber Bell Badge */}
        <g transform="translate(232, 34) rotate(18 32 32)">
          <circle cx="32" cy="54" r="5" fill="#F59E0B" stroke="#061222" strokeWidth="2.8" />
          <path
            d="M32 14c-10 0-17 7.5-18 17.2L11.5 45c-.6 2.5 1.2 4.8 3.8 4.8h33.4c2.6 0 4.4-2.3 3.8-4.8L50 31.2C49 21.5 42 14 32 14Z"
            fill="#F59E0B"
            stroke="#061222"
            strokeWidth="3.5"
            strokeLinejoin="round"
          />
          <path d="M21 23c-2.4 2.8-3.8 6.5-4.2 10.6" stroke="#FFFFFF" strokeWidth="2.6" fill="none" strokeLinecap="round" />
          <path d="M7 22c-3.5 3.4-5.4 8-5.4 13M57 22c3.5 3.4 5.4 8 5.4 13" stroke="#FBBF24" strokeWidth="2.8" fill="none" strokeLinecap="round" />
        </g>

        {/* Bottom-Right Live Sync Floating Pill */}
        <g transform="translate(182, 198)">
          <rect x="0" y="0" width="124" height="36" rx="18" fill="#123249" stroke="#2D5B75" strokeWidth="2" />
          <circle cx="20" cy="18" r="5.5" fill="#F59E0B" />
          <text x="33" y="22" fill="#FFFFFF" fontSize="11" fontWeight="700" fontFamily="Inter, sans-serif">
            1x Login Aktif
          </text>
        </g>
      </svg>
    </div>
  );
}

export default function LoginView() {
  const { login, commitAuth } = useAuth();
  const { triggerInstall, installed, isMobileDevice } = usePwaInstall();

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [kelompokRevealed, setKelompokRevealed] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [splashVisible, setSplashVisible] = useState(false);
  const [splashStatus, setSplashStatus] = useState('loading');
  const pendingAuthRef = useRef(null);
  const adminShortcutsRef = useRef(null);

  const runAuthWithSplash = async (authPromiseFactory, { targetTab = 'dashboard' } = {}) => {
    setError('');
    setLoading(true);
    setSplashVisible(true);
    setSplashStatus('loading');
    const startedAt = Date.now();

    try {
      const data = await authPromiseFactory();
      pendingAuthRef.current = data;
      const resolvedTab =
        targetTab === 'admin' || data?.user?.role === 'guru' || data?.user?.role === 'admin_organisasi'
          ? 'admin'
          : targetTab;
      try {
        localStorage.setItem('ksjp_post_login_tab', resolvedTab);
      } catch {
        // Abaikan
      }

      const elapsed = Date.now() - startedAt;
      if (elapsed < 900) {
        await new Promise((resolve) => setTimeout(resolve, 900 - elapsed));
      }
      setSplashStatus('done');
    } catch (err) {
      setSplashStatus('error');
      setSplashVisible(false);
      setLoading(false);
      setError(err.message || 'Gagal masuk. Periksa kembali NIS/Username dan kata sandi.');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!identifier.trim() || !password) {
      setError('NIS/Username dan kata sandi wajib diisi.');
      return;
    }

    await runAuthWithSplash(
      () => login(identifier.trim(), password, { deferCommit: true }),
      { targetTab: 'dashboard' }
    );
  };

  const applyDemo = (acc) => {
    setIdentifier(acc.identifier);
    setPassword(acc.password);
    setError('');
  };

  const loginAsStaff = async (staffAcc) => {
    setIdentifier(staffAcc.identifier);
    setPassword(staffAcc.password);
    await runAuthWithSplash(
      () => login(staffAcc.identifier, staffAcc.password, { deferCommit: true }),
      { targetTab: 'admin' }
    );
  };

  return (
    <div className="min-h-screen bg-[#FAFBFD] lg:bg-gradient-to-br lg:from-[#D7E6F5] lg:via-[#EBF3F9] lg:to-[#C6DBEE] lg:flex lg:items-center lg:justify-center lg:p-6 xl:p-10">
      <KsjpSplashOverlay
        visible={splashVisible}
        status={splashStatus}
        onComplete={() => {
          if (pendingAuthRef.current) {
            commitAuth(pendingAuthRef.current);
            pendingAuthRef.current = null;
          }
          setSplashVisible(false);
          setLoading(false);
        }}
      />

      {/* Unified Card: Full-bleed Navy top on Mobile (Asana reference), Centered Split Card on Desktop (Craftwork reference) */}
      <div className="w-full min-h-screen lg:min-h-0 lg:max-w-6xl lg:rounded-[32px] lg:overflow-hidden lg:shadow-2xl lg:shadow-[#061222]/15 lg:border lg:border-white/85 lg:grid lg:grid-cols-12 bg-[#FAFBFD]">
        {/* LEFT PANEL (Mobile top full-bleed hero extending up to y=0 + Desktop left illustration showcase) */}
        <section className="lg:col-span-5 relative overflow-hidden bg-gradient-to-br from-[#061222] via-[#123249] to-[#1A4260] text-white pt-7 pb-14 px-5 sm:px-7 lg:p-8 xl:p-10 flex flex-col justify-between">
          {/* Subtle decorative rings inspired by reference background */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-14 -right-14 w-48 h-48 rounded-full border border-[#2D5B75]/45"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute bottom-10 -left-12 w-36 h-36 rounded-full bg-[#F59E0B]/10 blur-xl"
          />

          {/* Top Compact Logo Row (NO white header bar, NO Live Sync Sanctum badge) */}
          <div className="relative z-10 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <img
                src="/images/ksjp-logo-v4.png"
                alt="Logo KSJP"
                className="w-10 h-10 rounded-xl border border-[#2D5B75] object-cover shadow-md shrink-0"
              />
              <div>
                <div className="text-sm font-extrabold tracking-tight text-white">KSJP Stematel</div>
                <div className="text-[10px] font-semibold uppercase tracking-wider text-[#EBF3F9]/75">
                  T.A. 2026/2027
                </div>
              </div>
            </div>

            {isMobileDevice && (
              <button
                type="button"
                onClick={triggerInstall}
                className="lg:hidden px-3 py-1.5 rounded-full bg-white/12 hover:bg-white/20 border border-[#2D5B75] text-white text-[11px] font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <span className="material-symbols-outlined text-[15px] text-[#F59E0B]">
                  {installed ? 'check_circle' : 'install_mobile'}
                </span>
                {installed ? 'Aktif' : 'Install App'}
              </button>
            )}
          </div>

          {/* Desktop Center Illustration */}
          <div className="hidden lg:block relative z-10">
            <LoginCoastalIllustration />
          </div>

          {/* Hero Title & Subtitle */}
          <div className="relative z-10 mt-5 lg:mt-0 space-y-2">
            <h1 className="text-2xl sm:text-[26px] lg:text-2xl xl:text-[28px] font-extrabold tracking-tight leading-tight text-white">
              Pusat Kalender Siswa &amp; Jadwal Pelajaran Digital
            </h1>
            <p className="text-xs sm:text-sm text-[#EBF3F9]/85 leading-relaxed">
              Akses jadwal pelajaran harian, perubahan kelas dinamis, serta kalender resmi SMK
              Telkom Purwokerto 2026/2027 cukup dengan 1x login persisten.
            </p>
          </div>
        </section>

        {/* RIGHT PANEL (Overlapping rounded sheet on Mobile + Right content column on Desktop) */}
        <section className="lg:col-span-7 relative z-10 -mt-7 lg:mt-0 rounded-t-[30px] lg:rounded-none bg-[#FAFBFD] lg:bg-white px-4 pt-6 pb-8 sm:px-7 lg:px-9 lg:py-8 flex flex-col justify-between gap-5">
          <div className="space-y-5">
            {/* 1. Kelas Percontohan Aktif */}
            <div className="rounded-2xl coastal-glass-subtile p-3.5 sm:p-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-[#123249] text-white flex items-center justify-center shrink-0 shadow-xs">
                  <span className="material-symbols-outlined text-[20px]">school</span>
                </div>
                <div className="min-w-0">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-[#123249]">
                    Kelas Percontohan Aktif
                  </div>
                  <div className="text-sm font-extrabold text-[#061222] truncate">
                    XI PPLG 4 • Rekayasa Perangkat Lunak
                  </div>
                  <div className="text-[11px] text-slate-600 truncate">
                    Wali Kelas: Firda Ayu Nirmala, S.Kom
                  </div>
                </div>
              </div>
              <span className="px-2.5 py-1 rounded-full bg-[#F59E0B] text-[#061222] text-[11px] font-extrabold shrink-0">
                29 Siswa Terdaftar
              </span>
            </div>

            {/* 2. Simpan Sesi 1x Login + Form Masuk Portal */}
            <div className="rounded-3xl coastal-glass-tile p-5 sm:p-6 space-y-4">
              <div className="space-y-2.5">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#EBF3F9] border border-[#E2E8F0] text-[#123249] text-xs font-semibold">
                  <span className="material-symbols-outlined text-[14px] text-[#123249]">
                    verified_user
                  </span>
                  Simpan Sesi Login (1x Masuk Persisten)
                </span>

                <div>
                  <h2 className="text-xl sm:text-2xl font-extrabold text-[#061222]">
                    Masuk Portal Siswa &amp; Akademik
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
                    Gunakan NIS (contoh: <code className="font-semibold text-[#123249]">541251004</code>)
                    atau Username/Email akun KSJP Anda.
                  </p>
                </div>
              </div>

              {error && (
                <div className="rounded-2xl bg-[#FEF3C7] border border-[#F59E0B] px-4 py-3 text-xs sm:text-sm font-semibold text-[#061222] flex items-center gap-2.5">
                  <span className="material-symbols-outlined text-[20px] text-[#061222]">warning</span>
                  <span>{error}</span>
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-3.5">
                <div>
                  <label
                    htmlFor="ksjp-identifier"
                    className="block text-[11px] font-bold text-[#123249] uppercase tracking-wider mb-1"
                  >
                    NIS / Username
                  </label>
                  <div className="relative">
                    <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-[#123249] text-[20px]">
                      badge
                    </span>
                    <input
                      id="ksjp-identifier"
                      name="identifier"
                      type="text"
                      autoComplete="username"
                      value={identifier}
                      onChange={(e) => setIdentifier(e.target.value)}
                      placeholder="Masukkan NIS atau Username (misal 541251004)"
                      className="w-full rounded-xl bg-[#EBF3F9] border border-[#E2E8F0] pl-11 pr-4 py-2.5 text-sm text-[#061222] focus:outline-none focus:ring-2 focus:ring-[#123249] focus:bg-white transition"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="ksjp-password"
                    className="block text-[11px] font-bold text-[#123249] uppercase tracking-wider mb-1"
                  >
                    Kata Sandi
                  </label>
                  <div className="relative">
                    <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-[#123249] text-[20px]">
                      lock
                    </span>
                    <input
                      id="ksjp-password"
                      name="password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="current-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Masukkan kata sandi"
                      className="w-full rounded-xl bg-[#EBF3F9] border border-[#E2E8F0] pl-11 pr-11 py-2.5 text-sm text-[#061222] focus:outline-none focus:ring-2 focus:ring-[#123249] focus:bg-white transition"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-[#061222] p-1 cursor-pointer"
                      aria-label="Tampilkan kata sandi"
                    >
                      <span className="material-symbols-outlined text-[20px]">
                        {showPassword ? 'visibility_off' : 'visibility'}
                      </span>
                    </button>
                  </div>
                </div>

                <div className="flex justify-center pt-1">
                  <button
                    type="submit"
                    disabled={loading}
                    className={`h-11 bg-[#123249] hover:bg-[#0D2638] text-white font-bold text-sm shadow-md shadow-[#061222]/20 transition-all duration-300 flex items-center justify-center gap-2 cursor-pointer ${
                      loading ? 'w-11 rounded-full px-0' : 'w-full rounded-xl px-5'
                    }`}
                  >
                    {loading ? (
                      <span className="w-5 h-5 border-2 border-white/40 border-t-[#F59E0B] rounded-full animate-spin" />
                    ) : (
                      <>
                        <span className="material-symbols-outlined text-[20px]">login</span>
                        <span>Masuk Sekarang</span>
                      </>
                    )}
                  </button>
                </div>
              </form>
            </div>

            {/* 3. Akun Siswa Cepat (XI PPLG 4) */}
            <div className="rounded-3xl coastal-glass-tile p-5 space-y-3.5">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-[#123249] text-white flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined text-[18px]">key</span>
                </div>
                <div>
                  <h3 className="font-bold text-sm sm:text-base text-[#061222]">
                    Akun Siswa Cepat (XI PPLG 4)
                  </h3>
                  <p className="text-xs text-slate-600">
                    Klik salah satu siswa untuk mengisi NIS dan kata sandi otomatis.
                  </p>
                </div>
              </div>

              <div className="grid sm:grid-cols-3 lg:grid-cols-1 xl:grid-cols-3 gap-2.5">
                {DEMO_ACCOUNTS.map((acc) => (
                  <button
                    key={acc.identifier}
                    type="button"
                    onClick={() => applyDemo(acc)}
                    className="text-left rounded-2xl coastal-glass-subtile p-3 flex items-center justify-between gap-2 cursor-pointer"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-extrabold text-[#061222] truncate">
                        {acc.label}
                      </div>
                      <div className="text-[11px] font-mono font-semibold text-[#123249] mt-0.5 truncate">
                        {acc.identifier}
                      </div>
                    </div>
                    <span className="w-7 h-7 rounded-lg bg-[#123249] text-white inline-flex items-center justify-center shrink-0">
                      <span className="material-symbols-outlined text-[16px]">arrow_forward</span>
                    </span>
                  </button>
                ))}
              </div>

              <div className="rounded-xl coastal-glass-subtile px-3.5 py-2.5 text-[11px] text-slate-600 leading-relaxed">
                <strong className="text-[#061222]">Info Siswa:</strong> Login 1x menggunakan NIS
                masing-masing untuk memantau jadwal pelajaran real-time, Kalender Pendidikan
                2026/2027, dan notifikasi kelas XI PPLG 4.
              </div>
            </div>
          </div>

          {/* 4. Disguised Copyright Footer ("© ... Kelompok 5") Revealing Hidden Admin Shortcuts */}
          <div className="pt-1 flex flex-col items-center">
            <button
              type="button"
              onClick={() => {
                setKelompokRevealed((prev) => {
                  const next = !prev;
                  if (next) {
                    setTimeout(() => {
                      adminShortcutsRef.current?.scrollIntoView({
                        behavior: 'smooth',
                        block: 'nearest',
                      });
                    }, 60);
                  }
                  return next;
                });
              }}
              aria-label="Kelompok 5"
              className="text-xs font-semibold text-[#123249]/80 hover:text-[#123249] bg-[#EBF3F9]/85 hover:bg-[#DCEAF5] border border-[#E2E8F0] transition cursor-pointer select-none px-4 py-1.5 rounded-full shadow-2xs"
            >
              &copy; 2026 KSJP SMK Telkom Purwokerto &bull; Kelompok 5
            </button>

            {kelompokRevealed && (
              <div
                ref={adminShortcutsRef}
                className="mt-3 w-full rounded-2xl coastal-glass-subtile text-[#061222] p-4 space-y-3"
              >
                <div>
                  <div className="text-[10px] font-bold uppercase tracking-wider text-[#123249]">
                    Akses Pengelola (Guru • OSIS • MPK • Pramuka)
                  </div>
                  <div className="text-xs font-extrabold text-[#061222] mt-0.5">
                    Pintasan Masuk Halaman Admin (Filament Langsung)
                  </div>
                </div>

                <div className="grid sm:grid-cols-2 gap-2">
                  {STAFF_ACCOUNTS.map((st) => (
                    <button
                      key={st.identifier}
                      type="button"
                      onClick={() => loginAsStaff(st)}
                      className="w-full text-left rounded-xl coastal-glass-tile p-2.5 flex items-center justify-between gap-2 cursor-pointer"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-[#061222] truncate">{st.label}</div>
                        <div className="text-[10px] text-slate-600 truncate">{st.desc}</div>
                        <div className="text-[10px] font-mono font-semibold text-[#123249] truncate mt-0.5">
                          {st.identifier} • {st.password}
                        </div>
                      </div>
                      <span className="px-2.5 py-1.5 rounded-lg bg-[#123249] hover:bg-[#0E283B] text-white text-[10px] font-extrabold shrink-0">
                        Masuk Admin
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
