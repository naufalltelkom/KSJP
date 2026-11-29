package com.smktelkom.ksjp.ui

import android.app.Dialog
import android.graphics.Color
import android.graphics.Typeface
import android.graphics.drawable.GradientDrawable
import android.os.Bundle
import android.text.Editable
import android.text.TextWatcher
import android.view.Gravity
import android.view.LayoutInflater
import android.view.View
import android.view.ViewGroup
import android.view.WindowManager
import android.widget.ImageView
import android.widget.LinearLayout
import android.widget.ScrollView
import android.widget.TextView
import androidx.appcompat.app.AlertDialog
import androidx.core.content.ContextCompat
import androidx.fragment.app.Fragment
import androidx.lifecycle.lifecycleScope
import androidx.recyclerview.widget.LinearLayoutManager
import com.google.android.material.button.MaterialButton
import com.smktelkom.ksjp.R
import com.smktelkom.ksjp.data.model.KalenderItemDto
import com.smktelkom.ksjp.data.remote.ApiClient
import com.smktelkom.ksjp.databinding.FragmentKalenderBinding
import kotlinx.coroutines.launch
import java.text.SimpleDateFormat
import java.util.Calendar
import java.util.Locale

/**
 * Kalender Akademik Screen (Web/Mobile 100% Parity):
 * - Interactive 12-month calendar grid (Jul 2026 - Jun 2027) with exact 10 category markers
 * - Official 10-item Keterangan Simbol & Indikator Warna legend
 * - "Lihat Gambar Kalender Akademik Asli" zoomable lightbox
 * - Filterable Agenda list
 */
class KalenderFragment : Fragment() {

    private data class SchoolMonth(
        val year: Int,
        val month1Based: Int,
        val title: String,
        val shortLabel: String,
        val code: String,
    )

    private data class LegendItem(
        val key: String,
        val label: String,
        val fillHex: String,
        val ringHex: String?,
    )

    private var _binding: FragmentKalenderBinding? = null
    private val binding get() = _binding!!

    private lateinit var adapter: KalenderAdapter
    private var allItems: List<KalenderItemDto> = emptyList()
    private var filteredItems: List<KalenderItemDto> = emptyList()
    private var activeFilter: String = "all"
    private var selectedMonthIdx: Int = 4 // Default November 2026 (idx 4)

    private val schoolMonths = listOf(
        SchoolMonth(2026, 7, "JULI 2026", "Jul 26", "Bln 07"),
        SchoolMonth(2026, 8, "AGUSTUS 2026", "Agu 26", "Bln 08"),
        SchoolMonth(2026, 9, "SEPTEMBER 2026", "Sep 26", "Bln 09"),
        SchoolMonth(2026, 10, "OKTOBER 2026", "Okt 26", "Bln 10"),
        SchoolMonth(2026, 11, "NOVEMBER 2026", "Nov 26", "Bln 11"),
        SchoolMonth(2026, 12, "DESEMBER 2026", "Des 26", "Bln 12"),
        SchoolMonth(2027, 1, "JANUARI 2027", "Jan 27", "Bln 01"),
        SchoolMonth(2027, 2, "FEBRUARI 2027", "Feb 27", "Bln 02"),
        SchoolMonth(2027, 3, "MARET 2027", "Mar 27", "Bln 03"),
        SchoolMonth(2027, 4, "APRIL 2027", "Apr 27", "Bln 04"),
        SchoolMonth(2027, 5, "MEI 2027", "Mei 27", "Bln 05"),
        SchoolMonth(2027, 6, "JUNI 2027", "Jun 27", "Bln 06"),
    )

    private val legendItems = listOf(
        LegendItem("libur_umum", "Libur Umum / Cuti Bersama", "#BA1A1A", null),
        LegendItem("libur_tahun_pelajaran", "Libur Tahun / Akhir Semester", "#FFFFFF", "#BA1A1A"),
        LegendItem("masuk_sekolah", "Hari Pertama Masuk Sekolah", "#FBBF24", null),
        LegendItem("upacara", "Upacara Hari Besar Nasional", "#FFDAD7", "#F87171"),
        LegendItem("ujian_asesmen", "PSTS / PSAS / TKA / PSAJ / UKK", "#EFF6FF", "#60A5FA"),
        LegendItem("penyerahan_lhb", "Penyerahan Raport (LHB)", "#2563EB", null),
        LegendItem("ramadhan_idul_fitri", "Libur Ramadhan / Idul Fitri", "#D1FAE5", "#10B981"),
        LegendItem("pkl", "PKL / Prakerin", "#E7E5E4", "#78716C"),
        LegendItem("hut_sekolah", "HUT SMK Telkom", "#FFE4E6", "#EC4899"),
        LegendItem("agenda_organisasi", "Agenda Organisasi (OSIS/MPK/Pramuka)", "#FEF3C7", "#F59E0B"),
    )

    override fun onCreateView(
        inflater: LayoutInflater,
        container: ViewGroup?,
        savedInstanceState: Bundle?,
    ): View {
        _binding = FragmentKalenderBinding.inflate(inflater, container, false)
        return binding.root
    }

    override fun onViewCreated(view: View, savedInstanceState: Bundle?) {
        super.onViewCreated(view, savedInstanceState)

        val now = Calendar.getInstance()
        val foundIdx = schoolMonths.indexOfFirst {
            it.year == now.get(Calendar.YEAR) && it.month1Based == (now.get(Calendar.MONTH) + 1)
        }
        if (foundIdx >= 0) selectedMonthIdx = foundIdx

        adapter = KalenderAdapter { item -> showAgendaDetailDialog(item) }
        binding.rvKalender.layoutManager = LinearLayoutManager(requireContext())
        binding.rvKalender.adapter = adapter

        binding.btnViewOriginalCalendar.setOnClickListener { showOriginalCalendarLightbox() }

        renderLegend()
        renderWeekdayHeaders()
        renderMonthPills()

        binding.chipGroupKalenderCat.setOnCheckedStateChangeListener { _, checkedIds ->
            activeFilter = when (checkedIds.firstOrNull()) {
                R.id.chipCalUjian -> "ujian"
                R.id.chipCalLibur -> "libur"
                R.id.chipCalOrganisasi -> "organisasi"
                else -> "all"
            }
            applyFilters()
        }

        binding.etSearchKalender.addTextChangedListener(object : TextWatcher {
            override fun beforeTextChanged(s: CharSequence?, start: Int, count: Int, after: Int) = Unit
            override fun onTextChanged(s: CharSequence?, start: Int, before: Int, count: Int) = applyFilters()
            override fun afterTextChanged(s: Editable?) = Unit
        })

        binding.swipeRefreshKalender.setOnRefreshListener { loadKalender() }
        loadKalender()
    }

    private fun renderLegend() {
        val ctx = requireContext()
        val container = binding.containerCalendarLegend
        container.removeAllViews()

        for (i in legendItems.indices step 2) {
            val row = LinearLayout(ctx).apply {
                orientation = LinearLayout.HORIZONTAL
                layoutParams = LinearLayout.LayoutParams(
                    LinearLayout.LayoutParams.MATCH_PARENT,
                    LinearLayout.LayoutParams.WRAP_CONTENT,
                ).apply { bottomMargin = 8 }
            }
            for (offset in 0..1) {
                val idx = i + offset
                val cell = LinearLayout(ctx).apply {
                    orientation = LinearLayout.HORIZONTAL
                    gravity = Gravity.CENTER_VERTICAL
                    layoutParams = LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f).apply {
                        if (offset == 0) marginEnd = 8
                    }
                }
                if (idx < legendItems.size) {
                    val item = legendItems[idx]
                    val dot = View(ctx).apply {
                        val sizePx = (14 * resources.displayMetrics.density).toInt()
                        layoutParams = LinearLayout.LayoutParams(sizePx, sizePx).apply { marginEnd = 10 }
                        background = GradientDrawable().apply {
                            shape = GradientDrawable.OVAL
                            setColor(Color.parseColor(item.fillHex))
                            if (item.ringHex != null) {
                                setStroke((2 * resources.displayMetrics.density).toInt(), Color.parseColor(item.ringHex))
                            }
                        }
                    }
                    val label = TextView(ctx).apply {
                        text = item.label
                        setTextColor(ContextCompat.getColor(ctx, R.color.ksjp_navy))
                        textSize = 10.5f
                    }
                    cell.addView(dot)
                    cell.addView(label)
                }
                row.addView(cell)
            }
            container.addView(row)
        }
    }

    private fun renderWeekdayHeaders() {
        val ctx = requireContext()
        val headers = listOf("M", "S", "S", "R", "K", "J", "S")
        val row = binding.rowWeekdayHeaders
        row.removeAllViews()
        headers.forEachIndexed { i, h ->
            val tv = TextView(ctx).apply {
                text = h
                gravity = Gravity.CENTER
                textSize = 11f
                setTypeface(typeface, Typeface.BOLD)
                setTextColor(if (i == 0) Color.parseColor("#BA1A1A") else ContextCompat.getColor(ctx, R.color.ksjp_text_muted))
                layoutParams = LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f)
            }
            row.addView(tv)
        }
    }

    private fun renderMonthPills() {
        val ctx = requireContext()
        val container = binding.containerMonthPills
        container.removeAllViews()

        val navy = ContextCompat.getColor(ctx, R.color.ksjp_navy)
        val white = ContextCompat.getColor(ctx, R.color.white)
        val soft = ContextCompat.getColor(ctx, R.color.ksjp_glass_ice)

        schoolMonths.forEachIndexed { idx, m ->
            val pill = TextView(ctx).apply {
                text = m.shortLabel
                textSize = 11f
                setTypeface(typeface, Typeface.BOLD)
                setPadding(24, 12, 24, 12)
                layoutParams = LinearLayout.LayoutParams(
                    LinearLayout.LayoutParams.WRAP_CONTENT,
                    LinearLayout.LayoutParams.WRAP_CONTENT,
                ).apply { marginEnd = 10 }
                background = GradientDrawable().apply {
                    cornerRadius = 999f
                    setColor(if (idx == selectedMonthIdx) navy else soft)
                }
                setTextColor(if (idx == selectedMonthIdx) white else navy)
                setOnClickListener {
                    selectedMonthIdx = idx
                    renderMonthPills()
                    renderActiveMonthGrid()
                }
            }
            container.addView(pill)
        }
    }

    private fun buildEventsByDateMap(events: List<KalenderItemDto>): Map<String, List<KalenderItemDto>> {
        val map = mutableMapOf<String, MutableList<KalenderItemDto>>()
        val sdf = SimpleDateFormat("yyyy-MM-dd", Locale.US)
        events.forEach { ev ->
            val startDate = runCatching { sdf.parse(ev.tanggalMulai) }.getOrNull() ?: return@forEach
            val endDate = runCatching { sdf.parse(ev.tanggalSelesai) }.getOrNull() ?: startDate
            val cal = Calendar.getInstance().apply { time = startDate }
            var guard = 0
            while (!cal.time.after(endDate) && guard < 180) {
                val iso = sdf.format(cal.time)
                map.getOrPut(iso) { mutableListOf() }.add(ev)
                cal.add(Calendar.DAY_OF_MONTH, 1)
                guard++
            }
        }
        return map
    }

    private fun renderActiveMonthGrid() {
        val ctx = requireContext()
        val activeMonth = schoolMonths[selectedMonthIdx]
        binding.tvActiveMonthTitle.text = activeMonth.title
        binding.tvActiveMonthCode.text = activeMonth.code

        val grid = binding.containerMonthGrid
        grid.removeAllViews()

        val eventsMap = buildEventsByDateMap(filteredItems)

        val cal = Calendar.getInstance().apply {
            set(Calendar.YEAR, activeMonth.year)
            set(Calendar.MONTH, activeMonth.month1Based - 1)
            set(Calendar.DAY_OF_MONTH, 1)
        }
        val firstDayOffset = cal.get(Calendar.DAY_OF_WEEK) - 1 // Sunday=0 .. Saturday=6
        val daysInMonth = cal.getActualMaximum(Calendar.DAY_OF_MONTH)

        val totalCells = firstDayOffset + daysInMonth
        val totalRows = (totalCells + 6) / 7
        val cellSizePx = (36 * resources.displayMetrics.density).toInt()

        var dayNum = 1
        for (r in 0 until totalRows) {
            val row = LinearLayout(ctx).apply {
                orientation = LinearLayout.HORIZONTAL
                layoutParams = LinearLayout.LayoutParams(
                    LinearLayout.LayoutParams.MATCH_PARENT,
                    LinearLayout.LayoutParams.WRAP_CONTENT,
                ).apply { bottomMargin = 8 }
            }

            for (c in 0 until 7) {
                val cellIndex = r * 7 + c
                val cellContainer = LinearLayout(ctx).apply {
                    gravity = Gravity.CENTER
                    layoutParams = LinearLayout.LayoutParams(0, cellSizePx, 1f)
                }

                if (cellIndex >= firstDayOffset && dayNum <= daysInMonth) {
                    val currentDay = dayNum
                    dayNum++
                    val iso = String.format(Locale.US, "%04d-%02d-%02d", activeMonth.year, activeMonth.month1Based, currentDay)
                    val dayEvents = eventsMap[iso].orEmpty()
                    val primary = dayEvents.firstOrNull()

                    val dayTv = TextView(ctx).apply {
                        text = currentDay.toString()
                        gravity = Gravity.CENTER
                        textSize = 12f
                        layoutParams = LinearLayout.LayoutParams(cellSizePx, cellSizePx)
                    }

                    if (primary != null) {
                        val st = CalendarStyleHelper.resolve(primary.kategori, primary.sumber)
                        dayTv.setTypeface(null, Typeface.BOLD)
                        dayTv.setTextColor(Color.parseColor(st.cellTextHex))
                        dayTv.background = GradientDrawable().apply {
                            shape = GradientDrawable.OVAL
                            setColor(Color.parseColor(st.cellBgHex))
                            if (st.cellStrokeHex != null) {
                                setStroke((2 * resources.displayMetrics.density).toInt(), Color.parseColor(st.cellStrokeHex))
                            }
                        }
                        dayTv.setOnClickListener { showDateEventsDialog(iso, dayEvents) }
                    } else {
                        val isSunday = (c == 0)
                        dayTv.setTextColor(
                            if (isSunday) Color.parseColor("#BA1A1A")
                            else ContextCompat.getColor(ctx, R.color.ksjp_navy_deep),
                        )
                        dayTv.setTypeface(null, if (isSunday) Typeface.BOLD else Typeface.NORMAL)
                    }

                    cellContainer.addView(dayTv)
                }
                row.addView(cellContainer)
            }
            grid.addView(row)
        }
    }

    private fun loadKalender() {
        val main = activity as? MainActivity ?: return
        binding.swipeRefreshKalender.isRefreshing = true

        viewLifecycleOwner.lifecycleScope.launch {
            try {
                val resp = ApiClient.create(main.sessionManager).getKalender()
                if (resp.isSuccessful) {
                    allItems = resp.body()?.data.orEmpty()
                    applyFilters()
                }
            } catch (_: Exception) {
            } finally {
                _binding?.swipeRefreshKalender?.isRefreshing = false
            }
        }
    }

    private fun applyFilters() {
        val q = binding.etSearchKalender.text?.toString()?.trim()?.lowercase().orEmpty()
        filteredItems = allItems.filter { item ->
            val k = item.kategori.lowercase()
            val s = item.sumber.lowercase()
            val matchesCat = when (activeFilter) {
                "ujian" -> k.contains("ujian") || k.contains("ukk") || k.contains("lhb") || k.contains("rapor")
                "libur" -> item.isLibur || k.contains("libur") || k.contains("ramadhan")
                "organisasi" -> s == "organisasi" || k == "agenda_organisasi" || k == "kegiatan_sekolah"
                else -> true
            }
            val matchesQuery = q.isBlank() ||
                item.judul.lowercase().contains(q) ||
                k.contains(q) ||
                (item.penyelenggara?.lowercase()?.contains(q) == true)
            matchesCat && matchesQuery
        }
        binding.tvKalenderTotal.text = "Daftar Agenda (${filteredItems.size})"
        adapter.submitList(filteredItems)
        renderActiveMonthGrid()
    }

    private fun showDateEventsDialog(dateIso: String, events: List<KalenderItemDto>) {
        val sb = StringBuilder()
        events.forEachIndexed { idx, ev ->
            sb.appendLine("${idx + 1}. ${ev.judul}")
            sb.appendLine("   Rentang: ${ev.tanggalMulai} s/d ${ev.tanggalSelesai}")
            sb.appendLine("   Kategori: ${CalendarStyleHelper.resolve(ev.kategori, ev.sumber).label}")
            if (!ev.penyelenggara.isNullOrBlank()) sb.appendLine("   Oleh: ${ev.penyelenggara}")
            if (!ev.deskripsi.isNullOrBlank()) sb.appendLine("   Catatan: ${ev.deskripsi}")
            if (idx < events.lastIndex) sb.appendLine()
        }
        AlertDialog.Builder(requireContext())
            .setTitle("Agenda Tanggal $dateIso")
            .setMessage(sb.toString().trim())
            .setPositiveButton("Tutup", null)
            .show()
    }

    private fun showAgendaDetailDialog(item: KalenderItemDto) {
        val sb = StringBuilder()
        sb.appendLine("Tanggal: ${item.tanggalMulai} s/d ${item.tanggalSelesai}")
        sb.appendLine("Kategori: ${CalendarStyleHelper.resolve(item.kategori, item.sumber).label}")
        sb.appendLine("Sumber: ${item.sumber.uppercase()}")
        if (!item.penyelenggara.isNullOrBlank()) sb.appendLine("Penyelenggara: ${item.penyelenggara}")
        if (!item.targetKelas.isNullOrBlank()) sb.appendLine("Target Kelas: ${item.targetKelas}")
        sb.appendLine("Status Libur: ${if (item.isLibur) "Ya (Sekolah Libur)" else "Aktif / KBM"}")
        if (!item.deskripsi.isNullOrBlank()) sb.appendLine("\nKeterangan:\n${item.deskripsi}")

        AlertDialog.Builder(requireContext())
            .setTitle(item.judul)
            .setMessage(sb.toString().trim())
            .setPositiveButton("Tutup", null)
            .show()
    }

    private fun showOriginalCalendarLightbox() {
        val ctx = requireContext()
        val dialog = Dialog(ctx, android.R.style.Theme_Black_NoTitleBar_Fullscreen)
        var zoomScale = 1f

        val root = LinearLayout(ctx).apply {
            orientation = LinearLayout.VERTICAL
            setBackgroundColor(ContextCompat.getColor(ctx, R.color.ksjp_navy_deep))
            setPadding(24, 32, 24, 24)
        }

        val topRow = LinearLayout(ctx).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.CENTER_VERTICAL
        }
        val title = TextView(ctx).apply {
            text = "Kalender Pendidikan SMK Telkom Purwokerto 2026/2027"
            setTextColor(ContextCompat.getColor(ctx, R.color.white))
            textSize = 13f
            setTypeface(typeface, Typeface.BOLD)
            layoutParams = LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f)
        }
        val btnClose = MaterialButton(ctx).apply {
            text = "Tutup"
            setOnClickListener { dialog.dismiss() }
        }
        topRow.addView(title)
        topRow.addView(btnClose)
        root.addView(topRow)

        val imageView = ImageView(ctx).apply {
            setImageResource(R.drawable.kalender_akademik_asli)
            adjustViewBounds = true
            scaleType = ImageView.ScaleType.FIT_CENTER
            layoutParams = ViewGroup.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.WRAP_CONTENT,
            )
        }

        val scroll = ScrollView(ctx).apply {
            layoutParams = LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT,
                0,
                1f,
            ).apply { topMargin = 16 }
            addView(imageView)
        }
        root.addView(scroll)

        val zoomRow = LinearLayout(ctx).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.CENTER
            setPadding(0, 16, 0, 8)
        }
        fun applyZoom(nextScale: Float) {
            zoomScale = nextScale.coerceIn(1f, 3f)
            imageView.scaleX = zoomScale
            imageView.scaleY = zoomScale
        }
        val btnZoomOut = MaterialButton(ctx).apply {
            text = "Zoom -"
            setOnClickListener { applyZoom(zoomScale - 0.5f) }
        }
        val btnReset = MaterialButton(ctx).apply {
            text = "Reset"
            setOnClickListener { applyZoom(1f) }
        }
        val btnZoomIn = MaterialButton(ctx).apply {
            text = "Zoom +"
            setOnClickListener { applyZoom(zoomScale + 0.5f) }
        }
        zoomRow.addView(btnZoomOut)
        zoomRow.addView(btnReset)
        zoomRow.addView(btnZoomIn)
        root.addView(zoomRow)

        dialog.setContentView(root)
        dialog.window?.setLayout(
            WindowManager.LayoutParams.MATCH_PARENT,
            WindowManager.LayoutParams.MATCH_PARENT,
        )
        dialog.show()
    }

    override fun onDestroyView() {
        super.onDestroyView()
        _binding = null
    }
}
