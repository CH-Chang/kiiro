package app.kiiro.data.settings

import androidx.datastore.core.CorruptionException
import androidx.datastore.core.Serializer
import java.io.InputStream
import java.io.OutputStream
import kotlinx.serialization.SerializationException
import kotlinx.serialization.json.Json

internal class SettingsSerializer(private val json: Json) : Serializer<Settings> {
    override val defaultValue = Settings()

    override suspend fun readFrom(input: InputStream) = try {
        json.decodeFromString<Settings>(input.readBytes().decodeToString())
    } catch (error: SerializationException) {
        throw CorruptionException("Unreadable settings", error)
    }

    override suspend fun writeTo(t: Settings, output: OutputStream) = output.write(json.encodeToString(t).encodeToByteArray())
}
