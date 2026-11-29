package com.smktelkom.ksjp.ui.view

import android.content.Context
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Matrix
import android.graphics.Paint
import android.graphics.Path
import android.util.AttributeSet
import android.view.MotionEvent
import android.view.View
import kotlin.math.max
import kotlin.math.min

/**
 * Interactive Touch-Pan, Zoom & Rotate Cropper Preview View for User Profile Photo (Screen 9).
 */
class CropAvatarView @JvmOverloads constructor(
    context: Context,
    attrs: AttributeSet? = null,
    defStyleAttr: Int = 0,
) : View(context, attrs, defStyleAttr) {

    private var sourceBitmap: Bitmap? = null
    private var zoomScale: Float = 1f
    private var rotationDegrees: Float = 0f
    private var offsetX: Float = 0f
    private var offsetY: Float = 0f

    private var lastTouchX = 0f
    private var lastTouchY = 0f

    private val matrix = Matrix()
    private val bitmapPaint = Paint(Paint.ANTI_ALIAS_FLAG or Paint.FILTER_BITMAP_FLAG)
    private val scrimPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        color = Color.parseColor("#99061222")
        style = Paint.Style.FILL
    }
    private val ringPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        color = Color.parseColor("#F59E0B")
        style = Paint.Style.STROKE
        strokeWidth = 6f
    }
    private val scrimPath = Path()

    fun setSourceBitmap(bmp: Bitmap?) {
        sourceBitmap = bmp
        zoomScale = 1f
        rotationDegrees = 0f
        offsetX = 0f
        offsetY = 0f
        invalidate()
    }

    fun setZoom(scale: Float) {
        zoomScale = scale.coerceIn(1f, 3.2f)
        invalidate()
    }

    fun rotate90() {
        rotationDegrees = (rotationDegrees + 90f) % 360f
        invalidate()
    }

    override fun onTouchEvent(event: MotionEvent): Boolean {
        when (event.actionMasked) {
            MotionEvent.ACTION_DOWN -> {
                lastTouchX = event.x
                lastTouchY = event.y
                parent?.requestDisallowInterceptTouchEvent(true)
                return true
            }
            MotionEvent.ACTION_MOVE -> {
                offsetX += event.x - lastTouchX
                offsetY += event.y - lastTouchY
                lastTouchX = event.x
                lastTouchY = event.y
                invalidate()
                return true
            }
            MotionEvent.ACTION_UP, MotionEvent.ACTION_CANCEL -> {
                parent?.requestDisallowInterceptTouchEvent(false)
            }
        }
        return super.onTouchEvent(event)
    }

    private fun buildDrawMatrix(targetW: Float, targetH: Float): Matrix {
        val m = Matrix()
        val bmp = sourceBitmap ?: return m
        val cropDiameter = min(targetW, targetH) * 0.78f

        val rotatedW = if (rotationDegrees % 180f == 0f) bmp.width.toFloat() else bmp.height.toFloat()
        val rotatedH = if (rotationDegrees % 180f == 0f) bmp.height.toFloat() else bmp.width.toFloat()
        val baseFitScale = max(cropDiameter / rotatedW, cropDiameter / rotatedH)
        val totalScale = baseFitScale * zoomScale

        m.postTranslate(-bmp.width / 2f, -bmp.height / 2f)
        m.postRotate(rotationDegrees)
        m.postScale(totalScale, totalScale)
        m.postTranslate(targetW / 2f + offsetX, targetH / 2f + offsetY)
        return m
    }

    override fun onDraw(canvas: Canvas) {
        super.onDraw(canvas)
        canvas.drawColor(Color.parseColor("#0B1F34"))

        val w = width.toFloat()
        val h = height.toFloat()
        if (w <= 0f || h <= 0f) return

        sourceBitmap?.let { bmp ->
            matrix.set(buildDrawMatrix(w, h))
            canvas.drawBitmap(bmp, matrix, bitmapPaint)
        }

        val cx = w / 2f
        val cy = h / 2f
        val radius = (min(w, h) * 0.78f) / 2f

        scrimPath.reset()
        scrimPath.addRect(0f, 0f, w, h, Path.Direction.CW)
        scrimPath.addCircle(cx, cy, radius, Path.Direction.CCW)
        scrimPath.fillType = Path.FillType.EVEN_ODD
        canvas.drawPath(scrimPath, scrimPaint)
        canvas.drawCircle(cx, cy, radius, ringPaint)
    }

    fun exportCroppedSquare(outputSize: Int = 320): Bitmap? {
        val bmp = sourceBitmap ?: return null
        val w = width.toFloat()
        val h = height.toFloat()
        if (w <= 0f || h <= 0f) return null

        val cropDiameter = min(w, h) * 0.78f
        val cropLeft = (w - cropDiameter) / 2f
        val cropTop = (h - cropDiameter) / 2f

        val exportMatrix = buildDrawMatrix(w, h)
        exportMatrix.postTranslate(-cropLeft, -cropTop)
        val ratio = outputSize / cropDiameter
        exportMatrix.postScale(ratio, ratio)

        val out = Bitmap.createBitmap(outputSize, outputSize, Bitmap.Config.ARGB_8888)
        val c = Canvas(out)
        c.drawColor(Color.parseColor("#123249"))
        c.drawBitmap(bmp, exportMatrix, bitmapPaint)
        return out
    }
}
