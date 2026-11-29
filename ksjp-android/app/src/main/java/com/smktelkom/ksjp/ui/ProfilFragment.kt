package com.smktelkom.ksjp.ui

import android.content.Intent
import android.os.Bundle
import android.view.LayoutInflater
import android.view.View
import android.view.ViewGroup
import android.widget.EditText
import android.widget.Toast
import androidx.appcompat.app.AlertDialog
import androidx.fragment.app.Fragment
import androidx.lifecycle.lifecycleScope
import com.smktelkom.ksjp.data.remote.ApiClient
import com.smktelkom.ksjp.databinding.FragmentProfilBinding
import com.smktelkom.ksjp.util.PhotoHelper
import kotlinx.coroutines.launch

/**
 * Profil & Pengaturan Sesi Screen (Screen 9 companion) with persistent custom avatar,
 * Photo Editor launch, Admin CRUD entry point, and Logout.
 */
class ProfilFragment : Fragment() {

    private var _binding: FragmentProfilBinding? = null
    private val binding get() = _binding!!

    override fun onCreateView(
        inflater: LayoutInflater,
        container: ViewGroup?,
        savedInstanceState: Bundle?,
    ): View {
        _binding = FragmentProfilBinding.inflate(inflater, container, false)
        return binding.root
    }

    override fun onViewCreated(view: View, savedInstanceState: Bundle?) {
        super.onViewCreated(view, savedInstanceState)

        binding.btnChangePhoto.setOnClickListener {
            startActivity(Intent(requireContext(), PhotoEditorActivity::class.java))
        }
        binding.btnDeletePhoto.setOnClickListener { deleteProfilePhoto() }
        binding.btnProfilOpenAdmin.setOnClickListener { (activity as? MainActivity)?.openAdminPortal() }
        binding.btnProfilServerUrl.setOnClickListener { showServerDialog() }
        binding.btnProfilLogout.setOnClickListener {
            AlertDialog.Builder(requireContext())
                .setTitle("Keluar dari KSJP")
                .setMessage("Anda yakin ingin keluar dari sesi saat ini?")
                .setPositiveButton("Ya, Keluar") { _, _ -> (activity as? MainActivity)?.performLogout() }
                .setNegativeButton("Batal", null)
                .show()
        }

        bindUser()
    }

    override fun onResume() {
        super.onResume()
        bindUser()
    }

    private fun bindUser() {
        val main = activity as? MainActivity ?: return
        val user = main.sessionManager.getUser() ?: return

        binding.tvProfilName.text = user.namaLengkap
        val nisText = user.nis?.let { " • NIS $it" }.orEmpty()
        binding.tvProfilRoleNis.text = "${user.roleLabel()}$nisText"

        val kelas = user.kelas
        binding.tvProfilKelas.text = "${kelas?.namaKelas ?: "XI PPLG 4"} • ${kelas?.konsentrasi ?: "Rekayasa Perangkat Lunak"}"
        binding.tvProfilWali.text = "Wali Kelas: ${kelas?.waliKelas ?: "Firda Ayu Nirmala, S.Kom"}"
        binding.tvProfilUsernameEmail.text = "Username: ${user.username} • Sesi Persisten Aktif"

        binding.cardProfilAdminPortal.visibility = if (user.canManageKalender()) View.VISIBLE else View.GONE

        PhotoHelper.bindAvatar(
            user = user,
            imageView = binding.ivProfilAvatar,
            initialsView = binding.tvProfilInitials,
        )
        binding.btnDeletePhoto.visibility = if (!user.fotoProfil.isNullOrBlank()) View.VISIBLE else View.GONE
    }

    private fun deleteProfilePhoto() {
        val main = activity as? MainActivity ?: return
        viewLifecycleOwner.lifecycleScope.launch {
            try {
                val resp = ApiClient.create(main.sessionManager).deleteProfilePhoto()
                val updated = resp.body()?.data
                if (resp.isSuccessful && updated != null) {
                    main.sessionManager.updateUser(updated)
                    main.bindHeaderFromUser(updated)
                    bindUser()
                    Toast.makeText(requireContext(), "Foto profil dihapus.", Toast.LENGTH_SHORT).show()
                }
            } catch (_: Exception) {
            }
        }
    }

    private fun showServerDialog() {
        val main = activity as? MainActivity ?: return
        val input = EditText(requireContext()).apply {
            setText(main.sessionManager.getBaseUrl())
        }
        AlertDialog.Builder(requireContext())
            .setTitle("Alamat API KSJP")
            .setView(input)
            .setPositiveButton("Simpan") { _, _ ->
                main.sessionManager.setBaseUrl(input.text.toString())
                Toast.makeText(requireContext(), "Server URL diperbarui", Toast.LENGTH_SHORT).show()
            }
            .setNegativeButton("Batal", null)
            .show()
    }

    override fun onDestroyView() {
        super.onDestroyView()
        _binding = null
    }
}
