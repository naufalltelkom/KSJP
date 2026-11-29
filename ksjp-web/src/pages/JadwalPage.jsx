import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { fetchJadwal } from '../services/api';
import {
  computeLiveSlotStatus,
  formatClockWib,
  formatJamPendek,
  formatTanggalIndo,
  getMomentumLabel,
  getScheduleSlotTheme,
  toLocalDateString,
} from '../utils/date';

const QUICK_WEEKDAYS = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat'];

function getDateForWeekdayInCurrentWeek(targetDayIndex) {
  const now = new Date();
  const currentDay = now.getDay();
  // Jika hari Minggu, arahkan pill Senin-Jumat ke pekan aktif berikutnya agar status Akan Datang akurat
  const diffToMonday = currentDay === 0 ? 1 : 1 - currentDay;
  const monday = new Date(now);
  monday.setDate(now.getDate() + diffToMonday);
  monday.setDate(monday.getDate() + targetDayIndex);
  return toLocalDateString(monday);
}

function WeeklySkeletonGrid() {
  return (
    <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4" aria-label="Memuat jadwal mingguan">
      {['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'].map((day) => (
        <div
          key={day}
          className="rounded-3xl coastal-glass-tile p-5 space-y-3 animate-pulse"
        >
          <div className="flex items-center justify-between pb-2 border-b border-[#E2E8F0]">
            <div className="space-y-1.5">
              <div className="h-4 w-20 rounded-md bg-[#EBF3F9]" />
              <div className="h-3 w-28 rounded-md bg-[#E2E8F0]" />
            </div>
            <div className="h-5 w-14 rounded-full bg-[#EBF3F9]" />
          </div>
          {[1, 2, 3].map((row) => (
            <div key={row} className="rounded-xl bg-[#EBF3F9] border border-[#E2E8F0] p-3 space-y-2">
              <div className="flex justify-between">
                <div className="h-3 w-20 rounded bg-white" />
                <div className="h-3 w-12 rounded bg-white" />
              </div>
              <div className="h-3.5 w-3/4 rounded bg-white" />
              <div className="h-3 w-1/2 rounded bg-[#E2E8F0]" />
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}

function DailySkeletonList() {
  return (
    <div className="space-y-3" aria-label="Memuat jadwal harian">
      {[1, 2, 3, 4].map((row) => (
        <div
          key={row}
          className="rounded-2xl coastal-glass-tile p-5 flex items-center gap-4 animate-pulse"
        >
          <div className="w-16 h-14 rounded-xl bg-[#EBF3F9] shrink-0" />
          <div className="flex-1 space-y-2">
            <div className="h-4 w-48 rounded bg-[#EBF3F9]" />
            <div className="h-3 w-64 rounded bg-[#E2E8F0]" />
          </div>
        </div>
      ))}
    </div>
  );
}

export default function JadwalPage({ initialHarianData }) {
  const [mode, setMode] = useState('harian');
  const [tanggal, setTanggal] = useState(() => initialHarianData?.tanggal || toLocalDateString());
  const [searchTerm, setSearchTerm] = useState('');
  const [roomFilter, setRoomFilter] = useState('all');
  const [onlyMomentum, setOnlyMomentum] = useState(false);

  const [payloadByKey, setPayloadByKey] = useState(() =>
    initialHarianData
      ? { [`harian:${initialHarianData.tanggal}`]: { mode: 'harian', data: initialHarianData } }
      : {}
  );
  const [kelasMeta, setKelasMeta] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [selectedSlot, setSelectedSlot] = useState(null);
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const cacheKey = `${mode}:${tanggal}`;
  const activePayload = payloadByKey[cacheKey] || null;

  const loadSchedule = async (nextMode = mode, nextDate = tanggal) => {
    const key = `${nextMode}:${nextDate}`;
    if (!payloadByKey[key]) {
      setLoading(true);
    }
    setError('');
    try {
      const res = await fetchJadwal({ mode: nextMode, tanggal: nextDate });
      if (res?.kelas) setKelasMeta(res.kelas);
      setPayloadByKey((prev) => ({
        ...prev,
        [key]: res,
      }));
    } catch (err) {
      if (!payloadByKey[key]) {
        setError(err.message || 'Gagal memuat jadwal pelajaran.');
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSchedule(mode, tanggal);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, tanggal]);

  const harian = mode === 'harian' && activePayload && !Array.isArray(activePayload.data)
    ? activePayload.data
    : null;
  const mingguan = mode === 'mingguan' && Array.isArray(activePayload?.data)
    ? activePayload.data
    : [];

  const availableRooms = useMemo(() => {
    const allSlots =
      mode === 'harian'
        ? harian?.jadwal || []
        : mingguan.flatMap((day) => day.jadwal || []);
    const unique = new Set(allSlots.map((s) => s.ruangan).filter(Boolean));
    return Array.from(unique);
  }, [mode, harian, mingguan]);

  const filterSlots = (slots = []) =>
    slots.filter((slot) => {
      if (onlyMomentum && !slot.is_momentum) return false;
      if (roomFilter !== 'all' && slot.ruangan !== roomFilter) return false;
      if (searchTerm.trim()) {
        const q = searchTerm.toLowerCase();
        const hit =
          (slot.mata_pelajaran || '').toLowerCase().includes(q) ||
          (slot.nama_guru || '').toLowerCase().includes(q) ||
          (slot.ruangan || '').toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    });

  const harianDateStr = harian?.tanggal || tanggal;
  const filteredHarianSlots = filterSlots(harian?.jadwal || []).map((slot) => ({
    slot,
    live: computeLiveSlotStatus(slot, harianDateStr, now),
  }));

  const liveSlotEntry = filteredHarianSlots.find((entry) => entry.live.isLive) || null;
  const displayKelas = activePayload?.kelas || kelasMeta;

  return (
    <div className="space-y-5">
      {/* Header Banner */}
      <section className="rounded-3xl coastal-glass-tile p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-[#123249]">
            <span>PORTAL KSJP &gt; JADWAL PELAJARAN</span>
            <span className="px-2.5 py-0.5 rounded-full bg-[#EBF3F9] border border-[#E2E8F0] text-[#061222] font-mono">
              {formatClockWib(now)}
            </span>
          </div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-[#061222] mt-1">
            Jadwal Pelajaran &amp; Dinamis (Momentum)
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 mt-1">
            {displayKelas
              ? `${displayKelas.nama_kelas} • ${displayKelas.konsentrasi} • Wali Kelas: ${displayKelas.wali_kelas}`
              : 'Kelas XI PPLG 4 • Rekayasa Perangkat Lunak'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-xl bg-[#EBF3F9] p-1 border border-[#E2E8F0]">
            <button
              type="button"
              onClick={() => setMode('harian')}
              className={`px-3.5 py-2 rounded-lg text-xs font-bold transition cursor-pointer ${
                mode === 'harian' ? 'bg-[#123249] text-white shadow-xs' : 'text-[#061222] hover:bg-white/60'
              }`}
            >
              Tampilan Harian
            </button>
            <button
              type="button"
              onClick={() => setMode('mingguan')}
              className={`px-3.5 py-2 rounded-lg text-xs font-bold transition cursor-pointer ${
                mode === 'mingguan' ? 'bg-[#123249] text-white shadow-xs' : 'text-[#061222] hover:bg-white/60'
              }`}
            >
              Tampilan Mingguan
            </button>
          </div>

          <button
            type="button"
            onClick={() => loadSchedule(mode, tanggal)}
            className="px-3.5 py-2 rounded-xl bg-[#EBF3F9] hover:bg-[#DCEAF5] border border-[#E2E8F0] text-xs font-bold text-[#123249] flex items-center gap-1.5 cursor-pointer"
          >
            <span className="material-symbols-outlined text-[16px]">sync</span>
            Sinkronkan
          </button>
        </div>
      </section>

      {/* Live Active Session Hero */}
      {mode === 'harian' && liveSlotEntry && (
        <section className="rounded-3xl coastal-glass-tile p-5 sm:p-6 border-l-[6px] border-l-[#F59E0B] space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#F59E0B] text-[#061222] text-xs font-extrabold">
              <span className="w-2 h-2 rounded-full bg-[#061222] animate-ping" />
              LIVE • SEDANG BERLANGSUNG
            </span>
            <span className="px-3 py-1 rounded-full bg-[#EBF3F9] border border-[#E2E8F0] text-[#123249] text-xs font-bold">
              {formatJamPendek(liveSlotEntry.slot.jam_mulai)} –{' '}
              {formatJamPendek(liveSlotEntry.slot.jam_selesai)} WIB
            </span>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-xl font-extrabold text-[#061222]">
                  {liveSlotEntry.slot.mata_pelajaran}
                </h2>
                {liveSlotEntry.slot.is_momentum && (
                  <span className="px-2.5 py-0.5 rounded-full bg-[#123249] text-white text-[11px] font-bold">
                    MOMENTUM AKTIF
                  </span>
                )}
              </div>
              <p className="text-sm text-slate-600 mt-1">
                <span className="font-bold text-[#123249]">{liveSlotEntry.slot.ruangan}</span> •{' '}
                {liveSlotEntry.slot.nama_guru}
              </p>
            </div>

            <div className="flex items-center gap-3">
              <div className="text-right">
                <div className="text-xs font-extrabold text-[#123249]">
                  {liveSlotEntry.live.progressPct}% Selesai
                </div>
                <div className="text-[11px] text-slate-600">
                  Sisa {liveSlotEntry.live.sisaMenit} menit lagi
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedSlot(liveSlotEntry.slot)}
                className="rounded-xl bg-[#123249] hover:bg-[#0D2638] text-white px-4 py-2.5 text-xs font-bold cursor-pointer"
              >
                Detail Sesi
              </button>
            </div>
          </div>

          <div className="w-full h-2.5 rounded-full bg-[#EBF3F9] overflow-hidden border border-[#E2E8F0]">
            <div
              className="h-full rounded-full bg-[#F59E0B] transition-all duration-500"
              style={{ width: `${liveSlotEntry.live.progressPct}%` }}
            />
          </div>
        </section>
      )}

      {/* Filter Bar (#EBF3F9 Coastal Glass Subtile) */}
      <section className="rounded-2xl coastal-glass-subtile p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setTanggal(toLocalDateString())}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                tanggal === toLocalDateString()
                  ? 'bg-[#123249] text-white'
                  : 'bg-white text-[#061222] border border-[#E2E8F0]'
              }`}
            >
              Hari Ini
            </button>

            {QUICK_WEEKDAYS.map((dayName, index) => {
              const targetDate = getDateForWeekdayInCurrentWeek(index);
              const isSelected = tanggal === targetDate;
              return (
                <button
                  key={dayName}
                  type="button"
                  onClick={() => setTanggal(targetDate)}
                  className={`px-3 py-2 rounded-xl text-xs font-semibold transition cursor-pointer ${
                    isSelected
                      ? 'bg-[#123249] text-white shadow-xs'
                      : 'bg-white text-[#061222] hover:bg-[#FAFBFD] border border-[#E2E8F0]'
                  }`}
                >
                  {dayName}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2">
            <input
              type="date"
              value={tanggal}
              onChange={(e) => e.target.value && setTanggal(e.target.value)}
              className="rounded-xl bg-white border border-[#E2E8F0] px-3 py-2 text-xs font-semibold text-[#061222]"
            />
          </div>
        </div>

        <div className="grid sm:grid-cols-3 gap-3 pt-1">
          <input
            type="search"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Filter mapel, guru, atau ruangan..."
            className="rounded-xl bg-white border border-[#E2E8F0] px-3.5 py-2 text-xs text-[#061222]"
          />

          <select
            value={roomFilter}
            onChange={(e) => setRoomFilter(e.target.value)}
            className="rounded-xl bg-white border border-[#E2E8F0] px-3.5 py-2 text-xs text-[#061222]"
          >
            <option value="all">Semua Ruang &amp; Lab</option>
            {availableRooms.map((room) => (
              <option key={room} value={room}>
                {room}
              </option>
            ))}
          </select>

          <label className="flex items-center gap-2 rounded-xl bg-white border border-[#E2E8F0] px-3.5 py-2 text-xs font-semibold text-[#061222] cursor-pointer">
            <input
              type="checkbox"
              checked={onlyMomentum}
              onChange={(e) => setOnlyMomentum(e.target.checked)}
              className="accent-[#123249]"
            />
            Hanya Tampilkan Jadwal Momentum
          </label>
        </div>
      </section>

      {error && (
        <div className="rounded-2xl bg-[#FEF3C7] border border-[#F59E0B] px-4 py-3 text-sm font-semibold text-[#061222] flex items-center justify-between gap-3">
          <span>{error}</span>
          <button
            type="button"
            onClick={() => loadSchedule(mode, tanggal)}
            className="px-3 py-1 rounded-lg bg-[#123249] text-white text-xs font-bold cursor-pointer"
          >
            Muat Ulang
          </button>
        </div>
      )}

      {/* Color Status Key (Berlaku di Semua Hari) */}
      <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold">
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-100 border border-emerald-300 text-emerald-800">
          <span className="w-2 h-2 rounded-full bg-emerald-500" />
          Hijau: Selesai
        </span>
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FEF3C7] border border-[#F59E0B] text-[#061222]">
          <span className="w-2 h-2 rounded-full bg-[#F59E0B]" />
          Kuning: Sedang Berlangsung
        </span>
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-100 border border-rose-300 text-[#ba1a1a]">
          <span className="w-2 h-2 rounded-full bg-[#ba1a1a]" />
          Merah: Mendatang
        </span>
      </div>

      {/* Content: Harian Timeline vs Mingguan Grouped Cards */}
      {loading && !activePayload ? (
        mode === 'mingguan' ? <WeeklySkeletonGrid /> : <DailySkeletonList />
      ) : mode === 'harian' ? (
        <div className="space-y-4">
          {harian?.is_libur && (
            <div className="rounded-2xl coastal-glass-subtile px-4 py-3 text-sm font-semibold text-[#061222] flex items-center gap-2">
              <span className="material-symbols-outlined text-[#123249]">event_busy</span>
              Tanggal {formatTanggalIndo(harian.tanggal)} tercatat sebagai hari libur pada kalender akademik.
            </div>
          )}

          {filteredHarianSlots.length === 0 ? (
            <div className="rounded-3xl coastal-glass-tile p-10 text-center text-sm text-slate-600">
              Tidak ada slot jadwal yang sesuai filter untuk {harian?.hari || 'hari ini'},{' '}
              {formatTanggalIndo(harian?.tanggal || tanggal)}.
            </div>
          ) : (
            <div className="space-y-3">
              {filteredHarianSlots.map(({ slot, live }, idx) => {
                const theme = getScheduleSlotTheme(live);
                return (
                <div
                  key={`${slot.id ?? 'm'}-${slot.momentum_id ?? idx}`}
                  onClick={() => setSelectedSlot(slot)}
                  className={`rounded-2xl coastal-glass-tile overflow-hidden flex cursor-pointer border-l-[6px] ${theme.cardClass}`}
                >
                  <div className="flex-1 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="flex items-start gap-4">
                      <div
                        className={`rounded-xl px-3.5 py-2.5 text-center shrink-0 ${theme.timeBox}`}
                      >
                        <div className="text-sm font-extrabold">
                          {formatJamPendek(slot.jam_mulai)}
                        </div>
                        <div className="text-[11px] font-semibold opacity-85">
                          {formatJamPendek(slot.jam_selesai)}
                        </div>
                      </div>

                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-base font-bold text-[#061222]">
                            {slot.mata_pelajaran}
                          </span>

                          {live.isLive && (
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#F59E0B] text-[#061222] text-[11px] font-extrabold">
                              <span className="w-1.5 h-1.5 rounded-full bg-[#061222] animate-ping" />
                              Sedang Berlangsung
                            </span>
                          )}

                          {slot.is_momentum ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#123249] text-white text-[11px] font-bold">
                              <span className="material-symbols-outlined text-[13px]">bolt</span>
                              MOMENTUM ({getMomentumLabel(slot.status_perubahan)})
                            </span>
                          ) : (
                            <span className="px-2.5 py-0.5 rounded-full bg-[#EBF3F9] text-[#123249] text-[11px] font-semibold">
                              {live.isBreak ? 'Istirahat' : `Reguler • Jam ke-${slot.jam_ke}`}
                            </span>
                          )}

                          {!live.isLive && (
                            <span className={`px-2.5 py-0.5 rounded-full text-[10px] ${theme.statusBadge}`}>
                              {theme.label}
                            </span>
                          )}
                        </div>

                        <div className="text-sm text-slate-600 flex flex-wrap items-center gap-x-4 gap-y-1">
                          {slot.nama_guru !== '-' && (
                            <span className="inline-flex items-center gap-1">
                              <span className="material-symbols-outlined text-[16px]">person</span>
                              {slot.nama_guru}
                            </span>
                          )}
                          <span className="inline-flex items-center gap-1 font-semibold text-[#061222]">
                            <span className="material-symbols-outlined text-[16px] text-[#123249]">
                              location_on
                            </span>
                            {slot.ruangan}
                          </span>
                        </div>

                        {slot.is_momentum && slot.jadwal_reguler_asli && (
                          <div className="text-xs text-slate-500 line-through pt-0.5">
                            Reguler sebelumnya: {slot.jadwal_reguler_asli.mata_pelajaran} •{' '}
                            {slot.jadwal_reguler_asli.ruangan} (
                            {slot.jadwal_reguler_asli.nama_guru})
                          </div>
                        )}

                        {slot.is_momentum && slot.keterangan && (
                          <div className="rounded-xl bg-[#FEF3C7] border border-[#F59E0B] px-3 py-1.5 text-xs font-semibold text-[#061222] mt-1.5 inline-block">
                            {slot.keterangan}
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="shrink-0">
                      <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#EBF3F9] text-xs font-semibold text-[#123249]">
                        {live.isLive ? `Sisa ${live.sisaMenit} mnt` : 'Detail'}
                        <span className="material-symbols-outlined text-[16px]">chevron_right</span>
                      </span>
                    </div>
                  </div>
                </div>
                );
              })}
            </div>
          )}
        </div>
      ) : mingguan.length === 0 ? (
        <div className="rounded-3xl coastal-glass-tile p-10 text-center text-sm text-slate-600">
          Belum ada data jadwal mingguan untuk minggu ini.
        </div>
      ) : (
        <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
          {mingguan.map((day) => {
            const daySlots = filterSlots(day.jadwal || []);
            return (
              <div
                key={day.tanggal}
                className="rounded-3xl coastal-glass-tile p-5 space-y-3"
              >
                <div className="flex items-center justify-between pb-2 border-b border-[#E2E8F0]">
                  <div>
                    <div className="font-extrabold text-base text-[#061222]">{day.hari}</div>
                    <div className="text-xs text-slate-600">{formatTanggalIndo(day.tanggal)}</div>
                  </div>
                  {day.is_libur ? (
                    <span className="px-2.5 py-0.5 rounded-full bg-[#F59E0B] text-[#061222] text-[11px] font-extrabold">
                      Libur
                    </span>
                  ) : (
                    <span className="px-2.5 py-0.5 rounded-full bg-[#EBF3F9] text-[#123249] text-[11px] font-bold">
                      {daySlots.length} Sesi
                    </span>
                  )}
                </div>

                {daySlots.length === 0 ? (
                  <p className="text-xs text-slate-500 py-4 text-center">Tidak ada jadwal.</p>
                ) : (
                  <div className="space-y-2.5">
                    {daySlots.map((slot, idx) => {
                      const live = computeLiveSlotStatus(slot, day.tanggal, now);
                      const theme = getScheduleSlotTheme(live);
                      return (
                        <div
                          key={`${day.tanggal}-${idx}`}
                          onClick={() => setSelectedSlot(slot)}
                          className={`rounded-xl coastal-glass-subtile p-3 cursor-pointer ${theme.weeklyClass}`}
                        >
                          <div className="flex items-center justify-between gap-2 text-[11px] font-bold">
                            <span className="text-[#123249]">
                              {formatJamPendek(slot.jam_mulai)} – {formatJamPendek(slot.jam_selesai)}
                            </span>
                            <div className="flex items-center gap-1">
                              {slot.is_momentum && (
                                <span className="px-2 py-0.5 rounded-full bg-[#123249] text-white text-[10px]">
                                  MOMENTUM
                                </span>
                              )}
                              <span className={`px-2 py-0.5 rounded-full text-[10px] ${theme.statusBadge}`}>
                                {live.isLive ? 'LIVE' : theme.label}
                              </span>
                            </div>
                          </div>
                          <div className="font-bold text-xs text-[#061222] mt-1">
                            {slot.mata_pelajaran}
                          </div>
                          <div className="text-[11px] text-slate-600 mt-0.5">
                            {slot.ruangan}
                            {slot.nama_guru !== '-' ? ` • ${slot.nama_guru}` : ''}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Modal Detail Sesi (Portal directly onto document.body so it's ALWAYS centered on screen) */}
      {selectedSlot &&
        createPortal(
          <div
            onClick={(e) => {
              if (e.target === e.currentTarget) setSelectedSlot(null);
            }}
            className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-[#061222]/65 backdrop-blur-xs"
          >
            <div className="ksjp-modal-pop w-full max-w-lg max-h-[88dvh] overflow-y-auto rounded-3xl bg-white border border-[#E2E8F0] shadow-2xl">
              <div className="bg-gradient-to-r from-[#061222] to-[#123249] text-white px-6 py-4 flex items-center justify-between sticky top-0 z-10">
                <div>
                  <div className="text-[11px] font-bold uppercase tracking-wider text-[#EBF3F9]/80">
                    Detail Slot Pelajaran • Jam ke-{selectedSlot.jam_ke}
                  </div>
                  <h3 className="text-lg font-extrabold">{selectedSlot.mata_pelajaran}</h3>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedSlot(null)}
                  className="p-1.5 rounded-full bg-white/15 hover:bg-white/25 cursor-pointer"
                >
                  <span className="material-symbols-outlined">close</span>
                </button>
              </div>

              <div className="p-6 space-y-4 text-sm">
                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-2xl coastal-glass-subtile p-3">
                    <div className="text-[11px] text-slate-600">Waktu</div>
                    <div className="font-bold text-[#061222] mt-0.5">
                      {formatJamPendek(selectedSlot.jam_mulai)} –{' '}
                      {formatJamPendek(selectedSlot.jam_selesai)} WIB
                    </div>
                  </div>
                  <div className="rounded-2xl coastal-glass-subtile p-3">
                    <div className="text-[11px] text-slate-600">Ruangan</div>
                    <div className="font-bold text-[#123249] mt-0.5">{selectedSlot.ruangan}</div>
                  </div>
                </div>

                <div className="rounded-2xl coastal-glass-subtile p-3">
                  <div className="text-[11px] text-slate-600">Guru Pengampu</div>
                  <div className="font-bold text-[#061222] mt-0.5">{selectedSlot.nama_guru}</div>
                </div>

                {selectedSlot.is_momentum && (
                  <div className="rounded-2xl bg-[#FEF3C7] border border-[#F59E0B] p-4 space-y-2">
                    <div className="flex items-center gap-2 text-xs font-extrabold text-[#061222]">
                      <span className="material-symbols-outlined text-[18px]">bolt</span>
                      JADWAL DINAMIS (MOMENTUM) —{' '}
                      {getMomentumLabel(selectedSlot.status_perubahan)}
                    </div>
                    {selectedSlot.keterangan && (
                      <p className="text-xs text-[#061222]">{selectedSlot.keterangan}</p>
                    )}
                    {selectedSlot.jadwal_reguler_asli && (
                      <div className="text-xs text-slate-700 pt-1 border-t border-[#F59E0B]/40">
                        Jadwal reguler awal: {selectedSlot.jadwal_reguler_asli.mata_pelajaran} •{' '}
                        {selectedSlot.jadwal_reguler_asli.ruangan} (
                        {selectedSlot.jadwal_reguler_asli.nama_guru})
                      </div>
                    )}
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => setSelectedSlot(null)}
                  className="w-full rounded-xl bg-[#123249] hover:bg-[#0D2638] py-2.5 text-sm font-semibold text-white cursor-pointer"
                >
                  Tutup
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
