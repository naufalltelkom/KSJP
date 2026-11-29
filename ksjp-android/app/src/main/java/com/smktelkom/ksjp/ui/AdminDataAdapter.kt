package com.smktelkom.ksjp.ui

import android.view.LayoutInflater
import android.view.ViewGroup
import androidx.recyclerview.widget.RecyclerView
import com.smktelkom.ksjp.data.model.JadwalRegulerAdminDto
import com.smktelkom.ksjp.data.model.KalenderItemDto
import com.smktelkom.ksjp.data.model.MomentumAdminDto
import com.smktelkom.ksjp.databinding.ItemAdminDataBinding

sealed class AdminDataRow {
    data class KalenderRow(val item: KalenderItemDto) : AdminDataRow()
    data class RegulerRow(val item: JadwalRegulerAdminDto) : AdminDataRow()
    data class MomentumRow(val item: MomentumAdminDto) : AdminDataRow()
}

class AdminDataAdapter(
    private val onDetailClick: (AdminDataRow) -> Unit,
    private val onEditClick: (AdminDataRow) -> Unit,
    private val onDeleteClick: (AdminDataRow) -> Unit,
) : RecyclerView.Adapter<AdminDataAdapter.AdminViewHolder>() {

    private var rows: List<AdminDataRow> = emptyList()

    fun submitRows(list: List<AdminDataRow>) {
        rows = list
        notifyDataSetChanged()
    }

    override fun onCreateViewHolder(parent: ViewGroup, viewType: Int): AdminViewHolder {
        val binding = ItemAdminDataBinding.inflate(LayoutInflater.from(parent.context), parent, false)
        return AdminViewHolder(binding)
    }

    override fun onBindViewHolder(holder: AdminViewHolder, position: Int) {
        holder.bind(rows[position])
    }

    override fun getItemCount(): Int = rows.size

    inner class AdminViewHolder(private val binding: ItemAdminDataBinding) :
        RecyclerView.ViewHolder(binding.root) {

        fun bind(row: AdminDataRow) {
            when (row) {
                is AdminDataRow.KalenderRow -> {
                    val k = row.item
                    binding.tvAdminItemBadge.text = k.kategori.replace('_', ' ').uppercase()
                    binding.tvAdminItemDate.text = if (k.tanggalSelesai == k.tanggalMulai) {
                        k.tanggalMulai
                    } else {
                        "${k.tanggalMulai} s/d ${k.tanggalSelesai}"
                    }
                    binding.tvAdminItemTitle.text = k.judul
                    val owner = k.penyelenggara?.takeIf { it.isNotBlank() } ?: k.sumber.uppercase()
                    binding.tvAdminItemMeta.text = "Sumber: ${k.sumber.uppercase()} • $owner"
                }

                is AdminDataRow.RegulerRow -> {
                    val r = row.item
                    binding.tvAdminItemBadge.text = "${r.hari.uppercase()} • JAM KE-${r.jamKe}"
                    binding.tvAdminItemDate.text = "${r.jamMulai.take(5)} - ${r.jamSelesai.take(5)}"
                    binding.tvAdminItemTitle.text = r.mataPelajaran
                    binding.tvAdminItemMeta.text = "Guru: ${r.namaGuru} • Ruang ${r.ruangan}"
                }

                is AdminDataRow.MomentumRow -> {
                    val m = row.item
                    binding.tvAdminItemBadge.text = (m.statusPerubahan ?: "ganti_mapel").replace('_', ' ').uppercase()
                    binding.tvAdminItemDate.text = "${m.tanggal} • ${m.jamMulai.take(5)}-${m.jamSelesai.take(5)}"
                    binding.tvAdminItemTitle.text = m.mataPelajaran
                    binding.tvAdminItemMeta.text = "Guru: ${m.namaGuruPengganti} • Ruang ${m.ruanganBaru}"
                }
            }

            binding.root.setOnClickListener { onDetailClick(row) }
            binding.btnAdminDetail.setOnClickListener { onDetailClick(row) }
            binding.btnAdminEdit.setOnClickListener { onEditClick(row) }
            binding.btnAdminDelete.setOnClickListener { onDeleteClick(row) }
        }
    }
}
