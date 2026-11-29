import { useEffect, useState } from 'react';
import {
  computeLiveSlotStatus,
  formatClockWib,
  formatJamPendek,
  formatRentangTanggal,
  formatTanggalIndo,
  getCategoryStyle,
  getMomentumLabel,
  getRoleLabel,
  toLocalDateString,
} from '../utils/date';
import { useAuth } from '../context/AuthContext';
import { usePwaInstall } from '../context/PwaContext';
import {
  getNotificationStatus,
  requestOsNotificationPermission,
} from '../utils/notifications';

export default function DashboardPage({
  jadwalData,
  kalenderItems,
  notifikasiState,
  onNavigate,
  onRefreshAll,
  loading,
}) {
  const { user } = useAuth();
  const { triggerInstall, installed, isMobileDevice } = usePwaInstall();
  const [notifPerm, setNotifPerm] = useState(() => getNotificationStatus());
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const harian = jadwalData?.harian;
  const slots = harian?.jadwal || [];
  const targetDateStr = harian?.tanggal || toLocalDateString(now);

  const slotsWithLive = slots.map((slot) => ({
    slot,
    live: computeLiveSlotStatus(slot, targetDateStr, now),
  }));

  const activeEntry = slotsWithLive.find((entry) => entry.live.isLive) || null;
  const nextEntry =
    slotsWithLive.find((entry) => entry.live.status === 'akan_datang' && !entry.live.isBreak) ||
    slotsWithLive.find((entry) => entry.live.status === 'akan_datang') ||
    null;

  const momentumCount = slots.filter((s) => s.is_momentum).length;
  const pergantian = harian?.pergantian_jam || notifikasiState?.pengingat_pergantian_jam;
  const unreadCount = notifikasiState?.unreadCount || 0;
  const notifList = notifikasiState?.items || [];

  const todayIso = targetDateStr;
  const upcomingAgenda = kalenderItems
    .filter((item) => (item.tanggal_selesai || item.tanggal_mulai) >= todayIso)
    .slice(0, 3);

  const displayAgenda = upcomingAgenda.length > 0 ? upcomingAgenda : kalenderItems.slice(0, 3);

  return (
    <div className="space-y-4">
      {/* Compact Student Greeting Card (Deep Coastal Navy #123249 -> #061222 so Jadwal Hari Ini shows above the fold on mobile) */}
      <section className="rounded-3xl bg-gradient-to-br from-[#061222] via-[#123249] to-[#1A4260] border border-[#2D5B75] text-white p-4 sm:p-5 shadow-lg">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 sm:gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-semibold">
              {user?.kelas?.nama_kelas && (
                <span className="px-2.5 py-0.5 rounded-full bg-white/15 border border-[#2D5B75] text-white">
                  {user.kelas.nama_kelas}
                </span>
              )}
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#F59E0B] text-[#061222] font-extrabold">
                <span className="w-1.5 h-1.5 rounded-full bg-[#061222] animate-pulse" />
                Live • {getRoleLabel(user?.role)}
              </span>
              <span className="px-2.5 py-0.5 rounded-full bg-[#061222]/75 border border-[#2D5B75] font-mono text-[#EBF3F9]">
                {formatClockWib(now)}
              </span>
            </div>

            <h1 className="text-lg sm:text-2xl font-extrabold tracking-tight leading-snug text-white">
              Halo, {user?.nama_lengkap}!
            </h1>

            <p className="text-xs sm:text-sm text-[#EBF3F9]/85 max-w-xl">
              {user?.kelas
                ? `${user.kelas.konsentrasi} • T.A. ${user.kelas.tahun_ajaran}`
                : 'Portal KSJP Real-Time SMK Telkom Purwokerto'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('jadwal')}
              className="rounded-xl bg-white text-[#123249] hover:bg-[#EBF3F9] font-bold px-3.5 py-2 text-xs sm:text-sm shadow-sm transition cursor-pointer flex items-center gap-1.5"
            >
              <span className="material-symbols-outlined text-[17px]">schedule</span>
              Jadwal Hari Ini
            </button>
            {isMobileDevice && (
              <button
                type="button"
                onClick={triggerInstall}
                className="rounded-xl bg-[#123249] hover:bg-[#0D2638] text-white border border-[#2D5B75] font-semibold px-3.5 py-2 text-xs sm:text-sm transition inline-flex items-center gap-1.5 cursor-pointer"
              >
                <span className="material-symbols-outlined text-[17px]">
                  {installed ? 'check_circle' : 'install_mobile'}
                </span>
                {installed ? 'Aplikasi Aktif' : 'Install App'}
              </button>
            )}
            {notifPerm === 'default' && (
              <button
                type="button"
                onClick={async () => setNotifPerm(await requestOsNotificationPermission())}
                className="rounded-xl bg-[#F59E0B] hover:bg-[#FBBF24] text-[#061222] font-extrabold px-3.5 py-2 text-xs sm:text-sm transition inline-flex items-center gap-1.5 cursor-pointer shadow-xs"
              >
                <span className="material-symbols-outlined text-[17px] text-[#061222]">
                  notifications_active
                </span>
                Aktifkan Pop-up HP
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Compact 4 KPI Stat Cards (2-col on mobile so Jadwal Hari Ini stays above the fold!) */}
      <section className="grid grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4">
        <div className="rounded-2xl bg-white p-3.5 sm:p-5 shadow-xs border border-[#E2E8F0]">
          <div className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-slate-500">
            Jadwal Hari Ini
          </div>
          <div className="mt-1.5 flex items-baseline justify-between gap-2">
            <div className="text-xl sm:text-2xl font-extrabold text-[#061222]">
              {loading ? '...' : `${slots.length} Sesi`}
            </div>
            <span className="px-2 py-0.5 rounded-full bg-[#EBF3F9] border border-[#E2E8F0] text-[#123249] text-[11px] font-bold">
              {harian?.hari || '-'}
            </span>
          </div>
          <div className="text-[11px] text-slate-600 mt-1.5 truncate">
            {harian?.tanggal ? formatTanggalIndo(harian.tanggal) : 'Memuat tanggal...'}
          </div>
        </div>

        <div className="rounded-2xl bg-white p-3.5 sm:p-5 shadow-xs border border-[#E2E8F0]">
          <div className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-slate-500">
            Jadwal Momentum
          </div>
          <div className="mt-1.5 flex items-baseline justify-between gap-2">
            <div className="text-xl sm:text-2xl font-extrabold text-[#061222]">
              {loading ? '...' : `${momentumCount} Sesi`}
            </div>
            <span
              className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                momentumCount > 0
                  ? 'bg-[#F59E0B] text-[#061222]'
                  : 'bg-[#EBF3F9] text-[#123249]'
              }`}
            >
              {momentumCount > 0 ? 'Aktif' : 'Normal'}
            </span>
          </div>
          <div className="text-[11px] text-slate-600 mt-1.5 line-clamp-1">
            Override slot reguler
          </div>
        </div>

        <div className="rounded-2xl bg-white p-3.5 sm:p-5 shadow-xs border border-[#E2E8F0]">
          <div className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-slate-500">
            Notifikasi
          </div>
          <div className="mt-1.5 flex items-baseline justify-between gap-2">
            <div className="text-xl sm:text-2xl font-extrabold text-[#061222]">
              {unreadCount} Baru
            </div>
            <span
              className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                unreadCount > 0
                  ? 'bg-[#F59E0B] text-[#061222]'
                  : 'bg-[#EBF3F9] text-[#123249]'
              }`}
            >
              {unreadCount > 0 ? 'Unread' : 'Bersih'}
            </span>
          </div>
          <div className="text-[11px] text-slate-600 mt-1.5 line-clamp-1">
            Sinkron real-time 10 detik
          </div>
        </div>

        <div className="rounded-2xl bg-white p-3.5 sm:p-5 shadow-xs border border-[#E2E8F0]">
          <div className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-slate-500">
            Kalender 26/27
          </div>
          <div className="mt-1.5 flex items-baseline justify-between gap-2">
            <div className="text-xl sm:text-2xl font-extrabold text-[#061222]">
              {kalenderItems.length} Agenda
            </div>
            <span className="px-2 py-0.5 rounded-full bg-[#EBF3F9] text-[#123249] text-[11px] font-bold">
              12 Bln
            </span>
          </div>
          <div className="text-[11px] text-slate-600 mt-1.5 line-clamp-1">
            Resmi + Organisasi
          </div>
        </div>
      </section>

      {/* Main 8/4 Bento Grid */}
      <div className="grid xl:grid-cols-12 gap-5 items-start">
        {/* Left 8 Columns */}
        <div className="xl:col-span-8 space-y-5">
          {/* Live Real-Time Session Card */}
          {(activeEntry || nextEntry) && (
            <div className="rounded-3xl bg-white p-5 sm:p-6 shadow-md border-l-[6px] border-l-[#F59E0B] border border-[#E2E8F0] space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                {activeEntry ? (
                  <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#F59E0B] text-[#061222] text-xs font-extrabold">
                    <span className="w-2 h-2 rounded-full bg-[#061222] animate-ping" />
                    LIVE • SEDANG BERLANGSUNG
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#EBF3F9] border border-[#E2E8F0] text-[#123249] text-xs font-bold">
                    SESI BERIKUTNYA HARI INI
                  </span>
                )}
                <span className="text-xs font-mono font-bold text-slate-600">
                  {formatClockWib(now)}
                </span>
              </div>

              {activeEntry ? (
                <div className="space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <h2 className="text-xl font-extrabold text-[#061222]">
                          {activeEntry.slot.mata_pelajaran}
                        </h2>
                        {activeEntry.slot.is_momentum && (
                          <span className="px-2.5 py-0.5 rounded-full bg-[#123249] text-white text-[11px] font-bold">
                            MOMENTUM
                          </span>
                        )}
                      </div>
                      <p className="text-sm text-slate-600 mt-1">
                        <span className="font-bold text-[#123249]">{activeEntry.slot.ruangan}</span>{' '}
                        • {activeEntry.slot.nama_guru} (
                        {formatJamPendek(activeEntry.slot.jam_mulai)} –{' '}
                        {formatJamPendek(activeEntry.slot.jam_selesai)} WIB)
                      </p>
                    </div>
                    <div className="text-left sm:text-right shrink-0">
                      <div className="text-sm font-extrabold text-[#123249]">
                        {activeEntry.live.progressPct}% • Sisa {activeEntry.live.sisaMenit} menit
                      </div>
                      {nextEntry && (
                        <div className="text-xs text-slate-600 mt-0.5">
                          Berikutnya: {nextEntry.slot.mata_pelajaran}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="w-full h-2.5 rounded-full bg-[#EBF3F9] overflow-hidden border border-[#E2E8F0]">
                    <div
                      className="h-full rounded-full bg-[#F59E0B] transition-all duration-500"
                      style={{ width: `${activeEntry.live.progressPct}%` }}
                    />
                  </div>
                </div>
              ) : (
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <h2 className="text-lg font-extrabold text-[#061222]">
                      {nextEntry.slot.mata_pelajaran}
                    </h2>
                    <p className="text-sm text-slate-600 mt-1">
                      {nextEntry.slot.ruangan} • {nextEntry.slot.nama_guru}
                    </p>
                  </div>
                  <div className="text-sm font-bold text-[#123249]">
                    Mulai dalam {nextEntry.live.sisaMenit ?? 0} menit (
                    {formatJamPendek(nextEntry.slot.jam_mulai)} WIB)
                  </div>
                </div>
              )}

              {pergantian?.pesan_pengingat && (
                <div className="rounded-2xl bg-[#EBF3F9] border border-[#E2E8F0] px-4 py-2.5 text-xs font-semibold text-[#061222] flex items-center gap-2">
                  <span className="w-6 h-6 rounded-lg bg-[#F59E0B] text-[#061222] inline-flex items-center justify-center shrink-0">
                    <span className="material-symbols-outlined text-[16px]">alarm</span>
                  </span>
                  {pergantian.pesan_pengingat}
                </div>
              )}
            </div>
          )}

          {/* Today's Schedule Preview */}
          <div className="rounded-3xl bg-white p-5 sm:p-6 shadow-xs border border-[#E2E8F0] space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-[#061222]">
                  Jadwal Pelajaran Hari Ini
                </h2>
                <p className="text-xs text-slate-600 mt-0.5">
                  {harian?.hari}, {harian?.tanggal ? formatTanggalIndo(harian.tanggal) : ''}
                  {harian?.is_libur ? ' • Hari Libur Kalender' : ''}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onRefreshAll}
                  className="p-2 rounded-xl bg-[#EBF3F9] hover:bg-[#DCEAF5] text-[#123249] transition cursor-pointer"
                  title="Sinkronkan ulang"
                >
                  <span className="material-symbols-outlined text-[18px]">refresh</span>
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('jadwal')}
                  className="text-xs font-bold text-[#123249] hover:underline cursor-pointer"
                >
                  Lihat Jadwal Penuh
                </button>
              </div>
            </div>

            {slotsWithLive.length === 0 ? (
              <div className="rounded-2xl bg-[#EBF3F9] border border-[#E2E8F0] p-6 text-center text-sm text-slate-600">
                Tidak ada jadwal pelajaran reguler maupun momentum pada hari ini.
              </div>
            ) : (
              <div className="space-y-2.5">
                {slotsWithLive.map(({ slot, live }, idx) => (
                  <div
                    key={`${slot.id ?? 'm'}-${slot.momentum_id ?? idx}`}
                    className={`rounded-2xl border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition ${
                      live.isLive
                        ? 'bg-[#EBF3F9] border-[#F59E0B] ring-1 ring-[#F59E0B]/40'
                        : slot.is_momentum
                          ? 'bg-[#EBF3F9] border-[#123249]/35'
                          : live.isBreak
                            ? 'bg-[#FAFBFD] border-[#E2E8F0]'
                            : 'bg-[#EBF3F9]/60 border-[#E2E8F0]'
                    }`}
                  >
                    <div className="flex items-start gap-3.5">
                      <div
                        className={`px-3 py-2 rounded-xl text-center shrink-0 ${
                          live.isLive
                            ? 'bg-[#F59E0B] text-[#061222]'
                            : slot.is_momentum
                              ? 'bg-[#123249] text-white'
                              : 'bg-white border border-[#E2E8F0] text-[#061222]'
                        }`}
                      >
                        <div className="text-xs font-bold">
                          {formatJamPendek(slot.jam_mulai)}
                        </div>
                        <div className="text-[10px] opacity-80">
                          {formatJamPendek(slot.jam_selesai)}
                        </div>
                      </div>

                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-bold text-sm text-[#061222]">
                            {slot.mata_pelajaran}
                          </span>

                          {live.isLive && (
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#F59E0B] text-[#061222] text-[10px] font-extrabold uppercase tracking-wide">
                              <span className="w-1.5 h-1.5 rounded-full bg-[#061222] animate-ping" />
                              Live
                            </span>
                          )}

                          {slot.is_momentum && (
                            <span className="px-2.5 py-0.5 rounded-full bg-[#123249] text-white text-[10px] font-bold uppercase tracking-wide">
                              Momentum • {getMomentumLabel(slot.status_perubahan)}
                            </span>
                          )}

                          {!live.isLive && live.status === 'selesai' && (
                            <span className="px-2 py-0.5 rounded-full bg-[#E2E8F0] text-slate-700 text-[10px] font-semibold">
                              Selesai
                            </span>
                          )}
                        </div>

                        <div className="text-xs text-slate-600 mt-1">
                          {slot.nama_guru !== '-' ? `${slot.nama_guru} • ` : ''}
                          <span className="font-semibold text-[#061222]">{slot.ruangan}</span>
                        </div>

                        {slot.is_momentum && slot.keterangan && (
                          <div className="text-xs text-[#123249] mt-1 font-medium">
                            Catatan: {slot.keterangan}
                          </div>
                        )}
                      </div>
                    </div>

                    {live.isLive && (
                      <div className="text-xs font-extrabold text-[#123249] shrink-0">
                        Sisa {live.sisaMenit} mnt
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Upcoming Calendar Strip */}
          <div className="rounded-3xl bg-white p-5 sm:p-6 shadow-xs border border-[#E2E8F0] space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-[#061222]">
                Kalender &amp; Agenda Terdekat
              </h2>
              <button
                type="button"
                onClick={() => onNavigate('kalender')}
                className="text-xs font-bold text-[#123249] hover:underline cursor-pointer"
              >
                Buka Matriks 12 Bulan
              </button>
            </div>

            <div className="grid md:grid-cols-3 gap-3">
              {displayAgenda.map((item) => {
                const style = getCategoryStyle(item.kategori, item.sumber);
                return (
                  <div
                    key={item.id}
                    className="rounded-2xl bg-[#EBF3F9] p-4 border border-[#E2E8F0] flex flex-col justify-between gap-3"
                  >
                    <div>
                      <span className={`inline-block px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${style.badge}`}>
                        {style.label}
                      </span>
                      <div className="font-bold text-sm text-[#061222] mt-2.5 leading-snug">
                        {item.judul}
                      </div>
                    </div>
                    <div className="text-xs text-slate-600">
                      <div>{formatRentangTanggal(item.tanggal_mulai, item.tanggal_selesai)}</div>
                      {item.penyelenggara && (
                        <div className="font-semibold text-[#123249] mt-0.5">
                          {item.penyelenggara}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right 4 Columns */}
        <div className="xl:col-span-4 space-y-5">
          {user?.kelas && (
            <div className="rounded-3xl bg-white p-5 sm:p-6 shadow-xs border border-[#E2E8F0] space-y-4">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-2xl bg-[#123249] text-white flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined text-[24px]">supervisor_account</span>
                </div>
                <div>
                  <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    Wali Kelas {user.kelas.nama_kelas}
                  </div>
                  <div className="text-base font-bold text-[#061222]">
                    {user.kelas.wali_kelas}
                  </div>
                </div>
              </div>
              <div className="rounded-2xl bg-[#EBF3F9] border border-[#E2E8F0] p-3.5 text-xs space-y-1.5">
                <div className="flex justify-between">
                  <span className="text-slate-600">Konsentrasi</span>
                  <span className="font-semibold text-[#061222]">{user.kelas.konsentrasi}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600">Tahun Ajaran</span>
                  <span className="font-semibold text-[#061222]">{user.kelas.tahun_ajaran}</span>
                </div>
              </div>
            </div>
          )}

          {/* Latest Real-time Notifications */}
          <div className="rounded-3xl bg-white p-5 sm:p-6 shadow-xs border border-[#E2E8F0] space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold text-[#061222]">Warta &amp; Notifikasi</h2>
                {unreadCount > 0 && (
                  <span className="px-2 py-0.5 rounded-full bg-[#F59E0B] text-[#061222] text-[11px] font-extrabold">
                    {unreadCount} Baru
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={() => onNavigate('notifikasi')}
                className="text-xs font-bold text-[#123249] hover:underline cursor-pointer"
              >
                Semua
              </button>
            </div>

            {notifList.length === 0 ? (
              <p className="text-xs text-slate-600">Belum ada notifikasi terbaru.</p>
            ) : (
              <div className="space-y-3">
                {notifList.slice(0, 4).map((notif) => (
                  <div
                    key={notif.id}
                    onClick={() => onNavigate('notifikasi')}
                    className={`rounded-2xl p-3.5 border cursor-pointer transition ${
                      notif.is_read
                        ? 'bg-[#FAFBFD] border-[#E2E8F0]'
                        : 'bg-[#EBF3F9] border-[#123249]/35'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-[#123249]">
                        {notif.tipe}
                      </span>
                      {!notif.is_read && (
                        <span className="w-2.5 h-2.5 rounded-full bg-[#F59E0B]" />
                      )}
                    </div>
                    <div className="text-sm font-bold text-[#061222] mt-1 leading-snug">
                      {notif.judul}
                    </div>
                    <p className="text-xs text-slate-600 mt-1 line-clamp-2">{notif.pesan}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
