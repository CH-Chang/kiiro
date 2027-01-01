package app.kiiro.data.drive

import kotlinx.serialization.SerialName
import kotlinx.serialization.Serializable

@Serializable
internal sealed interface DriveCommand {
    val id: String

    @Serializable
    @SerialName("open")
    data class Open(override val id: String) : DriveCommand

    @Serializable
    @SerialName("call")
    data class Call(override val id: String, val path: String, val arguments: String) : DriveCommand

    @Serializable
    @SerialName("token")
    class Token(override val id: String, val token: String? = null, val status: Int? = null, val message: String? = null) : DriveCommand
}

@Serializable
internal sealed interface DriveEvent {
    @Serializable
    @SerialName("ready")
    data object Ready : DriveEvent

    @Serializable
    @SerialName("result")
    data class Result(val id: String, val body: String) : DriveEvent

    @Serializable
    @SerialName("failure")
    data class Failure(val id: String, val status: Int, val message: String) : DriveEvent

    @Serializable
    @SerialName("token")
    class TokenRequest(val id: String, val rejected: String? = null) : DriveEvent
}
