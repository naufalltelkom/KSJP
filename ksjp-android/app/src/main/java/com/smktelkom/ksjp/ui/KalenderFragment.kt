package com.smktelkom.ksjp.ui

import android.app.Dialog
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

/**
 * Kalender Akademik Screen (Screen 5B) preserving official calendar marker colors
 * and "Lihat Gambar Kalender Akademik Asli" interactive lightbox.
 */
class KalenderFragment : Fragment() {

    private var _binding: FragmentKalenderBinding? = null
    private val binding get() = _binding!!

    private lateinit var adapter: KalenderAdapter
    private var allItems: List<KalenderItemDto> = emptyList()
    private var activeFilter: String = "all"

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

        adapter = KalenderAdapter { item -> showAgendaDetailDialog(item) }
        binding.rvKalender.layoutManager = LinearLayoutManager(requireContext())
        binding.rvKalender.adapter = adapter

        binding.btnViewOriginalCalendar.setOnClickListener { showOriginalCalendarLightbox() }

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
        val filtered = allItems.filter { item ->
            val matchesCat = when (activeFilter) {
                "ujian" -> item.kategori.contains("ujian", true) || item.kategori.contains("rapor", true)
                "libur" -> item.isLibur || item.kategori.contains("libur", true)
                "organisasi" -> listOf("osis", "mpk", "pramuka").contains(item.sumber.lowercase()) ||
                    item.kategori.equals("kegiatan_sekolah", true)
                else -> true
            }
            val matchesQuery = q.isBlank() ||
                item.judul.lowercase().contains(q) ||
                item.kategori.lowercase().contains(q) ||
                (item.penyelenggara?.lowercase()?.contains(q) == true)
            matchesCat && matchesQuery
        }
        binding.tvKalenderTotal.text = "Daftar Agenda (${filtered.size})"
        adapter.submitList(filtered)
    }

    private fun showAgendaDetailDialog(item: KalenderItemDto) {
        val sb = StringBuilder()
        sb.appendLine("Tanggal: ${item.tanggalMulai} s/d ${item.tanggalSelesai}")
        sb.appendLine("Kategori: ${item.kategori.replace('_', ' ').uppercase()}")
        sb.appendLine("Sumber: ${item.sumber.uppercase()}")
        if (!item.penyelenggara.isNullOrBlank()) sb.appendLine("Penyelenggara: ${item.penyelenggara}")
        if (!item.targetKelas.isNullOrBlank()) sb.appendLine("Target Kelas: ${item.targetKelas}")
        sb.appendLine("Hari Libur: ${if (item.isLibur) "Ya (Sekolah Libur)" else "Tidak (KBM/Agenda Aktif)"}")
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
            setTypeface(typeface, android.graphics.Typeface.BOLD)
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
