package com.smktelkom.ksjp.ui

import android.os.Bundle
import android.widget.SeekBar
import android.widget.Toast
import androidx.activity.result.contract.ActivityResultContracts
import androidx.appcompat.app.AppCompatActivity
import androidx.lifecycle.lifecycleScope
import com.smktelkom.ksjp.data.local.SessionManager
import com.smktelkom.ksjp.data.model.ProfilePhotoRequest
import com.smktelkom.ksjp.data.remote.ApiClient
import com.smktelkom.ksjp.databinding.ActivityPhotoEditorBinding
import com.smktelkom.ksjp.util.PhotoHelper
import kotlinx.coroutines.launch

/**
 * Interactive Profile Photo Crop / Zoom / Pan / Rotate Screen (Screen 9 Optional/Extra).
 */
class PhotoEditorActivity : AppCompatActivity() {

    private lateinit var binding: ActivityPhotoEditorBinding
    private lateinit var sessionManager: SessionManager
    private var hasPhotoSelected = false

    private val pickImageLauncher = registerForActivityResult(
        ActivityResultContracts.GetContent(),
    ) { uri ->
        if (uri != null) {
            val bmp = PhotoHelper.loadBitmapFromUri(this, uri)
            if (bmp != null) {
                binding.cropAvatarView.setSourceBitmap(bmp)
                binding.seekZoomPhoto.progress = 0
                hasPhotoSelected = true
            } else {
                Toast.makeText(this, "Gagal membaca gambar dari galeri.", Toast.LENGTH_SHORT).show()
            }
        }
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        binding = ActivityPhotoEditorBinding.inflate(layoutInflater)
        setContentView(binding.root)
        sessionManager = SessionManager(this)

        val currentBmp = PhotoHelper.decodeBase64DataUrl(sessionManager.getUser()?.fotoProfil)
        if (currentBmp != null) {
            binding.cropAvatarView.setSourceBitmap(currentBmp)
            hasPhotoSelected = true
        }

        binding.btnPhotoBack.setOnClickListener { finish() }
        binding.btnPickPhoto.setOnClickListener { pickImageLauncher.launch("image/*") }
        binding.btnRotatePhoto.setOnClickListener { binding.cropAvatarView.rotate90() }

        binding.seekZoomPhoto.setOnSeekBarChangeListener(object : SeekBar.OnSeekBarChangeListener {
            override fun onProgressChanged(seekBar: SeekBar?, progress: Int, fromUser: Boolean) {
                val scale = 1f + (progress / 100f)
                binding.cropAvatarView.setZoom(scale)
            }
            override fun onStartTrackingTouch(seekBar: SeekBar?) = Unit
            override fun onStopTrackingTouch(seekBar: SeekBar?) = Unit
        })

        binding.btnSavePhoto.setOnClickListener { saveCroppedPhoto() }
    }

    private fun saveCroppedPhoto() {
        val cropped = binding.cropAvatarView.exportCroppedSquare(320)
        if (!hasPhotoSelected || cropped == null) {
            Toast.makeText(this, "Pilih foto terlebih dahulu.", Toast.LENGTH_SHORT).show()
            return
        }

        binding.btnSavePhoto.isEnabled = false
        binding.btnSavePhoto.text = "Menyimpan Foto..."

        lifecycleScope.launch {
            try {
                val dataUrl = PhotoHelper.encodeBitmapToDataUrl(cropped)
                val resp = ApiClient.create(sessionManager).updateProfilePhoto(ProfilePhotoRequest(dataUrl))
                val updatedUser = resp.body()?.data
                if (resp.isSuccessful && resp.body()?.success == true && updatedUser != null) {
                    sessionManager.updateUser(updatedUser)
                    Toast.makeText(this@PhotoEditorActivity, "Foto profil berhasil disimpan!", Toast.LENGTH_SHORT).show()
                    setResult(RESULT_OK)
                    finish()
                } else {
                    Toast.makeText(this@PhotoEditorActivity, "Gagal menyimpan foto (${resp.code()}).", Toast.LENGTH_SHORT).show()
                }
            } catch (ex: Exception) {
                Toast.makeText(this@PhotoEditorActivity, "Error: ${ex.message}", Toast.LENGTH_SHORT).show()
            } finally {
                binding.btnSavePhoto.isEnabled = true
                binding.btnSavePhoto.text = "Simpan Foto Profil"
            }
        }
    }
}
