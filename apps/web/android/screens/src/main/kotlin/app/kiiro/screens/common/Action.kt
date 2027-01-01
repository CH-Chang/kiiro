package app.kiiro.screens.common

import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import app.kiiro.data.KiiroException
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.launch

class Action(private val scope: CoroutineScope) {
    var busy by mutableStateOf(false)
        private set
    var error by mutableStateOf<String?>(null)
        private set

    fun <T> run(onDone: (T) -> Unit = {}, work: suspend () -> T) {
        if (busy) return
        busy = true
        error = null
        scope.launch {
            try {
                onDone(work())
            } catch (failure: KiiroException) {
                error = failure.message
            } finally {
                busy = false
            }
        }
    }

    fun reset() {
        error = null
    }
}

abstract class ActionViewModel : ViewModel() {
    fun action() = Action(viewModelScope)
}
