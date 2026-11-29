import { useMemo, useState } from 'react';
import { usePwaInstall } from '../context/PwaContext';
import { formatJamPendek } from '../utils/date';
import {
  getNotificationStatus,
  requestOsNotificationPermission,
  triggerServerPushTest,
} from '../utils/notifications';

const TIPE_META = {
  momentum: {
    label: 'Jadwal Momentum',
    icon: 'bolt',
    badge: 'bg-[#EBF3F9] text-[#123249] border border-[#E2E8F0]',
    iconWrap: 'bg-[#123249] text-white',
  },
  kalender: {
    label: 'Agenda Kalender',
    icon: 'calendar_month',
    badge: 'bg-[#EBF3F9] text-[#123249] border border-[#E2E8F0]',
    iconWrap: 'bg-[#EBF3F9] text-[#123249] border border-[#E2E8F0]',
  },
  pergantian_jam: {
    label: 'Pergantian Jam',
    icon: 'alarm',
    badge: 'bg-[#FEF3C7] text-[#061222] border border-[#F59E0B]',
    iconWrap: 'bg-[#F59E0B] text-[#061222]',
  },
  pengumuman: {
    label: 'Pengumuman',
    icon: 'campaign',
    badge: 'bg-[#EBF3F9] text-[#061222] border border-[#E2E8F0]',
    iconWrap: 'bg-[#EBF3F9] text-[#123249] border border-[#E2E8F0]',
  },
};

export default function NotifikasiPage({
  notifikasiState,
  onMarkRead,
  onMarkAllRead,
  onRefresh,
}) {
  const { isIos, installed, triggerInstall } = usePwaInstall();
  const [filterTipe, setFilterTipe] = useState('all');
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [notifPerm, setNotifPerm] = useState(() => getNotificationStatus());
  const [testingPush, setTestingPush] = useState(false);

  const handleEnablePopup = async () => {
    const status = await requestOsNotificationPermission();
    setNotifPerm(status);
  };

  const handleTestPopup = async (mode = 'default') => {
    setTestingPush(true);
    try {
      await triggerServerPushTest(mode);
    } finally {
      setTestingPush(false);
    }
  };

  const items = notifikasiState?.items || [];
  const unreadCount = notifikasiState?.unreadCount || 0;
  const pergantian = notifikasiState?.pengingat_pergantian_jam;

  const filtered = useMemo(() => {
    return items.filter((item) => {
      if (filterTipe !== 'all' && item.tipe !== filterTipe) return false;
      if (unreadOnly && item.is_read) return false;
      return true;
    });
  }, [items, filterTipe, unreadOnly]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <section className="rounded-3xl bg-white p-6 shadow-xs border border-[#E2E8F0] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="text-[11px] font-bold uppercase tracking-wider text-[#123249]">
            PORTAL KSJP &gt; NOTIFIKASI REAL-TIME
          </div>
          <h1 className="text-2xl font-extrabold text-[#061222] mt-1">
            Pusat Notifikasi &amp; Pengingat Jam Pelajaran
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Pembaruan otomatis setiap 10 detik untuk Jadwal Momentum baru, agenda organisasi, dan
            pengingat pergantian jam.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onRefresh}
            className="px-3.5 py-2 rounded-xl bg-[#EBF3F9] hover:bg-[#DCEAF5] border border-[#E2E8F0] text-xs font-bold text-[#123249] flex items-center gap-1.5 cursor-pointer"
          >
            <span className="material-symbols-outlined text-[16px]">refresh</span>
            Perbarui
          </button>
          {unreadCount > 0 && (
            <button
              type="button"
              onClick={onMarkAllRead}
              className="px-4 py-2 rounded-xl bg-[#123249] hover:bg-[#0D2638] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <span className="material-symbols-outlined text-[16px]">done_all</span>
              Tandai Semua Dibaca ({unreadCount})
            </button>
          )}
        </div>
      </section>

      {/* Live Pergantian Jam Card (Coastal Navy + #2D5B75 border + Warm Amber bell badge) */}
      {pergantian && (pergantian.slot_aktif || pergantian.slot_berikutnya) && (
        <section className="rounded-3xl bg-[#123249] border border-[#2D5B75] text-white p-5 shadow-md flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="w-11 h-11 rounded-2xl bg-[#F59E0B] text-[#061222] flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-[24px] font-bold">alarm_on</span>
            </div>
            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-[#F59E0B]">
                {pergantian.peringatan_judul || 'Notifikasi Real-Time KSJP Aktif'} • Server{' '}
                {formatJamPendek(pergantian.waktu_server)} WIB
              </div>
              <div className="text-base font-extrabold mt-0.5 text-white">
                {pergantian.pesan_pengingat ||
                  (pergantian.slot_aktif
                    ? `Sedang berlangsung: ${pergantian.slot_aktif.mata_pelajaran} (sisa ${pergantian.sisa_menit_jam_aktif ?? 0} menit)`
                    : `Jam berikutnya: ${pergantian.slot_berikutnya.mata_pelajaran} (${formatJamPendek(pergantian.slot_berikutnya.jam_mulai)})`)}
              </div>
            </div>
          </div>
          {pergantian.slot_berikutnya && (
            <div className="rounded-2xl bg-[#061222]/60 border border-[#2D5B75] px-4 py-2 text-xs font-semibold text-[#EBF3F9] shrink-0">
              Berikutnya: {pergantian.slot_berikutnya.mata_pelajaran} (
              {formatJamPendek(pergantian.slot_berikutnya.jam_mulai)})
            </div>
          )}
        </section>
      )}

      {/* OS Pop-up Notification Activation Card */}
      <section className="rounded-3xl bg-[#123249] border border-[#2D5B75] text-white p-5 shadow-md flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <div className="w-10 h-10 rounded-2xl bg-[#F59E0B] text-[#061222] flex items-center justify-center shrink-0">
            <span className="material-symbols-outlined text-[22px] font-bold">
              notifications_active
            </span>
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-sm font-bold text-white">
                Notifikasi Pop-up Perangkat (Android &amp; iOS)
              </h2>
              <span
                className={`px-2.5 py-0.5 rounded-full text-[11px] font-extrabold ${
                  notifPerm === 'granted'
                    ? 'bg-[#F59E0B] text-[#061222]'
                    : notifPerm === 'denied'
                      ? 'bg-white/15 border border-[#2D5B75] text-[#EBF3F9]'
                      : 'bg-[#F59E0B] text-[#061222]'
                }`}
              >
                {notifPerm === 'granted'
                  ? 'Notifikasi Real-Time KSJP Aktif'
                  : notifPerm === 'denied'
                    ? 'Diblokir Browser'
                    : notifPerm === 'unsupported'
                      ? 'Pasang ke Layar Utama (iOS)'
                      : 'Belum Diaktifkan'}
              </span>
            </div>
            <p className="text-xs text-[#EBF3F9]/85 mt-1 leading-relaxed">
              {isIos && !installed
                ? 'Di iPhone/iPad (iOS 16.4+), pasang aplikasi ini ke Layar Utama terlebih dahulu (Share → Tambah ke Layar Utama), lalu buka dari ikon aplikasi dan aktifkan izin pop-up.'
                : 'Dapatkan pop-up di layar HP saat pergantian jam pelajaran atau ada Jadwal Momentum baru dari guru.'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {isIos && !installed ? (
            <button
              type="button"
              onClick={triggerInstall}
              className="px-4 py-2 rounded-xl bg-[#F59E0B] hover:bg-[#FBBF24] text-[#061222] text-xs font-extrabold cursor-pointer flex items-center gap-1.5"
            >
              <span className="material-symbols-outlined text-[16px]">install_mobile</span>
              Pasang di iOS Dulu
            </button>
          ) : notifPerm === 'granted' ? (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={testingPush}
                onClick={() => handleTestPopup('jam_masuk')}
                className="px-3 py-2 rounded-xl bg-[#061222] hover:bg-[#0B1D36] border border-[#2D5B75] disabled:opacity-60 text-white text-xs font-bold cursor-pointer"
              >
                Simulasi Masuk
              </button>
              <button
                type="button"
                disabled={testingPush}
                onClick={() => handleTestPopup('segera_selesai')}
                className="px-3 py-2 rounded-xl bg-[#061222] hover:bg-[#0B1D36] border border-[#2D5B75] disabled:opacity-60 text-white text-xs font-bold cursor-pointer"
              >
                Simulasi -10m
              </button>
              <button
                type="button"
                disabled={testingPush}
                onClick={() => handleTestPopup('pergantian')}
                className="px-3 py-2 rounded-xl bg-[#061222] hover:bg-[#0B1D36] border border-[#2D5B75] disabled:opacity-60 text-white text-xs font-bold cursor-pointer"
              >
                Simulasi -5m
              </button>
              <button
                type="button"
                disabled={testingPush}
                onClick={() => handleTestPopup('sesi_terakhir')}
                className="px-3 py-2 rounded-xl bg-[#061222] hover:bg-[#0B1D36] border border-[#2D5B75] disabled:opacity-60 text-white text-xs font-bold cursor-pointer"
              >
                Simulasi Pulang
              </button>
              <button
                type="button"
                disabled={testingPush}
                onClick={() => handleTestPopup('default')}
                className="px-4 py-2 rounded-xl bg-[#F59E0B] hover:bg-[#FBBF24] disabled:opacity-60 text-[#061222] text-xs font-extrabold cursor-pointer flex items-center gap-1.5"
              >
                <span className="material-symbols-outlined text-[16px]">send</span>
                {testingPush ? 'Mengirim...' : 'Tes Pop-up'}
              </button>
            </div>
          ) : notifPerm === 'default' ? (
            <button
              type="button"
              onClick={handleEnablePopup}
              className="px-4 py-2 rounded-xl bg-[#F59E0B] hover:bg-[#FBBF24] text-[#061222] text-xs font-extrabold cursor-pointer flex items-center gap-1.5"
            >
              <span className="material-symbols-outlined text-[16px] text-[#061222]">
                notifications
              </span>
              Aktifkan Pop-up HP
            </button>
          ) : null}
        </div>
      </section>

      {/* Filter Chips */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {[
            { id: 'all', label: 'Semua' },
            { id: 'momentum', label: 'Jadwal Momentum' },
            { id: 'kalender', label: 'Agenda Kalender' },
            { id: 'pergantian_jam', label: 'Pergantian Jam' },
            { id: 'pengumuman', label: 'Pengumuman' },
          ].map((chip) => (
            <button
              key={chip.id}
              type="button"
              onClick={() => setFilterTipe(chip.id)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition cursor-pointer ${
                filterTipe === chip.id
                  ? 'bg-[#123249] text-white'
                  : 'bg-white border border-[#E2E8F0] text-[#061222] hover:bg-[#EBF3F9]'
              }`}
            >
              {chip.label}
            </button>
          ))}
        </div>

        <label className="flex items-center gap-2 text-xs font-semibold text-[#061222] cursor-pointer bg-white border border-[#E2E8F0] px-3.5 py-1.5 rounded-full">
          <input
            type="checkbox"
            checked={unreadOnly}
            onChange={(e) => setUnreadOnly(e.target.checked)}
            className="accent-[#123249]"
          />
          Belum Dibaca Saja
        </label>
      </div>

      {/* Notification List */}
      <div className="space-y-3">
        {filtered.length === 0 ? (
          <div className="rounded-3xl bg-white p-10 text-center border border-[#E2E8F0] space-y-2">
            <span className="material-symbols-outlined text-[40px] text-[#123249]">
              mark_email_read
            </span>
            <div className="text-base font-bold text-[#061222]">Semua Beres!</div>
            <p className="text-xs text-slate-600">
              Tidak ada notifikasi yang sesuai filter saat ini.
            </p>
          </div>
        ) : (
          filtered.map((notif) => {
            const meta = TIPE_META[notif.tipe] || TIPE_META.pengumuman;
            return (
              <div
                key={notif.id}
                className={`rounded-2xl bg-white p-5 border shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition ${
                  notif.is_read
                    ? 'border-[#E2E8F0] opacity-85'
                    : 'border-[#123249]/40 ring-1 ring-[#123249]/15 bg-[#FAFBFD]'
                }`}
              >
                <div className="flex items-start gap-4">
                  <div
                    className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 ${meta.iconWrap}`}
                  >
                    <span className="material-symbols-outlined text-[22px]">{meta.icon}</span>
                  </div>

                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${meta.badge}`}>
                        {meta.label}
                      </span>
                      {!notif.is_read && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#F59E0B] text-[#061222] text-[10px] font-extrabold">
                          BARU
                        </span>
                      )}
                      {notif.created_at && (
                        <span className="text-[11px] text-slate-500">
                          {new Date(notif.created_at).toLocaleString('id-ID')}
                        </span>
                      )}
                    </div>

                    <h3 className="text-base font-bold text-[#061222]">{notif.judul}</h3>
                    <p className="text-sm text-slate-600 leading-relaxed">{notif.pesan}</p>
                  </div>
                </div>

                {!notif.is_read && (
                  <button
                    type="button"
                    onClick={() => onMarkRead(notif.id)}
                    className="shrink-0 px-3.5 py-2 rounded-xl bg-[#123249] hover:bg-[#0D2638] text-xs font-bold text-white transition cursor-pointer"
                  >
                    Tandai Dibaca
                  </button>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
