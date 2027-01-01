package app.kiiro.data

import app.kiiro.data.api.ApiClient
import app.kiiro.data.api.signRequest
import app.kiiro.data.session.CredentialStore
import app.kiiro.data.session.Credentials
import com.sun.net.httpserver.HttpServer
import io.ktor.client.HttpClient
import io.ktor.client.engine.okhttp.OkHttp
import java.net.InetSocketAddress
import kotlinx.coroutines.runBlocking
import kotlinx.serialization.json.Json
import org.junit.Assert.assertEquals
import org.junit.Test

private class SavedCredentials(private val saved: Credentials) : CredentialStore {
    override suspend fun read() = saved
    override suspend fun save(credentials: Credentials) = Unit
    override suspend fun clear() = Unit
}

class ApiClientTest {
    @Test
    fun `signed requests reach the server as JSON posts`() {
        val received = mutableListOf<String>()
        var isSigned = false
        val server = HttpServer.create(InetSocketAddress("127.0.0.1", 0), 0)
        server.createContext("/") { exchange ->
            val body = exchange.requestBody.readBytes()
            val headers = exchange.requestHeaders
            received += listOf(exchange.requestMethod, exchange.requestURI.toString(), headers.getFirst("Content-Type"), headers.getFirst("Authorization"), body.decodeToString())
            isSigned = headers.getFirst("X-Signature") ==
                signRequest("key", exchange.requestURI.path, headers.getFirst("X-Date"), headers.getFirst("X-Nonce"), body)
            exchange.sendResponseHeaders(200, 4)
            exchange.responseBody.use { it.write("true".encodeToByteArray()) }
        }
        server.start()
        try {
            val address = "http://127.0.0.1:${server.address.port}"
            val client = ApiClient(HttpClient(OkHttp), SavedCredentials(Credentials(address, "key", "token", 0)), Json { ignoreUnknownKeys = true })
            assertEquals("true", runBlocking { client.call("users/profile", "[]") })
        } finally {
            server.stop(0)
        }
        assertEquals(listOf("POST", "/api/users/profile", "application/json", "Bearer token", "[]"), received)
        assertEquals(true, isSigned)
    }
}
