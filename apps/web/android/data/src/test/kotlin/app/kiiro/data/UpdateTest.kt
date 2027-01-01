package app.kiiro.data

import app.kiiro.data.update.AppUpdate
import app.kiiro.data.update.Releases
import app.kiiro.data.update.formatVersion
import app.kiiro.data.update.isAllowedUpdateUrl
import app.kiiro.data.update.isNewerVersion
import io.ktor.client.HttpClient
import io.ktor.client.engine.mock.MockEngine
import io.ktor.client.engine.mock.respond
import io.ktor.http.HttpStatusCode
import kotlinx.coroutines.test.runTest
import kotlinx.serialization.json.Json
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Assert.fail
import org.junit.Test

private const val APK = "https://github.com/CH-Chang/kiiro/releases/download/v1.0.5/kiiro-v1.0.5.apk"

class UpdateTest {
    private fun releases(body: String, status: HttpStatusCode = HttpStatusCode.OK) =
        Releases(HttpClient(MockEngine { respond(body, status) }), Json { ignoreUnknownKeys = true })

    @Test
    fun comparesVersions() {
        for ((current, latest) in listOf("1.0" to "v1.0.1", "v1.0.2" to "v1.0.10", "v1.0.4" to "v1.1.0", "v1.0.4" to "v1.0.5-beta.1")) {
            assertTrue("$current $latest", isNewerVersion(current, latest))
        }
        for ((current, latest) in listOf("1.0.4" to "v1.0.4", "v1.0.10" to "v1.0.4", "v1.0.0" to "1.0", "invalid" to "v1.0.1", "v1.0.1" to "invalid")) {
            assertFalse("$current $latest", isNewerVersion(current, latest))
        }
    }

    @Test
    fun formatsVersions() {
        assertEquals("v1.0.4", formatVersion("1.0.4"))
        assertEquals("V2.0.0", formatVersion("V2.0.0"))
    }

    @Test
    fun findsANewerApk() = runTest {
        val body = """{"tag_name":"v1.0.5","body":"  修復問題  ","assets":[{"name":"notes.txt","browser_download_url":"x"},{"name":"kiiro-v1.0.5.apk","browser_download_url":"$APK"}]}"""
        assertEquals(AppUpdate("v1.0.5", APK, "修復問題"), releases(body).findUpdate("v1.0.4"))
        assertEquals(null, releases(body).findUpdate("v1.0.5"))
    }

    @Test
    fun ignoresReleasesWithoutAnApk() = runTest {
        assertEquals(null, releases("""{"tag_name":"v1.0.5","assets":[]}""").findUpdate("v1.0.4"))
        assertEquals(null, releases("{}").findUpdate("v1.0.4"))
    }

    @Test
    fun explainsFailedChecks() = runTest {
        try {
            releases("", HttpStatusCode.NotFound).findUpdate("v1.0.4")
            fail()
        } catch (error: KiiroException) {
            assertEquals("檢查更新失敗,請稍後再試", error.message)
        }
    }

    @Test
    fun allowsOnlyGitHubDownloads() {
        assertTrue(isAllowedUpdateUrl(APK))
        assertTrue(isAllowedUpdateUrl("https://objects.githubusercontent.com/file"))
        assertFalse(isAllowedUpdateUrl("http://github.com/file"))
        assertFalse(isAllowedUpdateUrl("https://github.com.example.com/file"))
        assertFalse(isAllowedUpdateUrl("not a url"))
    }
}
