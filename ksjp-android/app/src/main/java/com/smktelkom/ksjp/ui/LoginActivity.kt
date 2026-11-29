package com.smktelkom.ksjp.ui

import android.content.Intent
import android.os.Bundle
import android.view.View
import android.view.inputmethod.EditorInfo
import android.widget.EditText
import android.widget.Toast
import androidx.appcompat.app.AlertDialog
import androidx.appcompat.app.AppCompatActivity
import androidx.lifecycle.lifecycleScope
import com.smktelkom.ksjp.data.local.SessionManager
import com.smktelkom.ksjp.data.model.LoginRequest
import com.smktelkom.ksjp.data.remote.ApiClient
import com.smktelkom.ksjp.databinding.ActivityLoginBinding
import kotlinx.coroutines.launch

/**
 * Login Screen (Screen 2) matching Mobile Web Coastal Midnight layout 100%.
 */
class LoginActivity : AppCompatActivity() {

    private lateinit var binding: ActivityLoginBinding
    private lateinit var sessionManager: SessionManager

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        sessionManager = SessionManager(this)
        if (sessionManager.isLoggedIn()) {
            openMain()
            return
        }

        binding = ActivityLoginBinding.inflate(layoutInflater)
        setContentView(binding.root)

        refreshServerLabel()

        binding.btnLogin.setOnClickListener { attemptLogin() }
        binding.etPassword.setOnEditorActionListener { _, actionId, _ ->
            if (actionId == EditorInfo.IME_ACTION_DONE) {
                attemptLogin()
                true
            } else {
                false
            }
        }

        binding.btnGoRegister.setOnClickListener {
            startActivity(Intent(this, RegisterActivity::class.java))
        }

        binding.btnQuickStudent1.setOnClickListener {
            fillCredentials("541251216", "541251216")
        }
        binding.btnQuickStudent2.setOnClickListener {
            fillCredentials("541251042", "541251042")
        }

        binding.tvCopyrightAdminTrigger.setOnClickListener {
            val isVisible = binding.layoutAdminDrawer.visibility == View.VISIBLE
            binding.layoutAdminDrawer.visibility = if (isVisible) View.GONE else View.VISIBLE
        }

        binding.btnQuickGuru.setOnClickListener {
            fillCredentials("guru.pplg", "GuruStematel#2026")
        }
        binding.btnQuickOsis.setOnClickListener {
            fillCredentials("admin.osis", "AdminStematel#2026")
        }
        binding.btnQuickMpk.setOnClickListener {
            fillCredentials("admin.mpk", "AdminStematel#2026")
        }
        binding.btnQuickPramuka.setOnClickListener {
            fillCredentials("admin.pramuka", "AdminStematel#2026")
        }

        binding.tvServerUrl.setOnClickListener { showServerDialog() }
    }

    private fun fillCredentials(identifier: String, password: String) {
        binding.etIdentifier.setText(identifier)
        binding.etPassword.setText(password)
        binding.tvError.visibility = View.GONE
    }

    private fun attemptLogin() {
        val identifier = binding.etIdentifier.text?.toString()?.trim().orEmpty()
        val password = binding.etPassword.text?.toString()?.trim().orEmpty()
        if (identifier.isBlank() || password.isBlank()) {
            showError("NIS / Username dan kata sandi wajib diisi.")
            return
        }

        setLoading(true)
        lifecycleScope.launch {
            try {
                val api = ApiClient.create(sessionManager)
                val response = api.login(LoginRequest(identifier, password, "ksjp-android"))
                val body = response.body()
                if (response.isSuccessful && body?.success == true && body.data != null) {
                    sessionManager.saveSession(body.data.token, body.data.user)
                    openMain()
                } else {
                    showError(body?.message ?: "Kredensial tidak cocok. Periksa NIS/username & kata sandi.")
                }
            } catch (ex: Exception) {
                showError("Gagal terhubung ke server: ${ex.message ?: "Periksa koneksi internet"}")
            } finally {
                setLoading(false)
            }
        }
    }

    private fun showError(msg: String) {
        binding.tvError.text = msg
        binding.tvError.visibility = View.VISIBLE
    }

    private fun setLoading(loading: Boolean) {
        binding.btnLogin.isEnabled = !loading
        binding.btnLogin.text = if (loading) "Memproses Login..." else "Masuk Sekarang"
    }

    private fun openMain() {
        startActivity(Intent(this, MainActivity::class.java))
        finish()
    }

    private fun refreshServerLabel() {
        binding.tvServerUrl.text = "Server: ${sessionManager.getBaseUrl()} (Ketuk untuk ubah)"
    }

    private fun showServerDialog() {
        val input = EditText(this).apply {
            setText(sessionManager.getBaseUrl())
            hint = "https://ksjp-stematel-api.vercel.app/api/"
        }
        AlertDialog.Builder(this)
            .setTitle("Alamat Backend API KSJP")
            .setView(input)
            .setPositiveButton("Simpan") { _, _ ->
                sessionManager.setBaseUrl(input.text.toString())
                refreshServerLabel()
                Toast.makeText(this, "Endpoint API diperbarui", Toast.LENGTH_SHORT).show()
            }
            .setNegativeButton("Batal", null)
            .show()
    }
}
