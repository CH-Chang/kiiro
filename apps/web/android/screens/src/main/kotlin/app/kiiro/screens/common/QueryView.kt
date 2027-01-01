package app.kiiro.screens.common

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.runtime.Composable
import androidx.compose.ui.unit.dp
import app.kiiro.data.api.Loadable
import app.kiiro.design.Button
import app.kiiro.design.EmptyState
import app.kiiro.design.ErrorNote
import app.kiiro.design.Loading

@Composable
fun <T : Any> QueryView(query: Loadable<T>?, onRetry: (() -> Unit)? = null, content: @Composable (T) -> Unit) =
    Column(verticalArrangement = Arrangement.spacedBy(16.dp)) {
        val data = query?.data
        val error = query?.error
        if (data != null) {
            ErrorNote(error?.message)
            content(data)
        } else if (error != null) {
            EmptyState(error.message.orEmpty()) { onRetry?.let { Button("重試", it) } }
        } else {
            Loading()
        }
    }
