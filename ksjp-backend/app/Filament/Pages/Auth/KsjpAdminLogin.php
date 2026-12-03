<?php

namespace App\Filament\Pages\Auth;

use App\Enums\UserRole;
use App\Models\Kelas;
use App\Models\User;
use Filament\Auth\Events\Registered;
use Filament\Auth\Http\Responses\Contracts\LoginResponse;
use Filament\Auth\Pages\Login;
use Filament\Facades\Filament;
use Filament\Support\Enums\Width;
use Illuminate\Auth\Events\Failed;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class KsjpAdminLogin extends Login
{
    protected string $view = 'filament.auth.split-auth';

    protected Width | string | null $maxWidth = Width::SevenExtraLarge;

    public string $authMode = 'login';

    public string $loginIdentifier = '';

    public string $loginPassword = '';

    public bool $loginRemember = false;

    public string $regNama = '';

    public string $regUsername = '';

    public string $regEmail = '';

    public string $regRole = 'admin_organisasi';

    public string $regJabatan = 'OSIS';

    public string $regPassword = '';

    public string $regPasswordConfirmation = '';

    public function hasLogo(): bool
    {
        return false;
    }

    public function submitLogin(): mixed
    {
        $this->validate([
            'loginIdentifier' => ['required', 'string', 'max:120'],
            'loginPassword' => ['required', 'string'],
        ], [
            'loginIdentifier.required' => 'Email atau Username wajib diisi.',
            'loginPassword.required' => 'Kata sandi wajib diisi.',
        ]);

        $identifier = trim($this->loginIdentifier);
        $user = User::where('email', $identifier)
            ->orWhere('username', $identifier)
            ->orWhere('nis', $identifier)
            ->first();

        if (! $user || ! Hash::check($this->loginPassword, $user->password)) {
            event(new Failed(Filament::getAuthGuard(), $user, ['identifier' => $identifier]));

            throw ValidationException::withMessages([
                'loginIdentifier' => 'Email/Username atau kata sandi tidak sesuai.',
            ]);
        }

        if (! $user->canAccessPanel(Filament::getCurrentPanel())) {
            throw ValidationException::withMessages([
                'loginIdentifier' => 'Akun Siswa hanya dapat masuk lewat Portal Siswa, bukan Panel Admin.',
            ]);
        }

        Filament::auth()->login($user, $this->loginRemember);
        session()->regenerate();

        return app(LoginResponse::class);
    }

    public function submitRegister(): mixed
    {
        $this->authMode = 'register';

        $validated = $this->validate([
            'regNama' => ['required', 'string', 'min:3', 'max:120'],
            'regUsername' => ['nullable', 'string', 'min:3', 'max:60', 'unique:users,username'],
            'regEmail' => ['required', 'email', 'max:150', 'unique:users,email'],
            'regRole' => ['required', 'in:guru,admin_organisasi'],
            'regJabatan' => ['nullable', 'string', 'max:100'],
            'regPassword' => ['required', 'string', 'min:6', 'same:regPasswordConfirmation'],
            'regPasswordConfirmation' => ['required', 'string'],
        ], [
            'regNama.required' => 'Nama lengkap wajib diisi.',
            'regEmail.required' => 'Email wajib diisi.',
            'regEmail.unique' => 'Email tersebut sudah terdaftar di sistem KSJP.',
            'regUsername.unique' => 'Username tersebut sudah dipakai akun lain.',
            'regPassword.min' => 'Kata sandi minimal 6 karakter.',
            'regPassword.same' => 'Konfirmasi kata sandi tidak sama.',
        ]);

        $baseUsername = filled($validated['regUsername'] ?? null)
            ? Str::slug((string) $validated['regUsername'], '.')
            : Str::slug((string) $validated['regNama'], '.');

        if ($baseUsername === '') {
            $baseUsername = 'admin.' . Str::random(5);
        }

        $username = $baseUsername;
        $suffix = 1;
        while (User::where('username', $username)->exists()) {
            $username = "{$baseUsername}.{$suffix}";
            $suffix++;
        }

        $roleEnum = $validated['regRole'] === 'guru'
            ? UserRole::Guru
            : UserRole::AdminOrganisasi;

        $kelasId = $roleEnum === UserRole::Guru
            ? Kelas::where('nama_kelas', 'XI PPLG 4')->value('id')
            : null;

        $jabatanDefault = $roleEnum === UserRole::Guru
            ? 'Guru SMK Telkom Purwokerto'
            : 'OSIS';

        $user = User::create([
            'nis' => strtoupper($roleEnum === UserRole::Guru ? 'GURU' : 'ORG') . random_int(100, 999),
            'username' => $username,
            'nama_lengkap' => trim((string) $validated['regNama']),
            'email' => trim((string) $validated['regEmail']),
            'role' => $roleEnum,
            'id_kelas' => $kelasId,
            'jabatan_organisasi' => trim((string) ($validated['regJabatan'] ?? '')) ?: $jabatanDefault,
            'password' => Hash::make((string) $validated['regPassword']),
        ]);

        event(new Registered($user));

        Auth::guard(Filament::getAuthGuard())->login($user);
        session()->regenerate();

        return redirect()->intended(Filament::getUrl());
    }
}
