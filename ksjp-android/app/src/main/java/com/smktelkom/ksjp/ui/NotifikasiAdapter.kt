package com.smktelkom.ksjp.ui

import android.view.LayoutInflater
import android.view.View
import android.view.ViewGroup
import androidx.core.content.ContextCompat
import androidx.recyclerview.widget.RecyclerView
import com.smktelkom.ksjp.R
import com.smktelkom.ksjp.data.model.NotifikasiDto
import com.smktelkom.ksjp.databinding.ItemNotifikasiBinding

class NotifikasiAdapter(
    private val onNotifClick: (NotifikasiDto) -> Unit,
) : RecyclerView.Adapter<NotifikasiAdapter.NotifViewHolder>() {

    private var items: List<NotifikasiDto> = emptyList()

    fun submitList(list: List<NotifikasiDto>) {
        items = list
        notifyDataSetChanged()
    }

    override fun onCreateViewHolder(parent: ViewGroup, viewType: Int): NotifViewHolder {
        val binding = ItemNotifikasiBinding.inflate(LayoutInflater.from(parent.context), parent, false)
        return NotifViewHolder(binding)
    }

    override fun onBindViewHolder(holder: NotifViewHolder, position: Int) {
        holder.bind(items[position])
    }

    override fun getItemCount(): Int = items.size

    inner class NotifViewHolder(private val binding: ItemNotifikasiBinding) :
        RecyclerView.ViewHolder(binding.root) {

        fun bind(item: NotifikasiDto) {
            val ctx = binding.root.context
            binding.tvNotifJudul.text = item.judul
            binding.tvNotifPesan.text = item.pesan
            binding.tvNotifTime.text = item.createdAt?.take(16)?.replace('T', ' ') ?: "-"
            binding.tvNotifUnreadDot.visibility = if (item.isRead) View.GONE else View.VISIBLE

            val (label, bgColor, inkColor) = when (item.tipe.lowercase()) {
                "momentum" -> Triple("MOMENTUM", R.color.notif_momentum_bg, R.color.notif_momentum_ink)
                "kalender" -> Triple("KALENDER", R.color.notif_kalender_bg, R.color.notif_kalender_ink)
                "pergantian_jam" -> Triple("PERGANTIAN JAM", R.color.notif_pergantian_bg, R.color.notif_pergantian_ink)
                else -> Triple("PENGUMUMAN", R.color.notif_pengumuman_bg, R.color.notif_pengumuman_ink)
            }

            binding.tvNotifTypeBadge.text = label
            binding.tvNotifTypeBadge.setBackgroundColor(ContextCompat.getColor(ctx, bgColor))
            binding.tvNotifTypeBadge.setTextColor(ContextCompat.getColor(ctx, inkColor))

            binding.root.setOnClickListener { onNotifClick(item) }
        }
    }
}
