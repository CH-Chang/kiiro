package app.kiiro.design

import androidx.compose.animation.core.RepeatMode
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.size
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.drawWithCache
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.BlendMode
import androidx.compose.ui.graphics.ImageBitmap
import androidx.compose.ui.graphics.ImageShader
import androidx.compose.ui.graphics.ShaderBrush
import androidx.compose.ui.graphics.TileMode
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.platform.LocalResources
import androidx.compose.ui.res.imageResource
import androidx.compose.ui.unit.dp

fun Modifier.paper(texture: ImageBitmap, palette: Palette) = drawWithCache {
    val shader = ImageShader(texture, TileMode.Repeated, TileMode.Repeated).apply {
        val scale = 240.dp.toPx() / texture.width
        setLocalMatrix(android.graphics.Matrix().apply { setScale(scale, scale) })
    }
    val brush = ShaderBrush(shader)
    onDrawBehind {
        drawRect(palette.paper)
        drawRect(brush, blendMode = BlendMode.Multiply)
    }
}

private data class Slip(val x: Int, val size: Int, val time: Int, val start: Int, val sway: Int, val marked: Boolean = false)

private val slips = listOf(
    Slip(4, 34, 46, 8, 60),
    Slip(13, 20, 62, 41, -40, marked = true),
    Slip(24, 46, 54, 27, 50),
    Slip(35, 26, 70, 60, -70),
    Slip(47, 38, 58, 14, 40),
    Slip(56, 22, 50, 36, -50, marked = true),
    Slip(67, 42, 66, 50, 70),
    Slip(77, 28, 48, 21, -60),
    Slip(87, 36, 60, 3, -40),
    Slip(95, 22, 56, 46, -80, marked = true),
)

@Composable
fun PaperBackground(modifier: Modifier = Modifier, content: @Composable () -> Unit) {
    val palette = Kiiro.colors
    val resources = LocalResources.current
    val texture = remember(palette.isDark) {
        ImageBitmap.imageResource(resources, if (palette.isDark) R.drawable.paper_dark else R.drawable.paper_light)
    }
    Box(modifier.fillMaxSize().paper(texture, palette)) {
        if (LocalIdleMotion.current) DriftingPaper()
        content()
    }
}

@Composable
private fun DriftingPaper() = BoxWithConstraints(Modifier.fillMaxSize()) {
    for (slip in slips) DriftingSlip(slip, Modifier.offset(x = maxWidth * slip.x / 100))
}

@Composable
private fun DriftingSlip(slip: Slip, modifier: Modifier) {
    val colors = Kiiro.colors
    val floating by loop(slip.time * 1_000, delay = -slip.start * 1_000)
    val tumbling by loop(slip.time * 333, delay = -slip.start * 1_000, easing = Motion.EaseInOut, mode = RepeatMode.Reverse)
    BoxWithConstraints(modifier.fillMaxSize()) {
        val height = constraints.maxHeight
        Canvas(
            Modifier
                .size(slip.size.dp, if (slip.marked) 5.dp else (slip.size * 1.45f).dp)
                .graphicsLayer {
                    val half = floating * 2
                    translationX = slip.sway.dp.toPx() * (if (half < 1) half else 2 - half)
                    translationY = height * (if (half < 1) 1.1f - 0.65f * half else 0.45f - 0.65f * (half - 1))
                    cameraDistance = 8f
                    rotationX = -47f + 62f * tumbling
                    rotationY = -19f + 74f * tumbling
                    rotationZ = -14f + 36f * tumbling
                },
        ) {
            if (slip.marked) {
                drawRect(colors.marker, alpha = 0.75f)
                return@Canvas
            }
            val rule = 1.dp.toPx()
            drawRect(colors.surface, alpha = 0.8f)
            drawRect(colors.ink, alpha = 0.16f, style = Stroke(rule))
            val left = size.width * 0.22f
            drawRect(colors.ink, Offset(left, size.height * 0.24f), Size(size.width * 0.56f, rule), alpha = 0.2f)
            drawRect(colors.ink, Offset(left, size.height * 0.42f), Size(size.width * 0.36f, rule), alpha = 0.14f)
            drawRect(colors.marker, Offset(left, size.height * 0.74f), Size(size.width * 0.44f, 4.dp.toPx()), alpha = 0.9f)
        }
    }
}
