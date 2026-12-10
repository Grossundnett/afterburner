package com.vinayakmishra.afterburner.data

import android.content.Context
import android.net.ConnectivityManager
import android.net.NetworkCapabilities
import com.vinayakmishra.afterburner.core.model.ActivityRow
import com.vinayakmishra.afterburner.core.model.BodyMetricRow
import com.vinayakmishra.afterburner.core.model.DayRow
import com.vinayakmishra.afterburner.core.model.OperationType
import io.github.jan.supabase.auth.auth
import io.github.jan.supabase.postgrest.postgrest
import kotlinx.serialization.json.Json

class SyncManager(context: Context) {

    private val queue = OfflineQueue(context)
    private val appContext = context.applicationContext
    private val supabase = SupabaseModule.client

    fun isOnline(): Boolean {
        val cm = appContext.getSystemService(Context.CONNECTIVITY_SERVICE) as ConnectivityManager
        val cap = cm.getNetworkCapabilities(cm.activeNetwork) ?: return false
        return cap.hasCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET)
    }

    fun enqueue(type: OperationType, payload: String) {
        queue.enqueue(type, payload)
    }

    fun pendingCount(): Int = queue.size()

    suspend fun flush(): Int {
        if (!isOnline()) return 0
        if (supabase.auth.currentUserOrNull() == null) return 0

        val ops = queue.read()
        var flushed = 0

        for (op in ops) {
            try {
                when (op.type) {
                    OperationType.UPSERT_DAY -> {
                        val row = Json.decodeFromString<DayRow>(op.payload)
                        supabase.postgrest["days"].upsert(row) {
                            onConflict = "user_id,date"
                        }
                    }
                    OperationType.UPSERT_WEIGHT -> {
                        val row = Json.decodeFromString<BodyMetricRow>(op.payload)
                        if (row.weightKg != null) {
                            supabase.postgrest["body_metrics"].upsert(row) {
                                onConflict = "user_id,date"
                            }
                        } else {
                            supabase.postgrest["body_metrics"].update({
                                set("weight_kg", null as Double?)
                            }) {
                                filter {
                                    eq("user_id", row.userId)
                                    eq("date", row.date)
                                }
                            }
                        }
                    }
                    OperationType.INSERT_ACTIVITY -> {
                        val row = Json.decodeFromString<ActivityRow>(op.payload)
                        supabase.postgrest["activities"].insert(row)
                    }
                }
                queue.remove(op.id)
                flushed++
            } catch (_: Exception) {
                break
            }
        }

        return flushed
    }
}
