package app.kiiro.data.repository

import app.kiiro.data.api.Gateway
import app.kiiro.data.model.Category
import app.kiiro.data.model.CategoryInput
import app.kiiro.data.model.Channel
import app.kiiro.data.model.PaymentTool
import app.kiiro.domain.Region
import javax.inject.Inject
import kotlinx.serialization.json.JsonPrimitive
import kotlinx.serialization.json.buildJsonObject
import kotlinx.serialization.json.put

class ChannelRepository @Inject constructor(private val gateway: Gateway) {
    suspend fun save(name: String, categoryId: String, region: Region?, id: String? = null): Channel {
        val input = buildJsonObject {
            id?.let { put("id", it) }
            put("name", name)
            put("categoryId", categoryId)
            put("region", region?.name?.lowercase())
        }
        return gateway.change("channels/save", gateway.encode(input))
    }

    suspend fun delete(id: String) = gateway.run("channels/delete", gateway.encode(JsonPrimitive(id)))

    suspend fun saveCategory(input: CategoryInput): Category {
        val body = buildJsonObject {
            input.id?.let { put("id", it) }
            put("name", input.name)
            put("icon", input.icon)
            put("color", input.color)
            put("parentId", input.parentId)
        }
        return gateway.change("channels/saveCategory", gateway.encode(body))
    }

    suspend fun deleteCategory(id: String) = gateway.run("channels/deleteCategory", gateway.encode(JsonPrimitive(id)))

    suspend fun addPaymentTool(name: String): PaymentTool {
        val input = buildJsonObject {
            put("name", name)
            put("needsCard", true)
        }
        return gateway.change("paymentTools/save", gateway.encode(input))
    }

    suspend fun deletePaymentTool(id: String) = gateway.run("paymentTools/delete", gateway.encode(JsonPrimitive(id)))
}
