package app.kiiro.data.nearby

import app.kiiro.data.model.Channel
import app.kiiro.data.settings.Visit
import kotlin.math.asin
import kotlin.math.cos
import kotlin.math.min
import kotlin.math.pow
import kotlin.math.sin
import kotlin.math.sqrt

private const val RADIUS = 100.0
private const val MAX_ALLOWANCE = 100.0
private const val MINIMUM_VISITS = 2
private const val EARTH_RADIUS = 6_371_000.0
private val spaces = Regex("\\s")

data class Position(val latitude: Double, val longitude: Double, val accuracy: Double)

data class NearbyChannels(val channels: List<Channel> = emptyList(), val fromGoogle: Boolean = false)

private data class Visited(val channel: Channel, val count: Int, val closest: Double)

private fun half(degrees: Double) = sin(Math.toRadians(degrees) / 2).pow(2)

fun distanceBetween(fromLatitude: Double, fromLongitude: Double, toLatitude: Double, toLongitude: Double): Double {
    val scale = cos(Math.toRadians(fromLatitude)) * cos(Math.toRadians(toLatitude))
    val chord = half(toLatitude - fromLatitude) + scale * half(toLongitude - fromLongitude)
    return 2 * EARTH_RADIUS * asin(sqrt(min(1.0, chord)))
}

fun findVisitedChannels(
    position: Position,
    visits: List<Visit>,
    channels: List<Channel>,
    leastVisits: Int = MINIMUM_VISITS,
): List<Channel> {
    val reach = RADIUS + min(position.accuracy, MAX_ALLOWANCE)
    val distances = visits
        .groupBy({ it.channelId }) { distanceBetween(position.latitude, position.longitude, it.latitude, it.longitude) }
        .mapValues { (_, values) -> values.filter { it <= reach } }
    return channels
        .mapNotNull { channel ->
            val near = distances[channel.id].orEmpty()
            if (near.size < leastVisits || near.isEmpty()) null else Visited(channel, near.size, near.min())
        }
        .sortedWith(compareByDescending<Visited> { it.count }.thenBy { it.closest })
        .map { it.channel }
}

private fun compact(text: String) = text.lowercase().replace(spaces, "")

fun findChannelsByPlace(places: List<String>, channels: List<Channel>): List<Channel> {
    val known = channels
        .map { it to compact(it.name) }
        .filter { (_, name) -> name.length > 1 }
        .sortedByDescending { (_, name) -> name.length }
    return places.map(::compact).mapNotNull { place -> known.find { (_, name) -> name in place }?.first }.distinct()
}
