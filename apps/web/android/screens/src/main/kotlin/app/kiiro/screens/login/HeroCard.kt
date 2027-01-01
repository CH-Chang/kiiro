package app.kiiro.screens.login

import android.animation.ValueAnimator
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.LinearGradient
import android.graphics.Matrix
import android.graphics.Paint
import android.graphics.Path
import android.graphics.PorterDuff
import android.graphics.PorterDuffColorFilter
import android.graphics.Shader
import android.graphics.Typeface
import androidx.compose.foundation.gestures.detectTapGestures
import androidx.compose.foundation.layout.Spacer
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.withFrameNanos
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.drawscope.DrawScope
import androidx.compose.ui.graphics.drawscope.drawIntoCanvas
import androidx.compose.ui.graphics.nativeCanvas
import androidx.compose.ui.graphics.toArgb
import androidx.compose.ui.input.pointer.PointerEventPass
import androidx.compose.ui.input.pointer.pointerInput
import androidx.core.graphics.createBitmap
import androidx.core.graphics.withMatrix
import kotlin.math.PI
import kotlin.math.exp
import kotlin.math.max
import kotlin.math.sin
import kotlin.math.tan

private const val CARD_WIDTH = 3.37f * 1.18f
private const val CARD_HEIGHT = 2.125f * 1.18f
private const val CARD_DEPTH = 0.075f * 1.18f
private const val SLICES = 5
private const val PRINT_WIDTH = 1348
private const val PRINT_HEIGHT = 850
private const val DRAW_SECONDS = 1.8f
private const val RIBBON_WIDTH = 0.15f
private val marker = Color(0xFFFFD21F)
private val plastic = Color(0xFF1B1B1D)

private class HeroState(var elapsed: Float) {
    var spin = 0f
    var spinTarget = 0f
    var tiltX = 0f
    var tiltY = 0f
    var targetX = 0f
    var targetY = 0f

    fun advance(seconds: Float) {
        val ease = 1 - exp(-seconds * 5)
        elapsed += seconds
        spin += (spinTarget - spin) * ease
        tiltX += (targetY * 0.3f - tiltX) * ease
        tiltY += (targetX * 0.45f - tiltY) * ease
    }
}

private fun createFace(): Bitmap {
    val bitmap = createBitmap(PRINT_WIDTH, PRINT_HEIGHT)
    val canvas = Canvas(bitmap)
    val paint = Paint(Paint.ANTI_ALIAS_FLAG)
    val corner = PRINT_WIDTH * 0.16f / 3.37f
    paint.color = plastic.toArgb()
    canvas.drawRoundRect(0f, 0f, PRINT_WIDTH.toFloat(), PRINT_HEIGHT.toFloat(), corner, corner, paint)
    paint.color = marker.toArgb()
    val stroke = Path().apply {
        moveTo(92f, 642f)
        lineTo(812f, 622f)
        lineTo(800f, 716f)
        lineTo(80f, 732f)
        close()
    }
    canvas.drawPath(stroke, paint)
    paint.typeface = Typeface.DEFAULT_BOLD
    paint.color = 0xFFFEFEFC.toInt()
    paint.textSize = 124f
    canvas.drawText("KIIRO", 100f, 200f, paint)
    paint.color = Color.Black.toArgb()
    paint.textSize = 78f
    canvas.drawText("每一筆都省下來", 116f, 702f, paint)
    paint.color = 0xFFC9B46A.toInt()
    canvas.drawRoundRect(104f, 330f, 272f, 458f, 24f, 24f, paint)
    paint.color = plastic.toArgb()
    paint.style = Paint.Style.STROKE
    paint.strokeWidth = 5f
    canvas.drawRect(160f, 330f, 216f, 458f, paint)
    return bitmap
}

@Composable
fun HeroCard(idleMotion: Boolean, modifier: Modifier = Modifier) {
    val moving = remember(idleMotion) { idleMotion && ValueAnimator.areAnimatorsEnabled() }
    val scene = remember(moving) { HeroScene(createFace(), createRibbon(), HeroState(if (moving) 0f else DRAW_SECONDS)) }
    val frame = remember { mutableIntStateOf(0) }
    LaunchedEffect(scene) {
        if (!moving) return@LaunchedEffect
        var last = withFrameNanos { it }
        while (true) {
            withFrameNanos { now ->
                scene.state.advance(((now - last) / 1e9f).coerceAtMost(0.05f))
                last = now
                frame.intValue++
            }
        }
    }
    Spacer(
        modifier
            .pointerInput(scene) {
                awaitPointerEventScope {
                    while (true) {
                        val position = awaitPointerEvent(PointerEventPass.Initial).changes.first().position
                        scene.state.targetX = position.x / size.width * 2 - 1
                        scene.state.targetY = position.y / size.height * 2 - 1
                    }
                }
            }
            .pointerInput(scene) { detectTapGestures { scene.state.spinTarget += 2 * PI.toFloat() } }
            .drawBehind {
                frame.intValue
                scene.draw(this)
            },
    )
}

private class HeroScene(private val face: Bitmap, private val ribbon: List<Point3>, val state: HeroState) {
    private val matrix = Matrix()
    private val paint = Paint(Paint.ANTI_ALIAS_FLAG or Paint.FILTER_BITMAP_FLAG)
    private val edge = Paint(Paint.ANTI_ALIAS_FLAG or Paint.FILTER_BITMAP_FLAG).apply {
        colorFilter = PorterDuffColorFilter(0xFF3A3A3F.toInt(), PorterDuff.Mode.SRC_IN)
    }
    private val source = floatArrayOf(0f, 0f, PRINT_WIDTH.toFloat(), 0f, PRINT_WIDTH.toFloat(), PRINT_HEIGHT.toFloat(), 0f, PRINT_HEIGHT.toFloat())
    private val target = FloatArray(8)

    fun draw(scope: DrawScope) = with(scope) {
        val distance = max(8.2f, 9.8f * size.height / size.width)
        val focal = size.height / 2 / tan(16f * PI.toFloat() / 180)
        val project = { point: Point3 ->
            val scale = focal / (distance - point.z)
            Offset(center.x + point.x * scale, center.y - point.y * scale)
        }
        val time = state.elapsed
        val place = { point: Point3 ->
            point.rotated(-0.18f + sin(time * 0.7f) * 0.05f, -0.42f + state.spin + sin(time * 0.5f) * 0.12f, 0.1f)
                .plus(Point3(0f, sin(time * 0.9f) * 0.07f, 0f))
                .rotated(state.tiltX, state.tiltY, 0f)
        }
        val middle = place(Point3(0f, 0f, 0f))
        val normal = place(Point3(0f, 0f, 1f)) - middle
        val eye = Point3(0f, 0f, distance)
        val facesFront = (normal dot (eye - middle)) > 0
        val towardEye = if (facesFront) normal else normal * -1f

        val drawn = 1 - (1 - (time / DRAW_SECONDS).coerceAtMost(1f)).let { it * it * it }
        val visible = ribbon.take((ribbon.size * drawn).toInt()).map { it.rotated(state.tiltX, state.tiltY, 0f) }
        drawRibbon(visible, project, focal, distance) { (towardEye dot (it - middle)) < 0 }
        drawIntoCanvas { canvas ->
            for (slice in 0..SLICES) {
                val depth = CARD_DEPTH * slice / SLICES * if (facesFront) 1 else -1
                val isFace = slice == SLICES
                val left = if (facesFront) -CARD_WIDTH / 2 else CARD_WIDTH / 2
                val corners = listOf(
                    Point3(left, CARD_HEIGHT / 2, depth),
                    Point3(-left, CARD_HEIGHT / 2, depth),
                    Point3(-left, -CARD_HEIGHT / 2, depth),
                    Point3(left, -CARD_HEIGHT / 2, depth),
                )
                corners.forEachIndexed { index, corner ->
                    val (x, y) = project(place(corner))
                    target[index * 2] = x
                    target[index * 2 + 1] = y
                }
                matrix.setPolyToPoly(source, 0, target, 0, 4)
                canvas.nativeCanvas.drawBitmap(face, matrix, if (isFace) paint else edge)
            }
            shine(canvas.nativeCanvas, normal)
        }
        drawRibbon(visible, project, focal, distance) { (towardEye dot (it - middle)) >= 0 }
    }

    private fun shine(canvas: Canvas, normal: Point3) {
        val position = PRINT_WIDTH * (0.5f + normal.x * 1.4f)
        val reach = PRINT_WIDTH * 0.35f
        val gloss = Paint(Paint.ANTI_ALIAS_FLAG)
        gloss.shader = LinearGradient(
            position - reach, 0f, position + reach, PRINT_HEIGHT * 0.6f,
            intArrayOf(0x00FFFFFF, 0x1AB4DCFF, 0x40FFFFFF, 0x1AFFC8F0, 0x00FFFFFF),
            null,
            Shader.TileMode.CLAMP,
        )
        val corner = PRINT_WIDTH * 0.16f / 3.37f
        canvas.withMatrix(matrix) { drawRoundRect(0f, 0f, PRINT_WIDTH.toFloat(), PRINT_HEIGHT.toFloat(), corner, corner, gloss) }
    }

    private fun DrawScope.drawRibbon(
        points: List<Point3>,
        project: (Point3) -> Offset,
        focal: Float,
        distance: Float,
        belongs: (Point3) -> Boolean,
    ) = points.zipWithNext { from, to ->
        if (belongs(from)) drawLine(marker, project(from), project(to), RIBBON_WIDTH * focal / (distance - from.z), StrokeCap.Round)
    }
}
