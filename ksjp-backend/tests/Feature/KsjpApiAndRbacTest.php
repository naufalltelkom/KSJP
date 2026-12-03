<?php

namespace Tests\Feature;

use App\Enums\UserRole;
use App\Filament\Pages\Auth\KsjpAdminLogin;
use App\Models\JadwalMomentum;
use App\Models\JadwalPelajaran;
use App\Models\KalenderAkademik;
use App\Models\Kelas;
use App\Models\Notifikasi;
use App\Models\PushSubscription;
use App\Models\User;
use App\Services\WebPushService;
use Carbon\Carbon;
use Database\Seeders\DatabaseSeeder;
use Filament\Facades\Filament;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Livewire\Livewire;
use Tests\TestCase;

class KsjpApiAndRbacTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(DatabaseSeeder::class);
    }

    public function test_seeded_xi_pplg_4_data_matches_official_roster_and_calendar(): void
    {
        $kelas = Kelas::where('nama_kelas', 'XI PPLG 4')->first();

        $this->assertNotNull($kelas);
        $this->assertSame('Firda Ayu Nirmala, S.Kom', $kelas->wali_kelas);
        $this->assertSame('Rekayasa Perangkat Lunak', $kelas->konsentrasi);
        $this->assertSame('2026/2027', $kelas->tahun_ajaran);

        $siswaCount = User::where('role', UserRole::Siswa->value)
            ->where('id_kelas', $kelas->id)
            ->count();
        $this->assertSame(29, $siswaCount);

        $this->assertDatabaseHas('users', [
            'nis' => '541251004',
            'nama_lengkap' => 'ACHMAD FANANI',
            'jenis_kelamin' => 'L',
        ]);
        $this->assertDatabaseHas('users', [
            'nis' => '541251302',
            'nama_lengkap' => 'WISHAGF GHAIZKA LILIANT',
            'jenis_kelamin' => 'L',
        ]);

        // Cek agenda Kalender Pendidikan 2026/2027
        $this->assertTrue(
            KalenderAkademik::where('judul', 'Hari Pertama Masuk Sekolah TP 2026/2027')
                ->whereDate('tanggal_mulai', '2026-07-13')
                ->exists()
        );
        $this->assertTrue(
            KalenderAkademik::where('judul', 'HUT SMK Telkom Purwokerto')
                ->whereDate('tanggal_mulai', '2027-01-31')
                ->exists()
        );
        $this->assertGreaterThanOrEqual(45, KalenderAkademik::count());
    }

    public function test_siswa_can_login_persistently_using_nis_and_access_me_and_logout(): void
    {
        $response = $this->postJson('/api/login', [
            'identifier' => '541251004',
            'password' => 'stematel2026',
            'device_name' => 'android-test',
        ]);

        $response->assertOk()
            ->assertJsonPath('success', true)
            ->assertJsonPath('data.token_type', 'Bearer')
            ->assertJsonPath('data.user.nis', '541251004')
            ->assertJsonPath('data.user.role', 'siswa')
            ->assertJsonPath('data.user.kelas.nama_kelas', 'XI PPLG 4');

        $token = $response->json('data.token');

        $this->withHeader('Authorization', "Bearer {$token}")
            ->getJson('/api/me')
            ->assertOk()
            ->assertJsonPath('data.nama_lengkap', 'ACHMAD FANANI');

        $this->withHeader('Authorization', "Bearer {$token}")
            ->postJson('/api/logout')
            ->assertOk()
            ->assertJsonPath('success', true);
    }

    public function test_jadwal_endpoint_automatically_overrides_regular_schedule_with_momentum_flag(): void
    {
        $siswa = User::where('nis', '541251004')->firstOrFail();
        $guru = User::where('username', 'firda.ayu')->firstOrFail();
        $token = $siswa->createToken('test-device')->plainTextToken;

        $tanggalRabu = Carbon::parse('2026-12-02'); // Rabu
        $slotPertamaRabu = JadwalPelajaran::where('id_kelas', $siswa->id_kelas)
            ->where('hari', 'Rabu')
            ->orderBy('jam_ke')
            ->firstOrFail();

        JadwalMomentum::create([
            'id_kelas' => $siswa->id_kelas,
            'id_jadwal_reguler' => $slotPertamaRabu->id,
            'tanggal' => $tanggalRabu->toDateString(),
            'jam_ke' => $slotPertamaRabu->jam_ke,
            'mata_pelajaran' => 'Workshop React & API KSJP',
            'nama_guru_pengganti' => 'Firda Ayu Nirmala, S.Kom',
            'ruangan_baru' => 'Lab Software Engineering 3',
            'status_perubahan' => 'ganti_mapel',
            'keterangan' => 'Diganti sesi praktik integrasi API.',
            'dibuat_oleh' => $guru->id,
        ]);

        $response = $this->withHeader('Authorization', "Bearer {$token}")
            ->getJson('/api/jadwal?tanggal=' . $tanggalRabu->toDateString());

        $response->assertOk()
            ->assertJsonPath('success', true)
            ->assertJsonPath('kelas.nama_kelas', 'XI PPLG 4')
            ->assertJsonPath('data.hari', 'Rabu');

        $slots = collect($response->json('data.jadwal'));
        $overridden = $slots->firstWhere('jam_ke', $slotPertamaRabu->jam_ke);
        $regular = $slots->firstWhere('jam_ke', '!=', $slotPertamaRabu->jam_ke);

        $this->assertNotNull($overridden);
        $this->assertTrue($overridden['is_momentum']);
        $this->assertSame('Workshop React & API KSJP', $overridden['mata_pelajaran']);
        $this->assertSame('Lab Software Engineering 3', $overridden['ruangan']);

        $this->assertNotNull($regular);
        $this->assertFalse($regular['is_momentum']);

        // Pastikan observer juga mengirim notifikasi momentum ke kelas XI PPLG 4
        $this->assertDatabaseHas('notifikasi', [
            'id_kelas' => $siswa->id_kelas,
            'tipe' => 'momentum',
            'judul' => 'Jadwal Momentum Baru: Workshop React & API KSJP',
        ]);
    }

    public function test_kalender_and_notifikasi_endpoints_work_with_per_user_read_state(): void
    {
        $siswaA = User::where('nis', '541251004')->firstOrFail();
        $siswaB = User::where('nis', '541251013')->firstOrFail();

        $tokenA = $siswaA->createToken('a')->plainTextToken;
        $tokenB = $siswaB->createToken('b')->plainTextToken;

        $this->withHeader('Authorization', "Bearer {$tokenA}")
            ->getJson('/api/kalender?bulan=7&tahun=2026')
            ->assertOk()
            ->assertJsonPath('tahun_pelajaran', '2026/2027')
            ->assertJsonFragment(['judul' => 'Hari Pertama Masuk Sekolah TP 2026/2027']);

        $notifRes = $this->withHeader('Authorization', "Bearer {$tokenA}")
            ->getJson('/api/notifikasi')
            ->assertOk();

        $firstId = $notifRes->json('data.0.id');
        $this->assertNotNull($firstId);

        // Siswa A menandai sudah dibaca, Siswa B harus tetap melihat notifikasi belum dibaca
        $this->withHeader('Authorization', "Bearer {$tokenA}")
            ->postJson("/api/notifikasi/{$firstId}/read")
            ->assertOk();

        $notifForA = collect(
            $this->withHeader('Authorization', "Bearer {$tokenA}")
                ->getJson('/api/notifikasi')
                ->json('data')
        )->firstWhere('id', $firstId);

        app('auth')->forgetGuards();

        $notifForB = collect(
            $this->withHeader('Authorization', "Bearer {$tokenB}")
                ->getJson('/api/notifikasi')
                ->json('data')
        )->firstWhere('id', $firstId);

        $this->assertTrue($notifForA['is_read']);
        $this->assertFalse($notifForB['is_read']);
    }

    public function test_strict_three_role_rbac_policies_and_filament_panel_access(): void
    {
        $panel = Filament::getPanel('admin');

        $siswa = User::where('nis', '541251004')->firstOrFail();
        $guru = User::where('username', 'firda.ayu')->firstOrFail();
        $adminOrg = User::where('username', 'osis.stematel')->firstOrFail();

        // Hanya guru & admin_organisasi yang boleh akses panel /admin
        $this->assertFalse($siswa->canAccessPanel($panel));
        $this->assertTrue($guru->canAccessPanel($panel));
        $this->assertTrue($adminOrg->canAccessPanel($panel));

        // Guru mengelola jadwal reguler & momentum; admin_organisasi TIDAK boleh
        $this->assertTrue($guru->can('viewAny', JadwalPelajaran::class));
        $this->assertTrue($guru->can('create', JadwalMomentum::class));
        $this->assertFalse($adminOrg->can('viewAny', JadwalPelajaran::class));
        $this->assertFalse($adminOrg->can('create', JadwalMomentum::class));

        // Admin organisasi mengelola agenda organisasi di kalender, tapi tidak bisa ubah agenda resmi sekolah
        $agendaResmi = KalenderAkademik::where('sumber', 'resmi_sekolah')->firstOrFail();
        $agendaOrg = KalenderAkademik::where('sumber', 'organisasi')->firstOrFail();

        $this->assertTrue($adminOrg->can('create', KalenderAkademik::class));
        $this->assertTrue($adminOrg->can('update', $agendaOrg));
        $this->assertFalse($adminOrg->can('update', $agendaResmi));
        $this->assertTrue($guru->can('update', $agendaResmi));
    }

    public function test_filament_admin_pages_render_and_enforce_role_access_for_siswa_and_guru(): void
    {
        $siswa = User::where('nis', '541251004')->firstOrFail();
        $guru = User::where('username', 'firda.ayu')->firstOrFail();

        // Siswa dilarang masuk panel /admin
        $this->actingAs($siswa)->get('/admin')->assertForbidden();
        $this->flushSession();

        // Guru bisa membuka dashboard, data kelas, siswa, jadwal reguler, jadwal momentum, kalender, dan notifikasi
        $this->actingAs($guru)->get('/admin')->assertOk();
        $this->actingAs($guru)->get('/admin/kelas')->assertOk();
        $this->actingAs($guru)->get('/admin/users')->assertOk();
        $this->actingAs($guru)->get('/admin/jadwal-pelajarans')->assertOk();
        $this->actingAs($guru)->get('/admin/jadwal-momenta')->assertOk();
        $this->actingAs($guru)->get('/admin/kalender-akademiks')->assertOk();
        $this->actingAs($guru)->get('/admin/notifikasis')->assertOk();
    }

    public function test_filament_admin_pages_enforce_role_access_for_admin_organisasi(): void
    {
        $adminOrg = User::where('username', 'osis.stematel')->firstOrFail();

        // Admin organisasi bisa membuka dashboard & kalender, tapi ditolak di jadwal reguler/momentum & users
        $this->actingAs($adminOrg)->get('/admin')->assertOk();
        $this->actingAs($adminOrg)->get('/admin/kalender-akademiks')->assertOk();
        $this->actingAs($adminOrg)->get('/admin/notifikasis')->assertOk();
        $this->actingAs($adminOrg)->get('/admin/jadwal-pelajarans')->assertForbidden();
        $this->actingAs($adminOrg)->get('/admin/jadwal-momenta')->assertForbidden();
        $this->actingAs($adminOrg)->get('/admin/users')->assertForbidden();
        $this->actingAs($adminOrg)->get('/admin/kelas')->assertForbidden();
    }

    public function test_admin_organisasi_creating_kalender_agenda_triggers_realtime_notification(): void
    {
        $osis = User::where('username', 'osis.stematel')->firstOrFail();

        KalenderAkademik::create([
            'judul' => 'Stematel Tech Expo 2027',
            'tanggal_mulai' => '2027-02-18',
            'tanggal_selesai' => '2027-02-19',
            'kategori' => 'agenda_organisasi',
            'sumber' => 'organisasi',
            'penyelenggara' => 'OSIS',
            'target_kelas' => 'Semua Kelas',
            'is_libur' => false,
            'deskripsi' => 'Pameran karya siswa RPL dan TJKT.',
            'dibuat_oleh' => $osis->id,
        ]);

        $this->assertDatabaseHas('notifikasi', [
            'tipe' => 'kalender',
            'judul' => 'Agenda Baru (OSIS): Stematel Tech Expo 2027',
        ]);
    }

    public function test_official_xi_pplg_4_schedule_and_live_sedang_berlangsung_status(): void
    {
        $siswa = User::where('nis', '541251004')->firstOrFail();
        $token = $siswa->createToken('live-test')->plainTextToken;

        // Pastikan jadwal resmi XI PPLG 4 lengkap dengan ruangan dari PDF
        $this->assertDatabaseHas('jadwal_pelajaran', [
            'hari' => 'Senin',
            'mata_pelajaran' => 'Basis Data',
            'nama_guru' => 'Fendi Riawan',
            'ruangan' => 'A.2.6',
        ]);
        $this->assertDatabaseHas('jadwal_pelajaran', [
            'hari' => 'Selasa',
            'mata_pelajaran' => 'Pemrograman Berbasis Teks',
            'nama_guru' => 'Firda Ayu Nirmala',
            'ruangan' => 'RPS SEL',
        ]);
        $this->assertDatabaseHas('jadwal_pelajaran', [
            'hari' => 'Kamis',
            'mata_pelajaran' => 'Pemrograman Berbasis Mobile',
            'nama_guru' => 'Imelda Alfiana Palupi Dewi',
            'ruangan' => 'D.2.1',
        ]);

        // Simulasikan waktu nyata Kamis, 26 Nov 2026 pukul 09:15:00 WIB (saat pelajaran Sejarah 09:00-09:40)
        Carbon::setTestNow(Carbon::parse('2026-11-26 09:15:00', 'Asia/Jakarta'));
        try {
            $response = $this->withHeader('Authorization', "Bearer {$token}")
                ->getJson('/api/jadwal?tanggal=2026-11-26');

            $response->assertOk()
                ->assertJsonPath('data.hari', 'Kamis')
                ->assertJsonPath('data.pergantian_jam.slot_aktif.mata_pelajaran', 'Sejarah');

            $slots = collect($response->json('data.jadwal'));
            $sejarah = $slots->firstWhere('jam_ke', 5);
            $tadarus = $slots->firstWhere('jam_ke', 1);
            $mobile = $slots->firstWhere('jam_ke', 11);

            $this->assertTrue($sejarah['sedang_berlangsung']);
            $this->assertSame('sedang_berlangsung', $sejarah['status_waktu']);
            $this->assertSame('Sedang Berlangsung', $sejarah['status_waktu_label']);

            $this->assertFalse($tadarus['sedang_berlangsung']);
            $this->assertSame('selesai', $tadarus['status_waktu']);

            $this->assertFalse($mobile['sedang_berlangsung']);
            $this->assertSame('akan_datang', $mobile['status_waktu']);
        } finally {
            Carbon::setTestNow();
        }
    }

    public function test_filament_customized_sidebar_logo_and_student_mirrored_views_for_guru(): void
    {
        $guru = User::where('email', 'firda@smktelkom-pwt.sch.id')->firstOrFail();

        // Guru: logo SMK Telkom Purwokerto tampil, Data Akademik (Guru) dihapus dari sidebar,
        // Jadwal Reguler menampilkan data XI PPLG 4 & status live, Kalender Pendidikan menampilkan matriks 12 bulan.
        $this->actingAs($guru)
            ->get('/admin')
            ->assertOk()
            ->assertSee('SMK Telkom Purwokerto')
            ->assertDontSee('Data Akademik (Guru)');

        $this->actingAs($guru)
            ->get('/admin/jadwal-pelajarans')
            ->assertOk()
            ->assertSee('XI PPLG 4')
            ->assertSee('Firda Ayu Nirmala, S.Kom');

        $this->actingAs($guru)
            ->get('/admin/kalender-akademiks')
            ->assertOk()
            ->assertSee('JULI 2026')
            ->assertSee('JUNI 2027');
    }

    public function test_filament_admin_organisasi_dashboard_snippet_and_calendar_only_sidebar(): void
    {
        $osis = User::where('email', 'osis@smktelkom-pwt.sch.id')->firstOrFail();

        // Admin Organisasi (OSIS): sidebar kiri hanya menampilkan Dashboard + Kalender Pendidikan (tanpa Log Notifikasi),
        // dan Dashboard menampilkan cuplikan halaman Kalender Pendidikan.
        $this->actingAs($osis)
            ->get('/admin')
            ->assertOk()
            ->assertSee('SMK Telkom Purwokerto')
            ->assertSee('Cuplikan Kalender Pendidikan')
            ->assertSee('Kalender Pendidikan')
            ->assertDontSee('Log Notifikasi')
            ->assertDontSee('Data Akademik (Guru)')
            ->assertDontSee('Manajemen Jadwal (Guru)');
    }

    public function test_siswa_can_register_web_push_subscription_for_realtime_notifications(): void
    {
        $siswa = User::where('nis', '541251216')->firstOrFail();
        $token = $siswa->createToken('pwa-push')->plainTextToken;

        $this->getJson('/api/push/vapid-public-key')->assertOk();

        $this->withHeader('Authorization', "Bearer {$token}")
            ->postJson('/api/push/subscribe', [
                'endpoint' => 'https://fcm.googleapis.com/fcm/send/example-token-123',
                'keys' => [
                    'p256dh' => 'BNcRdreALRFXTkOOUHK1EtK2wtaz5Ry4YfYCA_0QTpQtUbVlUls0VJXg7A8u-Ts1XbjhazAkj7I99e8QcYP7DkM',
                    'auth' => 'tBHItJI5svbpez7KI4CCXg',
                ],
                'content_encoding' => 'aes128gcm',
            ])
            ->assertOk()
            ->assertJsonPath('success', true);

        $this->assertDatabaseHas('push_subscriptions', [
            'id_user' => $siswa->id,
            'id_kelas' => $siswa->id_kelas,
        ]);
    }

    public function test_live_bell_reminder_fires_all_4_stages_without_saving_to_history_and_friday_teacher_is_oki_andrianto(): void
    {
        $siswa = User::where('nis', '541251216')->firstOrFail();
        $token = $siswa->createToken('bell-test')->plainTextToken;
        $initialNotifCount = Notifikasi::count();

        // Pastikan guru Bahasa Inggris hari Jumat sudah bernama Oki Andrianto
        $this->assertDatabaseHas('jadwal_pelajaran', [
            'hari' => 'Jumat',
            'mata_pelajaran' => 'Bahasa Inggris',
            'nama_guru' => 'Oki Andrianto',
        ]);
        $this->assertDatabaseMissing('jadwal_pelajaran', [
            'hari' => 'Jumat',
            'nama_guru' => 'Okky',
        ]);

        // 3) Uji Pengingat Jam Masuk Jumat: 06:50 belum aktif, tepat 06:55:00 WIB (5 menit sebelum 07:00 Tadarus) aktif
        Carbon::setTestNow(Carbon::parse('2026-11-27 06:50:00', 'Asia/Jakarta'));
        try {
            $this->withHeader('Authorization', "Bearer {$token}")
                ->getJson('/api/jadwal?tanggal=2026-11-27')
                ->assertOk()
                ->assertJsonPath('data.pergantian_jam.pengingat_aktif', false);
        } finally {
            Carbon::setTestNow();
        }

        Carbon::setTestNow(Carbon::parse('2026-11-27 06:55:00', 'Asia/Jakarta'));
        try {
            $resMasuk = $this->withHeader('Authorization', "Bearer {$token}")
                ->getJson('/api/jadwal?tanggal=2026-11-27')
                ->assertOk();

            $resMasuk->assertJsonPath('data.pergantian_jam.pengingat_aktif', true)
                ->assertJsonPath('data.pergantian_jam.peringatan_jenis', 'jam_masuk')
                ->assertJsonPath('data.pergantian_jam.peringatan_judul', 'Pengingat Jam Masuk');
            $this->assertStringContainsString(
                '5 menit lagi jam masuk / sesi 1 mulai',
                (string) $resMasuk->json('data.pergantian_jam.pesan_pengingat'),
            );
        } finally {
            Carbon::setTestNow();
        }

        // 1) Uji 10 menit sebelum pelajaran selesai (Rabu 13:50:00 WIB -> Bahasa Indonesia)
        Carbon::setTestNow(Carbon::parse('2026-12-02 13:50:00', 'Asia/Jakarta'));
        try {
            $res10 = $this->withHeader('Authorization', "Bearer {$token}")
                ->getJson('/api/jadwal?tanggal=2026-12-02')
                ->assertOk();

            $res10->assertJsonPath('data.pergantian_jam.pengingat_aktif', true)
                ->assertJsonPath('data.pergantian_jam.peringatan_jenis', 'segera_selesai')
                ->assertJsonPath('data.pergantian_jam.peringatan_judul', 'Sebentar lagi selesai pelajaran Bahasa Indonesia');
        } finally {
            Carbon::setTestNow();
        }

        // 2) Uji 5 menit sebelum pergantian pelajaran (Rabu 13:55:00 WIB -> Kreativitas, Inovasi, dan Kewirausahaan)
        Carbon::setTestNow(Carbon::parse('2026-12-02 13:55:00', 'Asia/Jakarta'));
        try {
            $res5 = $this->withHeader('Authorization', "Bearer {$token}")
                ->getJson('/api/jadwal?tanggal=2026-12-02')
                ->assertOk();

            $res5->assertJsonPath('data.pergantian_jam.pengingat_aktif', true)
                ->assertJsonPath('data.pergantian_jam.peringatan_jenis', 'pergantian_pelajaran')
                ->assertJsonPath('data.pergantian_jam.peringatan_judul', 'Pergantian Pelajaran dan Ruangan');
            $this->assertStringContainsString(
                'Kreativitas, Inovasi, dan Kewirausahaan',
                (string) $res5->json('data.pergantian_jam.pesan_pengingat'),
            );

            $this->getJson('/api/cron/bell-reminder')->assertOk()->assertJsonPath('success', true);
        } finally {
            Carbon::setTestNow();
        }

        // 4) Uji Sesi Terakhir Akan Selesai (Kamis 15:50 belum aktif, 15:55:00 WIB / -5m aktif -> Ekskul Prestasi atau Ekskul Sentra)
        Carbon::setTestNow(Carbon::parse('2026-12-03 15:50:00', 'Asia/Jakarta'));
        try {
            $this->withHeader('Authorization', "Bearer {$token}")
                ->getJson('/api/jadwal?tanggal=2026-12-03')
                ->assertOk()
                ->assertJsonPath('data.pergantian_jam.pengingat_aktif', false);
        } finally {
            Carbon::setTestNow();
        }

        Carbon::setTestNow(Carbon::parse('2026-12-03 15:55:00', 'Asia/Jakarta'));
        try {
            $resPulang = $this->withHeader('Authorization', "Bearer {$token}")
                ->getJson('/api/jadwal?tanggal=2026-12-03')
                ->assertOk();

            $resPulang->assertJsonPath('data.pergantian_jam.pengingat_aktif', true)
                ->assertJsonPath('data.pergantian_jam.peringatan_jenis', 'sesi_terakhir')
                ->assertJsonPath('data.pergantian_jam.peringatan_judul', 'Sesi Terakhir Akan Selesai');
            $this->assertStringContainsString(
                'Ekskul Prestasi atau Ekskul Sentra',
                (string) $resPulang->json('data.pergantian_jam.pesan_pengingat'),
            );
            $this->assertStringContainsString(
                'dalam 5 menit',
                (string) $resPulang->json('data.pergantian_jam.pesan_pengingat'),
            );
        } finally {
            Carbon::setTestNow();
        }

        // Pastikan ke-4 notifikasi bel tadi TIDAK pernah masuk ke tabel riwayat notifikasi web/app
        $this->assertSame($initialNotifCount, Notifikasi::count());
    }

    public function test_bell_reminder_cron_dispatches_strictly_once_per_slot_even_across_repeated_minute_polls(): void
    {
        $siswa = User::where('nis', '541251216')->firstOrFail();
        PushSubscription::create([
            'id_user' => $siswa->id,
            'id_kelas' => $siswa->id_kelas,
            'endpoint' => 'https://fcm.googleapis.com/fcm/send/test-once-endpoint',
            'endpoint_hash' => hash('sha256', 'https://fcm.googleapis.com/fcm/send/test-once-endpoint'),
            'p256dh' => 'test-p256dh',
            'auth' => 'test-auth',
            'content_encoding' => 'aes128gcm',
        ]);

        config([
            'services.webpush.public_key' => 'test-public-key',
            'services.webpush.private_key' => 'test-private-key',
        ]);

        $dispatched = [];
        $fakeWebPush = new class($dispatched) extends WebPushService
        {
            /** @var array<int, array<string, mixed>> */
            public array $captured;

            /** @param array<int, array<string, mixed>> $captured */
            public function __construct(array &$captured)
            {
                $this->captured = &$captured;
            }

            protected function dispatchBatch(Collection $subscriptions, array $payload): int
            {
                $this->captured[] = $payload;

                return $subscriptions->count();
            }
        };
        $this->app->instance(WebPushService::class, $fakeWebPush);

        $windows = [
            ['2026-12-02 06:55:00', '2026-12-02 06:56:00', '2026-12-02 06:57:00'],
            ['2026-12-02 13:50:00', '2026-12-02 13:51:00', '2026-12-02 13:52:00'],
            ['2026-12-02 13:55:00', '2026-12-02 13:56:00', '2026-12-02 13:57:00'],
            ['2026-12-03 15:55:00', '2026-12-03 15:56:00', '2026-12-03 15:57:00'],
        ];

        $initialNotifCount = Notifikasi::count();

        foreach ($windows as [$firstMinute, $secondMinute, $thirdMinute]) {
            Carbon::setTestNow(Carbon::parse($firstMinute, 'Asia/Jakarta'));
            $this->getJson('/api/cron/bell-reminder')->assertOk()->assertJsonPath('data.pushes_sent', 1);

            Carbon::setTestNow(Carbon::parse($secondMinute, 'Asia/Jakarta'));
            $this->getJson('/api/cron/bell-reminder')->assertOk()->assertJsonPath('data.pushes_sent', 0);

            Carbon::setTestNow(Carbon::parse($thirdMinute, 'Asia/Jakarta'));
            $this->getJson('/api/cron/bell-reminder')->assertOk()->assertJsonPath('data.pushes_sent', 0);
        }
        Carbon::setTestNow();

        $this->assertCount(4, $fakeWebPush->captured);
        foreach ($fakeWebPush->captured as $payload) {
            $this->assertFalse($payload['renotify'] ?? true);
            $this->assertStringStartsWith('ksjp_bell_', (string) ($payload['tag'] ?? ''));
        }
        $this->assertSame(4, DB::table('bell_dispatches')->count());
        $this->assertSame($initialNotifCount, Notifikasi::count());
    }

    public function test_student_registration_creates_new_siswa_without_modifying_existing_seeded_users(): void
    {
        $initialUsersCount = User::count();

        $res = $this->postJson('/api/register', [
            'nama_lengkap' => 'Siti Aisyah Putri',
            'nis' => '541259999',
            'jenis_kelamin' => 'P',
            'password' => 'rahasia123',
        ]);

        $res->assertCreated()
            ->assertJsonPath('success', true)
            ->assertJsonPath('data.user.nis', '541259999')
            ->assertJsonPath('data.user.role', 'siswa')
            ->assertJsonPath('data.user.kelas.nama_kelas', 'XI PPLG 4');

        $this->assertSame($initialUsersCount + 1, User::count());
        $this->assertDatabaseHas('users', [
            'nis' => '541251004',
            'nama_lengkap' => 'ACHMAD FANANI',
        ]);
    }

    public function test_in_app_admin_api_enforces_three_role_rbac_correctly(): void
    {
        $siswa = User::where('nis', '541251004')->firstOrFail();
        $guru = User::where('email', 'firda@smktelkom-pwt.sch.id')->firstOrFail();
        $osis = User::where('email', 'osis@smktelkom-pwt.sch.id')->firstOrFail();

        $siswaToken = $siswa->createToken('test')->plainTextToken;
        $guruToken = $guru->createToken('test')->plainTextToken;
        $osisToken = $osis->createToken('test')->plainTextToken;

        $this->withHeader('Authorization', "Bearer {$siswaToken}")
            ->getJson('/api/admin/overview')
            ->assertForbidden();

        app('auth')->forgetGuards();

        $this->withHeader('Authorization', "Bearer {$osisToken}")
            ->getJson('/api/admin/overview')
            ->assertOk()
            ->assertJsonPath('data.is_guru', false)
            ->assertJsonCount(0, 'data.jadwal_reguler')
            ->assertJsonCount(0, 'data.notifikasi');

        $this->withHeader('Authorization', "Bearer {$osisToken}")
            ->postJson('/api/admin/momentum', [
                'tanggal' => '2026-12-10',
                'jam_mulai' => '08:00',
                'jam_selesai' => '09:00',
                'mata_pelajaran_baru' => 'Tes',
                'nama_guru_baru' => 'OSIS',
                'ruangan_baru' => 'Aula',
            ])
            ->assertForbidden();

        app('auth')->forgetGuards();

        $this->withHeader('Authorization', "Bearer {$guruToken}")
            ->getJson('/api/admin/overview')
            ->assertOk()
            ->assertJsonPath('data.is_guru', true)
            ->assertJsonPath('data.kelas.nama_kelas', 'XI PPLG 4');

        app('auth')->forgetGuards();

        $createdAgendaRes = $this->withHeader('Authorization', "Bearer {$osisToken}")
            ->postJson('/api/admin/kalender', [
                'judul' => 'Rapat Koordinasi MPK OSIS',
                'tanggal_mulai' => '2026-12-15',
                'kategori' => 'agenda_organisasi',
                'penyelenggara' => 'OSIS & MPK',
            ])
            ->assertCreated()
            ->assertJsonPath('data.sumber', 'organisasi');

        $agendaId = (int) $createdAgendaRes->json('data.id');

        $this->withHeader('Authorization', "Bearer {$osisToken}")
            ->putJson("/api/admin/kalender/{$agendaId}", [
                'judul' => 'Rapat Koordinasi MPK OSIS Final',
                'tanggal_mulai' => '2026-12-16',
                'kategori' => 'agenda_organisasi',
                'penyelenggara' => 'OSIS & MPK',
            ])
            ->assertOk()
            ->assertJsonPath('data.judul', 'Rapat Koordinasi MPK OSIS Final');

        app('auth')->forgetGuards();

        $createdMomRes = $this->withHeader('Authorization', "Bearer {$guruToken}")
            ->postJson('/api/admin/momentum', [
                'tanggal' => '2026-12-18',
                'jam_ke' => 2,
                'jam_mulai' => '08:00',
                'jam_selesai' => '09:30',
                'mata_pelajaran_baru' => 'Basis Data Praktik',
                'nama_guru_baru' => 'Fendi Riawan',
                'ruangan_baru' => 'Lab RPL 2',
            ])
            ->assertCreated();

        $momId = (int) $createdMomRes->json('data.id');

        $this->withHeader('Authorization', "Bearer {$guruToken}")
            ->putJson("/api/admin/momentum/{$momId}", [
                'tanggal' => '2026-12-18',
                'jam_ke' => 2,
                'jam_mulai' => '08:00',
                'jam_selesai' => '09:30',
                'mata_pelajaran_baru' => 'Basis Data Lanjutan',
                'nama_guru_baru' => 'Fendi Riawan',
                'ruangan_baru' => 'Lab RPL 1',
            ])
            ->assertOk()
            ->assertJsonPath('data.mata_pelajaran', 'Basis Data Lanjutan')
            ->assertJsonPath('data.ruangan_baru', 'Lab RPL 1');

        $this->withHeader('Authorization', "Bearer {$guruToken}")
            ->deleteJson("/api/admin/momentum/{$momId}")
            ->assertOk();

        // Guru juga bisa Create, Update, Delete Jadwal Pelajaran Reguler (admin_organisasi ditolak 403)
        app('auth')->forgetGuards();

        $this->withHeader('Authorization', "Bearer {$osisToken}")
            ->postJson('/api/admin/jadwal-reguler', [
                'hari' => 'Selasa',
                'jam_ke' => 15,
                'jam_mulai' => '16:00',
                'jam_selesai' => '17:00',
                'mata_pelajaran' => 'Uji Mapel',
                'nama_guru' => 'Pengurus OSIS',
                'ruangan' => 'A.1.1',
            ])
            ->assertForbidden();

        app('auth')->forgetGuards();

        $createdRegRes = $this->withHeader('Authorization', "Bearer {$guruToken}")
            ->postJson('/api/admin/jadwal-reguler', [
                'hari' => 'Selasa',
                'jam_ke' => 15,
                'jam_mulai' => '16:00',
                'jam_selesai' => '17:00',
                'mata_pelajaran' => 'Pemrograman Mobile',
                'nama_guru' => 'Firda Ayu Nirmala, S.Kom',
                'ruangan' => 'Lab D.2.1',
            ])
            ->assertCreated();

        $regId = (int) $createdRegRes->json('data.id');

        $this->withHeader('Authorization', "Bearer {$guruToken}")
            ->putJson("/api/admin/jadwal-reguler/{$regId}", [
                'hari' => 'Selasa',
                'jam_ke' => 15,
                'jam_mulai' => '16:00',
                'jam_selesai' => '17:00',
                'mata_pelajaran' => 'Pemrograman Mobile Lanjut',
                'nama_guru' => 'Firda Ayu Nirmala, S.Kom',
                'ruangan' => 'Lab D.2.2',
            ])
            ->assertOk()
            ->assertJsonPath('data.mata_pelajaran', 'Pemrograman Mobile Lanjut')
            ->assertJsonPath('data.ruangan', 'Lab D.2.2');

        $this->withHeader('Authorization', "Bearer {$guruToken}")
            ->deleteJson("/api/admin/jadwal-reguler/{$regId}")
            ->assertOk();
    }

    public function test_filament_sso_allows_guru_and_organisasi_with_iframe_headers_and_blocks_siswa(): void
    {
        $siswa = User::where('nis', '541251004')->firstOrFail();
        $guru = User::where('email', 'firda@smktelkom-pwt.sch.id')->firstOrFail();
        $osis = User::where('email', 'osis@smktelkom-pwt.sch.id')->firstOrFail();

        $siswaToken = $siswa->createToken('test')->plainTextToken;
        $guruToken = $guru->createToken('test')->plainTextToken;
        $osisToken = $osis->createToken('test')->plainTextToken;

        $this->withHeader('Authorization', "Bearer {$siswaToken}")
            ->postJson('/api/admin/filament-sso')
            ->assertForbidden();

        app('auth')->forgetGuards();

        $ssoRes = $this->withHeader('Authorization', "Bearer {$osisToken}")
            ->postJson('/api/admin/filament-sso')
            ->assertOk()
            ->assertJsonPath('success', true);

        $ssoUrl = (string) $ssoRes->json('data.sso_url');
        $this->assertStringContainsString('/admin-sso', $ssoUrl);

        app('auth')->forgetGuards();

        $parsed = parse_url($ssoUrl);
        $pathAndQuery = ($parsed['path'] ?? '/admin-sso') . '?' . ($parsed['query'] ?? '');
        $this->get($pathAndQuery)->assertRedirect('/admin');
        $this->assertAuthenticatedAs($osis, 'web');

        $panelRes = $this->get('/admin')->assertOk();
        $this->assertFalse($panelRes->headers->has('X-Frame-Options'));
        $this->assertStringContainsString(
            'https://ksjp-web.vercel.app',
            (string) $panelRes->headers->get('Content-Security-Policy')
        );

        auth('web')->logout();
        app('auth')->forgetGuards();

        $this->withHeader('Authorization', "Bearer {$guruToken}")
            ->postJson('/api/admin/filament-sso')
            ->assertOk()
            ->assertJsonPath('data.role', 'guru');

        // /api/me pre-bundles filament_sso_url for staff and leaves null for siswa
        $this->withHeader('Authorization', "Bearer {$guruToken}")
            ->getJson('/api/me')
            ->assertOk()
            ->assertJsonPath('data.role', 'guru')
            ->assertJsonStructure(['data' => ['filament_sso_url']]);

        app('auth')->forgetGuards();

        $siswaMe = $this->withHeader('Authorization', "Bearer {$siswaToken}")
            ->getJson('/api/me')
            ->assertOk();
        $this->assertNull($siswaMe->json('data.filament_sso_url'));
    }

    public function test_user_can_upload_crop_persist_and_delete_profile_photo_across_logins(): void
    {
        $tinyPngBase64 = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';

        $loginRes = $this->postJson('/api/login', [
            'identifier' => '541251216',
            'password' => 'stematel2026',
            'device_name' => 'photo-test-1',
        ])->assertOk();

        $token = (string) $loginRes->json('data.token');

        // Reject invalid non-image payload
        $this->withHeader('Authorization', "Bearer {$token}")
            ->postJson('/api/profile-photo', [
                'foto_profil' => 'not-an-image',
            ])
            ->assertStatus(422);

        // Save cropped photo
        $this->withHeader('Authorization', "Bearer {$token}")
            ->postJson('/api/profile-photo', [
                'foto_profil' => $tinyPngBase64,
            ])
            ->assertOk()
            ->assertJsonPath('data.foto_profil', $tinyPngBase64);

        // Logout & re-login cleanly -> foto_profil MUST persist from database
        $this->withHeader('Authorization', "Bearer {$token}")
            ->postJson('/api/logout')
            ->assertOk();

        app('auth')->forgetGuards();

        $reloginRes = $this->postJson('/api/login', [
            'identifier' => '541251216',
            'password' => 'stematel2026',
            'device_name' => 'photo-test-2',
        ])->assertOk();

        $reloginToken = (string) $reloginRes->json('data.token');
        $this->assertSame($tinyPngBase64, $reloginRes->json('data.user.foto_profil'));

        $this->withHeader('Authorization', "Bearer {$reloginToken}")
            ->getJson('/api/me')
            ->assertOk()
            ->assertJsonPath('data.foto_profil', $tinyPngBase64);

        // Remove photo resets cleanly to null
        $this->withHeader('Authorization', "Bearer {$reloginToken}")
            ->deleteJson('/api/profile-photo')
            ->assertOk()
            ->assertJsonPath('data.foto_profil', null);
    }

    public function test_filament_admin_login_and_register_split_pages_work_correctly(): void
    {
        $this->get('/admin/login')
            ->assertOk()
            ->assertSee('Masuk Panel Admin')
            ->assertSee('Daftar Akun Admin');

        $this->get('/admin/register')
            ->assertOk()
            ->assertSee('Daftar Akun KSJP Admin');

        // Student cannot sign in via KSJP Admin login
        Livewire::test(KsjpAdminLogin::class)
            ->set('loginIdentifier', '541251216')
            ->set('loginPassword', 'stematel2026')
            ->call('submitLogin')
            ->assertHasErrors(['loginIdentifier']);

        // New Admin Organisasi can register directly from KSJP Admin split page
        Livewire::test(KsjpAdminLogin::class)
            ->set('regNama', 'Pengurus PMR Baru')
            ->set('regEmail', 'pmr.baru@smktelkom-pwt.sch.id')
            ->set('regUsername', 'pmr.baru')
            ->set('regRole', 'admin_organisasi')
            ->set('regJabatan', 'PMR')
            ->set('regPassword', 'rahasia123')
            ->set('regPasswordConfirmation', 'rahasia123')
            ->call('submitRegister')
            ->assertRedirect('/admin');

        $this->assertDatabaseHas('users', [
            'email' => 'pmr.baru@smktelkom-pwt.sch.id',
            'username' => 'pmr.baru',
            'role' => 'admin_organisasi',
            'jabatan_organisasi' => 'PMR',
        ]);
    }
}
