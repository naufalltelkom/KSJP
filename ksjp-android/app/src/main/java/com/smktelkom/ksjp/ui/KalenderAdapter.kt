package com.smktelkom.ksjp.ui

import android.graphics.Color
import android.view.LayoutInflater
import android.view.ViewGroup
import androidx.recyclerview.widget.RecyclerView
import com.smktelkom.ksjp.data.model.KalenderItemDto
import com.smktelkom.ksjp.databinding.ItemKalenderAgendaBinding

object CalendarStyleHelper {
    data class Style(
        val label: String,
        val cellBgHex: String,
        val cellStrokeHex: String?,
        val cellTextHex: String,
        val dotHex: String,
        val badgeBgHex: String,
        val badgeTextHex: String,
    )

    fun resolve(kategori: String, sumber: String = ""): Style {
        val k = kategori.lowercase()
        val s = sumber.lowercase()
        if (s == "organisasi" || s == "osis" || s == "mpk" || s == "pramuka" || k == "agenda_organisasi" || k == "kegiatan_sekolah") {
            return Style(
                label = "Agenda Organisasi",
                cellBgHex = "#FEF3C7",
                cellStrokeHex = "#F59E0B",
                cellTextHex = "#78350F",
                dotHex = "#F59E0B",
                badgeBgHex = "#FEF3C7",
                badgeTextHex = "#92400E",
            )
        }
        return when (k) {
            "libur_umum", "libur_nasional" -> Style(
                label = "Libur Umum",
                cellBgHex = "#BA1A1A",
                cellStrokeHex = null,
                cellTextHex = "#FFFFFF",
                dotHex = "#BA1A1A",
                badgeBgHex = "#FFE4E6",
                badgeTextHex = "#BA1A1A",
            )
            "libur_tahun_pelajaran", "libur_semester" -> Style(
                label = "Libur Tahun / Akhir Semester",
                cellBgHex = "#FFFFFF",
                cellStrokeHex = "#BA1A1A",
                cellTextHex = "#BA1A1A",
                dotHex = "#BA1A1A",
                badgeBgHex = "#FEE2E2",
                badgeTextHex = "#991B1B",
            )
            "masuk_sekolah", "hari_pertama" -> Style(
                label = "Masuk Sekolah",
                cellBgHex = "#FBBF24",
                cellStrokeHex = null,
                cellTextHex = "#191C1D",
                dotHex = "#FBBF24",
                badgeBgHex = "#FEF3C7",
                badgeTextHex = "#92400E",
            )
            "upacara" -> Style(
                label = "Upacara Nasional",
                cellBgHex = "#FFDAD7",
                cellStrokeHex = "#F87171",
                cellTextHex = "#B10019",
                dotHex = "#FB7185",
                badgeBgHex = "#FFF1F2",
                badgeTextHex = "#B10019",
            )
            "ujian_asesmen", "ukk", "ujian" -> Style(
                label = "Asesmen / UKK",
                cellBgHex = "#EFF6FF",
                cellStrokeHex = "#60A5FA",
                cellTextHex = "#1D4ED8",
                dotHex = "#60A5FA",
                badgeBgHex = "#EFF6FF",
                badgeTextHex = "#1D4ED8",
            )
            "penyerahan_lhb", "pembagian_rapor" -> Style(
                label = "Penyerahan Raport",
                cellBgHex = "#2563EB",
                cellStrokeHex = null,
                cellTextHex = "#FFFFFF",
                dotHex = "#2563EB",
                badgeBgHex = "#DBEAFE",
                badgeTextHex = "#1E40AF",
            )
            "ramadhan_idul_fitri", "libur_ramadhan" -> Style(
                label = "Libur Ramadhan / Idul Fitri",
                cellBgHex = "#D1FAE5",
                cellStrokeHex = "#34D399",
                cellTextHex = "#065F46",
                dotHex = "#10B981",
                badgeBgHex = "#ECFDF5",
                badgeTextHex = "#065F46",
            )
            "pkl" -> Style(
                label = "PKL / Prakerin",
                cellBgHex = "#E7E5E4",
                cellStrokeHex = "#A8A29E",
                cellTextHex = "#292524",
                dotHex = "#78716C",
                badgeBgHex = "#F1F5F9",
                badgeTextHex = "#334155",
            )
            "hut_sekolah" -> Style(
                label = "HUT SMK Telkom",
                cellBgHex = "#FFE4E6",
                cellStrokeHex = "#FB7185",
                cellTextHex = "#B10019",
                dotHex = "#EC4899",
                badgeBgHex = "#FCE7F3",
                badgeTextHex = "#9D174D",
            )
            else -> Style(
                label = kategori.replace('_', ' ').uppercase(),
                cellBgHex = "#EBF3F9",
                cellStrokeHex = "#123249",
                cellTextHex = "#123249",
                dotHex = "#123249",
                badgeBgHex = "#EBF3F9",
                badgeTextHex = "#123249",
            )
        }
    }
}

class KalenderAdapter(
    private val onAgendaClick: (KalenderItemDto) -> Unit,
) : RecyclerView.Adapter<KalenderAdapter.KalenderViewHolder>() {

    private var items: List<KalenderItemDto> = emptyList()

    fun submitList(list: List<KalenderItemDto>) {
        items = list
        notifyDataSetChanged()
    }

    override fun onCreateViewHolder(parent: ViewGroup, viewType: Int): KalenderViewHolder {
        val binding = ItemKalenderAgendaBinding.inflate(LayoutInflater.from(parent.context), parent, false)
        return KalenderViewHolder(binding)
    }

    override fun onBindViewHolder(holder: KalenderViewHolder, position: Int) {
        holder.bind(items[position])
    }

    override fun getItemCount(): Int = items.size

    inner class KalenderViewHolder(private val binding: ItemKalenderAgendaBinding) :
        RecyclerView.ViewHolder(binding.root) {

        fun bind(item: KalenderItemDto) {
            binding.tvCalJudul.text = item.judul
            binding.tvCalTanggal.text = if (item.tanggalSelesai == item.tanggalMulai) {
                item.tanggalMulai
            } else {
                "${item.tanggalMulai} s/d ${item.tanggalSelesai}"
            }

            val style = CalendarStyleHelper.resolve(item.kategori, item.sumber)
            binding.viewCalColorIndicator.setBackgroundColor(Color.parseColor(style.dotHex))
            binding.tvCalBadgeKategori.setBackgroundColor(Color.parseColor(style.badgeBgHex))
            binding.tvCalBadgeKategori.setTextColor(Color.parseColor(style.badgeTextHex))
            binding.tvCalBadgeKategori.text = style.label.uppercase()

            val sumberText = item.penyelenggara?.takeIf { it.isNotBlank() } ?: item.sumber.uppercase()
            binding.tvCalSumber.text = if (item.isLibur) "$sumberText • LIBUR" else sumberText

            binding.root.setOnClickListener { onAgendaClick(item) }
        }
    }
}
