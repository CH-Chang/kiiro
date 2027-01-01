package app.kiiro.screens.cards

import android.content.ContentResolver
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.ImageDecoder
import android.graphics.Paint
import android.graphics.Rect
import android.graphics.RectF
import android.net.Uri
import android.os.Build
import android.provider.MediaStore
import android.util.Base64
import androidx.core.graphics.createBitmap
import app.kiiro.data.KiiroException
import app.kiiro.screens.common.CARD_RATIO
import app.kiiro.screens.common.isCardShaped
import java.io.ByteArrayOutputStream
import java.io.IOException
import kotlin.math.roundToInt
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext

private const val LONG_SIDE = 480
private const val WORKING_SIDE = 1_000
private const val MAX_LENGTH = 45_000
private const val BLANK_SHARE = 0.985
private const val WHITENESS = 236
private const val OPAQUE = 215

data class Crop(val left: Int, val top: Int, val width: Int, val height: Int)

private fun isBlank(pixel: Int) = pixel ushr 24 < OPAQUE ||
    minOf(pixel shr 16 and 0xFF, pixel shr 8 and 0xFF, pixel and 0xFF) >= WHITENESS

fun findCrop(pixels: IntArray, width: Int, height: Int): Crop? {
    val isBlankRow = { y: Int -> (0 until width).count { isBlank(pixels[y * width + it]) } >= width * BLANK_SHARE }
    val isBlankColumn = { x: Int -> (0 until height).count { isBlank(pixels[it * width + x]) } >= height * BLANK_SHARE }
    val rows = (0 until height).dropWhile(isBlankRow).dropLastWhile(isBlankRow)
    val columns = (0 until width).dropWhile(isBlankColumn).dropLastWhile(isBlankColumn)
    if (rows.isEmpty() || columns.isEmpty() || (rows.size == height && columns.size == width)) return null
    return Crop(columns.first(), rows.first(), columns.size, rows.size).takeIf { isCardShaped(columns.size.toFloat() / rows.size) }
}

private fun decode(resolver: ContentResolver, uri: Uri): Bitmap = try {
    val image = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
        ImageDecoder.decodeBitmap(ImageDecoder.createSource(resolver, uri)) { decoder, info, _ ->
            decoder.allocator = ImageDecoder.ALLOCATOR_SOFTWARE
            val shrink = WORKING_SIDE.toFloat() / maxOf(info.size.width, info.size.height)
            if (shrink < 1) {
                decoder.setTargetSize((info.size.width * shrink).roundToInt().coerceAtLeast(1), (info.size.height * shrink).roundToInt().coerceAtLeast(1))
            }
        }
    } else {
        @Suppress("DEPRECATION")
        MediaStore.Images.Media.getBitmap(resolver, uri)
    }
    val shrink = (WORKING_SIDE.toFloat() / maxOf(image.width, image.height)).coerceAtMost(1f)
    draw(image, Crop(0, 0, image.width, image.height), (image.width * shrink).roundToInt(), (image.height * shrink).roundToInt())
} catch (_: IOException) {
    throw KiiroException("無法讀取這張圖片")
}

private fun draw(source: Bitmap, crop: Crop, width: Int, height: Int): Bitmap {
    val scale = maxOf(width / crop.width.toFloat(), height / crop.height.toFloat())
    val visibleWidth = (width / scale).roundToInt()
    val visibleHeight = (height / scale).roundToInt()
    val left = crop.left + (crop.width - visibleWidth) / 2
    val top = crop.top + (crop.height - visibleHeight) / 2
    val result = createBitmap(width.coerceAtLeast(1), height.coerceAtLeast(1))
    Canvas(result).drawBitmap(
        source,
        Rect(left, top, left + visibleWidth, top + visibleHeight),
        RectF(0f, 0f, width.toFloat(), height.toFloat()),
        Paint(Paint.FILTER_BITMAP_FLAG),
    )
    return result
}

suspend fun readCardImage(resolver: ContentResolver, uri: Uri): String = withContext(Dispatchers.Default) {
    val image = decode(resolver, uri)
    val pixels = IntArray(image.width * image.height).also { image.getPixels(it, 0, image.width, 0, 0, image.width, image.height) }
    val crop = findCrop(pixels, image.width, image.height) ?: Crop(0, 0, image.width, image.height)
    val shortSide = (LONG_SIDE / CARD_RATIO).roundToInt()
    val card = if (crop.width < crop.height) draw(image, crop, shortSide, LONG_SIDE) else draw(image, crop, LONG_SIDE, shortSide)
    @Suppress("DEPRECATION")
    val format = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) Bitmap.CompressFormat.WEBP_LOSSY else Bitmap.CompressFormat.WEBP
    listOf(80, 60, 40, 20).firstNotNullOfOrNull { quality ->
        val bytes = ByteArrayOutputStream().also { card.compress(format, quality, it) }.toByteArray()
        "data:image/webp;base64,${Base64.encodeToString(bytes, Base64.NO_WRAP)}".takeIf { it.length <= MAX_LENGTH }
    } ?: throw KiiroException("圖片內容太複雜,請換一張")
}
