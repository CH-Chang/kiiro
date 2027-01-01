package app.kiiro.design

import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.CubicBezierEasing
import androidx.compose.animation.core.LinearEasing
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.keyframes
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.width
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clipToBounds
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.drawscope.clipRect
import androidx.compose.ui.graphics.drawscope.scale
import androidx.compose.ui.graphics.vector.PathParser
import androidx.compose.ui.unit.dp
import kotlinx.coroutines.coroutineScope
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch

private val runEasing = CubicBezierEasing(0.05f, 0.75f, 0.1f, 1f)
private val finishEasing = CubicBezierEasing(0.5f, 0f, 1f, 0.6f)
private val strokeEasing = CubicBezierEasing(0.3f, 0.7f, 0.1f, 1f)

@Composable
fun ProgressRibbon(active: Boolean, startDelay: Long, modifier: Modifier = Modifier) {
    val width = remember { Animatable(0f) }
    val alpha = remember { Animatable(1f) }
    var visible by remember { mutableStateOf(false) }
    LaunchedEffect(active) {
        if (active) {
            delay(startDelay)
            visible = true
            alpha.snapTo(1f)
            width.snapTo(0f)
            width.animateTo(0.92f, tween(9_000, easing = runEasing))
        } else if (visible) {
            coroutineScope {
                launch { width.animateTo(1f, tween(180, easing = finishEasing)) }
                alpha.animateTo(0f, tween(220, 180))
            }
            visible = false
        }
    }
    if (!visible) return
    val marker = Kiiro.colors.marker
    val shift by rememberInfiniteTransition(label = "ribs").animateFloat(
        initialValue = 0f,
        targetValue = 1f,
        animationSpec = infiniteRepeatable(tween(900, easing = LinearEasing)),
        label = "ribs",
    )
    Canvas(modifier.clipToBounds()) {
        val end = size.width * width.value
        drawRect(marker, size = Size(end, size.height), alpha = alpha.value)
        clipRect(right = end) {
            val gap = 27.7.dp.toPx()
            val rib = 10.6.dp.toPx()
            val slant = size.height * 0.364f
            var x = -shift * gap
            while (x < end) {
                val path = Path().apply {
                    moveTo(x + slant, 0f)
                    lineTo(x + slant + rib, 0f)
                    lineTo(x + rib, size.height)
                    lineTo(x, size.height)
                    close()
                }
                drawPath(path, Color.White, alpha = 0.45f * alpha.value)
                x += gap
            }
        }
    }
}

private val markerStroke = PathParser().parsePathString("M26,59.5L82.5,54V69.5L26,75z").toPath()
private val letter = PathParser().parsePathString("M38,32H47.5V54L63,32H74.5L58.2,54.2L76,76H64L52,60.5L47.5,66.5V76H38z").toPath()

@Composable
fun BrandMark(modifier: Modifier = Modifier, moving: Boolean = false) {
    val colors = Kiiro.colors
    val stroke = if (moving) {
        rememberInfiniteTransition(label = "brand").animateFloat(
            initialValue = 0f,
            targetValue = 2f,
            animationSpec = infiniteRepeatable(
                keyframes {
                    durationMillis = 1_500
                    0f at 0 using strokeEasing
                    1f at 750
                    1f at 975 using strokeEasing
                },
            ),
            label = "brand",
        )
    } else {
        remember { mutableFloatStateOf(1f) }
    }
    Canvas(modifier.width(96.dp).aspectRatio(60f / 48f)) {
        val unit = size.width / 60f
        scale(unit, unit, Offset.Zero) {
            drawContext.transform.translate(-24f, -30f)
            val left = 26f + 56.5f * (stroke.value - 1).coerceAtLeast(0f)
            val right = 26f + 56.5f * stroke.value.coerceAtMost(1f)
            clipRect(left, 30f, right, 78f) { drawPath(markerStroke, colors.marker) }
            drawPath(letter, colors.ink)
        }
    }
}
