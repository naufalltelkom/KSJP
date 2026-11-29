package com.smktelkom.ksjp.ui

import android.content.Intent
import android.os.Bundle
import android.view.View
import android.widget.Toast
import androidx.appcompat.app.AppCompatActivity
import androidx.fragment.app.Fragment
import androidx.lifecycle.lifecycleScope
import com.smktelkom.ksjp.R
import com.smktelkom.ksjp.data.local.SessionManager
import com.smktelkom.ksjp.data.model.UserDto
import com.smktelkom.ksjp.data.remote.ApiClient
import com.smktelkom.ksjp.databinding.ActivityMainBinding
import com.smktelkom.ksjp.util.PhotoHelper
import kotlinx.coroutines.launch

/**
 * Main Shell Activity hosting Dashboard, Jadwal, Kalender, Notifikasi, Admin Data, and Profil
 * with Coastal Midnight Top Floating Pill + Smooth 66dp Bottom Navigation Pill.
 */
class MainActivity : AppCompatActivity() {

    private lateinit var binding: ActivityMainBinding
    lateinit var sessionManager: SessionManager
        private set

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        sessionManager = SessionManager(this)
        if (!sessionManager.isLoggedIn()) {
            startActivity(Intent(this, LoginActivity::class.java))
            finish()
            return
        }

        binding = ActivityMainBinding.inflate(layoutInflater)
        setContentView(binding.root)

        bindHeaderFromUser(sessionManager.getUser())

        binding.btnHeaderMenu.setOnClickListener { openTab(R.id.nav_dashboard) }
        binding.btnHeaderBell.setOnClickListener { openTab(R.id.nav_notifikasi) }
        binding.btnHeaderProfile.setOnClickListener { openTab(R.id.nav_profil) }
        binding.btnHeaderAdmin.setOnClickListener { openAdminPortal() }

        binding.bottomNav.setOnItemSelectedListener { item ->
            val fragment: Fragment = when (item.itemId) {
                R.id.nav_dashboard -> DashboardFragment()
                R.id.nav_jadwal -> JadwalFragment()
                R.id.nav_kalender -> KalenderFragment()
                R.id.nav_notifikasi -> NotifikasiFragment()
                R.id.nav_profil -> ProfilFragment()
                else -> DashboardFragment()
            }
            swapFragment(fragment)
            true
        }

        if (savedInstanceState == null) {
            binding.bottomNav.selectedItemId = R.id.nav_dashboard
        }

        syncSessionFromServer()
    }

    override fun onResume() {
        super.onResume()
        bindHeaderFromUser(sessionManager.getUser())
        refreshUnreadBadge()
    }

    fun openTab(menuItemId: Int) {
        if (binding.bottomNav.selectedItemId != menuItemId) {
            binding.bottomNav.selectedItemId = menuItemId
        } else {
            val fragment = when (menuItemId) {
                R.id.nav_dashboard -> DashboardFragment()
                R.id.nav_jadwal -> JadwalFragment()
                R.id.nav_kalender -> KalenderFragment()
                R.id.nav_notifikasi -> NotifikasiFragment()
                R.id.nav_profil -> ProfilFragment()
                else -> DashboardFragment()
            }
            swapFragment(fragment)
        }
    }

    fun openAdminPortal() {
        val user = sessionManager.getUser()
        if (user?.canManageKalender() != true) {
            Toast.makeText(this, "Hanya akun Guru atau Admin Organisasi yang dapat mengakses Portal Admin.", Toast.LENGTH_SHORT).show()
            return
        }
        swapFragment(AdminFragment())
    }

    private fun swapFragment(fragment: Fragment) {
        supportFragmentManager.beginTransaction()
            .setCustomAnimations(android.R.anim.fade_in, android.R.anim.fade_out)
            .replace(R.id.fragmentContainer, fragment)
            .commit()
    }

    fun bindHeaderFromUser(user: UserDto?) {
        if (user == null) return
        val kelasLabel = user.kelas?.namaKelas ?: "XI PPLG 4"
        binding.tvHeaderSubtitle.text = "$kelasLabel • ${user.roleLabel()}"
        binding.btnHeaderAdmin.visibility = if (user.canManageKalender()) View.VISIBLE else View.GONE

        PhotoHelper.bindAvatar(
            user = user,
            imageView = binding.ivHeaderAvatarPhoto,
            initialsView = binding.tvHeaderAvatarInitials,
        )
    }

    fun updateNotificationBadge(unreadCount: Int) {
        if (unreadCount > 0) {
            binding.tvHeaderBellBadge.visibility = View.VISIBLE
            binding.tvHeaderBellBadge.text = if (unreadCount > 9) "9+" else unreadCount.toString()
        } else {
            binding.tvHeaderBellBadge.visibility = View.GONE
        }

        val badge = binding.bottomNav.getOrCreateBadge(R.id.nav_notifikasi)
        if (unreadCount > 0) {
            badge.isVisible = true
            badge.number = unreadCount
        } else {
            badge.isVisible = false
        }
    }

    fun performLogout() {
        lifecycleScope.launch {
            try {
                ApiClient.create(sessionManager).logout()
            } catch (_: Exception) {
            } finally {
                sessionManager.clearSession()
                val intent = Intent(this@MainActivity, LoginActivity::class.java).apply {
                    flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TASK
                }
                startActivity(intent)
                finish()
            }
        }
    }

    private fun syncSessionFromServer() {
        lifecycleScope.launch {
            try {
                val api = ApiClient.create(sessionManager)
                val response = api.me()
                val body = response.body()
                if (response.isSuccessful && body?.success == true && body.data != null) {
                    sessionManager.updateUser(body.data)
                    bindHeaderFromUser(body.data)
                } else if (response.code() == 401) {
                    sessionManager.clearSession()
                    startActivity(Intent(this@MainActivity, LoginActivity::class.java))
                    finish()
                }
                refreshUnreadBadge()
            } catch (_: Exception) {
            }
        }
    }

    private fun refreshUnreadBadge() {
        lifecycleScope.launch {
            try {
                val resp = ApiClient.create(sessionManager).getNotifikasi(limit = 10)
                if (resp.isSuccessful) {
                    updateNotificationBadge(resp.body()?.unreadCount ?: 0)
                }
            } catch (_: Exception) {
            }
        }
    }
}
