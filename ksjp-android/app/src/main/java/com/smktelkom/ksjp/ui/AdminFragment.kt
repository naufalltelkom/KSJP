package com.smktelkom.ksjp.ui

import android.content.Intent
import android.os.Bundle
import android.text.Editable
import android.text.TextWatcher
import android.view.LayoutInflater
import android.view.View
import android.view.ViewGroup
import android.widget.Toast
import androidx.appcompat.app.AlertDialog
import androidx.core.content.ContextCompat
import androidx.fragment.app.Fragment
import androidx.lifecycle.lifecycleScope
import androidx.recyclerview.widget.LinearLayoutManager
import com.smktelkom.ksjp.R
import com.smktelkom.ksjp.data.model.JadwalRegulerAdminDto
import com.smktelkom.ksjp.data.model.KalenderItemDto
import com.smktelkom.ksjp.data.model.MomentumAdminDto
import com.smktelkom.ksjp.data.remote.ApiClient
import com.smktelkom.ksjp.databinding.FragmentAdminBinding
import kotlinx.coroutines.launch

/**
 * Tampilan Daftar Data (Admin CRUD - Screen 5D):
 * - Guru: Kelola Agenda Kalender, Jadwal Pelajaran Reguler & Jadwal Momentum
 * - Admin Organisasi: Kelola Agenda Kalender
 */
class AdminFragment : Fragment() {

    private var _binding: FragmentAdminBinding? = null
    private val binding get() = _binding!!

    private lateinit var adapter: AdminDataAdapter
    private var kalenderList: List<KalenderItemDto> = emptyList()
    private var regulerList: List<JadwalRegulerAdminDto> = emptyList()
    private var momentumList: List<MomentumAdminDto> = emptyList()
    private var activeTab: String = DataFormActivity.ENTITY_KALENDER
    private var isGuru: Boolean = false

    override fun onCreateView(
        inflater: LayoutInflater,
        container: ViewGroup?,
        savedInstanceState: Bundle?,
    ): View {
        _binding = FragmentAdminBinding.inflate(inflater, container, false)
        return binding.root
    }

    override fun onViewCreated(view: View, savedInstanceState: Bundle?) {
        super.onViewCreated(view, savedInstanceState)

        val main = requireActivity() as MainActivity
        val user = main.sessionManager.getUser()
        isGuru = user?.canManageJadwal() == true

        binding.btnTabReguler.visibility = if (isGuru) View.VISIBLE else View.GONE
        binding.btnTabMomentum.visibility = if (isGuru) View.VISIBLE else View.GONE
        binding.tvAdminSubtitle.text = if (isGuru) {
            "Peran: Guru • Kelola Kalender, Jadwal Pelajaran & Momentum"
        } else {
            "Peran: ${user?.roleLabel() ?: "Admin Organisasi"} • Kelola Agenda Kalender"
        }

        adapter = AdminDataAdapter(
            onDetailClick = { row -> openDetail(row) },
            onEditClick = { row -> openEdit(row) },
            onDeleteClick = { row -> confirmDelete(row) },
        )
        binding.rvAdminData.layoutManager = LinearLayoutManager(requireContext())
        binding.rvAdminData.adapter = adapter

        binding.btnTabKalender.setOnClickListener {
            activeTab = DataFormActivity.ENTITY_KALENDER
            updateTabsUi()
            applyFilter()
        }
        binding.btnTabReguler.setOnClickListener {
            activeTab = DataFormActivity.ENTITY_JADWAL_REGULER
            updateTabsUi()
            applyFilter()
        }
        binding.btnTabMomentum.setOnClickListener {
            activeTab = DataFormActivity.ENTITY_MOMENTUM
            updateTabsUi()
            applyFilter()
        }

        val launchCreate = View.OnClickListener {
            val intent = Intent(requireContext(), DataFormActivity::class.java).apply {
                putExtra(DataFormActivity.EXTRA_MODE, DataFormActivity.MODE_CREATE)
                putExtra(DataFormActivity.EXTRA_ENTITY_TYPE, activeTab)
            }
            startActivity(intent)
        }
        binding.btnAdminAddTop.setOnClickListener(launchCreate)
        binding.fabAddData.setOnClickListener(launchCreate)

        binding.etAdminSearch.addTextChangedListener(object : TextWatcher {
            override fun beforeTextChanged(s: CharSequence?, start: Int, count: Int, after: Int) = Unit
            override fun onTextChanged(s: CharSequence?, start: Int, before: Int, count: Int) = applyFilter()
            override fun afterTextChanged(s: Editable?) = Unit
        })

        binding.swipeRefreshAdmin.setOnRefreshListener { loadAdminOverview() }

        updateTabsUi()
    }

    override fun onResume() {
        super.onResume()
        loadAdminOverview()
    }

    private fun updateTabsUi() {
        val ctx = requireContext()
        val amber = ContextCompat.getColor(ctx, R.color.ksjp_amber)
        val navyDeep = ContextCompat.getColor(ctx, R.color.ksjp_navy_deep)
        val darkInactive = 0xFF1E4666.toInt()
        val white = ContextCompat.getColor(ctx, R.color.white)

        fun styleBtn(btn: com.google.android.material.button.MaterialButton, active: Boolean) {
            btn.setBackgroundColor(if (active) amber else darkInactive)
            btn.setTextColor(if (active) navyDeep else white)
        }

        styleBtn(binding.btnTabKalender, activeTab == DataFormActivity.ENTITY_KALENDER)
        styleBtn(binding.btnTabReguler, activeTab == DataFormActivity.ENTITY_JADWAL_REGULER)
        styleBtn(binding.btnTabMomentum, activeTab == DataFormActivity.ENTITY_MOMENTUM)
    }

    private fun loadAdminOverview() {
        val main = activity as? MainActivity ?: return
        binding.swipeRefreshAdmin.isRefreshing = true

        viewLifecycleOwner.lifecycleScope.launch {
            try {
                val resp = ApiClient.create(main.sessionManager).getAdminOverview()
                val data = resp.body()?.data
                if (resp.isSuccessful && data != null) {
                    kalenderList = data.kalender
                    regulerList = data.jadwalReguler
                    momentumList = data.jadwalMomentum
                    applyFilter()
                } else {
                    Toast.makeText(requireContext(), "Gagal memuat data admin (${resp.code()})", Toast.LENGTH_SHORT).show()
                }
            } catch (ex: Exception) {
                Toast.makeText(requireContext(), "Error: ${ex.message}", Toast.LENGTH_SHORT).show()
            } finally {
                _binding?.swipeRefreshAdmin?.isRefreshing = false
            }
        }
    }

    private fun applyFilter() {
        val q = binding.etAdminSearch.text?.toString()?.trim()?.lowercase().orEmpty()
        val rows: List<AdminDataRow> = when (activeTab) {
            DataFormActivity.ENTITY_JADWAL_REGULER -> regulerList.filter {
                q.isBlank() ||
                    it.mataPelajaran.lowercase().contains(q) ||
                    it.hari.lowercase().contains(q) ||
                    it.namaGuru.lowercase().contains(q) ||
                    it.ruangan.lowercase().contains(q)
            }.map { AdminDataRow.RegulerRow(it) }

            DataFormActivity.ENTITY_MOMENTUM -> momentumList.filter {
                q.isBlank() ||
                    it.mataPelajaran.lowercase().contains(q) ||
                    it.namaGuruPengganti.lowercase().contains(q) ||
                    it.ruanganBaru.lowercase().contains(q)
            }.map { AdminDataRow.MomentumRow(it) }

            else -> kalenderList.filter {
                q.isBlank() ||
                    it.judul.lowercase().contains(q) ||
                    it.kategori.lowercase().contains(q) ||
                    it.sumber.lowercase().contains(q)
            }.map { AdminDataRow.KalenderRow(it) }
        }
        val tabName = when (activeTab) {
            DataFormActivity.ENTITY_JADWAL_REGULER -> "Jadwal Pelajaran"
            DataFormActivity.ENTITY_MOMENTUM -> "Jadwal Momentum"
            else -> "Agenda Kalender"
        }
        binding.tvAdminListCount.text = "$tabName • Menampilkan ${rows.size} data"
        adapter.submitRows(rows)
    }

    private fun openDetail(row: AdminDataRow) {
        val intent = Intent(requireContext(), DataDetailActivity::class.java)
        when (row) {
            is AdminDataRow.KalenderRow -> {
                intent.putExtra(DataFormActivity.EXTRA_ENTITY_TYPE, DataFormActivity.ENTITY_KALENDER)
                intent.putExtra(DataFormActivity.EXTRA_KALENDER_ITEM, row.item)
            }
            is AdminDataRow.RegulerRow -> {
                intent.putExtra(DataFormActivity.EXTRA_ENTITY_TYPE, DataFormActivity.ENTITY_JADWAL_REGULER)
                intent.putExtra(DataFormActivity.EXTRA_REGULER_ITEM, row.item)
            }
            is AdminDataRow.MomentumRow -> {
                intent.putExtra(DataFormActivity.EXTRA_ENTITY_TYPE, DataFormActivity.ENTITY_MOMENTUM)
                intent.putExtra(DataFormActivity.EXTRA_MOMENTUM_ITEM, row.item)
            }
        }
        startActivity(intent)
    }

    private fun openEdit(row: AdminDataRow) {
        val intent = Intent(requireContext(), DataFormActivity::class.java).apply {
            putExtra(DataFormActivity.EXTRA_MODE, DataFormActivity.MODE_EDIT)
        }
        when (row) {
            is AdminDataRow.KalenderRow -> {
                intent.putExtra(DataFormActivity.EXTRA_ENTITY_TYPE, DataFormActivity.ENTITY_KALENDER)
                intent.putExtra(DataFormActivity.EXTRA_KALENDER_ITEM, row.item)
            }
            is AdminDataRow.RegulerRow -> {
                intent.putExtra(DataFormActivity.EXTRA_ENTITY_TYPE, DataFormActivity.ENTITY_JADWAL_REGULER)
                intent.putExtra(DataFormActivity.EXTRA_REGULER_ITEM, row.item)
            }
            is AdminDataRow.MomentumRow -> {
                intent.putExtra(DataFormActivity.EXTRA_ENTITY_TYPE, DataFormActivity.ENTITY_MOMENTUM)
                intent.putExtra(DataFormActivity.EXTRA_MOMENTUM_ITEM, row.item)
            }
        }
        startActivity(intent)
    }

    private fun confirmDelete(row: AdminDataRow) {
        val title = when (row) {
            is AdminDataRow.KalenderRow -> row.item.judul
            is AdminDataRow.RegulerRow -> "${row.item.mataPelajaran} (${row.item.hari})"
            is AdminDataRow.MomentumRow -> row.item.mataPelajaran
        }
        AlertDialog.Builder(requireContext())
            .setTitle("Konfirmasi Hapus Data")
            .setMessage("Yakin ingin menghapus \"$title\" secara permanen dari KSJP?")
            .setPositiveButton("Ya, Hapus") { _, _ -> executeDelete(row) }
            .setNegativeButton("Batal", null)
            .show()
    }

    private fun executeDelete(row: AdminDataRow) {
        val main = activity as? MainActivity ?: return
        viewLifecycleOwner.lifecycleScope.launch {
            try {
                val api = ApiClient.create(main.sessionManager)
                val resp = when (row) {
                    is AdminDataRow.KalenderRow -> api.deleteAdminKalender(row.item.id)
                    is AdminDataRow.RegulerRow -> api.deleteAdminJadwalReguler(row.item.id)
                    is AdminDataRow.MomentumRow -> api.deleteAdminMomentum(row.item.id)
                }
                if (resp.isSuccessful) {
                    Toast.makeText(requireContext(), "Data berhasil dihapus.", Toast.LENGTH_SHORT).show()
                    loadAdminOverview()
                } else {
                    Toast.makeText(requireContext(), "Gagal menghapus (${resp.code()}).", Toast.LENGTH_SHORT).show()
                }
            } catch (ex: Exception) {
                Toast.makeText(requireContext(), "Error: ${ex.message}", Toast.LENGTH_SHORT).show()
            }
        }
    }

    override fun onDestroyView() {
        super.onDestroyView()
        _binding = null
    }
}
