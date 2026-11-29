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
    <div className="min-h-screen bg-[#FAFBFD] flex flex-col">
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

      {/* iOS Liquid Glass Top Navbar */}
      <header className="mx-3 sm:mx-6 mt-3.5 h-16 sticky top-3.5 z-20 ios-liquid-glass-nav">
        <div className="relative z-10 max-w-7xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between">
          <div className="flex items-center gap-3 min-w-0">
            <img
              src="/images/ksjp-logo-v3.png"
              alt="Logo KSJP"
              className="w-10 h-10 rounded-xl shadow-sm object-cover shrink-0 border border-[#2D5B75]/40"
            />
            <div className="min-w-0">
              <div className="text-sm font-extrabold tracking-tight text-[#061222] truncate">
                SMK TELKOM PURWOKERTO
              </div>
              <div className="text-[11px] font-bold text-[#123249] tracking-wide uppercase truncate">
                KSJP • Kalender Siswa &amp; Jadwal Pelajaran
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 text-xs font-semibold shrink-0">
            <span className="hidden md:inline-flex px-3 py-1.5 rounded-full bg-[#EBF3F9] border border-[#E2E8F0] text-[#061222] font-extrabold">
              Tahun Pelajaran 2026/2027
            </span>
            {isMobileDevice && (
              <button
                type="button"
                onClick={triggerInstall}
                className="px-3.5 py-1.5 rounded-full bg-[#123249] text-white hover:bg-[#0E283B] transition inline-flex items-center gap-1.5 shadow-xs cursor-pointer"
              >
                <span className="material-symbols-outlined text-[16px]">
                  {installed ? 'check_circle' : 'install_mobile'}
                </span>
                {installed ? 'Aplikasi Aktif' : 'Install App (Android & iOS)'}
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Deep Coastal Navy Hero */}
      <main className="flex-1">
        <div className="bg-gradient-to-br from-[#061222] via-[#123249] to-[#1A4260] text-white pt-6 pb-16 px-4 sm:px-8 border-b border-[#2D5B75]">
          <div className="max-w-7xl mx-auto grid lg:grid-cols-12 gap-6 items-center">
            <div className="lg:col-span-7 space-y-3">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-[#2D5B75] text-[11px] font-semibold tracking-wide text-[#EBF3F9]">
                <span className="w-2 h-2 rounded-full bg-[#F59E0B] animate-pulse" />
                SISTEM AKADEMIK REAL-TIME • LIVE SYNC SANCTUM
              </div>

              <h1 className="text-2xl sm:text-3xl lg:text-[34px] font-extrabold tracking-tight leading-tight text-white">
                Pusat Kalender Siswa &amp; Jadwal Pelajaran Digital
              </h1>

              <p className="text-[#EBF3F9]/85 text-xs sm:text-sm max-w-2xl leading-relaxed">
                Akses jadwal pelajaran harian, perubahan kelas dinamis, serta kalender resmi SMK
                Telkom Purwokerto 2026/2027 cukup dengan 1x login persisten.
              </p>
            </div>

            {/* Right Info Preview on Desktop */}
            <div className="hidden lg:block lg:col-span-5">
              <div className="rounded-2xl bg-[#123249] border border-[#2D5B75] p-4 space-y-2.5 shadow-lg">
                <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-[#EBF3F9]/80">
                  <span>Kelas Percontohan Aktif</span>
                  <span className="px-2.5 py-0.5 rounded-full bg-[#F59E0B] text-[#061222] font-extrabold">
                    29 Siswa Terdaftar
                  </span>
                </div>
                <div>
                  <div className="text-lg font-bold text-white">XI PPLG 4</div>
                  <div className="text-xs sm:text-sm text-[#EBF3F9]/85">
                    Konsentrasi Rekayasa Perangkat Lunak
                  </div>
                </div>
                <div className="rounded-xl bg-[#061222]/65 border border-[#2D5B75] p-2.5 text-xs space-y-0.5">
                  <div className="text-[#EBF3F9]/75">Wali Kelas</div>
                  <div className="font-semibold text-sm text-white">Firda Ayu Nirmala, S.Kom</div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Overlapping White Login Card + Right Quick Access Cards */}
        <div className="max-w-7xl mx-auto px-4 sm:px-8 -mt-10 pb-12">
          <div className="grid lg:grid-cols-12 gap-6 items-start">
            {/* Left Auth Card (Masuk) */}
            <div className="lg:col-span-7 bg-white rounded-3xl shadow-xl shadow-[#061222]/5 p-6 sm:p-8 border border-[#E2E8F0]">
              <div className="space-y-3 mb-6">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#EBF3F9] border border-[#E2E8F0] text-[#123249] text-xs font-semibold">
                  <span className="material-symbols-outlined text-[14px] text-[#123249]">verified_user</span>
                  Simpan Sesi Login (1x Masuk Persisten)
                </span>

                <div>
                  <h2 className="text-2xl font-bold text-[#061222]">
                    Masuk Portal Siswa &amp; Akademik
                  </h2>
                  <p className="text-sm text-slate-600 mt-1">
                    Gunakan NIS (contoh: <code className="font-semibold text-[#123249]">541251004</code>)
                    atau Username/Email akun KSJP Anda.
                  </p>
                </div>
              </div>

              {error && (
                <div className="mb-5 rounded-2xl bg-[#FEF3C7] border border-[#F59E0B] px-4 py-3 text-sm font-semibold text-[#061222] flex items-center gap-2.5">
                  <span className="material-symbols-outlined text-[20px] text-[#061222]">warning</span>
                  <span>{error}</span>
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label
                    htmlFor="ksjp-identifier"
                    className="block text-xs font-semibold text-[#123249] uppercase tracking-wider mb-1.5"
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
                      className="w-full rounded-xl bg-[#EBF3F9] border border-[#E2E8F0] pl-11 pr-4 py-3 text-sm text-[#061222] focus:outline-none focus:ring-2 focus:ring-[#123249] focus:bg-white transition"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="ksjp-password"
                    className="block text-xs font-semibold text-[#123249] uppercase tracking-wider mb-1.5"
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
                      className="w-full rounded-xl bg-[#EBF3F9] border border-[#E2E8F0] pl-11 pr-11 py-3 text-sm text-[#061222] focus:outline-none focus:ring-2 focus:ring-[#123249] focus:bg-white transition"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-[#061222] p-1"
                      aria-label="Tampilkan kata sandi"
                    >
                      <span className="material-symbols-outlined text-[20px]">
                        {showPassword ? 'visibility_off' : 'visibility'}
                      </span>
                    </button>
                  </div>
                </div>

                {/* Morphing CTA Button */}
                <div className="flex justify-center pt-1">
                  <button
                    type="submit"
                    disabled={loading}
                    className={`h-12 bg-[#123249] hover:bg-[#0D2638] text-white font-semibold text-sm shadow-md shadow-[#061222]/20 transition-all duration-300 flex items-center justify-center gap-2 cursor-pointer ${
                      loading ? 'w-12 rounded-full px-0' : 'w-full rounded-xl px-5'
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

            {/* Right Column: Akun Siswa Cepat (#EBF3F9 containers + #123249 buttons) + Kelompok 5 */}
            <div className="lg:col-span-5 space-y-4">
              <div className="bg-white rounded-3xl shadow-md shadow-[#061222]/5 p-6 border border-[#E2E8F0] space-y-4">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-[#123249] text-white flex items-center justify-center shrink-0">
                    <span className="material-symbols-outlined text-[20px]">key</span>
                  </div>
                  <div>
                    <h3 className="font-bold text-base text-[#061222]">
                      Akun Siswa Cepat (XI PPLG 4)
                    </h3>
                    <p className="text-xs text-slate-600">
                      Klik salah satu siswa untuk mengisi NIS dan kata sandi otomatis.
                    </p>
                  </div>
                </div>

                <div className="space-y-2.5">
                  {DEMO_ACCOUNTS.map((acc) => (
                    <button
                      key={acc.identifier}
                      type="button"
                      onClick={() => applyDemo(acc)}
                      className="w-full text-left rounded-2xl bg-[#EBF3F9] hover:bg-[#DCEAF5] border border-[#E2E8F0] p-3.5 transition flex items-center justify-between gap-3 cursor-pointer"
                    >
                      <div className="min-w-0">
                        <div className="text-sm font-bold text-[#061222]">{acc.label}</div>
                        <div className="text-xs text-slate-600 mt-0.5">{acc.desc}</div>
                        <div className="text-[11px] font-mono font-semibold text-[#123249] mt-1">
                          {acc.identifier} / {acc.password}
                        </div>
                      </div>
                      <span className="w-8 h-8 rounded-xl bg-[#123249] text-white inline-flex items-center justify-center shrink-0">
                        <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
                      </span>
                    </button>
                  ))}
                </div>

                <div className="rounded-2xl bg-[#EBF3F9] border border-[#E2E8F0] p-3.5 text-xs text-slate-600 leading-relaxed">
                  <strong className="text-[#061222]">Info Siswa:</strong> Login 1x menggunakan NIS
                  masing-masing untuk memantau jadwal pelajaran real-time, Kalender Pendidikan
                  2026/2027, dan notifikasi kelas XI PPLG 4.
                </div>

                {/* Discreet Decoy "Kelompok 5" + Eye Button Revealing Hidden Admin Shortcuts */}
                <div className="pt-1 flex flex-col items-center">
                  <button
                    type="button"
                    onClick={() => setKelompokRevealed((prev) => !prev)}
                    aria-label="Kelompok 5"
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-semibold text-slate-500 hover:text-[#061222] hover:bg-[#EBF3F9] transition cursor-pointer"
                  >
                    <span>Kelompok 5</span>
                    <span className="material-symbols-outlined text-[15px]">
                      {kelompokRevealed ? 'visibility' : 'visibility_off'}
                    </span>
                  </button>

                  {kelompokRevealed && (
                    <div className="mt-3 w-full rounded-2xl bg-[#EBF3F9] text-[#061222] p-4 space-y-3 border border-[#E2E8F0] shadow-md">
                      <div>
                        <div className="text-[10px] font-bold uppercase tracking-wider text-[#123249]">
                          Akses Pengelola (Guru • OSIS • MPK • Pramuka)
                        </div>
                        <div className="text-xs font-extrabold text-[#061222] mt-0.5">
                          Pintasan Masuk Halaman Admin (Filament Langsung)
                        </div>
                      </div>

                      <div className="space-y-2">
                        {STAFF_ACCOUNTS.map((st) => (
                          <button
                            key={st.identifier}
                            type="button"
                            onClick={() => loginAsStaff(st)}
                            className="w-full text-left rounded-xl bg-white hover:bg-[#FAFBFD] border border-[#E2E8F0] p-2.5 transition flex items-center justify-between gap-2 cursor-pointer"
                          >
                            <div className="min-w-0">
                              <div className="text-xs font-bold text-[#061222] truncate">
                                {st.label}
                              </div>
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
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
