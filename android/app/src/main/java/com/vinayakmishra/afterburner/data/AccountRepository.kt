package com.vinayakmishra.afterburner.data

import io.github.jan.supabase.auth.auth
import io.github.jan.supabase.postgrest.postgrest
import kotlinx.serialization.json.Json
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.jsonArray

class AccountRepository {

    private val supabase = SupabaseModule.client

    private fun requireUserId(): String =
        supabase.auth.currentUserOrNull()?.id
            ?: throw IllegalStateException("Not signed in")

    suspend fun exportAll(): String {
        val userId = requireUserId()
        val tables = listOf("days", "activities", "body_metrics", "naps", "sports")
        val result = mutableMapOf<String, Any>()

        for (table in tables) {
            val response = supabase.postgrest[table].select {
                filter { eq("user_id", userId) }
            }
            result[table] = Json.parseToJsonElement(response.data)
        }

        val profileResponse = supabase.postgrest["profiles"].select {
            filter { eq("id", userId) }
        }
        result["profiles"] = Json.parseToJsonElement(profileResponse.data)

        return Json.encodeToString(kotlinx.serialization.json.JsonObject.serializer(),
            kotlinx.serialization.json.buildJsonObject {
                for ((k, v) in result) {
                    put(k, v as kotlinx.serialization.json.JsonElement)
                }
            }
        )
    }

    suspend fun deleteAccount() {
        val userId = requireUserId()
        val tables = listOf("naps", "activities", "body_metrics", "days", "sports", "strava_tokens")
        for (table in tables) {
            supabase.postgrest[table].delete {
                filter { eq("user_id", userId) }
            }
        }
        supabase.postgrest["profiles"].delete {
            filter { eq("id", userId) }
        }
        supabase.auth.signOut()
    }
}
