package com.vinayakmishra.afterburner.core.model

import kotlinx.serialization.Serializable

@Serializable
data class PendingOperation(
    val id: String,
    val createdAt: Long,
    val type: OperationType,
    val payload: String,
)

@Serializable
enum class OperationType {
    UPSERT_DAY,
    UPSERT_WEIGHT,
    INSERT_ACTIVITY,
}
