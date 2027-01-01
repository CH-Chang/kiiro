package app.kiiro.screens.common

import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.CubicBezierEasing
import androidx.compose.animation.core.LinearEasing
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.drawscope.rotate
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.hapticfeedback.HapticFeedbackType
import androidx.compose.ui.platform.LocalHapticFeedback
import androidx.compose.ui.unit.dp
import app.kiiro.design.Corner
import app.kiiro.design.Kiiro
import app.kiiro.design.Text
import app.kiiro.design.formatAmount
import kotlin.random.Random
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch

private const val STROKES = 18
internal const val PAGE_TRANSITION = 420L
private const val MESSAGE_TIME = 1_700
private val burst = CubicBezierEasing(0.16f, 1f, 0.3f, 1f)

private data class Stroke(val angle: Float, val distance: Float, val marked: Boolean)

private fun between(progress: Float, vararg frames: Pair<Float, Float>): Float {
    val next = frames.indexOfFirst { it.first >= progress }.coerceAtLeast(1)
    val (start, from) = frames[next - 1]
    val (end, to) = frames[next]
    return from + (to - from) * ((progress - start) / (end - start)).coerceIn(0f, 1f)
}

@Composable
fun Celebration(reward: Double, onEnd: () -> Unit) {
    val colors = Kiiro.colors
    val haptics = LocalHapticFeedback.current
    val strokes = remember {
        List(STROKES) { Stroke(it * 360f / STROKES + Random.nextFloat() * 14, 130 + Random.nextFloat() * 150, it % 3 != 0) }
    }
    val spread = remember { Animatable(0f) }
    val message = remember { Animatable(0f) }
    LaunchedEffect(Unit) {
        delay(PAGE_TRANSITION)
        haptics.performHapticFeedback(HapticFeedbackType.Confirm)
        launch { spread.animateTo(1f, tween(1_000, easing = burst)) }
        message.animateTo(1f, tween(MESSAGE_TIME, easing = LinearEasing))
        onEnd()
    }
    Box(Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
        Canvas(Modifier.fillMaxSize()) {
            val progress = spread.value
            if (progress == 0f || progress == 1f) return@Canvas
            val length = between(progress, 0f to 0f, 0.45f to 1f, 1f to 0f) * 56.dp.toPx()
            for (stroke in strokes) {
                val distance = between(progress, 0f to 20f, 0.45f to stroke.distance, 1f to stroke.distance * 1.35f).dp.toPx()
                rotate(stroke.angle) {
                    drawRect(
                        color = if (stroke.marked) colors.marker else colors.ink,
                        topLeft = Offset(center.x + distance - length / 2, center.y - 4.dp.toPx()),
                        size = Size(length, 8.dp.toPx()),
                        alpha = between(progress, 0f to 1f, 0.45f to 1f, 1f to 0f),
                    )
                }
            }
        }
        Text(
            "省下 $${formatAmount(reward)}",
            Modifier
                .graphicsLayer {
                    val progress = message.value
                    alpha = between(progress, 0f to 0f, 0.18f to 1f, 0.8f to 1f, 1f to 0f)
                    val scale = between(progress, 0f to 0.4f, 0.18f to 1.08f, 0.8f to 1f, 1f to 1f)
                    scaleX = scale
                    scaleY = scale
                    rotationZ = between(progress, 0f to -8f, 0.18f to -3f, 1f to -3f)
                    translationY = between(progress, 0f to 0f, 0.8f to 0f, 1f to -24f).dp.toPx()
                }
                .background(colors.marker, Corner)
                .padding(horizontal = 24.dp, vertical = 12.dp),
            Kiiro.type.figure(Kiiro.type.x3l),
            colors.onMarker,
        )
    }
}
