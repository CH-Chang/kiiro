package app.kiiro.design

import android.content.Context
import android.content.pm.ApplicationInfo
import android.content.pm.PackageManager
import androidx.compose.foundation.LocalIndication
import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.Immutable
import androidx.compose.runtime.ReadOnlyComposable
import androidx.compose.runtime.remember
import androidx.compose.runtime.staticCompositionLocalOf
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.googlefonts.Font
import androidx.compose.ui.text.googlefonts.GoogleFont
import androidx.compose.ui.text.style.LineHeightStyle
import androidx.compose.ui.unit.TextUnit
import androidx.compose.ui.unit.sp

@Immutable
data class Palette(
    val paper: Color,
    val surface: Color,
    val sunken: Color,
    val line: Color,
    val ink: Color,
    val muted: Color,
    val danger: Color,
    val isDark: Boolean,
) {
    val marker = Color(0xFFFFD21F)
    val onMarker = Color(0xFF191A1C)
}

private val lightPalette = Palette(
    paper = Color(0xFFFDFDFB),
    surface = Color(0xFFFFFFFF),
    sunken = Color(0xFFF3F3F0),
    line = Color(0xFFDDDDD9),
    ink = Color(0xFF191A1C),
    muted = Color(0xFF5D5F63),
    danger = Color(0xFFB0261E),
    isDark = false,
)

private val darkPalette = Palette(
    paper = Color(0xFF19191B),
    surface = Color(0xFF1F1F22),
    sunken = Color(0xFF2A2A2E),
    line = Color(0xFF3A3A40),
    ink = Color(0xFFF0EFEB),
    muted = Color(0xFFA8A7A3),
    danger = Color(0xFFFF8A80),
    isDark = true,
)

private val centered = LineHeightStyle(LineHeightStyle.Alignment.Center, LineHeightStyle.Trim.None)

private fun textStyle(size: Double, lineHeight: TextUnit) =
    TextStyle(fontSize = size.sp, lineHeight = lineHeight, lineHeightStyle = centered, fontFeatureSettings = "tnum")

@Immutable
data class Typography(
    val xs: TextStyle = textStyle(11.0, 16.sp),
    val sm: TextStyle = textStyle(13.0, 20.sp),
    val base: TextStyle = textStyle(14.0, 22.sp),
    val lg: TextStyle = textStyle(16.0, 24.sp),
    val xl: TextStyle = textStyle(18.0, 26.sp),
    val x2l: TextStyle = textStyle(21.0, 28.sp),
    val x3l: TextStyle = textStyle(26.0, 34.sp),
    val x4l: TextStyle = textStyle(32.0, 40.sp),
    val figures: FontFamily = FontFamily.Default,
) {
    fun figure(style: TextStyle) = style.copy(fontFamily = figures, fontWeight = Bold)

    companion object {
        val Bold = FontWeight.SemiBold
    }
}

private const val FONT_PROVIDER = "com.google.android.gms.fonts"
private const val FONT_PACKAGE = "com.google.android.gms"

private fun figureFont(context: Context): FontFamily {
    val certificates = systemCertificates(context) ?: return FontFamily.Default
    val provider = GoogleFont.Provider(FONT_PROVIDER, FONT_PACKAGE, certificates)
    val barlow = GoogleFont("Barlow Semi Condensed")
    return FontFamily(listOf(FontWeight.Medium, FontWeight.SemiBold).map { Font(barlow, provider, it) })
}

@Suppress("DEPRECATION")
private fun systemCertificates(context: Context): List<List<ByteArray>>? = try {
    val info = context.packageManager.getPackageInfo(FONT_PACKAGE, PackageManager.GET_SIGNATURES)
    val isSystem = (info.applicationInfo?.flags ?: 0) and ApplicationInfo.FLAG_SYSTEM != 0
    info.signatures?.takeIf { isSystem }?.let { signatures -> listOf(signatures.map { it.toByteArray() }) }
} catch (_: PackageManager.NameNotFoundException) {
    null
}

private val LocalPalette = staticCompositionLocalOf { lightPalette }
private val LocalTypography = staticCompositionLocalOf { Typography() }
internal val LocalIdleMotion = staticCompositionLocalOf { true }

object Kiiro {
    val colors: Palette
        @Composable @ReadOnlyComposable get() = LocalPalette.current
    val type: Typography
        @Composable @ReadOnlyComposable get() = LocalTypography.current
}

@Composable
fun KiiroTheme(dark: Boolean = isSystemInDarkTheme(), idleMotion: Boolean = true, content: @Composable () -> Unit) {
    val context = LocalContext.current.applicationContext
    val typography = remember { Typography(figures = figureFont(context)) }
    val palette = if (dark) darkPalette else lightPalette
    CompositionLocalProvider(
        LocalPalette provides palette,
        LocalIndication provides remember(palette) { Ripple(palette.ink) },
        LocalTypography provides typography,
        LocalIdleMotion provides idleMotion,
        content = content,
    )
}
