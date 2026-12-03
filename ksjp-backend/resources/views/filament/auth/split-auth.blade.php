<x-filament-panels::page.simple>
    <style>
        /* Override Filament Simple Layout for Smooth 50/50 Split Auth Screen */
        html,
        body,
        .fi-body,
        .fi-simple-layout {
            background: linear-gradient(135deg, #dce9f7 0%, #ebf3f9 48%, #d2e3f4 100%) !important;
            color: #061222 !important;
            min-height: 100vh !important;
        }

        .fi-simple-main-ctn {
            padding: 1.5rem 1rem !important;
            display: flex !important;
            align-items: center !important;
            justify-content: center !important;
        }

        .fi-simple-main {
            max-width: 1080px !important;
            width: 100% !important;
            margin: 0 auto !important;
            padding: 0 !important;
            background: transparent !important;
            border: none !important;
            box-shadow: none !important;
        }

        .fi-simple-header {
            display: none !important;
        }

        .ksjp-auth-shell {
            position: relative;
            overflow: hidden;
            border-radius: 28px;
            background: #ffffff;
            box-shadow:
                0 28px 65px -16px rgba(6, 18, 34, 0.22),
                0 10px 24px -10px rgba(18, 50, 73, 0.14);
            border: 1px solid rgba(255, 255, 255, 0.9);
        }

        @media (min-width: 1024px) {
            .ksjp-auth-shell {
                min-height: 640px;
            }
            .ksjp-panel-illustration {
                position: absolute;
                top: 0;
                bottom: 0;
                left: 0;
                width: 50%;
                z-index: 20;
                transition: transform 680ms cubic-bezier(0.22, 1, 0.36, 1);
                will-change: transform;
            }
            .ksjp-panel-illustration.is-register {
                transform: translateX(100%);
            }

            .ksjp-panel-form {
                position: relative;
                width: 50%;
                margin-left: 50%;
                z-index: 10;
                transition: transform 680ms cubic-bezier(0.22, 1, 0.36, 1);
                will-change: transform;
            }
            .ksjp-panel-form.is-register {
                transform: translateX(-100%);
            }
        }

        @keyframes ksjpFormFadeIn {
            from {
                opacity: 0;
                transform: translateY(10px);
            }
            to {
                opacity: 1;
                transform: translateY(0);
            }
        }
        .ksjp-fade-swap {
            animation: ksjpFormFadeIn 420ms cubic-bezier(0.22, 1, 0.36, 1);
        }

        .ksjp-input {
            width: 100%;
            border-radius: 12px;
            border: 1.5px solid #dbe6f1;
            background-color: #f8fafc;
            color: #061222;
            padding: 10px 14px;
            font-size: 0.875rem;
            transition: border-color 180ms ease, box-shadow 180ms ease, background-color 180ms ease;
        }
        .ksjp-input:focus {
            outline: none;
            border-color: #123249;
            background-color: #ffffff;
            box-shadow: 0 0 0 3px rgba(18, 50, 73, 0.12);
        }
        .ksjp-input-label {
            display: block;
            font-size: 0.72rem;
            font-weight: 700;
            text-transform: uppercase;
            letter-spacing: 0.05em;
            color: #123249;
            margin-bottom: 4px;
        }
        .ksjp-btn-primary {
            width: 100%;
            height: 44px;
            border-radius: 12px;
            background: linear-gradient(135deg, #123249 0%, #0b2234 100%);
            color: #ffffff;
            font-weight: 700;
            font-size: 0.9rem;
            display: inline-flex;
            align-items: center;
            justify-content: center;
            gap: 8px;
            border: none;
            cursor: pointer;
            transition: transform 150ms ease, box-shadow 200ms ease, opacity 150ms ease;
            box-shadow: 0 10px 22px -8px rgba(18, 50, 73, 0.55);
        }
        .ksjp-btn-primary:hover {
            transform: translateY(-1px);
            box-shadow: 0 14px 26px -8px rgba(18, 50, 73, 0.65);
        }
        .ksjp-btn-primary:disabled {
            opacity: 0.65;
            cursor: wait;
        }
    </style>

    <div
        x-data="{
            mode: @entangle('authMode'),
            showLoginPw: false,
            showRegPw: false,
            switchMode(next) {
                this.mode = next;
                const targetUrl = next === 'register' ? '/admin/register' : '/admin/login';
                if (window.location.pathname !== targetUrl) {
                    window.history.replaceState({}, '', targetUrl);
                }
            }
        }"
        class="ksjp-auth-shell"
    >
        <!-- ILLUSTRATION PANEL (Login: Left | Daftar: Right) -->
        <div
            :class="mode === 'register' ? 'is-register' : ''"
            class="ksjp-panel-illustration bg-gradient-to-br from-[#EAF3FC] via-[#F4F8FD] to-[#DDEAF7] p-7 sm:p-9 lg:p-10 flex flex-col justify-between relative overflow-hidden"
        >
            <!-- Decorative ambient blobs inspired by reference -->
            <div style="position:absolute; top:-48px; right:-48px; width:180px; height:180px; border-radius:9999px; border:1.5px solid rgba(18,50,73,0.12); pointer-events:none;"></div>
            <div style="position:absolute; bottom:-56px; left:-56px; width:170px; height:170px; border-radius:9999px; background:rgba(18,50,73,0.08); pointer-events:none;"></div>

            <!-- Headline -->
            <div class="relative z-10">
                <span class="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/90 border border-[#C8DCF0] text-[11px] font-bold text-[#123249] shadow-2xs mb-3">
                    <span style="width:8px; height:8px; border-radius:9999px; background:#F59E0B;"></span>
                    KSJP Admin Portal • SMK Telkom Purwokerto
                </span>

                <h2
                    x-show="mode === 'login'"
                    class="text-2xl sm:text-[26px] font-extrabold leading-snug text-[#061222]"
                >
                    Permudah kelola <span class="text-[#D97706]">Jadwal</span> &amp; <span class="text-[#123249]">Kalender</span> Sekolah!
                </h2>

                <h2
                    x-show="mode === 'register'"
                    x-cloak
                    class="text-2xl sm:text-[26px] font-extrabold leading-snug text-[#061222]"
                >
                    Gabung sebagai <span class="text-[#D97706]">Guru</span> atau <span class="text-[#123249]">Pengurus Organisasi</span>!
                </h2>

                <p class="text-xs sm:text-sm text-slate-600 mt-2 leading-relaxed">
                    Kelola agenda sekolah, jadwal pelajaran reguler XI PPLG 4, dan perubahan jadwal momentum secara terpusat langsung ke aplikasi siswa.
                </p>
            </div>

            <!-- Coastal Vector Illustration -->
            <div class="relative z-10 my-5 flex items-center justify-center">
                <svg viewBox="0 0 360 250" class="w-full max-w-[330px] h-auto drop-shadow-[0_18px_32px_rgba(18,50,73,0.18)]">
                    <circle cx="180" cy="128" r="102" fill="#FFFFFF" opacity="0.65" />
                    <circle cx="292" cy="54" r="24" fill="#F59E0B" opacity="0.22" />
                    <circle cx="62" cy="188" r="30" fill="#123249" opacity="0.10" />

                    <!-- Floating Top Left Pencil Tile -->
                    <g transform="translate(36, 40)">
                        <rect width="46" height="46" rx="14" fill="#FFFFFF" stroke="#DCE7F1" stroke-width="2" />
                        <path d="M15 31l3-10 10-10 7 7-10 10-10 3z" fill="#F59E0B" stroke="#123249" stroke-width="2" stroke-linejoin="round" />
                    </g>

                    <!-- Floating Top Right Bookmark Tile -->
                    <g transform="translate(274, 48)">
                        <rect width="46" height="46" rx="14" fill="#FFFFFF" stroke="#DCE7F1" stroke-width="2" />
                        <path d="M16 12h14v22l-7-5-7 5V12z" fill="#123249" />
                    </g>

                    <!-- Center Admin Tablet Window -->
                    <rect x="88" y="34" width="184" height="178" rx="22" fill="#FFFFFF" stroke="#123249" stroke-width="3.5" />
                    <rect x="88" y="34" width="184" height="36" rx="20" fill="#123249" />
                    <circle cx="110" cy="52" r="5" fill="#F59E0B" />
                    <rect x="124" y="47" width="84" height="10" rx="5" fill="#EBF3F9" opacity="0.85" />

                    <!-- Schedule Rows inside Tablet -->
                    <rect x="106" y="84" width="148" height="24" rx="8" fill="#EBF3F9" />
                    <rect x="114" y="92" width="54" height="8" rx="4" fill="#123249" />
                    <rect x="210" y="90" width="34" height="12" rx="6" fill="#10B981" />

                    <rect x="106" y="116" width="148" height="24" rx="8" fill="#FEF3C7" stroke="#F59E0B" stroke-width="1.5" />
                    <rect x="114" y="124" width="70" height="8" rx="4" fill="#92400E" />
                    <rect x="210" y="122" width="34" height="12" rx="6" fill="#F59E0B" />

                    <rect x="106" y="148" width="148" height="24" rx="8" fill="#F8FAFC" stroke="#E2E8F0" stroke-width="1.5" />
                    <rect x="114" y="156" width="62" height="8" rx="4" fill="#64748B" />

                    <!-- Bottom CTA Pill inside Illustration -->
                    <rect x="126" y="180" width="108" height="24" rx="12" fill="#123249" />
                    <text x="180" y="196" text-anchor="middle" fill="#FFFFFF" font-size="10" font-weight="700">Live Sync DB</text>

                    <!-- Bottom Left Folder Pill -->
                    <g transform="translate(46, 152)">
                        <rect width="46" height="46" rx="14" fill="#FFFFFF" stroke="#DCE7F1" stroke-width="2" />
                        <path d="M12 16h8l3 3h11v13H12V16z" fill="#F59E0B" stroke="#123249" stroke-width="1.8" stroke-linejoin="round" />
                    </g>
                </svg>
            </div>

            <!-- Footer Info -->
            <div class="relative z-10 flex items-center justify-between text-[11px] font-semibold text-[#123249]/75">
                <span>Tahun Pelajaran 2026/2027</span>
                <span>XI PPLG 4 • KSJP</span>
            </div>
        </div>

        <!-- FORM PANEL (Login: Right | Daftar: Left) -->
        <div
            :class="mode === 'register' ? 'is-register' : ''"
            class="ksjp-panel-form bg-white p-6 sm:p-8 lg:p-10 flex flex-col justify-center"
        >
            <!-- Brand Mini Header -->
            <div class="flex items-center justify-between gap-3 mb-5">
                <div class="flex items-center gap-2.5">
                    <img src="/images/ksjp-logo-v4.png" alt="Logo KSJP" class="w-9 h-9 rounded-xl border border-[#DCE7F1] object-cover" />
                    <div>
                        <div class="text-sm font-extrabold text-[#061222]">KSJP Admin</div>
                        <div class="text-[10px] font-semibold text-slate-500">SMK Telkom Purwokerto</div>
                    </div>
                </div>

                <!-- Smooth Mode Pill Switcher -->
                <div class="inline-flex rounded-full bg-[#EBF3F9] p-1 border border-[#DCE7F1]">
                    <button
                        type="button"
                        @click="switchMode('login')"
                        :class="mode === 'login' ? 'bg-[#123249] text-white shadow-2xs' : 'text-[#123249] hover:bg-white/60'"
                        class="px-3.5 py-1 rounded-full text-xs font-bold transition-all duration-300 cursor-pointer"
                    >
                        Masuk
                    </button>
                    <button
                        type="button"
                        @click="switchMode('register')"
                        :class="mode === 'register' ? 'bg-[#123249] text-white shadow-2xs' : 'text-[#123249] hover:bg-white/60'"
                        class="px-3.5 py-1 rounded-full text-xs font-bold transition-all duration-300 cursor-pointer"
                    >
                        Daftar
                    </button>
                </div>
            </div>

            <!-- ==================== MODE 1: LOGIN FORM ==================== -->
            <div x-show="mode === 'login'" class="ksjp-fade-swap space-y-4">
                <div>
                    <h1 class="text-xl sm:text-2xl font-extrabold text-[#061222]">Hai, selamat datang kembali</h1>
                    <p class="text-xs sm:text-sm text-slate-600 mt-1">
                        Belum punya akun pengelola?
                        <button
                            type="button"
                            @click="switchMode('register')"
                            class="font-bold text-[#123249] underline decoration-[#F59E0B] underline-offset-4 hover:text-[#061222] cursor-pointer"
                        >
                            Daftar Akun Admin
                        </button>
                    </p>
                </div>

                <form wire:submit.prevent="submitLogin" class="space-y-3.5">
                    <div>
                        <label for="ksjp-admin-login-id" class="ksjp-input-label">Email atau Username</label>
                        <input
                            id="ksjp-admin-login-id"
                            type="text"
                            wire:model="loginIdentifier"
                            placeholder="Contoh: firda@smktelkom-pwt.sch.id atau osis.stematel"
                            class="ksjp-input"
                        />
                        @error('loginIdentifier')
                            <p class="text-xs font-semibold text-red-600 mt-1">{{ $message }}</p>
                        @enderror
                    </div>

                    <div>
                        <label for="ksjp-admin-login-pw" class="ksjp-input-label">Kata Sandi</label>
                        <div class="relative">
                            <input
                                id="ksjp-admin-login-pw"
                                :type="showLoginPw ? 'text' : 'password'"
                                wire:model="loginPassword"
                                placeholder="Masukkan kata sandi"
                                class="ksjp-input pr-16"
                            />
                            <button
                                type="button"
                                @click="showLoginPw = !showLoginPw"
                                class="absolute right-3 top-1/2 -translate-y-1/2 text-[11px] font-bold text-[#123249] cursor-pointer"
                                x-text="showLoginPw ? 'Sembunyi' : 'Lihat'"
                            ></button>
                        </div>
                        @error('loginPassword')
                            <p class="text-xs font-semibold text-red-600 mt-1">{{ $message }}</p>
                        @enderror
                    </div>

                    <label class="inline-flex items-center gap-2 text-xs font-semibold text-slate-600 cursor-pointer">
                        <input type="checkbox" wire:model="loginRemember" class="rounded border-slate-300 text-[#123249]" />
                        <span>Ingat perangkat ini (1x Login Persisten)</span>
                    </label>

                    <button type="submit" class="ksjp-btn-primary" wire:loading.attr="disabled" wire:target="submitLogin">
                        <span wire:loading.remove wire:target="submitLogin">Masuk Panel Admin</span>
                        <span wire:loading wire:target="submitLogin">Memproses...</span>
                    </button>
                </form>

                <!-- Pintasan Akun Pengelola Cepat -->
                <div class="pt-2 border-t border-slate-100">
                    <div class="text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-2">
                        Pintasan Akun Pengelola Demo:
                    </div>
                    <div class="grid grid-cols-2 gap-2 text-[11px]">
                        <button
                            type="button"
                            @click="$wire.set('loginIdentifier', 'firda@smktelkom-pwt.sch.id'); $wire.set('loginPassword', 'guru123');"
                            class="text-left px-3 py-2 rounded-xl bg-[#EBF3F9] hover:bg-[#DCEAF5] text-[#061222] font-semibold transition cursor-pointer"
                        >
                            <div>Guru (Bu Firda)</div>
                            <div class="text-[10px] text-slate-500">firda.ayu • guru123</div>
                        </button>
                        <button
                            type="button"
                            @click="$wire.set('loginIdentifier', 'osis@smktelkom-pwt.sch.id'); $wire.set('loginPassword', 'org123');"
                            class="text-left px-3 py-2 rounded-xl bg-[#EBF3F9] hover:bg-[#DCEAF5] text-[#061222] font-semibold transition cursor-pointer"
                        >
                            <div>Admin Organisasi</div>
                            <div class="text-[10px] text-slate-500">osis.stematel • org123</div>
                        </button>
                    </div>
                </div>
            </div>

            <!-- ==================== MODE 2: REGISTER FORM ==================== -->
            <div x-show="mode === 'register'" x-cloak class="ksjp-fade-swap space-y-3.5">
                <div>
                    <h1 class="text-xl sm:text-2xl font-extrabold text-[#061222]">Daftar Akun KSJP Admin</h1>
                    <p class="text-xs sm:text-sm text-slate-600 mt-1">
                        Sudah punya akun?
                        <button
                            type="button"
                            @click="switchMode('login')"
                            class="font-bold text-[#123249] underline decoration-[#F59E0B] underline-offset-4 hover:text-[#061222] cursor-pointer"
                        >
                            Masuk di sini
                        </button>
                    </p>
                </div>

                <form wire:submit.prevent="submitRegister" class="space-y-2.5">
                    <div>
                        <label for="ksjp-admin-reg-nama" class="ksjp-input-label">Nama Lengkap *</label>
                        <input id="ksjp-admin-reg-nama" type="text" wire:model="regNama" placeholder="Contoh: Raka Pratama, S.Kom" class="ksjp-input" />
                        @error('regNama')
                            <p class="text-xs font-semibold text-red-600 mt-0.5">{{ $message }}</p>
                        @enderror
                    </div>

                    <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        <div>
                            <label for="ksjp-admin-reg-email" class="ksjp-input-label">Email *</label>
                            <input id="ksjp-admin-reg-email" type="email" wire:model="regEmail" placeholder="nama@smktelkom-pwt.sch.id" class="ksjp-input" />
                            @error('regEmail')
                                <p class="text-xs font-semibold text-red-600 mt-0.5">{{ $message }}</p>
                            @enderror
                        </div>
                        <div>
                            <label for="ksjp-admin-reg-user" class="ksjp-input-label">Username (Opsional)</label>
                            <input id="ksjp-admin-reg-user" type="text" wire:model="regUsername" placeholder="otomatis jika kosong" class="ksjp-input" />
                            @error('regUsername')
                                <p class="text-xs font-semibold text-red-600 mt-0.5">{{ $message }}</p>
                            @enderror
                        </div>
                    </div>

                    <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        <div>
                            <label for="ksjp-admin-reg-role" class="ksjp-input-label">Peran Akun *</label>
                            <select id="ksjp-admin-reg-role" wire:model="regRole" class="ksjp-input">
                                <option value="admin_organisasi">Admin Organisasi (OSIS/MPK/Pramuka)</option>
                                <option value="guru">Guru / Wali Kelas</option>
                            </select>
                        </div>
                        <div>
                            <label for="ksjp-admin-reg-jab" class="ksjp-input-label">Jabatan / Organisasi</label>
                            <input id="ksjp-admin-reg-jab" type="text" wire:model="regJabatan" placeholder="OSIS / MPK / Guru Mapel" class="ksjp-input" />
                        </div>
                    </div>

                    <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        <div>
                            <label for="ksjp-admin-reg-pw" class="ksjp-input-label">Kata Sandi *</label>
                            <input id="ksjp-admin-reg-pw" :type="showRegPw ? 'text' : 'password'" wire:model="regPassword" placeholder="Min. 6 karakter" class="ksjp-input" />
                            @error('regPassword')
                                <p class="text-xs font-semibold text-red-600 mt-0.5">{{ $message }}</p>
                            @enderror
                        </div>
                        <div>
                            <label for="ksjp-admin-reg-pwc" class="ksjp-input-label">Ulangi Kata Sandi *</label>
                            <input id="ksjp-admin-reg-pwc" :type="showRegPw ? 'text' : 'password'" wire:model="regPasswordConfirmation" placeholder="Ketik ulang" class="ksjp-input" />
                        </div>
                    </div>

                    <button type="submit" class="ksjp-btn-primary mt-1" wire:loading.attr="disabled" wire:target="submitRegister">
                        <span wire:loading.remove wire:target="submitRegister">Daftar &amp; Masuk KSJP Admin</span>
                        <span wire:loading wire:target="submitRegister">Mendaftarkan...</span>
                    </button>
                </form>
            </div>
        </div>
    </div>
</x-filament-panels::page.simple>
