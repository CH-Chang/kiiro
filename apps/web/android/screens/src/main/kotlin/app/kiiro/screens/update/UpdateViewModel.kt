package app.kiiro.screens.update

import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.lifecycle.viewModelScope
import app.kiiro.data.update.AppUpdate
import app.kiiro.data.update.AppUpdates
import app.kiiro.data.update.Download
import app.kiiro.data.update.UpdateDownloader
import app.kiiro.data.update.UpdateInstaller
import app.kiiro.screens.common.ActionViewModel
import dagger.hilt.android.lifecycle.HiltViewModel
import java.io.File
import javax.inject.Inject
import kotlinx.coroutines.CompletableDeferred
import kotlinx.coroutines.Job
import kotlinx.coroutines.launch

@HiltViewModel
class UpdateViewModel @Inject constructor(
    private val updates: AppUpdates,
    private val downloader: UpdateDownloader,
    private val installer: UpdateInstaller,
) : ActionViewModel() {
    val currentVersion = updates.currentVersion
    val offer = updates.offer
    val permissionIntent get() = installer.permissionIntent

    private var opening: Job? = null

    val checking = action()
    val installing = action()

    var isLatest by mutableStateOf(false)
        private set
    var progress by mutableStateOf<Download.Progress?>(null)
        private set
    var permission by mutableStateOf<CompletableDeferred<Unit>?>(null)
        private set

    fun checkOnOpen() {
        if (opening?.isActive == true) return
        opening = viewModelScope.launch { updates.checkOnOpen() }
    }

    fun check() {
        isLatest = false
        checking.run({ found: Boolean -> isLatest = !found }) { updates.check() }
    }

    fun install(update: AppUpdate) = installing.run<Unit> {
        try {
            val file = download(update.downloadUrl)
            if (!installer.isAllowed) askPermission()
            installer.install(file)
        } finally {
            progress = null
            permission = null
        }
    }

    fun dismiss() {
        if (installing.busy) return
        installing.reset()
        updates.dismiss()
    }

    private suspend fun download(url: String): File {
        var file: File? = null
        downloader.download(url).collect { state ->
            when (state) {
                is Download.Progress -> progress = state
                is Download.Ready -> file = state.file
            }
        }
        return checkNotNull(file)
    }

    private suspend fun askPermission() {
        val answer = CompletableDeferred<Unit>()
        permission = answer
        answer.await()
    }
}
