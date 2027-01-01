package app.kiiro.screens

import app.kiiro.data.session.DataSource
import app.kiiro.data.settings.ConnectionMode
import app.kiiro.data.settings.Settings
import app.kiiro.screens.settings.securitySummary
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class SettingsTest {
    @Test
    fun summarisesOnlyAvailableProtections() {
        assertEquals("兩步驟驗證、Passkey、App 鎖、截圖、卡片資料", securitySummary(DataSource.Server))
        assertEquals("App 鎖、截圖、卡片資料", securitySummary(DataSource.Drive))
    }

    @Test
    fun asksForAConnectionAfterDisconnecting() {
        val connected = Settings(serverUrl = "https://ledger.example.com")
        assertFalse(connected.needsConnection)
        assertTrue(connected.copy(disconnected = true).needsConnection)
        assertTrue(connected.copy(serverUrl = "").needsConnection)
        assertFalse(connected.copy(serverUrl = "", mode = ConnectionMode.Drive).needsConnection)
    }
}
