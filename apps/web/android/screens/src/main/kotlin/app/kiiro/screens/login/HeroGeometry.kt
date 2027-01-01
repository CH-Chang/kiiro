package app.kiiro.screens.login

import kotlin.math.cos
import kotlin.math.pow
import kotlin.math.sin
import kotlin.math.sqrt

internal data class Point3(val x: Float, val y: Float, val z: Float) {
    operator fun plus(other: Point3) = Point3(x + other.x, y + other.y, z + other.z)
    operator fun minus(other: Point3) = Point3(x - other.x, y - other.y, z - other.z)
    operator fun times(scale: Float) = Point3(x * scale, y * scale, z * scale)

    infix fun dot(other: Point3) = x * other.x + y * other.y + z * other.z

    val length get() = sqrt(this dot this)

    fun rotated(x: Float, y: Float, z: Float) = turnedZ(z).turnedY(y).turnedX(x)

    private fun turnedX(angle: Float) = Point3(x, y * cos(angle) - z * sin(angle), y * sin(angle) + z * cos(angle))
    private fun turnedY(angle: Float) = Point3(x * cos(angle) + z * sin(angle), y, -x * sin(angle) + z * cos(angle))
    private fun turnedZ(angle: Float) = Point3(x * cos(angle) - y * sin(angle), x * sin(angle) + y * cos(angle), z)
}

private val controls = listOf(
    Point3(-3.4f, -1.5f, -1.2f),
    Point3(-1.4f, -1.55f, 0.9f),
    Point3(1.9f, -0.7f, 0.8f),
    Point3(2.2f, 0.9f, -0.7f),
    Point3(-0.6f, 1.5f, -0.9f),
    Point3(-2.5f, 0.75f, 0.2f),
    Point3(-2.1f, 1.75f, 0.7f),
    Point3(2.6f, 1.75f, -0.4f),
)

private const val SAMPLES_PER_SPAN = 32

internal fun createRibbon(): List<Point3> {
    val first = controls[0] * 2f - controls[1]
    val last = controls.last() * 2f - controls[controls.lastIndex - 1]
    val points = listOf(first) + controls + last
    return (1 until points.size - 2).flatMap { index ->
        List(SAMPLES_PER_SPAN) { centripetal(points, index, it / SAMPLES_PER_SPAN.toFloat()) }
    } + controls.last()
}

private fun centripetal(points: List<Point3>, index: Int, progress: Float): Point3 {
    val (a, b, c, d) = points.subList(index - 1, index + 3)
    val before = (b - a).length.pow(0.5f)
    val span = (c - b).length.pow(0.5f)
    val after = (d - c).length.pow(0.5f)
    val leaving = ((b - a) * (1 / before) - (c - a) * (1 / (before + span)) + (c - b) * (1 / span)) * span
    val arriving = ((c - b) * (1 / span) - (d - b) * (1 / (span + after)) + (d - c) * (1 / after)) * span
    val square = progress * progress
    val cube = square * progress
    return b * (2 * cube - 3 * square + 1) + leaving * (cube - 2 * square + progress) +
        c * (-2 * cube + 3 * square) + arriving * (cube - square)
}
