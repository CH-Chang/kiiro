package app.kiiro.data

import app.kiiro.data.session.normalizeServerUrl
import org.junit.Assert.assertEquals
import org.junit.Assert.assertThrows
import org.junit.Test

class ServerAddressTest {
    @Test
    fun addsSchemeAndKeepsOnlyTheOrigin() {
        assertEquals("https://ledger.example.com", normalizeServerUrl(" Ledger.example.com/cards?x=1 "))
        assertEquals("https://ledger.example.com", normalizeServerUrl("https://ledger.example.com:443"))
        assertEquals("https://ledger.example.com:8443", normalizeServerUrl("ledger.example.com:8443"))
    }

    @Test
    fun rejectsUnsafeAddresses() {
        for (address in listOf("", "http://ledger.example.com", "https://user@ledger.example.com", "a b")) {
            assertThrows(KiiroException::class.java) { normalizeServerUrl(address) }
        }
    }
}
