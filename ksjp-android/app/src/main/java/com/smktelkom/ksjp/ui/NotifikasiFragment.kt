package com.smktelkom.ksjp.ui

import android.os.Bundle
import android.view.LayoutInflater
import android.view.View
import android.view.ViewGroup
import android.widget.Toast
import androidx.appcompat.app.AlertDialog
import androidx.fragment.app.Fragment
import androidx.lifecycle.lifecycleScope
import androidx.recyclerview.widget.LinearLayoutManager
import com.smktelkom.ksjp.data.model.NotifikasiDto
import com.smktelkom.ksjp.data.remote.ApiClient
import com.smktelkom.ksjp.databinding.FragmentNotifikasiBinding
import kotlinx.coroutines.launch

/**
 * Notifikasi Screen (Screen 5C) with multi-color category pills, Coastal Navy titles,
 * live 4-stage bell alert banner, and centered detail modal.
 */
class NotifikasiFragment : Fragment() {

    private var _binding: FragmentNotifikasiBinding? = null
    private val binding get() = _binding!!

    private lateinit var adapter: NotifikasiAdapter

    override fun onCreateView(
        inflater: LayoutInflater,
        container: ViewGroup?,
        savedInstanceState: Bundle?,
    ): View {
        _binding = FragmentNotifikasiBinding.inflate(inflater, container, false)
        return binding.root
    }

    override fun onViewCreated(view: View, savedInstanceState: Bundle?) {
        super.onViewCreated(view, savedInstanceState)

        adapter = NotifikasiAdapter { item -> openNotificationDetail(item) }
        binding.rvNotifikasi.layoutManager = LinearLayoutManager(requireContext())
        binding.rvNotifikasi.adapter = adapter

        binding.btnMarkAllRead.setOnClickListener { markAllRead() }
        binding.swipeRefreshNotif.setOnRefreshListener { loadNotifications() }

        loadNotifications()
    }

    private fun loadNotifications() {
        val main = activity as? MainActivity ?: return
        binding.swipeRefreshNotif.isRefreshing = true

        viewLifecycleOwner.lifecycleScope.launch {
            try {
                val resp = ApiClient.create(main.sessionManager).getNotifikasi(limit = 50)
                if (resp.isSuccessful) {
                    val body = resp.body()
                    val unread = body?.unreadCount ?: 0
                    val list = body?.data.orEmpty()
                    binding.tvNotifSummary.text = "$unread belum dibaca • Total ${list.size} notifikasi"
                    main.updateNotificationBadge(unread)

                    val bell = body?.pengingatPergantianJam
                    if (bell?.pengingatAktif == true && !bell.pesanPengingat.isNullOrBlank()) {
                        binding.cardNotifLiveBell.visibility = View.VISIBLE
                        binding.tvNotifBellTitle.text = bell.peringatanJudul ?: "BEL REAL-TIME AKTIF"
                        binding.tvNotifBellMessage.text = bell.pesanPengingat
                    } else if (bell?.slotAktif != null) {
                        binding.cardNotifLiveBell.visibility = View.VISIBLE
                        binding.tvNotifBellTitle.text = "PEMANTAUAN JADWAL REAL-TIME"
                        binding.tvNotifBellMessage.text = "Aktif: ${bell.slotAktif.mataPelajaran} (${bell.slotAktif.ruangan})"
                    } else {
                        binding.cardNotifLiveBell.visibility = View.GONE
                    }

                    adapter.submitList(list)
                }
            } catch (_: Exception) {
            } finally {
                _binding?.swipeRefreshNotif?.isRefreshing = false
            }
        }
    }

    private fun openNotificationDetail(item: NotifikasiDto) {
        val main = activity as? MainActivity
        if (!item.isRead && main != null) {
            viewLifecycleOwner.lifecycleScope.launch {
                try {
                    ApiClient.create(main.sessionManager).markNotifikasiRead(item.id)
                    loadNotifications()
                } catch (_: Exception) {
                }
            }
        }

        AlertDialog.Builder(requireContext())
            .setTitle(item.judul)
            .setMessage("${item.pesan}\n\nKategori: ${item.tipe.uppercase()}\nWaktu: ${item.createdAt ?: "-"}")
            .setPositiveButton("Tutup", null)
            .show()
    }

    private fun markAllRead() {
        val main = activity as? MainActivity ?: return
        viewLifecycleOwner.lifecycleScope.launch {
            try {
                val resp = ApiClient.create(main.sessionManager).markAllNotifikasiRead()
                if (resp.isSuccessful) {
                    Toast.makeText(requireContext(), "Semua notifikasi ditandai dibaca", Toast.LENGTH_SHORT).show()
                    loadNotifications()
                }
            } catch (_: Exception) {
            }
        }
    }

    override fun onDestroyView() {
        super.onDestroyView()
        _binding = null
    }
}
