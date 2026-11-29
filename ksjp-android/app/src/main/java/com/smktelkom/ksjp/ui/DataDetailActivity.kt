package com.smktelkom.ksjp.ui

import android.content.Intent
import android.os.Bundle
import android.widget.LinearLayout
import android.widget.TextView
import android.widget.Toast
import androidx.appcompat.app.AlertDialog
import androidx.appcompat.app.AppCompatActivity
import androidx.core.content.ContextCompat
import androidx.lifecycle.lifecycleScope
import com.smktelkom.ksjp.R
import com.smktelkom.ksjp.data.local.SessionManager
import com.smktelkom.ksjp.data.model.JadwalRegulerAdminDto
import com.smktelkom.ksjp.data.model.KalenderItemDto
import com.smktelkom.ksjp.data.model.MomentumAdminDto
import com.smktelkom.ksjp.data.remote.ApiClient
import com.smktelkom.ksjp.databinding.ActivityDataDetailBinding
import kotlinx.coroutines.launch

/**
 * Detail Data & Konfirmasi Hapus Screen (Screen 8) for Kalender, Jadwal Pelajaran Reguler & Momentum.
 */
class DataDetailActivity : AppCompatActivity() {

    private lateinit var binding: ActivityDataDetailBinding
    private lateinit var sessionManager: SessionManager

    private var entityType: String = DataFormActivity.ENTITY_KALENDER
    private var kalenderItem: KalenderItemDto? = null
    private var regulerItem: JadwalRegulerAdminDto? = null
    private var momentumItem: MomentumAdminDto? = null

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        binding = ActivityDataDetailBinding.inflate(layoutInflater)
        setContentView(binding.root)
        sessionManager = SessionManager(this)

        entityType = intent.getStringExtra(DataFormActivity.EXTRA_ENTITY_TYPE) ?: DataFormActivity.ENTITY_KALENDER
        @Suppress("DEPRECATION")
        kalenderItem = intent.getSerializableExtra(DataFormActivity.EXTRA_KALENDER_ITEM) as? KalenderItemDto
        @Suppress("DEPRECATION")
        regulerItem = intent.getSerializableExtra(DataFormActivity.EXTRA_REGULER_ITEM) as? JadwalRegulerAdminDto
        @Suppress("DEPRECATION")
        momentumItem = intent.getSerializableExtra(DataFormActivity.EXTRA_MOMENTUM_ITEM) as? MomentumAdminDto

        binding.btnDetailBack.setOnClickListener { finish() }
        renderDetailRows()

        binding.btnDetailEdit.setOnClickListener {
            val formIntent = Intent(this, DataFormActivity::class.java).apply {
                putExtra(DataFormActivity.EXTRA_MODE, DataFormActivity.MODE_EDIT)
                putExtra(DataFormActivity.EXTRA_ENTITY_TYPE, entityType)
                kalenderItem?.let { putExtra(DataFormActivity.EXTRA_KALENDER_ITEM, it) }
                regulerItem?.let { putExtra(DataFormActivity.EXTRA_REGULER_ITEM, it) }
                momentumItem?.let { putExtra(DataFormActivity.EXTRA_MOMENTUM_ITEM, it) }
            }
            startActivity(formIntent)
            finish()
        }

        binding.btnDetailDelete.setOnClickListener { showDeleteConfirmation() }
    }

    private fun renderDetailRows() {
        val container = binding.containerDetailRows
        container.removeAllViews()

        when {
            entityType == DataFormActivity.ENTITY_JADWAL_REGULER && regulerItem != null -> {
                val r = regulerItem!!
                binding.tvDetailBadge.text = "DETAIL JADWAL PELAJARAN"
                binding.tvDetailTitle.text = r.mataPelajaran
                addRow(container, "ID Slot", "#${r.id}")
                addRow(container, "Hari", r.hari)
                addRow(container, "Jam Ke & Waktu", "Jam ke-${r.jamKe} (${r.jamMulai.take(5)} - ${r.jamSelesai.take(5)} WIB)")
                addRow(container, "Guru Pengampu", r.namaGuru)
                addRow(container, "Ruangan", r.ruangan)
            }

            entityType == DataFormActivity.ENTITY_MOMENTUM && momentumItem != null -> {
                val m = momentumItem!!
                binding.tvDetailBadge.text = "DETAIL JADWAL MOMENTUM"
                binding.tvDetailTitle.text = m.mataPelajaran
                addRow(container, "ID Data", "#${m.id}")
                addRow(container, "Tanggal Berlaku", m.tanggal)
                addRow(container, "Jam Ke & Waktu", "Jam ke-${m.jamKe} (${m.jamMulai.take(5)} - ${m.jamSelesai.take(5)} WIB)")
                addRow(container, "Guru Pengganti", m.namaGuruPengganti)
                addRow(container, "Ruangan Baru", m.ruanganBaru)
                addRow(container, "Jenis Perubahan", (m.statusPerubahan ?: "ganti_mapel").replace('_', ' ').uppercase())
                addRow(container, "Alasan / Keterangan", m.keterangan ?: "-")
            }

            kalenderItem != null -> {
                val k = kalenderItem!!
                binding.tvDetailBadge.text = "DETAIL AGENDA KALENDER"
                binding.tvDetailTitle.text = k.judul
                addRow(container, "ID Data", "#${k.id}")
                addRow(container, "Tanggal Mulai", k.tanggalMulai)
                addRow(container, "Tanggal Selesai", k.tanggalSelesai)
                addRow(container, "Kategori", k.kategori.replace('_', ' ').uppercase())
                addRow(container, "Sumber Data", k.sumber.uppercase())
                addRow(container, "Penyelenggara", k.penyelenggara ?: "-")
                addRow(container, "Target Kelas", k.targetKelas ?: "Semua Kelas")
                addRow(container, "Status Libur", if (k.isLibur) "Libur Sekolah" else "Aktif / KBM")
                addRow(container, "Deskripsi", k.deskripsi ?: "-")
            }
        }
    }

    private fun addRow(parent: LinearLayout, label: String, value: String) {
        val row = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setBackgroundResource(R.drawable.bg_glass_subtile)
            setPadding(24, 18, 24, 18)
            layoutParams = LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT,
                LinearLayout.LayoutParams.WRAP_CONTENT,
            ).apply { bottomMargin = 12 }
        }
        val tvLabel = TextView(this).apply {
            text = label.uppercase()
            setTextColor(ContextCompat.getColor(this@DataDetailActivity, R.color.ksjp_text_muted))
            textSize = 10f
            setTypeface(typeface, android.graphics.Typeface.BOLD)
        }
        val tvValue = TextView(this).apply {
            text = value
            setTextColor(ContextCompat.getColor(this@DataDetailActivity, R.color.ksjp_navy))
            textSize = 14f
            setTypeface(typeface, android.graphics.Typeface.BOLD)
            setPadding(0, 4, 0, 0)
        }
        row.addView(tvLabel)
        row.addView(tvValue)
        parent.addView(row)
    }

    private fun showDeleteConfirmation() {
        val title = kalenderItem?.judul ?: regulerItem?.mataPelajaran ?: momentumItem?.mataPelajaran ?: "Data ini"
        AlertDialog.Builder(this)
            .setTitle("Konfirmasi Hapus Data")
            .setMessage("Apakah Anda yakin ingin menghapus \"$title\" secara permanen? Tindakan ini akan langsung memperbarui data siswa.")
            .setPositiveButton("Hapus Permanen") { _, _ -> performDelete() }
            .setNegativeButton("Batal", null)
            .show()
    }

    private fun performDelete() {
        binding.btnDetailDelete.isEnabled = false
        lifecycleScope.launch {
            try {
                val api = ApiClient.create(sessionManager)
                val resp = when {
                    entityType == DataFormActivity.ENTITY_JADWAL_REGULER && regulerItem != null ->
                        api.deleteAdminJadwalReguler(regulerItem!!.id)
                    entityType == DataFormActivity.ENTITY_MOMENTUM && momentumItem != null ->
                        api.deleteAdminMomentum(momentumItem!!.id)
                    kalenderItem != null ->
                        api.deleteAdminKalender(kalenderItem!!.id)
                    else -> {
                        Toast.makeText(this@DataDetailActivity, "Data tidak valid.", Toast.LENGTH_SHORT).show()
                        binding.btnDetailDelete.isEnabled = true
                        return@launch
                    }
                }

                if (resp.isSuccessful && resp.body()?.success == true) {
                    Toast.makeText(this@DataDetailActivity, "Data berhasil dihapus.", Toast.LENGTH_SHORT).show()
                    finish()
                } else {
                    Toast.makeText(this@DataDetailActivity, "Gagal menghapus (${resp.code()}).", Toast.LENGTH_SHORT).show()
                    binding.btnDetailDelete.isEnabled = true
                }
            } catch (ex: Exception) {
                Toast.makeText(this@DataDetailActivity, "Error: ${ex.message}", Toast.LENGTH_SHORT).show()
                binding.btnDetailDelete.isEnabled = true
            }
        }
    }
}
