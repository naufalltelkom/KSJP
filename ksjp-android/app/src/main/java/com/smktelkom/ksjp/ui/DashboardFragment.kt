package com.smktelkom.ksjp.ui

import android.os.Bundle
import android.view.LayoutInflater
import android.view.View
import android.view.ViewGroup
import android.widget.LinearLayout
import android.widget.TextView
import androidx.core.content.ContextCompat
import androidx.fragment.app.Fragment
import androidx.lifecycle.lifecycleScope
import com.smktelkom.ksjp.R
import com.smktelkom.ksjp.data.model.JadwalSlotDto
import com.smktelkom.ksjp.data.model.KalenderItemDto
import com.smktelkom.ksjp.data.remote.ApiClient
import com.smktelkom.ksjp.databinding.FragmentDashboardBinding
import com.smktelkom.ksjp.util.DateUtils
import kotlinx.coroutines.async
import kotlinx.coroutines.delay
import kotlinx.coroutines.isActive
import kotlinx.coroutines.launch

/**
 * Dashboard Screen (Screen 4) featuring Coastal Midnight KPI tiles, live bell card,
 * status-colored schedule preview, and academic calendar preview.
 */
class DashboardFragment : Fragment() {

    private var _binding: FragmentDashboardBinding? = null
    private val binding get() = _binding!!
    private var activeDatePrefix: String = "${DateUtils.todayIndoName()} • ${DateUtils.todayIso()}"

    override fun onCreateView(
        inflater: LayoutInflater,
        container: ViewGroup?,
        savedInstanceState: Bundle?,
    ): View {
        _binding = FragmentDashboardBinding.inflate(inflater, container, false)
        return binding.root
    }

    override fun onViewCreated(view: View, savedInstanceState: Bundle?) {
        super.onViewCreated(view, savedInstanceState)

        val main = requireActivity() as MainActivity
        val user = main.sessionManager.getUser()

        binding.tvDashGreeting.text = "Halo, ${user?.namaLengkap ?: "Pengguna"}"
        val kelas = user?.kelas
        binding.tvDashSubtitle.text = "${kelas?.namaKelas ?: "XI PPLG 4"} • ${kelas?.konsentrasi ?: "Rekayasa Perangkat Lunak"}"
        activeDatePrefix = "${DateUtils.todayIndoName()} • ${DateUtils.todayIso()}"
        binding.tvDashTodayDate.text = "$activeDatePrefix • ${DateUtils.nowClockWib()}"

        viewLifecycleOwner.lifecycleScope.launch {
            while (isActive) {
                _binding?.tvDashTodayDate?.text = "$activeDatePrefix • ${DateUtils.nowClockWib()}"
                delay(1000L)
            }
        }

        if (user?.canManageKalender() == true) {
            binding.btnDashOpenAdmin.visibility = View.VISIBLE
            binding.btnDashOpenAdmin.setOnClickListener { main.openAdminPortal() }
        }

        binding.cardKpiJadwal.setOnClickListener { main.openTab(R.id.nav_jadwal) }
        binding.btnDashSeeAllJadwal.setOnClickListener { main.openTab(R.id.nav_jadwal) }
        binding.cardKpiKalender.setOnClickListener { main.openTab(R.id.nav_kalender) }
        binding.btnDashSeeAllKalender.setOnClickListener { main.openTab(R.id.nav_kalender) }
        binding.cardKpiNotif.setOnClickListener { main.openTab(R.id.nav_notifikasi) }
        binding.cardKpiMomentum.setOnClickListener {
            if (user?.canManageKalender() == true) main.openAdminPortal() else main.openTab(R.id.nav_jadwal)
        }

        binding.swipeRefreshDashboard.setOnRefreshListener { loadDashboardData() }
        loadDashboardData()
    }

    private fun loadDashboardData() {
        val main = activity as? MainActivity ?: return
        binding.swipeRefreshDashboard.isRefreshing = true

        viewLifecycleOwner.lifecycleScope.launch {
            try {
                val api = ApiClient.create(main.sessionManager)
                val todayIso = DateUtils.todayIso()

                val jadwalDeferred = async { runCatching { api.getJadwal(tanggal = todayIso, mode = "harian") }.getOrNull() }
                val kalenderDeferred = async { runCatching { api.getKalender() }.getOrNull() }
                val notifDeferred = async { runCatching { api.getNotifikasi(limit = 15) }.getOrNull() }

                val jadwalResp = jadwalDeferred.await()
                val kalenderResp = kalenderDeferred.await()
                val notifResp = notifDeferred.await()

                val jadwalData = jadwalResp?.body()?.data
                val slots = jadwalData?.jadwal.orEmpty()
                val momentumCount = slots.count { it.isMomentum }

                activeDatePrefix = "${jadwalData?.hari ?: DateUtils.todayIndoName()} • ${jadwalData?.tanggal ?: todayIso}"
                binding.tvDashTodayDate.text = "$activeDatePrefix • ${DateUtils.nowClockWib()}"
                if (jadwalResp != null && jadwalResp.isSuccessful) {
                    binding.tvKpiJadwalValue.text = if (jadwalData?.isLibur == true) "Libur" else "${slots.size} Slot"
                    binding.tvKpiJadwalSub.text = when {
                        jadwalData?.isLibur == true -> jadwalData.agendaHariIni.firstOrNull()?.judul ?: "Hari libur sekolah"
                        slots.isEmpty() -> "Akhir pekan / non-KBM"
                        else -> "Aktif (${DateUtils.nowHhmm()} WIB)"
                    }
                    binding.tvKpiMomentumValue.text = momentumCount.toString()
                } else {
                    binding.tvKpiJadwalValue.text = "0 Slot"
                    binding.tvKpiJadwalSub.text = "Tarik untuk segarkan"
                }

                val bell = jadwalData?.pergantianJam
                val activeSlot = bell?.slotAktif
                if (activeSlot != null) {
                    binding.cardDashLiveAlert.visibility = View.VISIBLE
                    binding.tvDashLiveBadge.text = if (bell.pengingatAktif) {
                        bell.peringatanJudul ?: "BEL REAL-TIME AKTIF"
                    } else {
                        "SEDANG BERLANGSUNG"
                    }
                    val left = bell.sisaMenitJamAktif?.let { " • $it menit tersisa" }.orEmpty()
                    binding.tvDashLiveMessage.text = "${activeSlot.mataPelajaran} (${activeSlot.ruangan})$left"
                } else if (bell?.pesanPengingat != null && bell.pengingatAktif) {
                    binding.cardDashLiveAlert.visibility = View.VISIBLE
                    binding.tvDashLiveBadge.text = bell.peringatanJudul ?: "PENGINGAT BEL"
                    binding.tvDashLiveMessage.text = bell.pesanPengingat
                } else {
                    binding.cardDashLiveAlert.visibility = View.GONE
                }

                renderSchedulePreview(slots, todayIso)

                val agendas = kalenderResp?.body()?.data.orEmpty()
                binding.tvKpiKalenderValue.text = agendas.size.toString()
                renderAgendaPreview(agendas.take(3))

                val unread = notifResp?.body()?.unreadCount ?: 0
                binding.tvKpiNotifValue.text = "$unread Baru"
                main.updateNotificationBadge(unread)
            } catch (_: Exception) {
            } finally {
                _binding?.swipeRefreshDashboard?.isRefreshing = false
            }
        }
    }

    private fun renderSchedulePreview(slots: List<JadwalSlotDto>, targetIso: String) {
        val container = binding.containerDashSchedule
        container.removeAllViews()

        if (slots.isEmpty()) {
            val emptyTv = TextView(requireContext()).apply {
                text = "Tidak ada jadwal pelajaran reguler hari ini."
                setTextColor(ContextCompat.getColor(requireContext(), R.color.ksjp_text_muted))
                textSize = 12f
            }
            container.addView(emptyTv)
            return
        }

        val nowMin = DateUtils.nowMinutesWib()
        val cmp = DateUtils.compareDateToToday(targetIso)

        slots.take(4).forEach { slot ->
            val status = DateUtils.resolveSlotStatus(slot.jamMulai, slot.jamSelesai, slot.isIstirahat, cmp, nowMin)
            val row = LinearLayout(requireContext()).apply {
                orientation = LinearLayout.HORIZONTAL
                setBackgroundResource(R.drawable.bg_glass_subtile)
                setPadding(24, 20, 24, 20)
                val lp = LinearLayout.LayoutParams(
                    LinearLayout.LayoutParams.MATCH_PARENT,
                    LinearLayout.LayoutParams.WRAP_CONTENT,
                ).apply { bottomMargin = 14 }
                layoutParams = lp
            }

            val stripColor = when (status.code) {
                "done" -> ContextCompat.getColor(requireContext(), R.color.status_done_bar)
                "live" -> ContextCompat.getColor(requireContext(), R.color.ksjp_amber)
                "break" -> ContextCompat.getColor(requireContext(), R.color.status_break_bar)
                else -> ContextCompat.getColor(requireContext(), R.color.status_upcoming_bar)
            }

            val strip = View(requireContext()).apply {
                setBackgroundColor(stripColor)
                layoutParams = LinearLayout.LayoutParams(10, LinearLayout.LayoutParams.MATCH_PARENT).apply {
                    marginEnd = 18
                }
            }
            row.addView(strip)

            val contentCol = LinearLayout(requireContext()).apply {
                orientation = LinearLayout.VERTICAL
                layoutParams = LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f)
            }

            val titleTv = TextView(requireContext()).apply {
                text = slot.mataPelajaran
                setTextColor(ContextCompat.getColor(requireContext(), R.color.ksjp_navy))
                textSize = 13f
                setTypeface(typeface, android.graphics.Typeface.BOLD)
            }
            val metaTv = TextView(requireContext()).apply {
                text = "${slot.jamMulai ?: "-"} - ${slot.jamSelesai ?: "-"} • ${slot.ruangan} • ${status.label}"
                setTextColor(ContextCompat.getColor(requireContext(), R.color.ksjp_text_muted))
                textSize = 11f
            }
            contentCol.addView(titleTv)
            contentCol.addView(metaTv)
            row.addView(contentCol)
            row.setOnClickListener { (activity as? MainActivity)?.openTab(R.id.nav_jadwal) }
            container.addView(row)
        }
    }

    private fun renderAgendaPreview(agendas: List<KalenderItemDto>) {
        val container = binding.containerDashAgenda
        container.removeAllViews()
        if (agendas.isEmpty()) {
            val emptyTv = TextView(requireContext()).apply {
                text = "Belum ada agenda kalender mendatang."
                setTextColor(ContextCompat.getColor(requireContext(), R.color.ksjp_text_muted))
                textSize = 12f
            }
            container.addView(emptyTv)
            return
        }

        agendas.forEach { item ->
            val card = LinearLayout(requireContext()).apply {
                orientation = LinearLayout.VERTICAL
                setBackgroundResource(R.drawable.bg_glass_subtile)
                setPadding(24, 18, 24, 18)
                layoutParams = LinearLayout.LayoutParams(
                    LinearLayout.LayoutParams.MATCH_PARENT,
                    LinearLayout.LayoutParams.WRAP_CONTENT,
                ).apply { bottomMargin = 12 }
            }
            val title = TextView(requireContext()).apply {
                text = item.judul
                setTextColor(ContextCompat.getColor(requireContext(), R.color.ksjp_navy))
                textSize = 13f
                setTypeface(typeface, android.graphics.Typeface.BOLD)
            }
            val sub = TextView(requireContext()).apply {
                text = "${item.tanggalMulai} • ${item.kategori.uppercase()} (${item.sumber.uppercase()})"
                setTextColor(ContextCompat.getColor(requireContext(), R.color.ksjp_text_muted))
                textSize = 11f
            }
            card.addView(title)
            card.addView(sub)
            card.setOnClickListener { (activity as? MainActivity)?.openTab(R.id.nav_kalender) }
            container.addView(card)
        }
    }

    override fun onDestroyView() {
        super.onDestroyView()
        _binding = null
    }
}
