package com.smktelkom.ksjp.util

import android.content.Context
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.net.Uri
import android.util.Base64
import android.view.View
import android.widget.ImageView
import android.widget.TextView
import com.smktelkom.ksjp.data.model.UserDto
import java.io.ByteArrayOutputStream

object PhotoHelper {
    fun decodeBase64DataUrl(dataUrl: String?): Bitmap? {
        if (dataUrl.isNullOrBlank()) return null
        return try {
            val clean = if (dataUrl.contains(",")) dataUrl.substringAfter(",") else dataUrl
            val bytes = Base64.decode(clean, Base64.DEFAULT)
            BitmapFactory.decodeByteArray(bytes, 0, bytes.size)
        } catch (_: Exception) {
            null
        }
    }

    fun loadBitmapFromUri(context: Context, uri: Uri, maxDim: Int = 1024): Bitmap? {
        return try {
            val boundsOpts = BitmapFactory.Options().apply { inJustDecodeBounds = true }
            context.contentResolver.openInputStream(uri)?.use {
                BitmapFactory.decodeStream(it, null, boundsOpts)
            }
            var sample = 1
            while (boundsOpts.outWidth / sample > maxDim || boundsOpts.outHeight / sample > maxDim) {
                sample *= 2
            }
            val decodeOpts = BitmapFactory.Options().apply { inSampleSize = sample }
            context.contentResolver.openInputStream(uri)?.use {
                BitmapFactory.decodeStream(it, null, decodeOpts)
            }
        } catch (_: Exception) {
            null
        }
    }

    fun encodeBitmapToDataUrl(bitmap: Bitmap): String {
        val scaled = Bitmap.createScaledBitmap(bitmap, 320, 320, true)
        val out = ByteArrayOutputStream()
        scaled.compress(Bitmap.CompressFormat.JPEG, 86, out)
        val b64 = Base64.encodeToString(out.toByteArray(), Base64.NO_WRAP)
        return "data:image/jpeg;base64,$b64"
    }

    fun bindAvatar(
        imgView: ImageView,
        initialsView: TextView,
        fotoProfil: String?,
        namaLengkap: String?,
    ) {
        val bmp = decodeBase64DataUrl(fotoProfil)
        if (bmp != null) {
            imgView.setImageBitmap(bmp)
            imgView.visibility = View.VISIBLE
            initialsView.visibility = View.GONE
        } else {
            imgView.visibility = View.GONE
            initialsView.visibility = View.VISIBLE
            initialsView.text = DateUtils.initialsOf(namaLengkap)
        }
    }

    fun bindAvatar(
        user: UserDto,
        imageView: ImageView,
        initialsView: TextView,
    ) {
        bindAvatar(imageView, initialsView, user.fotoProfil, user.namaLengkap)
    }
}
