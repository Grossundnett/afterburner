package com.vinayakmishra.afterburner.data

import com.vinayakmishra.afterburner.core.model.PanelData
import io.github.jan.supabase.postgrest.postgrest
import io.github.jan.supabase.postgrest.rpc
import kotlinx.serialization.json.Json
import java.time.LocalDate
import java.time.format.DateTimeFormatter

class PanelRepository {

    private val supabase = SupabaseModule.client
    private val json = Json { ignoreUnknownKeys = true }

    suspend fun getPanel(): PanelData {
        val today = LocalDate.now().format(DateTimeFormatter.ISO_LOCAL_DATE)
        val result = supabase.postgrest.rpc(
            "get_panel",
            mapOf("p_today" to today),
        )
        return json.decodeFromString(result.data)
    }
}
