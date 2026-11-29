package com.smktelkom.ksjp.ui

import android.graphics.Color
import android.view.LayoutInflater
import android.view.ViewGroup
import androidx.recyclerview.widget.RecyclerView
import com.smktelkom.ksjp.data.model.KalenderItemDto
import com.smktelkom.ksjp.databinding.ItemKalenderAgendaBinding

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

            val (barHex, pillBgHex, pillTextHex) = resolveCalendarColors(item)
            binding.viewCalColorIndicator.setBackgroundColor(Color.parseColor(barHex))
            binding.tvCalBadgeKategori.setBackgroundColor(Color.parseColor(pillBgHex))
            binding.tvCalBadgeKategori.setTextColor(Color.parseColor(pillTextHex))
            binding.tvCalBadgeKategori.text = item.kategori.replace('_', ' ').uppercase()

            val sumberText = item.penyelenggara?.takeIf { it.isNotBlank() } ?: item.sumber.uppercase()
            binding.tvCalSumber.text = if (item.isLibur) "$sumberText • LIBUR" else sumberText

            binding.root.setOnClickListener { onAgendaClick(item) }
        }

        private fun resolveCalendarColors(item: KalenderItemDto): Triple<String, String, String> {
            return when (item.kategori.lowercase()) {
                "libur_nasional" -> Triple("#BA1A1A", "#FFE4E6", "#BA1A1A")
                "libur_semester" -> Triple("#DC2626", "#FEE2E2", "#991B1B")
                "libur_ramadhan" -> Triple("#10B981", "#ECFDF5", "#065F46")
                "ujian" -> Triple("#2563EB", "#EFF6FF", "#1D4ED8")
                "pembagian_rapor" -> Triple("#1D4ED8", "#DBEAFE", "#1E40AF")
                "hari_pertama" -> Triple("#F59E0B", "#FEF3C7", "#92400E")
                "pkl" -> Triple("#64748B", "#F1F5F9", "#334155")
                "upacara" -> Triple("#FB7185", "#FFF1F2", "#BE123C")
                "hut_sekolah" -> Triple("#EC4899", "#FCE7F3", "#9D174D")
                "kegiatan_sekolah" -> Triple("#F97316", "#FFF7ED", "#C2410C")
                else -> Triple("#123249", "#EBF3F9", "#123249")
            }
        }
    }
}
