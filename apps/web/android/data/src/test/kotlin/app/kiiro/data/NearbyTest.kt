package app.kiiro.data

import app.kiiro.data.model.Channel
import app.kiiro.data.nearby.Position
import app.kiiro.data.nearby.distanceBetween
import app.kiiro.data.nearby.findChannelsByPlace
import app.kiiro.data.nearby.findVisitedChannels
import app.kiiro.data.settings.Visit
import org.junit.Assert.assertEquals
import org.junit.Test

private const val LATITUDE = 25.034
private const val LONGITUDE = 121.5645

class NearbyTest {
    private val channels = listOf(Channel("store", "", "街角 超商"), Channel("cafe", "", "街角"), Channel("x", "", "A"))

    private fun north(meters: Int) = LATITUDE + meters / 111_195.0

    private fun visit(channelId: String, meters: Int) = Visit(channelId, north(meters), LONGITUDE, 0)

    private fun find(vararg visits: Visit, accuracy: Double = 10.0, known: List<Channel> = channels) =
        findVisitedChannels(Position(LATITUDE, LONGITUDE, accuracy), visits.toList(), known).firstOrNull()?.id

    @Test
    fun measuresDistanceOnTheGlobe() {
        assertEquals(0.0, distanceBetween(LATITUDE, LONGITUDE, LATITUDE, LONGITUDE), 0.0)
        assertEquals(250.0, distanceBetween(LATITUDE, LONGITUDE, north(250), LONGITUDE), 0.5)
        assertEquals(294_900.0, distanceBetween(25.0478, 121.517, 22.6394, 120.3025), 5_000.0)
    }

    @Test
    fun needsTwoVisitsWithinReach() {
        assertEquals(null, find(visit("store", 20)))
        assertEquals("store", find(visit("store", 20), visit("store", 90)))
        assertEquals(null, find(visit("store", 20), visit("store", 150)))
    }

    @Test
    fun allowsForPoorAccuracyUpToALimit() {
        assertEquals("store", find(visit("store", 150), visit("store", 160), accuracy = 80.0))
        assertEquals(null, find(visit("store", 230), visit("store", 230), accuracy = 5_000.0))
    }

    @Test
    fun prefersTheMostVisitedThenTheClosest() {
        val visits = arrayOf(visit("store", 60), visit("store", 70), visit("cafe", 10), visit("cafe", 20))
        assertEquals("cafe", find(*visits))
        assertEquals("store", find(*visits, visit("store", 80)))
        assertEquals("store", find(*visits, known = channels.take(1)))
    }

    @Test
    fun matchesPlacesToTheMostSpecificChannel() {
        val places = listOf("陌生小店", "街角超商 信義門市", "街角咖啡", "街角超商")
        assertEquals(listOf("store", "cafe"), findChannelsByPlace(places, channels).map { it.id })
        assertEquals(emptyList<Channel>(), findChannelsByPlace(listOf("A 棟大樓"), channels))
    }
}
