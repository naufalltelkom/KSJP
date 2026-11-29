package com.smktelkom.ksjp.ui

import android.view.LayoutInflater
import android.view.View
import android.view.ViewGroup
import androidx.core.content.ContextCompat
import androidx.recyclerview.widget.RecyclerView
import com.smktelkom.ksjp.R
import com.smktelkom.ksjp.data.model.JadwalSlotDto
import com.smktelkom.ksjp.databinding.ItemJadwalSlotBinding
import com.smktelkom.ksjp.util.DateUtils

data class JadwalRowItem(
    val dayHeader: String? = null,
    val dateIso: String,
    val slot: JadwalSlotDto,
)

class JadwalAdapter(
    private val onSlotClick: (JadwalRowItem) -> Unit,
) : RecyclerView.Adapter<JadwalAdapter.SlotViewHolder>() {

    private var rows: List<JadwalRowItem> = emptyList()

    fun submitRows(newRows: List<JadwalRowItem>) {
        rows = newRows
        notifyDataSetChanged()
    }

    override fun onCreateViewHolder(parent: ViewGroup, viewType: Int): SlotViewHolder {
        val binding = ItemJadwalSlotBinding.inflate(LayoutInflater.from(parent.context), parent, false)
        return SlotViewHolder(binding)
    }

    override fun onBindViewHolder(holder: SlotViewHolder, position: Int) {
        holder.bind(rows[position])
    }

    override fun getItemCount(): Int = rows.size

    inner class SlotViewHolder(private val binding: ItemJadwalSlotBinding) :
        RecyclerView.ViewHolder(binding.root) {

        fun bind(item: JadwalRowItem) {
            val slot = item.slot
            val ctx = binding.root.context

            if (item.dayHeader != null) {
                binding.tvSlotDayHeader.visibility = View.VISIBLE
                binding.tvSlotDayHeader.text = item.dayHeader
            } else {
                binding.tvSlotDayHeader.visibility = View.GONE
            }

            binding.tvSlotStart.text = slot.jamMulai ?: "-"
            binding.tvSlotEnd.text = slot.jamSelesai ?: "-"
            binding.tvSlotMapel.text = slot.mataPelajaran

            binding.tvSlotMetaBadge.text = when {
                slot.isIstirahat -> "Istirahat"
                slot.isMomentum -> "MOMENTUM • Jam ke-${slot.jamKe}"
                else -> "Reguler • Jam ke-${slot.jamKe}"
            }

            if (slot.isMomentum) {
                binding.tvSlotMetaBadge.setBackgroundResource(R.drawable.bg_pill_amber)
                binding.tvSlotMetaBadge.setTextColor(ContextCompat.getColor(ctx, R.color.ksjp_navy_deep))
            } else {
                binding.tvSlotMetaBadge.setBackgroundResource(R.drawable.bg_pill_soft)
                binding.tvSlotMetaBadge.setTextColor(ContextCompat.getColor(ctx, R.color.ksjp_navy))
            }

            val cmp = DateUtils.compareDateToToday(item.dateIso)
            val status = DateUtils.resolveSlotStatus(
                jamMulai = slot.jamMulai,
                jamSelesai = slot.jamSelesai,
                isIstirahat = slot.isIstirahat,
                compareToToday = cmp,
                nowMinutes = DateUtils.nowMinutesWib(),
            )

            binding.tvSlotStatusPill.text = status.label
            val (barColor, pillBg, pillText) = when (status.code) {
                "done" -> Triple(R.color.status_done_bar, R.color.status_done_bg, R.color.status_done_ink)
                "live" -> Triple(R.color.ksjp_amber, R.color.status_live_bg, R.color.status_live_ink)
                "break" -> Triple(R.color.status_break_bar, R.color.status_break_bg, R.color.status_break_ink)
                else -> Triple(R.color.status_upcoming_bar, R.color.status_upcoming_bg, R.color.status_upcoming_ink)
            }

            binding.viewStatusBar.setBackgroundColor(ContextCompat.getColor(ctx, barColor))
            binding.tvSlotStatusPill.setBackgroundColor(ContextCompat.getColor(ctx, pillBg))
            binding.tvSlotStatusPill.setTextColor(ContextCompat.getColor(ctx, pillText))

            binding.tvSlotGuru.text = if (slot.isIstirahat) "Istirahat Terjadwal" else "Guru: ${slot.namaGuru}"
            binding.tvSlotRuang.text = "Ruang: ${slot.ruangan}"

            binding.btnSlotDetail.setOnClickListener { onSlotClick(item) }
            binding.root.setOnClickListener { onSlotClick(item) }
        }
    }
}
