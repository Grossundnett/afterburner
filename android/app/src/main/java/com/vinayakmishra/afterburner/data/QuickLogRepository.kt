package com.vinayakmishra.afterburner.data

import android.content.Context
import com.vinayakmishra.afterburner.core.model.ActivityRow
import com.vinayakmishra.afterburner.core.model.BodyMetricRow
import com.vinayakmishra.afterburner.core.model.DayRow
import com.vinayakmishra.afterburner.core.model.OperationType
import com.vinayakmishra.afterburner.core.model.SportRow
import io.github.jan.supabase.auth.auth
import io.github.jan.supabase.postgrest.postgrest
import io.github.jan.supabase.postgrest.query.PostgrestQueryBuilder
import kotlinx.serialization.encodeToString
import kotlinx.serialization.json.Json

class QuickLogRepository(context: Context) {

    private val supabase = SupabaseModule.client
    private val syncManager = SyncManager(context)

    private fun requireUserId(): String =
        supabase.auth.currentUserOrNull()?.id
            ?: throw IllegalStateException("Not signed in")

    private fun days(): PostgrestQueryBuilder = supabase.postgrest["days"]
    private fun bodyMetrics(): PostgrestQueryBuilder = supabase.postgrest["body_metrics"]
    private fun activities(): PostgrestQueryBuilder = supabase.postgrest["activities"]
    private fun sports(): PostgrestQueryBuilder = supabase.postgrest["sports"]

    suspend fun loadSports(): List<SportRow> {
        val userId = requireUserId()
        return sports().select {
            filter { eq("user_id", userId) }
        }.decodeList()
    }

    suspend fun loadDay(date: String): DayRow? {
        val userId = requireUserId()
        return days().select {
            filter {
                eq("user_id", userId)
                eq("date", date)
            }
        }.decodeSingleOrNull()
    }

    suspend fun loadWeight(date: String): BodyMetricRow? {
        val userId = requireUserId()
        return bodyMetrics().select {
            filter {
                eq("user_id", userId)
                eq("date", date)
            }
        }.decodeSingleOrNull()
    }

    suspend fun saveDay(date: String, wakeTime: String?, sleepTime: String?, blockerCode: String?, blockerNote: String?) {
        val userId = requireUserId()
        val row = DayRow(
            userId = userId,
            date = date,
            wakeTime = wakeTime,
            sleepTime = sleepTime,
            blockerCode = blockerCode,
            blockerNote = blockerNote,
        )
        try {
            days().upsert(row) { onConflict = "user_id,date" }
        } catch (_: Exception) {
            syncManager.enqueue(OperationType.UPSERT_DAY, Json.encodeToString(row))
        }
    }

    suspend fun saveWeight(date: String, weightKg: Double?) {
        val userId = requireUserId()
        val row = BodyMetricRow(userId = userId, date = date, weightKg = if (weightKg == 0.0) null else weightKg)
        try {
            if (row.weightKg != null) {
                bodyMetrics().upsert(row) { onConflict = "user_id,date" }
            } else {
                bodyMetrics().update({
                    set("weight_kg", null as Double?)
                }) {
                    filter {
                        eq("user_id", userId)
                        eq("date", date)
                    }
                }
            }
        } catch (_: Exception) {
            syncManager.enqueue(OperationType.UPSERT_WEIGHT, Json.encodeToString(row))
        }
    }

    suspend fun saveActivity(
        date: String,
        sport: String,
        distanceM: Double?,
        durationS: Int?,
        notes: String?,
    ) {
        val userId = requireUserId()
        val pace = if (distanceM != null && distanceM > 0 && durationS != null && durationS > 0) {
            durationS.toDouble() / (distanceM / 1000.0)
        } else null

        val row = ActivityRow(
            userId = userId,
            date = date,
            sport = sport,
            distanceM = distanceM,
            durationS = durationS,
            avgPaceSPerKm = pace,
            notes = notes,
            source = "app",
        )
        try {
            activities().insert(row)
        } catch (_: Exception) {
            syncManager.enqueue(OperationType.INSERT_ACTIVITY, Json.encodeToString(row))
        }
    }

    suspend fun flushQueue(): Int = syncManager.flush()

    fun pendingCount(): Int = syncManager.pendingCount()
}
