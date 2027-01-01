package app.kiiro.screens

import androidx.navigation3.runtime.NavBackStack
import androidx.navigation3.runtime.NavKey
import app.kiiro.screens.navigation.Navigator
import app.kiiro.screens.navigation.Route
import app.kiiro.screens.navigation.Tab
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class NavigatorTest {
    private val navigator = Navigator(NavBackStack<NavKey>(Route.Calendar))

    @Test
    fun goesBackThroughVisitedPages() {
        navigator.show(Tab.Cards)
        navigator.show(Tab.Ledgers)
        navigator.open(Route.Report)
        navigator.back()
        assertEquals(Route.Ledgers, navigator.current)
        navigator.back()
        assertEquals(Route.Cards(), navigator.current)
        navigator.back()
        assertTrue(navigator.isHome)
    }

    @Test
    fun returningToTheCalendarEndsTheHistory() {
        navigator.show(Tab.Cards)
        navigator.open(Route.Record())
        navigator.finishRecording()
        assertEquals(listOf<NavKey>(Route.Calendar), navigator.stack.toList())
        assertFalse(navigator.isForward)
    }

    @Test
    fun ignoresTheCurrentPage() {
        navigator.show(Tab.Cards)
        navigator.show(Tab.Cards)
        assertEquals(2, navigator.stack.size)
    }
}
