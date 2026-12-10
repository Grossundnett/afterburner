package com.vinayakmishra.afterburner.data

import com.vinayakmishra.afterburner.core.model.RaceRow
import com.vinayakmishra.afterburner.core.model.UpdateRow
import com.vinayakmishra.afterburner.core.model.UserRaceRow
import io.github.jan.supabase.auth.auth
import io.github.jan.supabase.postgrest.postgrest
import io.github.jan.supabase.postgrest.rpc
import kotlinx.serialization.json.Json

class RacesRepository {

    private val supabase = SupabaseModule.client
    private val json = Json { ignoreUnknownKeys = true }

    private fun requireUserId(): String =
        supabase.auth.currentUserOrNull()?.id
            ?: throw IllegalStateException("Not signed in")

    suspend fun getRaces(): List<RaceRow> {
        return supabase.postgrest["races"].select {
            filter { eq("gone", false) }
            order("date", io.github.jan.supabase.postgrest.query.Order.ASCENDING)
        }.decodeList()
    }

    suspend fun getUserRaces(): List<UserRaceRow> {
        val userId = requireUserId()
        return supabase.postgrest["user_races"].select {
            filter { eq("user_id", userId) }
        }.decodeList()
    }

    suspend fun getUpdates(): List<UpdateRow> {
        val result = supabase.postgrest.rpc("get_updates", mapOf<String, Boolean>())
        return json.decodeFromString(result.data)
    }
}
