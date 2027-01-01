package app.kiiro.data

import app.kiiro.data.update.AppUpdate
import app.kiiro.data.update.Releases
import io.ktor.client.HttpClient
import io.ktor.client.engine.okhttp.OkHttp
import kotlinx.coroutines.runBlocking
import kotlinx.serialization.json.Json
import okhttp3.Protocol
import okhttp3.Response
import okhttp3.ResponseBody.Companion.toResponseBody
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Assert.assertThrows
import org.junit.Test

private const val PAGE = "https://github.com/CH-Chang/kiiro/releases"

class ReleasesTest {
    private fun releases(api: Pair<Int, String>, page: Int = 200) = Releases(
        HttpClient(OkHttp) {
            engine {
                addInterceptor { chain ->
                    val url = chain.request().url
                    val (code, body, location) = when {
                        url.host == "api.github.com" -> Triple(api.first, api.second, null)
                        url.encodedPath.endsWith("/latest") && page == 200 -> Triple(302, "", "$PAGE/tag/v1.6.0")
                        else -> Triple(page, "", null)
                    }
                    Response.Builder().request(chain.request()).protocol(Protocol.HTTP_1_1).code(code).message("").body(body.toResponseBody())
                        .apply { location?.let { header("Location", it) } }.build()
                }
            }
        },
        Json { ignoreUnknownKeys = true },
    )

    @Test
    fun findsTheLatestRelease() = runBlocking {
        val body = """{"tag_name":"v1.6.0","body":"notes","assets":[{"name":"kiiro.apk","browser_download_url":"$PAGE/kiiro.apk"}]}"""
        assertEquals(AppUpdate("v1.6.0", "$PAGE/kiiro.apk", "notes"), releases(200 to body).findUpdate("v1.5.4"))
    }

    @Test
    fun readsTheReleasePageWhenTheApiIsLimited() = runBlocking {
        val expected = AppUpdate("v1.6.0", "$PAGE/download/v1.6.0/kiiro-v1.6.0.apk", "")
        assertEquals(expected, releases(403 to "{}").findUpdate("v1.5.4"))
        assertNull(releases(403 to "{}").findUpdate("v1.6.0"))
    }

    @Test
    fun reportsFailureWhenBothAreUnavailable() {
        assertThrows(KiiroException::class.java) { runBlocking { releases(403 to "{}", page = 500).findUpdate("v1.5.4") } }
    }
}
