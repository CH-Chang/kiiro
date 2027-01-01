package app.kiiro.data.session

import android.content.Context
import androidx.core.content.edit
import dagger.hilt.android.qualifiers.ApplicationContext
import java.security.UnrecoverableKeyException
import javax.crypto.AEADBadTagException
import javax.inject.Inject
import javax.inject.Singleton

@Singleton
class SecureStore @Inject constructor(@ApplicationContext context: Context) {
    private val preferences = context.getSharedPreferences("secure-storage", Context.MODE_PRIVATE)

    fun read(key: String): String? {
        val sealed = preferences.getString(key, null) ?: return null
        return try {
            KeystoreCipher.decrypt(key, sealed)
        } catch (_: AEADBadTagException) {
            remove(key)
            null
        } catch (_: UnrecoverableKeyException) {
            remove(key)
            null
        }
    }

    fun write(key: String, value: String) = preferences.edit(commit = true) { putString(key, KeystoreCipher.encrypt(key, value)) }

    fun remove(key: String) = preferences.edit(commit = true) { remove(key) }

    fun clear(prefix: String) = preferences.edit(commit = true) {
        preferences.all.keys.filter { it.startsWith(prefix) }.forEach { remove(it) }
    }
}
