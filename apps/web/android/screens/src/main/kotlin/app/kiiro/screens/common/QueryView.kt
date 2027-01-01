package app.kiiro.screens.common

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.runtime.Composable
import androidx.compose.ui.unit.dp
import app.kiiro.data.api.Loadable
import app.kiiro.design.ErrorNote
import app.kiiro.design.Loading

@Composable
fun <T : Any> QueryView(query: Loadable<T>?, content: @Composable (T) -> Unit) = Column(verticalArrangement = Arrangement.spacedBy(16.dp)) {
    ErrorNote(query?.error?.message)
    val data = query?.data
    if (data != null) content(data) else if (query?.error == null) Loading()
}
