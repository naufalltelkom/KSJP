<?php

use App\Http\Controllers\Api\AdminPortalController;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\JadwalController;
use App\Http\Controllers\Api\KalenderController;
use App\Http\Controllers\Api\NotifikasiController;
use App\Http\Controllers\Api\PushSubscriptionController;
use Illuminate\Support\Facades\Route;

Route::post('/login', [AuthController::class, 'login']);
Route::post('/register', [AuthController::class, 'register']);
Route::get('/push/vapid-public-key', [PushSubscriptionController::class, 'vapidPublicKey']);
Route::match(['get', 'post'], '/cron/bell-reminder', [PushSubscriptionController::class, 'runBellReminder']);

Route::middleware('auth:sanctum')->group(function (): void {
    Route::get('/me', [AuthController::class, 'me']);
    Route::post('/profile-photo', [AuthController::class, 'updateProfilePhoto']);
    Route::delete('/profile-photo', [AuthController::class, 'deleteProfilePhoto']);
    Route::post('/logout', [AuthController::class, 'logout']);

    Route::get('/jadwal', [JadwalController::class, 'index']);
    Route::get('/kalender', [KalenderController::class, 'index']);

    Route::get('/notifikasi', [NotifikasiController::class, 'index']);
    Route::post('/notifikasi/read-all', [NotifikasiController::class, 'markAllAsRead']);
    Route::post('/notifikasi/{id}/read', [NotifikasiController::class, 'markAsRead']);

    Route::post('/push/subscribe', [PushSubscriptionController::class, 'subscribe']);
    Route::post('/push/unsubscribe', [PushSubscriptionController::class, 'unsubscribe']);
    Route::post('/push/test', [PushSubscriptionController::class, 'test']);

    Route::prefix('/admin')->group(function (): void {
        Route::post('/filament-sso', [AdminPortalController::class, 'filamentSso']);
        Route::get('/overview', [AdminPortalController::class, 'overview']);
        Route::post('/kalender', [AdminPortalController::class, 'storeKalender']);
        Route::match(['put', 'patch'], '/kalender/{id}', [AdminPortalController::class, 'updateKalender']);
        Route::delete('/kalender/{id}', [AdminPortalController::class, 'deleteKalender']);
        Route::post('/momentum', [AdminPortalController::class, 'storeMomentum']);
        Route::match(['put', 'patch'], '/momentum/{id}', [AdminPortalController::class, 'updateMomentum']);
        Route::delete('/momentum/{id}', [AdminPortalController::class, 'deleteMomentum']);
        Route::post('/jadwal-reguler', [AdminPortalController::class, 'storeJadwalReguler']);
        Route::match(['put', 'patch'], '/jadwal-reguler/{id}', [AdminPortalController::class, 'updateJadwalReguler']);
        Route::delete('/jadwal-reguler/{id}', [AdminPortalController::class, 'deleteJadwalReguler']);
    });
});
