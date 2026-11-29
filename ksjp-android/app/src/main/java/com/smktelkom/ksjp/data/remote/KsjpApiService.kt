package com.smktelkom.ksjp.data.remote

import com.smktelkom.ksjp.data.model.AdminOverviewData
import com.smktelkom.ksjp.data.model.ApiResponse
import com.smktelkom.ksjp.data.model.BasicResponse
import com.smktelkom.ksjp.data.model.JadwalHarianResponse
import com.smktelkom.ksjp.data.model.JadwalRegulerAdminDto
import com.smktelkom.ksjp.data.model.JadwalRegulerFormRequest
import com.smktelkom.ksjp.data.model.KalenderFormRequest
import com.smktelkom.ksjp.data.model.KalenderItemDto
import com.smktelkom.ksjp.data.model.KalenderResponse
import com.smktelkom.ksjp.data.model.LoginData
import com.smktelkom.ksjp.data.model.LoginRequest
import com.smktelkom.ksjp.data.model.MomentumAdminDto
import com.smktelkom.ksjp.data.model.MomentumFormRequest
import com.smktelkom.ksjp.data.model.NotifikasiResponse
import com.smktelkom.ksjp.data.model.ProfilePhotoRequest
import com.smktelkom.ksjp.data.model.RegisterRequest
import com.smktelkom.ksjp.data.model.UserDto
import retrofit2.Response
import retrofit2.http.Body
import retrofit2.http.DELETE
import retrofit2.http.GET
import retrofit2.http.POST
import retrofit2.http.PUT
import retrofit2.http.Path
import retrofit2.http.Query

interface KsjpApiService {
    @POST("login")
    suspend fun login(@Body request: LoginRequest): Response<ApiResponse<LoginData>>

    @POST("register")
    suspend fun register(@Body request: RegisterRequest): Response<ApiResponse<LoginData>>

    @GET("me")
    suspend fun me(): Response<ApiResponse<UserDto>>

    @POST("profile-photo")
    suspend fun updateProfilePhoto(@Body request: ProfilePhotoRequest): Response<ApiResponse<UserDto>>

    @DELETE("profile-photo")
    suspend fun deleteProfilePhoto(): Response<ApiResponse<UserDto>>

    @POST("logout")
    suspend fun logout(): Response<BasicResponse>

    @GET("jadwal")
    suspend fun getJadwal(
        @Query("tanggal") tanggal: String? = null,
        @Query("mode") mode: String = "harian",
        @Query("id_kelas") idKelas: Int? = null,
    ): Response<JadwalHarianResponse>

    @GET("jadwal")
    suspend fun getJadwalMingguan(
        @Query("tanggal") tanggal: String? = null,
        @Query("mode") mode: String = "mingguan",
        @Query("id_kelas") idKelas: Int? = null,
    ): Response<com.smktelkom.ksjp.data.model.JadwalMingguanResponse>

    @GET("kalender")
    suspend fun getKalender(
        @Query("bulan") bulan: Int? = null,
        @Query("tahun") tahun: Int? = null,
        @Query("kategori") kategori: String? = null,
        @Query("sumber") sumber: String? = null,
        @Query("search") search: String? = null,
    ): Response<KalenderResponse>

    @GET("notifikasi")
    suspend fun getNotifikasi(
        @Query("tipe") tipe: String? = null,
        @Query("unread_only") unreadOnly: Int? = null,
        @Query("limit") limit: Int = 50,
    ): Response<NotifikasiResponse>

    @POST("notifikasi/{id}/read")
    suspend fun markNotifikasiRead(@Path("id") id: Int): Response<BasicResponse>

    @POST("notifikasi/read-all")
    suspend fun markAllNotifikasiRead(): Response<BasicResponse>

    // Admin CRUD Endpoints (Daftar Data, Tambah Data, Ubah Data, Detail & Hapus)
    @GET("admin/overview")
    suspend fun getAdminOverview(): Response<ApiResponse<AdminOverviewData>>

    @POST("admin/kalender")
    suspend fun createAdminKalender(@Body request: KalenderFormRequest): Response<ApiResponse<KalenderItemDto>>

    @PUT("admin/kalender/{id}")
    suspend fun updateAdminKalender(
        @Path("id") id: Int,
        @Body request: KalenderFormRequest,
    ): Response<ApiResponse<KalenderItemDto>>

    @DELETE("admin/kalender/{id}")
    suspend fun deleteAdminKalender(@Path("id") id: Int): Response<BasicResponse>

    @POST("admin/momentum")
    suspend fun createAdminMomentum(@Body request: MomentumFormRequest): Response<ApiResponse<MomentumAdminDto>>

    @PUT("admin/momentum/{id}")
    suspend fun updateAdminMomentum(
        @Path("id") id: Int,
        @Body request: MomentumFormRequest,
    ): Response<ApiResponse<MomentumAdminDto>>

    @DELETE("admin/momentum/{id}")
    suspend fun deleteAdminMomentum(@Path("id") id: Int): Response<BasicResponse>

    @POST("admin/jadwal-reguler")
    suspend fun createAdminJadwalReguler(@Body request: JadwalRegulerFormRequest): Response<ApiResponse<JadwalRegulerAdminDto>>

    @PUT("admin/jadwal-reguler/{id}")
    suspend fun updateAdminJadwalReguler(
        @Path("id") id: Int,
        @Body request: JadwalRegulerFormRequest,
    ): Response<ApiResponse<JadwalRegulerAdminDto>>

    @DELETE("admin/jadwal-reguler/{id}")
    suspend fun deleteAdminJadwalReguler(@Path("id") id: Int): Response<BasicResponse>
}
