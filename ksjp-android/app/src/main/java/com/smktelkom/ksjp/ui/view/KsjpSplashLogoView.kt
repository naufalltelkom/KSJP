package com.smktelkom.ksjp.ui.view

import android.content.Context
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.graphics.Path
import android.graphics.RectF
import android.util.AttributeSet
import android.view.View
import kotlin.math.PI
import kotlin.math.cos
import kotlin.math.min
import kotlin.math.sin

/**
 * Custom vector Canvas view rendering the exact Coastal Midnight KSJP v4 logo:
 * - Outer ice-blue rim (#C8DCF0) + diagonal navy squircle (#153751 / #0B1F34)
 * - White calendar grid with single top pin & Warm Amber (#F59E0B) checkmark cell
 * - Left 12-tick clock, top-right ringing amber bell, and bottom open book
 * Supports animated progressive assembly (0f..1f) while rendering completely in Android Studio Preview.
 */
class KsjpSplashLogoView @JvmOverloads constructor(
    context: Context,
    attrs: AttributeSet? = null,
    defStyleAttr: Int = 0,
) : View(context, attrs, defStyleAttr) {

    var progress: Float = 1f
        set(value) {
            field = value.coerceIn(0f, 1f)
            invalidate()
        }

    private val bgLightPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        color = Color.parseColor("#153751")
        style = Paint.Style.FILL
    }
    private val bgDarkPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        color = Color.parseColor("#0B1F34")
        style = Paint.Style.FILL
    }
    private val rimPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        color = Color.parseColor("#C8DCF0")
        style = Paint.Style.STROKE
    }
    private val whiteFillPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        color = Color.WHITE
        style = Paint.Style.FILL
    }
    private val navyFillPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        color = Color.parseColor("#123249")
        style = Paint.Style.FILL
    }
    private val navyStrokePaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        color = Color.parseColor("#123249")
        style = Paint.Style.STROKE
        strokeCap = Paint.Cap.ROUND
        strokeJoin = Paint.Join.ROUND
    }
    private val whiteStrokePaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        color = Color.WHITE
        style = Paint.Style.STROKE
        strokeCap = Paint.Cap.ROUND
        strokeJoin = Paint.Join.ROUND
    }
    private val amberFillPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        color = Color.parseColor("#F59E0B")
        style = Paint.Style.FILL
    }
    private val amberStrokePaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        color = Color.parseColor("#F59E0B")
        style = Paint.Style.STROKE
        strokeCap = Paint.Cap.ROUND
    }
    private val amberHighlightPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        color = Color.parseColor("#FDE68A")
        style = Paint.Style.STROKE
        strokeCap = Paint.Cap.ROUND
    }

    private val clipPath = Path()
    private val diagPath = Path()
    private val checkPath = Path()
    private val bookPath = Path()
    private val bellPath = Path()
    private val rectF = RectF()

    override fun onDraw(canvas: Canvas) {
        super.onDraw(canvas)
        val size = min(width, height).toFloat()
        if (size <= 0f) return

        val ox = (width - size) / 2f
        val oy = (height - size) / 2f
        val s = size / 100f

        val p = if (isInEditMode) 1f else progress

        // Background squircle
        val bgInset = 6f * s
        val bgRadius = 21f * s
        rectF.set(ox + bgInset, oy + bgInset, ox + size - bgInset, oy + size - bgInset)
        clipPath.reset()
        clipPath.addRoundRect(rectF, bgRadius, bgRadius, Path.Direction.CW)

        canvas.save()
        canvas.clipPath(clipPath)
        canvas.drawRect(rectF, bgLightPaint)

        diagPath.reset()
        diagPath.moveTo(ox + 88f * s, oy + 12f * s)
        diagPath.lineTo(ox + 94f * s, oy + 94f * s)
        diagPath.lineTo(ox + 12f * s, oy + 88f * s)
        diagPath.close()
        canvas.drawPath(diagPath, bgDarkPaint)
        canvas.restore()

        // Outer ice-blue rim
        rimPaint.strokeWidth = 3.2f * s
        canvas.drawRoundRect(rectF, bgRadius, bgRadius, rimPaint)

        // Phase 1: Calendar base (0.05..0.45)
        val calAlpha = ((p - 0.05f) / 0.25f).coerceIn(0f, 1f)
        if (calAlpha > 0f) {
            val scale = 0.86f + 0.14f * calAlpha
            canvas.save()
            canvas.scale(scale, scale, ox + 50f * s, oy + 50f * s)

            // Calendar card
            whiteFillPaint.alpha = (255 * calAlpha).toInt()
            rectF.set(ox + 33f * s, oy + 24f * s, ox + 75f * s, oy + 63f * s)
            canvas.drawRoundRect(rectF, 5f * s, 5f * s, whiteFillPaint)

            // Top dark header band
            navyFillPaint.alpha = (255 * calAlpha).toInt()
            rectF.set(ox + 33f * s, oy + 24f * s, ox + 75f * s, oy + 34f * s)
            canvas.drawRoundRect(rectF, 4f * s, 4f * s, navyFillPaint)
            canvas.drawRect(ox + 33f * s, oy + 29f * s, ox + 75f * s, oy + 34f * s, navyFillPaint)

            // Single top ring pin
            rectF.set(ox + 41f * s, oy + 19f * s, ox + 45.2f * s, oy + 28.5f * s)
            whiteFillPaint.alpha = (255 * calAlpha).toInt()
            canvas.drawRoundRect(rectF, 2.1f * s, 2.1f * s, whiteFillPaint)
            navyStrokePaint.strokeWidth = 1.6f * s
            navyStrokePaint.alpha = (255 * calAlpha).toInt()
            canvas.drawRoundRect(rectF, 2.1f * s, 2.1f * s, navyStrokePaint)

            // 3x3 Calendar Grid
            val cols = floatArrayOf(40.5f, 49.5f, 58.5f)
            val rows = floatArrayOf(38f, 45.5f, 53f)
            for (rIdx in rows.indices) {
                for (cIdx in cols.indices) {
                    val isCheck = (rIdx == 1 && cIdx == 2)
                    rectF.set(
                        ox + cols[cIdx] * s,
                        oy + rows[rIdx] * s,
                        ox + (cols[cIdx] + 6.5f) * s,
                        oy + (rows[rIdx] + 5.2f) * s,
                    )
                    if (isCheck) {
                        amberFillPaint.alpha = (255 * calAlpha).toInt()
                        canvas.drawRoundRect(rectF, 1.3f * s, 1.3f * s, amberFillPaint)
                        checkPath.reset()
                        checkPath.moveTo(ox + 60.1f * s, oy + 48.2f * s)
                        checkPath.lineTo(ox + 61.5f * s, oy + 49.6f * s)
                        checkPath.lineTo(ox + 63.6f * s, oy + 46.8f * s)
                        whiteStrokePaint.strokeWidth = 1.4f * s
                        whiteStrokePaint.alpha = (255 * calAlpha).toInt()
                        canvas.drawPath(checkPath, whiteStrokePaint)
                    } else {
                        navyFillPaint.alpha = (240 * calAlpha).toInt()
                        canvas.drawRoundRect(rectF, 1.3f * s, 1.3f * s, navyFillPaint)
                    }
                }
            }
            canvas.restore()
        }

        // Phase 2: Left Clock (0.28..0.60)
        val clockAlpha = ((p - 0.28f) / 0.24f).coerceIn(0f, 1f)
        if (clockAlpha > 0f) {
            val cx = ox + 30.5f * s
            val cy = oy + 53.5f * s
            val radius = 12.6f * s

            navyFillPaint.alpha = (255 * clockAlpha).toInt()
            canvas.drawCircle(cx, cy, radius + 1.8f * s, navyFillPaint)
            whiteFillPaint.alpha = (255 * clockAlpha).toInt()
            canvas.drawCircle(cx, cy, radius, whiteFillPaint)
            navyStrokePaint.strokeWidth = 2.0f * s
            navyStrokePaint.alpha = (255 * clockAlpha).toInt()
            canvas.drawCircle(cx, cy, radius, navyStrokePaint)

            // 12 ticks
            navyStrokePaint.strokeWidth = 1.3f * s
            for (i in 0 until 12) {
                val angle = (i * 30.0) * PI / 180.0
                val innerR = radius * 0.72f
                val outerR = radius * 0.87f
                canvas.drawLine(
                    cx + (innerR * cos(angle)).toFloat(),
                    cy + (innerR * sin(angle)).toFloat(),
                    cx + (outerR * cos(angle)).toFloat(),
                    cy + (outerR * sin(angle)).toFloat(),
                    navyStrokePaint,
                )
            }

            // Clock hands
            navyStrokePaint.strokeWidth = 2.1f * s
            canvas.drawLine(cx, cy, cx, cy - 6.4f * s, navyStrokePaint)
            canvas.drawLine(cx, cy, cx + 5.2f * s, cy - 2.9f * s, navyStrokePaint)
            canvas.drawCircle(cx, cy, 1.5f * s, navyFillPaint)
        }

        // Phase 3: Open Book (0.45..0.75)
        val bookAlpha = ((p - 0.45f) / 0.25f).coerceIn(0f, 1f)
        if (bookAlpha > 0f) {
            canvas.save()
            bookPath.reset()
            bookPath.moveTo(ox + 26.5f * s, oy + 71f * s)
            bookPath.quadTo(ox + 41f * s, oy + 63f * s, ox + 52f * s, oy + 71.5f * s)
            bookPath.quadTo(ox + 63f * s, oy + 63f * s, ox + 77.5f * s, oy + 71f * s)
            bookPath.lineTo(ox + 77.5f * s, oy + 76f * s)
            bookPath.quadTo(ox + 62f * s, oy + 71f * s, ox + 52f * s, oy + 77.2f * s)
            bookPath.quadTo(ox + 42f * s, oy + 71f * s, ox + 26.5f * s, oy + 76f * s)
            bookPath.close()

            whiteFillPaint.alpha = (255 * bookAlpha).toInt()
            canvas.drawPath(bookPath, whiteFillPaint)
            navyStrokePaint.strokeWidth = 1.8f * s
            navyStrokePaint.alpha = (255 * bookAlpha).toInt()
            canvas.drawPath(bookPath, navyStrokePaint)

            // Book bottom cover bar
            whiteStrokePaint.strokeWidth = 2.6f * s
            whiteStrokePaint.alpha = (255 * bookAlpha).toInt()
            canvas.drawLine(ox + 26f * s, oy + 78f * s, ox + 49f * s, oy + 78f * s, whiteStrokePaint)
            canvas.drawLine(ox + 55f * s, oy + 78f * s, ox + 78f * s, oy + 78f * s, whiteStrokePaint)
            canvas.restore()
        }

        // Phase 4: Top-right Amber Bell (0.62..0.95)
        val bellAlpha = ((p - 0.62f) / 0.28f).coerceIn(0f, 1f)
        if (bellAlpha > 0f) {
            canvas.save()
            canvas.rotate(20f, ox + 73f * s, oy + 24f * s)

            // Bell body
            bellPath.reset()
            bellPath.moveTo(ox + 64f * s, oy + 29f * s)
            bellPath.lineTo(ox + 66.5f * s, oy + 20f * s)
            bellPath.quadTo(ox + 73f * s, oy + 12.5f * s, ox + 79.5f * s, oy + 20f * s)
            bellPath.lineTo(ox + 82f * s, oy + 29f * s)
            bellPath.close()

            // Dark halo so bell separates from white calendar
            navyStrokePaint.strokeWidth = 4.2f * s
            navyStrokePaint.alpha = (255 * bellAlpha).toInt()
            canvas.drawPath(bellPath, navyStrokePaint)

            amberFillPaint.alpha = (255 * bellAlpha).toInt()
            canvas.drawPath(bellPath, amberFillPaint)

            // Bell base pill
            rectF.set(ox + 62.5f * s, oy + 28f * s, ox + 83.5f * s, oy + 31.8f * s)
            canvas.drawRoundRect(rectF, 1.9f * s, 1.9f * s, amberFillPaint)

            // Bell knob & clapper
            canvas.drawCircle(ox + 73f * s, oy + 14.5f * s, 2.0f * s, amberFillPaint)
            canvas.drawCircle(ox + 73f * s, oy + 33.4f * s, 2.4f * s, amberFillPaint)

            // Highlight
            amberHighlightPaint.strokeWidth = 1.6f * s
            amberHighlightPaint.alpha = (255 * bellAlpha).toInt()
            canvas.drawLine(ox + 68.2f * s, oy + 21f * s, ox + 70.5f * s, oy + 18.2f * s, amberHighlightPaint)

            // Ringing arcs
            amberStrokePaint.strokeWidth = 1.7f * s
            amberStrokePaint.alpha = (255 * bellAlpha).toInt()
            rectF.set(ox + 58f * s, oy + 16f * s, ox + 65f * s, oy + 26f * s)
            canvas.drawArc(rectF, 140f, 80f, false, amberStrokePaint)
            rectF.set(ox + 81f * s, oy + 16f * s, ox + 88f * s, oy + 26f * s)
            canvas.drawArc(rectF, -40f, 80f, false, amberStrokePaint)

            canvas.restore()
        }

        // Restore alphas so next draw is crisp
        whiteFillPaint.alpha = 255
        navyFillPaint.alpha = 255
        navyStrokePaint.alpha = 255
        whiteStrokePaint.alpha = 255
        amberFillPaint.alpha = 255
        amberStrokePaint.alpha = 255
        amberHighlightPaint.alpha = 255
    }
}
