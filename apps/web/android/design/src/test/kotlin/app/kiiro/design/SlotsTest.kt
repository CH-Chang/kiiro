package app.kiiro.design

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class SlotsTest {
    private val slots = Slots<String>()

    private fun update(vararg items: String) = slots.update(items.toList()) { it }

    @Test
    fun showsTheFirstItemsWithoutAnimating() {
        assertTrue(update("a", "b").all { it.visibility.currentState && it.visibility.targetState })
    }

    @Test
    fun animatesAddedItemsInPlace() {
        update("a", "c")
        val slots = update("a", "b", "c")
        assertEquals(listOf("a", "b", "c"), slots.map { it.key })
        assertFalse(slots[1].visibility.currentState)
        assertTrue(slots[1].visibility.targetState)
    }

    @Test
    fun keepsRemovedItemsInPlaceWhileTheyLeave() {
        update("a", "b", "c")
        val slots = update("a", "c")
        assertEquals(listOf("a", "b", "c"), slots.map { it.key })
        assertEquals(listOf(true, false, true), slots.map { it.visibility.targetState })
    }

    @Test
    fun dropsItemsThatHaveLeft() {
        update("a")
        update("a", "b")
        assertEquals(listOf("a"), update("a").map { it.key })
    }

    @Test
    fun updatesKeptItems() {
        val numbered = Slots<Pair<Int, String>>()
        numbered.update(listOf(1 to "old")) { it.first }
        assertEquals("new", numbered.update(listOf(1 to "new")) { it.first }.single().item.second)
    }
}
