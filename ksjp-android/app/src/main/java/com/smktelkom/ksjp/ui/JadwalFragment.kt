package com.smktelkom.ksjp.ui

import android.os.Bundle
import android.view.LayoutInflater
import android.view.View
import android.view.ViewGroup
import androidx.appcompat.app.AlertDialog
import androidx.core.content.ContextCompat
import androidx.fragment.app.Fragment
import androidx.lifecycle.lifecycleScope
import androidx.recyclerview.widget.LinearLayoutManager
import com.smktelkom.ksjp.R
import com.smktelkom.ksjp.data.remote.ApiClient
import com.smktelkom.ksjp.databinding.FragmentJadwalBinding
import com.smktelkom.ksjp.util.DateUtils
import kotlinx.coroutines.launch

/**
 * Jadwal Pelajaran Screen (Screen 5A - Data List View) with Harian/Mingguan toggle,
 * Green/Yellow/Red/Slate slot coloring for ALL days, Momentum filter & Detail dialog.
 */
class JadwalFragment : Fragment() {

    private var _binding: FragmentJadwalBinding? = null
    private val binding get() = _binding!!

    private lateinit var adapter: JadwalAdapter
    private var selectedDateIso: String = DateUtils.todayIso()
    private var weeklyMode: Boolean = false
    private var lastLoadedRows: List<JadwalRowItem> = emptyList()

    override fun onCreateView(
        inflater: LayoutInflater,
        container: ViewGroup?,
        savedInstanceState: Bundle?,
    ): View {
        _binding = FragmentJadwalBinding.inflate(inflater, container, false)
        return binding.root
    }

    override fun onViewCreated(view: View, savedInstanceState: Bundle?) {
        super.onViewCreated(view, savedInstanceState)

        val main = requireActivity() as MainActivity
        val kelas = main.sessionManager.getUser()?.kelas
        binding.tvJadwalTitle.text = "Jadwal ${kelas?.namaKelas ?: "XI PPLG 4"}"
        binding.tvJadwalSubtitle.text = "${kelas?.konsentrasi ?: "Rekayasa Perangkat Lunak"} • Wali: ${kelas?.waliKelas ?: "Firda Ayu Nirmala, S.Kom"}"

        adapter = JadwalAdapter { row -> showSlotDetailDialog(row) }
        binding.rvJadwal.layoutManager = LinearLayoutManager(requireContext())
        binding.rvJadwal.adapter = adapter

        binding.btnModeHarian.setOnClickListener {
            weeklyMode = false
            updateModeButtons()
            loadSchedule()
        }
        binding.btnModeMingguan.setOnClickListener {
            weeklyMode = true
            updateModeButtons()
            loadSchedule()
        }

        binding.chipGroupDays.setOnCheckedStateChangeListener { _, checkedIds ->
            val id = checkedIds.firstOrNull() ?: return@setOnCheckedStateChangeListener
            selectedDateIso = when (id) {
                R.id.chipSenin -> DateUtils.weekdayDateIso(0)
                R.id.chipSelasa -> DateUtils.weekdayDateIso(1)
                R.id.chipRabu -> DateUtils.weekdayDateIso(2)
                R.id.chipKamis -> DateUtils.weekdayDateIso(3)
                R.id.chipJumat -> DateUtils.weekdayDateIso(4)
                else -> DateUtils.todayIso()
            }
            if (!weeklyMode) loadSchedule()
        }

        binding.switchMomentumOnly.setOnCheckedChangeListener { _, _ -> applyFilter() }
        binding.swipeRefreshJadwal.setOnRefreshListener { loadSchedule() }

        updateModeButtons()
        loadSchedule()
    }

    private fun updateModeButtons() {
        val ctx = requireContext()
        val navy = ContextCompat.getColor(ctx, R.color.ksjp_navy)
        val white = ContextCompat.getColor(ctx, R.color.white)
        val soft = ContextCompat.getColor(ctx, R.color.ksjp_glass_ice)

        if (weeklyMode) {
            binding.btnModeMingguan.setBackgroundColor(navy)
            binding.btnModeMingguan.setTextColor(white)
            binding.btnModeHarian.setBackgroundColor(soft)
            binding.btnModeHarian.setTextColor(navy)
            binding.scrollDayChips.visibility = View.GONE
        } else {
            binding.btnModeHarian.setBackgroundColor(navy)
            binding.btnModeHarian.setTextColor(white)
            binding.btnModeMingguan.setBackgroundColor(soft)
            binding.btnModeMingguan.setTextColor(navy)
            binding.scrollDayChips.visibility = View.VISIBLE
        }
    }

    private fun loadSchedule() {
        val main = activity as? MainActivity ?: return
        binding.swipeRefreshJadwal.isRefreshing = true

        viewLifecycleOwner.lifecycleScope.launch {
            try {
                val api = ApiClient.create(main.sessionManager)
                if (weeklyMode) {
                    val resp = api.getJadwalMingguan(tanggal = DateUtils.weekdayDateIso(0), mode = "mingguan")
                    val days = resp.body()?.data.orEmpty()
                    binding.tvJadwalHolidayBanner.visibility = View.GONE
                    val rows = mutableListOf<JadwalRowItem>()
                    days.forEach { dayData ->
                        dayData.jadwal.forEachIndexed { idx, slot ->
                            rows.add(
                                JadwalRowItem(
                                    dayHeader = if (idx == 0) "${dayData.hari.uppercase()} • ${dayData.tanggal}" else null,
                                    dateIso = dayData.tanggal,
                                    slot = slot,
                                ),
                            )
                        }
                    }
                    lastLoadedRows = rows
                } else {
                    val resp = api.getJadwal(tanggal = selectedDateIso, mode = "harian")
                    val data = resp.body()?.data
                    if (data?.isLibur == true) {
                        val holidayName = data.agendaHariIni.firstOrNull()?.judul ?: "Hari Libur Sekolah"
                        binding.tvJadwalHolidayBanner.text = "Libur Akademik ($selectedDateIso): $holidayName"
                        binding.tvJadwalHolidayBanner.visibility = View.VISIBLE
                    } else {
                        binding.tvJadwalHolidayBanner.visibility = View.GONE
                    }
                    lastLoadedRows = data?.jadwal.orEmpty().map { slot ->
                        JadwalRowItem(dayHeader = null, dateIso = data?.tanggal ?: selectedDateIso, slot = slot)
                    }
                }
                applyFilter()
            } catch (_: Exception) {
            } finally {
                _binding?.swipeRefreshJadwal?.isRefreshing = false
            }
        }
    }

    private fun applyFilter() {
        val onlyMomentum = binding.switchMomentumOnly.isChecked
        val filtered = if (onlyMomentum) {
            lastLoadedRows.filter { it.slot.isMomentum }
        } else {
            lastLoadedRows
        }
        adapter.submitRows(filtered)
    }

    private fun showSlotDetailDialog(row: JadwalRowItem) {
        val slot = row.slot
        val cmp = DateUtils.compareDateToToday(row.dateIso)
        val status = DateUtils.resolveSlotStatus(
            jamMulai = slot.jamMulai,
            jamSelesai = slot.jamSelesai,
            isIstirahat = slot.isIstirahat,
            compareToToday = cmp,
            nowMinutes = DateUtils.nowMinutesWib(),
        )
        val sb = StringBuilder()
        sb.appendLine("Status: ${status.label}")
        sb.appendLine("Tanggal: ${row.dateIso}")
        sb.appendLine("Jam ke-${slot.jamKe}: ${slot.jamMulai ?: "-"} s/d ${slot.jamSelesai ?: "-"} WIB")
        sb.appendLine("Guru: ${slot.namaGuru}")
        sb.appendLine("Ruangan: ${slot.ruangan}")
        if (!slot.keterangan.isNullOrBlank()) {
            sb.appendLine("Catatan: ${slot.keterangan}")
        }
        if (slot.isMomentum && slot.jadwalRegulerAsli != null) {
            val orig = slot.jadwalRegulerAsli
            sb.appendLine("\nMenggantikan Jadwal Reguler:")
            sb.appendLine("• ${orig.mataPelajaran} (${orig.namaGuru}, ${orig.ruangan})")
        }

        AlertDialog.Builder(requireContext())
            .setTitle(slot.mataPelajaran)
            .setMessage(sb.toString().trim())
            .setPositiveButton("Tutup", null)
            .show()
    }

    override fun onDestroyView() {
        super.onDestroyView()
        _binding = null
    }
}
