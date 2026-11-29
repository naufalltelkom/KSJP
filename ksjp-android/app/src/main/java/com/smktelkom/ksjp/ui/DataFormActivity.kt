package com.smktelkom.ksjp.ui

import android.app.DatePickerDialog
import android.app.TimePickerDialog
import android.os.Bundle
import android.view.View
import android.widget.ArrayAdapter
import android.widget.EditText
import android.widget.Toast
import androidx.appcompat.app.AppCompatActivity
import androidx.lifecycle.lifecycleScope
import com.google.gson.Gson
import com.smktelkom.ksjp.data.local.SessionManager
import com.smktelkom.ksjp.data.model.BasicResponse
import com.smktelkom.ksjp.data.model.JadwalRegulerAdminDto
import com.smktelkom.ksjp.data.model.JadwalRegulerFormRequest
import com.smktelkom.ksjp.data.model.KalenderFormRequest
import com.smktelkom.ksjp.data.model.KalenderItemDto
import com.smktelkom.ksjp.data.model.MomentumAdminDto
import com.smktelkom.ksjp.data.model.MomentumFormRequest
import com.smktelkom.ksjp.data.remote.ApiClient
import com.smktelkom.ksjp.databinding.ActivityDataFormBinding
import com.smktelkom.ksjp.util.DateUtils
import kotlinx.coroutines.launch
import java.util.Calendar
import java.util.Locale

/**
 * Form Tambah Data (Screen 6) & Form Ubah Data (Screen 7)
 * Supports Agenda Kalender, Jadwal Pelajaran Reguler, and Jadwal Momentum via POST & PUT API.
 */
class DataFormActivity : AppCompatActivity() {

    companion object {
        const val EXTRA_MODE = "extra_mode"
        const val EXTRA_ENTITY_TYPE = "extra_entity_type"
        const val EXTRA_KALENDER_ITEM = "extra_kalender_item"
        const val EXTRA_REGULER_ITEM = "extra_reguler_item"
        const val EXTRA_MOMENTUM_ITEM = "extra_momentum_item"

        const val MODE_CREATE = "create"
        const val MODE_EDIT = "edit"

        const val ENTITY_KALENDER = "kalender"
        const val ENTITY_JADWAL_REGULER = "jadwal_reguler"
        const val ENTITY_MOMENTUM = "momentum"
    }

    private lateinit var binding: ActivityDataFormBinding
    private lateinit var sessionManager: SessionManager

    private var mode: String = MODE_CREATE
    private var entityType: String = ENTITY_KALENDER
    private var existingKalender: KalenderItemDto? = null
    private var existingReguler: JadwalRegulerAdminDto? = null
    private var existingMomentum: MomentumAdminDto? = null

    private val categories = listOf(
        "agenda_organisasi",
        "libur_umum",
        "libur_tahun_pelajaran",
        "masuk_sekolah",
        "upacara",
        "ujian_asesmen",
        "penyerahan_lhb",
        "ramadhan_idul_fitri",
        "pkl",
        "hut_sekolah",
    )

    private val hariOptions = listOf("Senin", "Selasa", "Rabu", "Kamis", "Jumat")

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        binding = ActivityDataFormBinding.inflate(layoutInflater)
        setContentView(binding.root)
        sessionManager = SessionManager(this)

        mode = intent.getStringExtra(EXTRA_MODE) ?: MODE_CREATE
        entityType = intent.getStringExtra(EXTRA_ENTITY_TYPE) ?: ENTITY_KALENDER
        @Suppress("DEPRECATION")
        existingKalender = intent.getSerializableExtra(EXTRA_KALENDER_ITEM) as? KalenderItemDto
        @Suppress("DEPRECATION")
        existingReguler = intent.getSerializableExtra(EXTRA_REGULER_ITEM) as? JadwalRegulerAdminDto
        @Suppress("DEPRECATION")
        existingMomentum = intent.getSerializableExtra(EXTRA_MOMENTUM_ITEM) as? MomentumAdminDto

        binding.btnFormBack.setOnClickListener { finish() }

        binding.actCalKategori.setAdapter(ArrayAdapter(this, android.R.layout.simple_dropdown_item_1line, categories))
        binding.actRegHari.setAdapter(ArrayAdapter(this, android.R.layout.simple_dropdown_item_1line, hariOptions))

        setupPickers()
        bindInitialValues()

        binding.btnSaveFormData.setOnClickListener { submitForm() }
    }

    private fun setupPickers() {
        binding.etCalTanggalMulai.setOnClickListener { pickDate(binding.etCalTanggalMulai) }
        binding.etCalTanggalSelesai.setOnClickListener { pickDate(binding.etCalTanggalSelesai) }
        binding.etMomTanggal.setOnClickListener { pickDate(binding.etMomTanggal) }
        binding.etMomJamMulai.setOnClickListener { pickTime(binding.etMomJamMulai) }
        binding.etMomJamSelesai.setOnClickListener { pickTime(binding.etMomJamSelesai) }
        binding.etRegJamMulai.setOnClickListener { pickTime(binding.etRegJamMulai) }
        binding.etRegJamSelesai.setOnClickListener { pickTime(binding.etRegJamSelesai) }
    }

    private fun bindInitialValues() {
        val isEdit = mode == MODE_EDIT
        binding.groupKalenderFields.visibility = View.GONE
        binding.groupRegulerFields.visibility = View.GONE
        binding.groupMomentumFields.visibility = View.GONE

        when (entityType) {
            ENTITY_JADWAL_REGULER -> {
                binding.groupRegulerFields.visibility = View.VISIBLE
                binding.tvFormTitle.text = if (isEdit) "Form Ubah Jadwal Pelajaran" else "Form Tambah Jadwal Pelajaran"
                binding.tvFormSubtitle.text = if (isEdit) {
                    "Ubah hari, jam pelajaran, guru, atau ruang kelas XI PPLG 4."
                } else {
                    "Tambahkan slot mata pelajaran baru ke jadwal reguler kelas."
                }
                binding.btnSaveFormData.text = if (isEdit) "Perbarui Jadwal Pelajaran" else "Simpan Jadwal Pelajaran"

                existingReguler?.let { r ->
                    binding.actRegHari.setText(r.hari, false)
                    binding.etRegMapel.setText(r.mataPelajaran)
                    binding.etRegGuru.setText(r.namaGuru)
                    binding.etRegRuang.setText(r.ruangan)
                    binding.etRegJamKe.setText(r.jamKe.toString())
                    binding.etRegJamMulai.setText(r.jamMulai.take(5))
                    binding.etRegJamSelesai.setText(r.jamSelesai.take(5))
                } ?: run {
                    binding.actRegHari.setText("Senin", false)
                    binding.etRegJamMulai.setText("07:00")
                    binding.etRegJamSelesai.setText("08:30")
                }
            }

            ENTITY_MOMENTUM -> {
                binding.groupMomentumFields.visibility = View.VISIBLE
                binding.tvFormTitle.text = if (isEdit) "Form Ubah Jadwal Momentum" else "Form Tambah Jadwal Momentum"
                binding.tvFormSubtitle.text = if (isEdit) {
                    "Perbarui jadwal pengganti atau perubahan ruang kelas."
                } else {
                    "Terbitkan jadwal khusus/momentum ke seluruh siswa."
                }
                binding.btnSaveFormData.text = if (isEdit) "Perbarui Jadwal Momentum" else "Simpan Jadwal Momentum"

                existingMomentum?.let { m ->
                    binding.etMomMapel.setText(m.mataPelajaran)
                    binding.etMomGuru.setText(m.namaGuruPengganti)
                    binding.etMomTanggal.setText(m.tanggal)
                    binding.etMomRuang.setText(m.ruanganBaru)
                    binding.etMomJamKe.setText(m.jamKe.toString())
                    binding.etMomJamMulai.setText(m.jamMulai.take(5))
                    binding.etMomJamSelesai.setText(m.jamSelesai.take(5))
                    binding.etMomAlasan.setText(m.keterangan.orEmpty())
                } ?: run {
                    binding.etMomTanggal.setText(DateUtils.todayIso())
                    binding.etMomJamMulai.setText("07:00")
                    binding.etMomJamSelesai.setText("08:30")
                }
            }

            else -> {
                binding.groupKalenderFields.visibility = View.VISIBLE
                binding.tvFormTitle.text = if (isEdit) "Form Ubah Agenda Kalender" else "Form Tambah Agenda Kalender"
                binding.tvFormSubtitle.text = if (isEdit) {
                    "Ubah judul, tanggal, kategori, atau deskripsi agenda."
                } else {
                    "Tambahkan agenda resmi ke Kalender Pendidikan KSJP."
                }
                binding.btnSaveFormData.text = if (isEdit) "Perbarui Agenda" else "Simpan Agenda Kalender"

                existingKalender?.let { k ->
                    binding.etCalJudul.setText(k.judul)
                    binding.etCalTanggalMulai.setText(k.tanggalMulai)
                    binding.etCalTanggalSelesai.setText(k.tanggalSelesai)
                    binding.actCalKategori.setText(k.kategori, false)
                    binding.etCalPenyelenggara.setText(k.penyelenggara.orEmpty())
                    binding.switchCalLibur.isChecked = k.isLibur
                    binding.etCalDeskripsi.setText(k.deskripsi.orEmpty())
                } ?: run {
                    val today = DateUtils.todayIso()
                    binding.etCalTanggalMulai.setText(today)
                    binding.etCalTanggalSelesai.setText(today)
                    binding.actCalKategori.setText("agenda_organisasi", false)
                    binding.etCalPenyelenggara.setText(sessionManager.getUser()?.roleLabel() ?: "Guru")
                }
            }
        }
    }

    private fun submitForm() {
        binding.btnSaveFormData.isEnabled = false
        lifecycleScope.launch {
            try {
                val api = ApiClient.create(sessionManager)
                var success = false
                var errorDetail: String? = null

                when (entityType) {
                    ENTITY_JADWAL_REGULER -> {
                        val hari = binding.actRegHari.text?.toString()?.trim().orEmpty().ifBlank { "Senin" }
                        val mapel = binding.etRegMapel.text?.toString()?.trim().orEmpty()
                        val guru = binding.etRegGuru.text?.toString()?.trim().orEmpty()
                        val ruang = binding.etRegRuang.text?.toString()?.trim().orEmpty()
                        val jamKe = binding.etRegJamKe.text?.toString()?.toIntOrNull() ?: 1
                        val mulai = binding.etRegJamMulai.text?.toString()?.trim().orEmpty().take(5)
                        val selesai = binding.etRegJamSelesai.text?.toString()?.trim().orEmpty().take(5)

                        if (mapel.isBlank() || guru.isBlank() || ruang.isBlank()) {
                            Toast.makeText(this@DataFormActivity, "Lengkapi semua kolom wajib (*)", Toast.LENGTH_SHORT).show()
                            binding.btnSaveFormData.isEnabled = true
                            return@launch
                        }

                        val req = JadwalRegulerFormRequest(
                            hari = hari,
                            jamKe = jamKe,
                            jamMulai = mulai,
                            jamSelesai = selesai,
                            mataPelajaran = mapel,
                            namaGuru = guru,
                            ruangan = ruang,
                        )
                        val resp = if (mode == MODE_EDIT && existingReguler != null) {
                            api.updateAdminJadwalReguler(existingReguler!!.id, req)
                        } else {
                            api.createAdminJadwalReguler(req)
                        }
                        success = resp.isSuccessful && resp.body()?.success == true
                        if (!success) errorDetail = parseErrorMessage(resp.errorBody()?.string(), resp.code())
                    }

                    ENTITY_MOMENTUM -> {
                        val mapel = binding.etMomMapel.text?.toString()?.trim().orEmpty()
                        val guru = binding.etMomGuru.text?.toString()?.trim().orEmpty()
                        val tgl = binding.etMomTanggal.text?.toString()?.trim().orEmpty()
                        val ruang = binding.etMomRuang.text?.toString()?.trim().orEmpty()
                        val jamKe = binding.etMomJamKe.text?.toString()?.toIntOrNull() ?: 1
                        val mulai = binding.etMomJamMulai.text?.toString()?.trim().orEmpty().take(5)
                        val selesai = binding.etMomJamSelesai.text?.toString()?.trim().orEmpty().take(5)
                        val alasan = binding.etMomAlasan.text?.toString()?.trim()

                        if (mapel.isBlank() || guru.isBlank() || tgl.isBlank() || ruang.isBlank()) {
                            Toast.makeText(this@DataFormActivity, "Lengkapi semua kolom wajib (*)", Toast.LENGTH_SHORT).show()
                            binding.btnSaveFormData.isEnabled = true
                            return@launch
                        }

                        val req = MomentumFormRequest(
                            tanggal = tgl,
                            jamKe = jamKe,
                            jamMulai = mulai,
                            jamSelesai = selesai,
                            mataPelajaranBaru = mapel,
                            namaGuruBaru = guru,
                            ruanganBaru = ruang,
                            statusPerubahan = "ganti_mapel",
                            alasanPerubahan = alasan,
                        )
                        val resp = if (mode == MODE_EDIT && existingMomentum != null) {
                            api.updateAdminMomentum(existingMomentum!!.id, req)
                        } else {
                            api.createAdminMomentum(req)
                        }
                        success = resp.isSuccessful && resp.body()?.success == true
                        if (!success) errorDetail = parseErrorMessage(resp.errorBody()?.string(), resp.code())
                    }

                    else -> {
                        val judul = binding.etCalJudul.text?.toString()?.trim().orEmpty()
                        val tglMulai = binding.etCalTanggalMulai.text?.toString()?.trim().orEmpty()
                        val tglSelesai = binding.etCalTanggalSelesai.text?.toString()?.trim().orEmpty().ifBlank { tglMulai }
                        val kategori = binding.actCalKategori.text?.toString()?.trim().orEmpty().ifBlank { "agenda_organisasi" }
                        val penyelenggara = binding.etCalPenyelenggara.text?.toString()?.trim()
                        val isLibur = binding.switchCalLibur.isChecked
                        val deskripsi = binding.etCalDeskripsi.text?.toString()?.trim()

                        if (judul.isBlank() || tglMulai.isBlank()) {
                            Toast.makeText(this@DataFormActivity, "Judul dan tanggal mulai wajib diisi.", Toast.LENGTH_SHORT).show()
                            binding.btnSaveFormData.isEnabled = true
                            return@launch
                        }

                        val user = sessionManager.getUser()
                        val sumber = if (user?.role?.equals("admin_organisasi", ignoreCase = true) == true) {
                            "organisasi"
                        } else {
                            "resmi_sekolah"
                        }

                        val req = KalenderFormRequest(
                            judul = judul,
                            tanggalMulai = tglMulai,
                            tanggalSelesai = tglSelesai,
                            kategori = kategori,
                            sumber = sumber,
                            penyelenggara = penyelenggara,
                            isLibur = isLibur,
                            deskripsi = deskripsi,
                        )
                        val resp = if (mode == MODE_EDIT && existingKalender != null) {
                            api.updateAdminKalender(existingKalender!!.id, req)
                        } else {
                            api.createAdminKalender(req)
                        }
                        success = resp.isSuccessful && resp.body()?.success == true
                        if (!success) errorDetail = parseErrorMessage(resp.errorBody()?.string(), resp.code())
                    }
                }

                if (success) {
                    Toast.makeText(
                        this@DataFormActivity,
                        if (mode == MODE_EDIT) "Data berhasil diperbarui!" else "Data baru berhasil disimpan!",
                        Toast.LENGTH_SHORT,
                    ).show()
                    setResult(RESULT_OK)
                    finish()
                } else {
                    Toast.makeText(
                        this@DataFormActivity,
                        errorDetail ?: "Gagal menyimpan data. Periksa isian & izin akses.",
                        Toast.LENGTH_LONG,
                    ).show()
                }
            } catch (ex: Exception) {
                Toast.makeText(this@DataFormActivity, "Error: ${ex.message}", Toast.LENGTH_SHORT).show()
            } finally {
                binding.btnSaveFormData.isEnabled = true
            }
        }
    }

    private fun parseErrorMessage(rawBody: String?, statusCode: Int): String {
        val parsed = try {
            rawBody?.let { Gson().fromJson(it, BasicResponse::class.java)?.message }
        } catch (_: Exception) {
            null
        }
        return parsed?.takeIf { it.isNotBlank() } ?: "Gagal menyimpan data (HTTP $statusCode)."
    }

    private fun pickDate(target: EditText) {
        val cal = Calendar.getInstance()
        DatePickerDialog(
            this,
            { _, y, m, d ->
                target.setText(String.format(Locale.US, "%04d-%02d-%02d", y, m + 1, d))
            },
            cal.get(Calendar.YEAR),
            cal.get(Calendar.MONTH),
            cal.get(Calendar.DAY_OF_MONTH),
        ).show()
    }

    private fun pickTime(target: EditText) {
        val cal = Calendar.getInstance()
        TimePickerDialog(
            this,
            { _, h, min ->
                target.setText(String.format(Locale.US, "%02d:%02d", h, min))
            },
            cal.get(Calendar.HOUR_OF_DAY),
            cal.get(Calendar.MINUTE),
            true,
        ).show()
    }
}
