package app.kiiro.data.cache

import androidx.room.Dao
import androidx.room.Database
import androidx.room.Entity
import androidx.room.PrimaryKey
import androidx.room.Query
import androidx.room.RoomDatabase
import androidx.room.Upsert
import kotlinx.coroutines.flow.Flow

@Entity(tableName = "responses")
data class CachedResponse(@PrimaryKey val request: String, val body: String)

@Dao
interface ResponseDao {
    @Query("SELECT body FROM responses WHERE request = :request")
    fun observe(request: String): Flow<String?>

    @Upsert
    suspend fun save(response: CachedResponse)

    @Query("DELETE FROM responses")
    suspend fun clear()
}

@Database(entities = [CachedResponse::class], version = 1, exportSchema = false)
abstract class CacheDatabase : RoomDatabase() {
    abstract fun responses(): ResponseDao
}
