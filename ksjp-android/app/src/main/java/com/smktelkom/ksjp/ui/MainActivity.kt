package com.smktelkom.ksjp.ui

import android.content.Intent
import android.graphics.Color
import android.os.Bundle
import android.view.View
import android.widget.ImageView
import android.widget.LinearLayout
import android.widget.TextView
import android.widget.Toast
import androidx.activity.OnBackPressedCallback
import androidx.appcompat.app.AlertDialog
import androidx.appcompat.app.AppCompatActivity
import androidx.core.content.ContextCompat
import androidx.core.view.GravityCompat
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
 * with Coastal Midnight Left Sidebar Drawer + Floating Top Pill + 5/6-tab Floating Bottom Nav.
 */
class MainActivity : AppCompatActivity() {

    private lateinit var binding: ActivityMainBinding
    lateinit var sessionManager: SessionManager
        private set

    private var activeTabId: Int = R.id.nav_dashboard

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

        // Hamburger opens Left Sidebar Drawer (100% matches Web Sidebar!)
        binding.btnHeaderMenu.setOnClickListener {
            binding.drawerLayout.openDrawer(GravityCompat.START)
        }
        binding.btnHeaderBell.setOnClickListener { openTab(R.id.nav_notifikasi) }
        binding.btnHeaderProfile.setOnClickListener { openTab(R.id.nav_profil) }
        binding.btnHeaderAdmin.setOnClickListener { openAdminPortal() }

        // Bottom Navigation Pill Click Listeners (Supports Admin tab right in bottom nav!)
        binding.navTabDashboard.setOnClickListener { openTab(R.id.nav_dashboard) }
        binding.navTabJadwal.setOnClickListener { openTab(R.id.nav_jadwal) }
        binding.navTabKalender.setOnClickListener { openTab(R.id.nav_kalender) }
        binding.navTabNotif.setOnClickListener { openTab(R.id.nav_notifikasi) }
        binding.navTabAdmin.setOnClickListener { openTab(R.id.nav_admin) }
        binding.navTabProfil.setOnClickListener { openTab(R.id.nav_profil) }

        // Drawer Sidebar Menu Listeners
        binding.drawerNavDashboard.setOnClickListener { closeDrawerAndOpen(R.id.nav_dashboard) }
        binding.drawerNavJadwal.setOnClickListener { closeDrawerAndOpen(R.id.nav_jadwal) }
        binding.drawerNavKalender.setOnClickListener { closeDrawerAndOpen(R.id.nav_kalender) }
        binding.drawerNavNotif.setOnClickListener { closeDrawerAndOpen(R.id.nav_notifikasi) }
        binding.drawerNavAdmin.setOnClickListener { closeDrawerAndOpen(R.id.nav_admin) }
        binding.drawerNavProfil.setOnClickListener { closeDrawerAndOpen(R.id.nav_profil) }
        binding.btnDrawerLogout.setOnClickListener {
            binding.drawerLayout.closeDrawer(GravityCompat.START)
            AlertDialog.Builder(this)
                .setTitle("Keluar dari KSJP")
                .setMessage("Anda yakin ingin keluar dari sesi saat ini?")
                .setPositiveButton("Ya, Keluar") { _, _ -> performLogout() }
                .setNegativeButton("Batal", null)
                .show()
        }

        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
            override fun handleOnBackPressed() {
                if (binding.drawerLayout.isDrawerOpen(GravityCompat.START)) {
                    binding.drawerLayout.closeDrawer(GravityCompat.START)
                } else {
                    isEnabled = false
                    onBackPressedDispatcher.onBackPressed()
                }
            }
        })

        if (savedInstanceState == null) {
            openTab(R.id.nav_dashboard)
        } else {
            activeTabId = savedInstanceState.getInt("active_tab_id", R.id.nav_dashboard)
            updateNavSelectionUi(activeTabId)
        }

        syncSessionFromServer()
    }

    override fun onSaveInstanceState(outState: Bundle) {
        super.onSaveInstanceState(outState)
        outState.putInt("active_tab_id", activeTabId)
    }

    override fun onResume() {
        super.onResume()
        bindHeaderFromUser(sessionManager.getUser())
        refreshUnreadBadge()
    }

    private fun closeDrawerAndOpen(menuItemId: Int) {
        binding.drawerLayout.closeDrawer(GravityCompat.START)
        openTab(menuItemId)
    }

    fun openTab(menuItemId: Int) {
        if (menuItemId == R.id.nav_admin && sessionManager.getUser()?.canManageKalender() != true) {
            Toast.makeText(this, "Hanya akun Guru atau Admin Organisasi yang dapat mengakses Portal Admin.", Toast.LENGTH_SHORT).show()
            return
        }

        activeTabId = menuItemId
        updateNavSelectionUi(menuItemId)

        val fragment: Fragment = when (menuItemId) {
            R.id.nav_jadwal -> JadwalFragment()
            R.id.nav_kalender -> KalenderFragment()
            R.id.nav_notifikasi -> NotifikasiFragment()
            R.id.nav_admin -> AdminFragment()
            R.id.nav_profil -> ProfilFragment()
            else -> DashboardFragment()
        }
        swapFragment(fragment)
    }

    fun openAdminPortal() {
        openTab(R.id.nav_admin)
    }

    private fun updateNavSelectionUi(selectedId: Int) {
        val navy = ContextCompat.getColor(this, R.color.ksjp_navy)
        val muted = ContextCompat.getColor(this, R.color.ksjp_text_muted)
        val white = ContextCompat.getColor(this, R.color.white)
        val amberSoft = ContextCompat.getColor(this, R.color.ksjp_amber_soft)

        fun styleBottom(container: View, iv: ImageView, tv: TextView, active: Boolean) {
            if (active) {
                container.setBackgroundResource(R.drawable.bg_pill_soft)
                iv.setColorFilter(navy)
                tv.setTextColor(navy)
                tv.setTypeface(null, android.graphics.Typeface.BOLD)
            } else {
                container.setBackgroundColor(Color.TRANSPARENT)
                iv.setColorFilter(muted)
                tv.setTextColor(muted)
                tv.setTypeface(null, android.graphics.Typeface.NORMAL)
            }
        }

        styleBottom(binding.navTabDashboard, binding.ivTabDashboard, binding.tvTabDashboard, selectedId == R.id.nav_dashboard)
        styleBottom(binding.navTabJadwal, binding.ivTabJadwal, binding.tvTabJadwal, selectedId == R.id.nav_jadwal)
        styleBottom(binding.navTabKalender, binding.ivTabKalender, binding.tvTabKalender, selectedId == R.id.nav_kalender)
        styleBottom(binding.navTabNotif, binding.ivTabNotif, binding.tvTabNotif, selectedId == R.id.nav_notifikasi)
        styleBottom(binding.navTabAdmin, binding.ivTabAdmin, binding.tvTabAdmin, selectedId == R.id.nav_admin)
        styleBottom(binding.navTabProfil, binding.ivTabProfil, binding.tvTabProfil, selectedId == R.id.nav_profil)

        fun styleDrawer(row: LinearLayout, iv: ImageView, tv: TextView, active: Boolean, isAdminItem: Boolean = false) {
            if (active) {
                row.setBackgroundResource(R.drawable.bg_drawer_item_active)
                iv.setColorFilter(navy)
                tv.setTextColor(navy)
                tv.setTypeface(null, android.graphics.Typeface.BOLD)
            } else {
                row.setBackgroundColor(Color.TRANSPARENT)
                val defaultInk = if (isAdminItem) amberSoft else white
                iv.setColorFilter(defaultInk)
                tv.setTextColor(defaultInk)
                tv.setTypeface(null, if (isAdminItem) android.graphics.Typeface.BOLD else android.graphics.Typeface.NORMAL)
            }
        }

        styleDrawer(binding.drawerNavDashboard, binding.ivDrawerDashboard, binding.tvDrawerDashboard, selectedId == R.id.nav_dashboard)
        styleDrawer(binding.drawerNavJadwal, binding.ivDrawerJadwal, binding.tvDrawerJadwal, selectedId == R.id.nav_jadwal)
        styleDrawer(binding.drawerNavKalender, binding.ivDrawerKalender, binding.tvDrawerKalender, selectedId == R.id.nav_kalender)
        styleDrawer(binding.drawerNavNotif, binding.ivDrawerNotif, binding.tvDrawerNotif, selectedId == R.id.nav_notifikasi)
        styleDrawer(binding.drawerNavAdmin, binding.ivDrawerAdmin, binding.tvDrawerAdmin, selectedId == R.id.nav_admin, isAdminItem = true)
        styleDrawer(binding.drawerNavProfil, binding.ivDrawerProfil, binding.tvDrawerProfil, selectedId == R.id.nav_profil)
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
        val roleText = user.roleLabel()
        val isStaffAdmin = user.canManageKalender()

        binding.tvHeaderSubtitle.text = "$kelasLabel • $roleText"
        binding.btnHeaderAdmin.visibility = if (isStaffAdmin) View.VISIBLE else View.GONE
        binding.navTabAdmin.visibility = if (isStaffAdmin) View.VISIBLE else View.GONE
        binding.drawerNavAdmin.visibility = if (isStaffAdmin) View.VISIBLE else View.GONE

        binding.tvDrawerBrandSub.text = if (isStaffAdmin) "Portal Admin & Jadwal" else "Portal Siswa & Jadwal"
        binding.tvDrawerUserName.text = user.namaLengkap
        binding.tvDrawerUserRole.text = "$kelasLabel • $roleText"

        PhotoHelper.bindAvatar(
            user = user,
            imageView = binding.ivHeaderAvatarPhoto,
            initialsView = binding.tvHeaderAvatarInitials,
        )
    }

    fun updateNotificationBadge(unreadCount: Int) {
        if (unreadCount > 0) {
            val badgeText = if (unreadCount > 9) "9+" else unreadCount.toString()
            binding.tvHeaderBellBadge.visibility = View.VISIBLE
            binding.tvHeaderBellBadge.text = badgeText
            binding.tvTabNotifBadge.visibility = View.VISIBLE
            binding.tvTabNotifBadge.text = badgeText
        } else {
            binding.tvHeaderBellBadge.visibility = View.GONE
            binding.tvTabNotifBadge.visibility = View.GONE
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
