import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { createFilamentSso } from '../services/api';

/**
 * Halaman Admin Terintegrasi (Persistent Mount) dengan pre-loaded SSO URL dari /login & /me
 * agar Filament Admin langsung terbuka tanpa harus menunggu round-trip API ulang setiap pindah tab.
 */
export default function AdminPortalPage({ preloadedSsoUrl = '' }) {
  const { user } = useAuth();
  const [ssoUrl, setSsoUrl] = useState(preloadedSsoUrl || '');
  const [loading, setLoading] = useState(!preloadedSsoUrl);
  const [iframeLoaded, setIframeLoaded] = useState(false);
  const [error, setError] = useState('');

  const loadFilamentSession = useCallback(async ({ forceFresh = false } = {}) => {
    if (!forceFresh && preloadedSsoUrl) {
      setSsoUrl(preloadedSsoUrl);
      setLoading(false);
      setError('');
      return;
    }

    setLoading(true);
    setIframeLoaded(false);
    setError('');
    try {
      const res = await createFilamentSso();
      const url = res?.data?.sso_url;
      if (!url) {
        throw new Error('URL sesi Filament Admin tidak tersedia.');
      }
      setSsoUrl(url);
    } catch (err) {
      setError(err?.message || 'Gagal membuka Filament Admin terintegrasi.');
    } finally {
      setLoading(false);
    }
  }, [preloadedSsoUrl]);

  useEffect(() => {
    if (preloadedSsoUrl) {
      setSsoUrl((prev) => (prev === preloadedSsoUrl ? prev : preloadedSsoUrl));
      setLoading(false);
      setError('');
      return;
    }
    loadFilamentSession({ forceFresh: true });
  }, [preloadedSsoUrl, loadFilamentSession]);

  const isGuru = user?.role === 'guru';

  return (
    <div className="flex-1 flex flex-col min-h-0 w-full">
      <div className="h-[calc(100dvh-180px)] lg:h-[calc(100dvh-118px)] min-h-[480px] flex flex-col rounded-[24px] sm:rounded-[28px] bg-[#061222] border border-[#2D5B75] shadow-2xl overflow-hidden">
        {/* Compact Coastal Navy Header Strip over Deep Midnight */}
        <div className="px-4 py-2.5 bg-[#123249] border-b border-[#2D5B75] flex flex-wrap items-center justify-between gap-2 text-white shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-2.5 h-2.5 rounded-full bg-[#F59E0B] shadow-[0_0_8px_rgba(245,158,11,0.85)] shrink-0" />
            <div className="min-w-0">
              <div className="text-xs sm:text-sm font-extrabold tracking-tight text-white truncate">
                {isGuru
                  ? 'Filament Admin • Guru & Wali Kelas'
                  : 'Filament Admin • Organisasi (OSIS / MPK / Pramuka)'}
              </div>
              <div className="text-[10px] sm:text-[11px] text-[#EBF3F9]/80 truncate">
                {user?.nama_lengkap} • Sinkronisasi Langsung Database KSJP
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => loadFilamentSession({ forceFresh: true })}
            className="px-3 py-1.5 rounded-full bg-[#061222] hover:bg-[#0B1D36] border border-[#2D5B75] text-xs font-bold text-white inline-flex items-center gap-1.5 transition cursor-pointer shrink-0"
          >
            <span className="material-symbols-outlined text-[15px]">refresh</span>
            <span>Muat Ulang</span>
          </button>
        </div>

        {/* Non-blocking thin amber progress bar while initial iframe frame finishes painting */}
        {(loading || (ssoUrl && !iframeLoaded)) && (
          <div className="h-1 w-full bg-[#0B1E32] overflow-hidden shrink-0">
            <div className="h-full w-1/2 bg-gradient-to-r from-[#F59E0B] via-[#FDE68A] to-[#F59E0B] animate-pulse rounded-full" />
          </div>
        )}

        {error && (
          <div className="m-4 rounded-2xl bg-[#123249] border border-[#F59E0B] px-4 py-3 text-xs font-semibold text-white flex items-center justify-between gap-3">
            <span>{error}</span>
            <button
              type="button"
              onClick={() => loadFilamentSession({ forceFresh: true })}
              className="px-3 py-1 rounded-full bg-[#F59E0B] text-[#061222] text-[11px] font-extrabold cursor-pointer shrink-0"
            >
              Coba Lagi
            </button>
          </div>
        )}

        {/* Direct Embedded Filament Admin Viewport */}
        <div className="relative flex-1 min-h-0 bg-[#061222] flex flex-col">
          {loading && !ssoUrl && (
            <div className="absolute inset-0 z-10 bg-[#061222] flex flex-col items-center justify-center gap-3 text-white p-6">
              <div className="w-11 h-11 rounded-2xl bg-[#123249] border border-[#2D5B75] text-[#F59E0B] flex items-center justify-center shadow-lg animate-pulse">
                <span className="material-symbols-outlined text-[24px]">admin_panel_settings</span>
              </div>
              <div className="text-sm font-bold text-white">Menghubungkan Panel Admin...</div>
            </div>
          )}

          {ssoUrl && (
            <iframe
              key={ssoUrl}
              src={ssoUrl}
              title="KSJP Stematel — Filament Admin"
              onLoad={() => setIframeLoaded(true)}
              className="w-full flex-1 min-h-0 border-0 bg-[#061222]"
              allow="fullscreen"
            />
          )}
        </div>
      </div>
    </div>
  );
}
