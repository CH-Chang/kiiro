package app.kiiro.data.session

import kotlinx.serialization.Serializable
import kotlinx.serialization.json.JsonElement

@Serializable
data class SecondFactor(val token: String, val passkey: JsonElement? = null)

@Serializable
internal data class SecondFactorAnswer(val token: String, val code: String? = null, val passkey: JsonElement? = null)
