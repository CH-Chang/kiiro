package app.kiiro.data.drive

import android.content.Context
import app.kiiro.data.api.ApiException
import app.kiiro.data.model.User
import dagger.hilt.android.qualifiers.ApplicationContext
import java.util.UUID
import javax.inject.Inject
import javax.inject.Singleton
import kotlin.time.Duration.Companion.seconds
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import kotlinx.coroutines.withTimeoutOrNull
import kotlinx.serialization.json.Json

private const val TIMED_OUT = "Google Drive 沒有回應,請稍後再試"
private val timeout = 90.seconds

@Singleton
class DriveEngine @Inject constructor(
    @ApplicationContext private val context: Context,
    private val access: DriveAccess,
    private val json: Json,
    private val scope: CoroutineScope,
) {
    private var page: DrivePage? = null

    suspend fun open(): User = json.decodeFromString(ask(DriveCommand.Open(newId())))

    suspend fun call(path: String, arguments: String): String = ask(DriveCommand.Call(newId(), path, arguments))

    suspend fun close() = withContext(Dispatchers.Main.immediate) { discard(page) }

    private fun newId() = UUID.randomUUID().toString()

    private suspend fun ask(command: DriveCommand): String = withContext(Dispatchers.Main.immediate) {
        val current = page ?: DrivePage(context, ::receive, ::discard).also { page = it }
        withTimeoutOrNull(timeout) { current.ask(command.id, encode(command)) } ?: throw ApiException(0, TIMED_OUT)
    }

    private fun receive(source: DrivePage, message: String) {
        when (val event = json.decodeFromString<DriveEvent>(message)) {
            is DriveEvent.Ready -> Unit
            is DriveEvent.Result -> source.complete(event.id, event.body)
            is DriveEvent.Failure -> source.fail(event.id, ApiException(event.status, event.message))
            is DriveEvent.TokenRequest -> scope.launch(Dispatchers.Main) { answerToken(source, event) }
        }
    }

    private suspend fun answerToken(source: DrivePage, request: DriveEvent.TokenRequest) {
        val answer = try {
            DriveCommand.Token(request.id, token = access.token(request.rejected))
        } catch (error: ApiException) {
            DriveCommand.Token(request.id, status = error.status, message = error.message)
        }
        if (page === source) source.send(encode(answer))
    }

    private fun encode(command: DriveCommand) = json.encodeToString<DriveCommand>(command)

    private fun discard(target: DrivePage?) {
        if (target == null) return
        if (page === target) page = null
        target.close()
    }
}
