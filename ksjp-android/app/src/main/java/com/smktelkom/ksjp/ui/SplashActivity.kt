package com.smktelkom.ksjp.ui

import android.animation.Animator
import android.animation.AnimatorListenerAdapter
import android.animation.ValueAnimator
import android.content.Intent
import android.os.Bundle
import android.view.animation.DecelerateInterpolator
import androidx.appcompat.app.AppCompatActivity
import com.smktelkom.ksjp.R
import com.smktelkom.ksjp.data.local.SessionManager
import com.smktelkom.ksjp.databinding.ActivitySplashBinding

/**
 * Animated Coastal Midnight Splash Screen (Screen 1) matching KsjpSplashOverlay on Web.
 */
class SplashActivity : AppCompatActivity() {

    private lateinit var binding: ActivitySplashBinding
    private lateinit var sessionManager: SessionManager
    private var animator: ValueAnimator? = null

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        binding = ActivitySplashBinding.inflate(layoutInflater)
        setContentView(binding.root)

        sessionManager = SessionManager(this)
        binding.splashLogoView.progress = 0f
        binding.tvSplashLetters.alpha = 0f
        binding.tvSplashTagline.alpha = 0f

        animator = ValueAnimator.ofInt(0, 100).apply {
            duration = 1350L
            interpolator = DecelerateInterpolator(1.4f)
            addUpdateListener { anim ->
                val pct = anim.animatedValue as Int
                binding.splashProgressBar.progress = pct
                binding.tvSplashPercent.text = "$pct%"
                binding.splashLogoView.progress = pct / 100f

                val textAlpha = ((pct - 25) / 45f).coerceIn(0f, 1f)
                binding.tvSplashLetters.alpha = textAlpha
                binding.tvSplashTagline.alpha = textAlpha

                binding.tvSplashStatus.text = when {
                    pct >= 96 -> getString(R.string.splash_ready)
                    pct >= 55 -> "Sinkronisasi Jadwal..."
                    else -> "Menyiapkan Aplikasi..."
                }
            }
            addListener(object : AnimatorListenerAdapter() {
                override fun onAnimationEnd(animation: Animator) {
                    if (!isFinishing && !isDestroyed) {
                        navigateNext()
                    }
                }
            })
            start()
        }
    }

    private fun navigateNext() {
        val target = if (sessionManager.isLoggedIn()) {
            Intent(this, MainActivity::class.java)
        } else {
            Intent(this, LoginActivity::class.java)
        }
        startActivity(target)
        finish()
    }

    override fun onDestroy() {
        animator?.cancel()
        super.onDestroy()
    }
}
