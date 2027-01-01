package app.kiiro.data.update

import app.kiiro.data.KiiroException
import io.ktor.client.HttpClient
import io.ktor.client.request.get
import io.ktor.client.request.header
import io.ktor.client.statement.bodyAsText
import io.ktor.client.statement.request
import io.ktor.http.HttpHeaders
import io.ktor.http.isSuccess
import java.io.IOException
import javax.inject.Inject
import kotlinx.serialization.SerialName
import kotlinx.serialization.Serializable
import kotlinx.serialization.SerializationException
import kotlinx.serialization.json.Json

private const val LATEST_RELEASE = "https://api.github.com/repos/CH-Chang/kiiro/releases/latest"
private const val RELEASES_PAGE = "https://github.com/CH-Chang/kiiro/releases"
private const val FAILED = "檢查更新失敗,請稍後再試"
private val prefix = Regex("^[vV]")
private val suffix = Regex("[-+].*$")
private val digits = Regex("\\d+")

data class AppUpdate(val version: String, val downloadUrl: String, val notes: String)

@Serializable
private data class Asset(val name: String? = null, @SerialName("browser_download_url") val url: String? = null)

@Serializable
private data class Release(
    @SerialName("tag_name") val tag: String? = null,
    val body: String? = null,
    val assets: List<Asset> = emptyList(),
)

private fun parseVersion(value: String): List<Int>? =
    value.trim().replace(prefix, "").replace(suffix, "").split('.').map { part ->
        part.takeIf(digits::matches)?.toIntOrNull() ?: return null
    }

fun isNewerVersion(current: String, latest: String): Boolean {
    val from = parseVersion(current) ?: return false
    val to = parseVersion(latest) ?: return false
    return (0 until maxOf(from.size, to.size))
        .map { (to.getOrNull(it) ?: 0) - (from.getOrNull(it) ?: 0) }
        .firstOrNull { it != 0 }
        ?.let { it > 0 } ?: false
}

fun formatVersion(version: String) = version.trim().let { if (prefix.containsMatchIn(it)) it else "v$it" }

class Releases @Inject constructor(private val http: HttpClient, private val json: Json) {
    suspend fun findUpdate(currentVersion: String): AppUpdate? {
        val release = latest()
        val version = release.tag?.takeIf { isNewerVersion(currentVersion, it) } ?: return null
        val url = release.assets.firstOrNull { it.name?.endsWith(".apk") == true && it.url != null }?.url ?: return null
        return AppUpdate(version, url, release.body.orEmpty().trim())
    }

    private suspend fun latest(): Release = try {
        val response = http.get(LATEST_RELEASE) { header(HttpHeaders.Accept, "application/vnd.github+json") }
        if (response.status.isSuccess()) json.decodeFromString<Release>(response.bodyAsText()) else latestFromPage()
    } catch (_: IOException) {
        throw KiiroException(FAILED)
    } catch (_: SerializationException) {
        throw KiiroException(FAILED)
    }

    private suspend fun latestFromPage(): Release {
        val page = http.get("$RELEASES_PAGE/latest")
        val tag = page.request.url.segments.last()
        if (!page.status.isSuccess() || parseVersion(tag) == null) throw KiiroException(FAILED)
        return Release(tag, assets = listOf(Asset("kiiro-$tag.apk", "$RELEASES_PAGE/download/$tag/kiiro-$tag.apk")))
    }
}
