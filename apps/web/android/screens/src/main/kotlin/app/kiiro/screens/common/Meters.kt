package app.kiiro.screens.common

import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import app.kiiro.design.Kiiro
import app.kiiro.design.growWidth

private const val SEGMENTS = 20

@Composable
fun SegmentMeter(value: Double, limit: Double, modifier: Modifier = Modifier, warns: Boolean = false) {
    val colors = Kiiro.colors
    val share = (value / limit).coerceIn(0.0, 1.0).toFloat()
    val fill = if (warns && share >= 1f) colors.danger else colors.ink
    Canvas(modifier.fillMaxWidth().height(12.dp).growWidth()) {
        val step = size.width / SEGMENTS
        val width = step - 2.dp.toPx()
        val end = size.width * share
        repeat(SEGMENTS) { index ->
            val start = index * step
            drawRect(colors.line, Offset(start, 0f), Size(width, size.height))
            val filled = (end - start).coerceIn(0f, width)
            if (filled > 0f) drawRect(fill, Offset(start, 0f), Size(filled, size.height))
        }
    }
}

@Composable
fun ShareBar(share: Double, modifier: Modifier = Modifier, height: Dp = 6.dp, grows: Boolean = true) {
    val width by animateFloatAsState(if (share.isFinite()) share.coerceIn(0.0, 1.0).toFloat() else 0f, tween(700), label = "share")
    Box(modifier.fillMaxWidth().height(height).background(Kiiro.colors.line)) {
        val motion = if (grows) Modifier.growWidth() else Modifier
        Spacer(motion.fillMaxWidth(width).fillMaxHeight().background(Kiiro.colors.ink))
    }
}
