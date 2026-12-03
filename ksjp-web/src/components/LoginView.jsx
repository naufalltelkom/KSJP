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
 * Ilustrasi vektor modern terinspirasi referensi myEdlinks dengan identitas Coastal Midnight KSJP.
 */
function LoginCoastalIllustration({ isRegister = false }) {
  return (
    <div className="relative w-full max-w-[340px] mx-auto my-3 select-none">
      <svg viewBox="0 0 360 270" className="w-full h-auto overflow-visible drop-shadow-[0_18px_36px_rgba(18,50,73,0.16)]">
        {/* Soft ambient circles matching reference */}
        <circle cx="180" cy="136" r="108" fill="#FFFFFF" opacity="0.65" />
        <circle cx="294" cy="60" r="24" fill="#F59E0B" opacity="0.22" />
        <circle cx="66" cy="196" r="32" fill="#123249" opacity="0.10" />
        <circle cx="180" cy="136" r="118" fill="none" stroke="#94B3CE" strokeWidth="1.5" strokeDasharray="6 6" opacity="0.5" />

        {/* Floating Top-Left Pencil Badge */}
        <g transform="translate(36, 44)">
          <rect width="48" height="48" rx="15" fill="#FFFFFF" stroke="#DCE7F1" strokeWidth="2" />
          <path d="M16 32l3.2-10.5L29.5 12l7 7-10.3 10.3L16 32Z" fill="#F59E0B" stroke="#123249" strokeWidth="2" strokeLinejoin="round" />
        </g>

        {/* Floating Top-Right Bookmark Badge */}
        <g transform="translate(274, 52)">
          <rect width="48" height="48" rx="15" fill="#FFFFFF" stroke="#DCE7F1" strokeWidth="2" />
          <path d="M17 13h14v22l-7-5.2L17 35V13Z" fill="#123249" />
        </g>

        {/* Center Coastal Card */}
        <g>
          <rect x="82" y="42" width="196" height="178" rx="24" fill="#FFFFFF" stroke="#123249" strokeWidth="3.5" />
          <path d="M82 66a24 24 0 0 1 24-24h148a24 24 0 0 1 24 24v16H82V66Z" fill="#123249" />
          <circle cx="106" cy="62" r="5" fill="#F59E0B" />
          <rect x="120" y="57" width="90" height="10" rx="5" fill="#EBF3F9" opacity="0.9" />

          {/* Calendar / Schedule grid */}
          <rect x="104" y="98" width="28" height="22" rx="6" fill="#EBF3F9" />
          <rect x="140" y="98" width="28" height="22" rx="6" fill="#EBF3F9" />
          <rect x="176" y="98" width="28" height="22" rx="6" fill="#EBF3F9" />
          <rect x="212" y="98" width="42" height="22" rx="6" fill="#123249" />

          <rect x="104" y="130" width="28" height="22" rx="6" fill="#123249" />
          <rect x="140" y="130" width="28" height="22" rx="6" fill="#F59E0B" />
          <path d="M148 141l4 4 8-8" stroke="#FFFFFF" strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
          <rect x="176" y="130" width="78" height="22" rx="6" fill="#FEF3C7" stroke="#F59E0B" strokeWidth="1.5" />

          <rect x="104" y="168" width="150" height="32" rx="12" fill="#123249" />
          <text x="179" y="188" textAnchor="middle" fill="#FFFFFF" fontSize="11" fontWeight="700" fontFamily="Inter, sans-serif">
            {isRegister ? 'Registrasi Cepat' : '1x Login Aktif'}
          </text>
        </g>

        {/* Left Floating Clock Badge */}
        <g transform="translate(36, 144)">
          <circle cx="28" cy="28" r="26" fill="#FFFFFF" stroke="#123249" strokeWidth="3" />
          <circle cx="28" cy="28" r="2.5" fill="#123249" />
          <path d="M28 15v13l9-5" stroke="#123249" strokeWidth="2.8" fill="none" strokeLinecap="round" />
        </g>

        {/* Floating Bottom-Right Folder Pill */}
        <g transform="translate(276, 168)">
          <rect width="46" height="46" rx="14" fill="#FFFFFF" stroke="#DCE7F1" strokeWidth="2" />
          <path d="M12 16h8l3 3h11v13H12V16z" fill="#F59E0B" stroke="#123249" strokeWidth="1.8" strokeLinejoin="round" />
        </g>
      </svg>
    </div>
  );
}

export default function LoginView() {
  const { login, register, commitAuth } = useAuth();
  const { triggerInstall, installed, isMobileDevice } = usePwaInstall();

  const [mode, setMode] = useState('login'); // 'login' | 'register'
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [regNama, setRegNama] = useState('');
  const [regNis, setRegNis] = useState('');
  const [regUsername, setRegUsername] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [showRegPassword, setShowRegPassword] = useState(false);

  const [kelompokRevealed, setKelompokRevealed] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [splashVisible, setSplashVisible] = useState(false);
  const [splashStatus, setSplashStatus] = useState('loading');
  const pendingAuthRef = useRef(null);
  const adminShortcutsRef = useRef(null);

  const isRegister = mode === 'register';

  const switchMode = (nextMode) => {
    setError('');
    setMode(nextMode);
  };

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
      setError(err.message || 'Gagal memproses permintaan. Periksa data yang Anda masukkan.');
    }
  };

  const handleLoginSubmit = async (e) => {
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

  const handleRegisterSubmit = async (e) => {
    e.preventDefault();
    if (regNama.trim().length < 3) {
      setError('Nama lengkap minimal 3 karakter.');
      return;
    }
    if (regNis.trim().length < 4) {
      setError('NIS wajib diisi (minimal 4 digit).');
      return;
    }
    if (regPassword.length < 6) {
      setError('Kata sandi minimal 6 karakter.');
      return;
    }

    await runAuthWithSplash(
      () =>
        register(
          {
            namaLengkap: regNama.trim(),
            nis: regNis.trim(),
            username: regUsername.trim(),
            password: regPassword,
          },
          { deferCommit: true }
        ),
      { targetTab: 'dashboard' }
    );
  };

  const applyDemo = (acc) => {
    switchMode('login');
    setIdentifier(acc.identifier);
    setPassword(acc.password);
    setError('');
  };

  const loginAsStaff = async (staffAcc) => {
    switchMode('login');
    setIdentifier(staffAcc.identifier);
    setPassword(staffAcc.password);
    await runAuthWithSplash(
      () => login(staffAcc.identifier, staffAcc.password, { deferCommit: true }),
      { targetTab: 'admin' }
    );
  };

  return (
    <div className="min-h-screen bg-[#FAFBFD] lg:bg-gradient-to-br lg:from-[#DCE9F7] lg:via-[#EBF3F9] lg:to-[#D0E2F3] lg:flex lg:items-center lg:justify-center lg:p-6 xl:p-10">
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

      {/* 50/50 Animated Swap Split Card matching myEdlinks reference */}
      <div className="w-full min-h-screen lg:min-h-[650px] lg:max-w-6xl lg:relative lg:rounded-[32px] lg:overflow-hidden lg:shadow-2xl lg:shadow-[#061222]/15 lg:border lg:border-white/90 bg-white">
        {/* ILLUSTRATION PANEL: Desktop Login -> Left (translate-x-0) | Desktop Daftar -> Right (translate-x-full) */}
        <section
          className={`relative overflow-hidden bg-gradient-to-br from-[#061222] via-[#123249] to-[#1A4260] lg:from-[#EAF3FC] lg:via-[#F3F8FD] lg:to-[#DCEBF8] text-white lg:text-[#061222] pt-7 pb-14 px-5 sm:px-7 lg:p-9 xl:p-11 flex flex-col justify-between lg:w-1/2 lg:absolute lg:inset-y-0 lg:left-0 lg:z-20 transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] ${
            isRegister ? 'lg:translate-x-full' : 'lg:translate-x-0'
          }`}
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-14 -right-14 w-48 h-48 rounded-full border border-[#2D5B75]/30"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute bottom-10 -left-12 w-36 h-36 rounded-full bg-[#F59E0B]/15 blur-xl"
          />

          {/* Mobile Compact Logo Row / Desktop Eyebrow */}
          <div className="relative z-10 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <img
                src="/images/ksjp-logo-v4.png"
                alt="Logo KSJP"
                className="w-10 h-10 rounded-xl border border-[#2D5B75]/40 object-cover shadow-md shrink-0"
              />
              <div>
                <div className="text-sm font-extrabold tracking-tight text-white lg:text-[#061222]">
                  KSJP Stematel
                </div>
                <div className="text-[10px] font-semibold uppercase tracking-wider text-[#EBF3F9]/75 lg:text-[#123249]/75">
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
          <div className="hidden lg:block relative z-10 transition-all duration-500">
            <LoginCoastalIllustration isRegister={isRegister} />
          </div>

          {/* Hero Title & Subtitle */}
          <div className="relative z-10 mt-5 lg:mt-0 space-y-2">
            <h1 className="text-2xl sm:text-[26px] lg:text-[26px] font-extrabold tracking-tight leading-tight text-white lg:text-[#061222]">
              {isRegister ? (
                <>
                  Buat akun siswa <span className="lg:text-[#D97706]">XI PPLG 4</span> secara online!
                </>
              ) : (
                <>
                  Pusat <span className="lg:text-[#D97706]">Kalender Siswa</span> &amp; Jadwal Pelajaran Digital
                </>
              )}
            </h1>
            <p className="text-xs sm:text-sm text-[#EBF3F9]/85 lg:text-slate-600 leading-relaxed">
              {isRegister
                ? 'Daftarkan NIS SMK Telkom Purwokerto Anda untuk langsung menyinkronkan jadwal harian, jadwal momentum, dan kalender pendidikan 2026/2027.'
                : 'Akses jadwal pelajaran harian, perubahan kelas dinamis, serta kalender resmi SMK Telkom Purwokerto 2026/2027 cukup dengan 1x login persisten.'}
            </p>
          </div>
        </section>

        {/* FORM PANEL: Desktop Login -> Right (translate-x-0) | Desktop Daftar -> Left (-translate-x-full) */}
        <section
          className={`relative z-10 -mt-7 lg:mt-0 rounded-t-[30px] lg:rounded-none bg-[#FAFBFD] lg:bg-white px-4 pt-6 pb-8 sm:px-7 lg:px-9 lg:py-8 lg:w-1/2 lg:ml-[50%] flex flex-col justify-between gap-4 transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] ${
            isRegister ? 'lg:-translate-x-full' : 'lg:translate-x-0'
          }`}
        >
          <div className="space-y-4">
            {/* Top Mode Pill Switcher + Class Pill */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="inline-flex rounded-full bg-[#EBF3F9] p-1 border border-[#DCE7F1]">
                <button
                  type="button"
                  onClick={() => switchMode('login')}
                  className={`px-4 py-1.5 rounded-full text-xs font-bold transition-all duration-300 cursor-pointer ${
                    !isRegister ? 'bg-[#123249] text-white shadow-xs' : 'text-[#123249] hover:bg-white/60'
                  }`}
                >
                  Masuk
                </button>
                <button
                  type="button"
                  onClick={() => switchMode('register')}
                  className={`px-4 py-1.5 rounded-full text-xs font-bold transition-all duration-300 cursor-pointer ${
                    isRegister ? 'bg-[#123249] text-white shadow-xs' : 'text-[#123249] hover:bg-white/60'
                  }`}
                >
                  Daftar Akun
                </button>
              </div>

              <span className="px-2.5 py-1 rounded-full bg-[#F59E0B] text-[#061222] text-[11px] font-extrabold">
                29 Siswa Terdaftar
              </span>
            </div>

            {/* Active Form Card */}
            <div className="rounded-3xl coastal-glass-tile lg:bg-white lg:border lg:border-slate-200/80 lg:shadow-xs p-5 sm:p-6 space-y-4">
              {error && (
                <div className="rounded-2xl bg-[#FEF3C7] border border-[#F59E0B] px-4 py-3 text-xs sm:text-sm font-semibold text-[#061222] flex items-center gap-2.5">
                  <span className="material-symbols-outlined text-[20px] text-[#061222]">warning</span>
                  <span>{error}</span>
                </div>
              )}

              {!isRegister ? (
                /* ================= LOGIN MODE ================= */
                <div key="login-form" className="space-y-3.5 animate-[fadeIn_0.35s_ease-out]">
                  <div>
                    <h2 className="text-xl sm:text-2xl font-extrabold text-[#061222]">
                      Masuk Aplikasi KSJP
                    </h2>
                    <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
                      Belum punya akun KSJP?{' '}
                      <button
                        type="button"
                        onClick={() => switchMode('register')}
                        className="font-bold text-[#123249] underline decoration-[#F59E0B] underline-offset-4 hover:text-[#061222] cursor-pointer"
                      >
                        Daftar Gratis
                      </button>
                    </p>
                  </div>

                  <form onSubmit={handleLoginSubmit} className="space-y-3">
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
                          placeholder="Masukkan NIS atau Username (misal 541251216)"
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
              ) : (
                /* ================= REGISTER MODE ================= */
                <div key="register-form" className="space-y-3.5 animate-[fadeIn_0.35s_ease-out]">
                  <div>
                    <h2 className="text-xl sm:text-2xl font-extrabold text-[#061222]">
                      Daftar Akun Siswa KSJP
                    </h2>
                    <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
                      Sudah punya akun?{' '}
                      <button
                        type="button"
                        onClick={() => switchMode('login')}
                        className="font-bold text-[#123249] underline decoration-[#F59E0B] underline-offset-4 hover:text-[#061222] cursor-pointer"
                      >
                        Masuk di sini
                      </button>
                    </p>
                  </div>

                  <form onSubmit={handleRegisterSubmit} className="space-y-2.5">
                    <div>
                      <label
                        htmlFor="ksjp-reg-nama"
                        className="block text-[11px] font-bold text-[#123249] uppercase tracking-wider mb-1"
                      >
                        Nama Lengkap
                      </label>
                      <input
                        id="ksjp-reg-nama"
                        type="text"
                        value={regNama}
                        onChange={(e) => setRegNama(e.target.value)}
                        placeholder="Contoh: Bagas Pratama"
                        className="w-full rounded-xl bg-[#EBF3F9] border border-[#E2E8F0] px-4 py-2.5 text-sm text-[#061222] focus:outline-none focus:ring-2 focus:ring-[#123249] focus:bg-white transition"
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <div>
                        <label
                          htmlFor="ksjp-reg-nis"
                          className="block text-[11px] font-bold text-[#123249] uppercase tracking-wider mb-1"
                        >
                          NIS (9 Digit)
                        </label>
                        <input
                          id="ksjp-reg-nis"
                          type="text"
                          value={regNis}
                          onChange={(e) => setRegNis(e.target.value)}
                          placeholder="Contoh: 541251999"
                          className="w-full rounded-xl bg-[#EBF3F9] border border-[#E2E8F0] px-4 py-2.5 text-sm text-[#061222] focus:outline-none focus:ring-2 focus:ring-[#123249] focus:bg-white transition"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="ksjp-reg-user"
                          className="block text-[11px] font-bold text-[#123249] uppercase tracking-wider mb-1"
                        >
                          Username (Opsional)
                        </label>
                        <input
                          id="ksjp-reg-user"
                          type="text"
                          value={regUsername}
                          onChange={(e) => setRegUsername(e.target.value)}
                          placeholder="Otomatis dari NIS"
                          className="w-full rounded-xl bg-[#EBF3F9] border border-[#E2E8F0] px-4 py-2.5 text-sm text-[#061222] focus:outline-none focus:ring-2 focus:ring-[#123249] focus:bg-white transition"
                        />
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="ksjp-reg-password"
                        className="block text-[11px] font-bold text-[#123249] uppercase tracking-wider mb-1"
                      >
                        Kata Sandi Baru (Min. 6 Karakter)
                      </label>
                      <div className="relative">
                        <input
                          id="ksjp-reg-password"
                          type={showRegPassword ? 'text' : 'password'}
                          value={regPassword}
                          onChange={(e) => setRegPassword(e.target.value)}
                          placeholder="Minimal 6 karakter"
                          className="w-full rounded-xl bg-[#EBF3F9] border border-[#E2E8F0] px-4 pr-11 py-2.5 text-sm text-[#061222] focus:outline-none focus:ring-2 focus:ring-[#123249] focus:bg-white transition"
                        />
                        <button
                          type="button"
                          onClick={() => setShowRegPassword((prev) => !prev)}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-[#061222] p-1 cursor-pointer"
                          aria-label="Tampilkan kata sandi baru"
                        >
                          <span className="material-symbols-outlined text-[20px]">
                            {showRegPassword ? 'visibility_off' : 'visibility'}
                          </span>
                        </button>
                      </div>
                    </div>

                    <div className="pt-1">
                      <button
                        type="submit"
                        disabled={loading}
                        className="w-full h-11 rounded-xl bg-[#123249] hover:bg-[#0D2638] text-white font-bold text-sm shadow-md shadow-[#061222]/20 transition-all duration-300 flex items-center justify-center gap-2 cursor-pointer"
                      >
                        <span className="material-symbols-outlined text-[20px]">person_add</span>
                        <span>{loading ? 'Mendaftarkan Akun...' : 'Daftar & Masuk KSJP'}</span>
                      </button>
                    </div>
                  </form>
                </div>
              )}
            </div>

            {/* 3. Akun Siswa Cepat (Compact) */}
            <div className="rounded-2xl coastal-glass-tile p-4 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h3 className="text-xs font-extrabold text-[#061222]">
                    Akun Siswa Cepat (XI PPLG 4)
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    Ketuk salah satu untuk mengisi NIS &amp; sandi otomatis.
                  </p>
                </div>
                <span className="text-[10px] font-bold text-[#123249] bg-[#EBF3F9] px-2.5 py-1 rounded-full">
                  Wali: Firda Ayu Nirmala, S.Kom
                </span>
              </div>

              <div className="grid sm:grid-cols-3 gap-2">
                {DEMO_ACCOUNTS.map((acc) => (
                  <button
                    key={acc.identifier}
                    type="button"
                    onClick={() => applyDemo(acc)}
                    className="w-full text-left rounded-xl coastal-glass-subtile px-3 py-2 flex items-center justify-between gap-2 cursor-pointer hover:bg-[#DCEAF5] transition"
                  >
                    <div className="min-w-0">
                      <div className="text-[11px] font-extrabold text-[#061222] truncate">
                        {acc.label}
                      </div>
                      <div className="text-[10px] font-mono font-semibold text-[#123249]">
                        {acc.identifier}
                      </div>
                    </div>
                    <span className="material-symbols-outlined text-[15px] text-[#123249] shrink-0">
                      arrow_forward
                    </span>
                  </button>
                ))}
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
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-[10px] font-bold uppercase tracking-wider text-[#123249]">
                      Akses Pengelola (Guru • OSIS • MPK • Pramuka)
                    </div>
                    <div className="text-xs font-extrabold text-[#061222] mt-0.5">
                      Pintasan Masuk Halaman Admin (Filament Langsung)
                    </div>
                  </div>
                  <a
                    href="https://ksjp-stematel-api.vercel.app/admin/register"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3 py-1 rounded-full bg-[#123249] text-white text-[10px] font-bold hover:bg-[#0B2234] transition"
                  >
                    Daftar di KSJP Admin &rarr;
                  </a>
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
                          {st.identifier} &bull; {st.password}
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
