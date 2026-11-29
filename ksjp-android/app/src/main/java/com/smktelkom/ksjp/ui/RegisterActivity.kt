package com.smktelkom.ksjp.ui

import android.content.Intent
import android.os.Bundle
import android.view.View
import androidx.appcompat.app.AppCompatActivity
import androidx.lifecycle.lifecycleScope
import com.smktelkom.ksjp.data.local.SessionManager
import com.smktelkom.ksjp.data.model.RegisterRequest
import com.smktelkom.ksjp.data.remote.ApiClient
import com.smktelkom.ksjp.databinding.ActivityRegisterBinding
import kotlinx.coroutines.launch

/**
 * Register Screen (Screen 3) calling POST /api/register.
 */
class RegisterActivity : AppCompatActivity() {

    private lateinit var binding: ActivityRegisterBinding
    private lateinit var sessionManager: SessionManager

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        binding = ActivityRegisterBinding.inflate(layoutInflater)
        setContentView(binding.root)
        sessionManager = SessionManager(this)

        binding.btnBackToLoginTop.setOnClickListener { finish() }
        binding.btnSubmitRegister.setOnClickListener { submitRegister() }
    }

    private fun submitRegister() {
        val nama = binding.etNamaLengkap.text?.toString()?.trim().orEmpty()
        val nis = binding.etNis.text?.toString()?.trim().orEmpty()
        val usernameInput = binding.etUsername.text?.toString()?.trim().orEmpty()
        val password = binding.etRegPassword.text?.toString()?.trim().orEmpty()
        val gender = if (binding.rbPerempuan.isChecked) "P" else "L"

        if (nama.length < 3) {
            showError("Nama lengkap minimal 3 karakter.")
            return
        }
        if (nis.length < 4) {
            showError("NIS wajib diisi dengan benar.")
            return
        }
        if (password.length < 6) {
            showError("Kata sandi minimal 6 karakter.")
            return
        }

        val username = usernameInput.ifBlank { nis }
        setLoading(true)

        lifecycleScope.launch {
            try {
                val api = ApiClient.create(sessionManager)
                val response = api.register(
                    RegisterRequest(
                        namaLengkap = nama,
                        nis = nis,
                        username = username,
                        jenisKelamin = gender,
                        password = password,
                        deviceName = "ksjp-android",
                    ),
                )
                val body = response.body()
                if (response.isSuccessful && body?.success == true && body.data != null) {
                    sessionManager.saveSession(body.data.token, body.data.user)
                    val intent = Intent(this@RegisterActivity, MainActivity::class.java).apply {
                        flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TASK
                    }
                    startActivity(intent)
                    finish()
                } else {
                    showError(body?.message ?: "Registrasi gagal. Pastikan NIS/username belum terdaftar.")
                }
            } catch (ex: Exception) {
                showError("Gagal mendaftar: ${ex.message ?: "Periksa koneksi internet"}")
            } finally {
                setLoading(false)
            }
        }
    }

    private fun showError(msg: String) {
        binding.tvRegError.text = msg
        binding.tvRegError.visibility = View.VISIBLE
    }

    private fun setLoading(loading: Boolean) {
        binding.btnSubmitRegister.isEnabled = !loading
        binding.btnSubmitRegister.text = if (loading) "Mendaftarkan Akun..." else "Daftar & Masuk KSJP"
    }
}
