package com.vinayakmishra.afterburner.data

import android.content.Context
import androidx.security.crypto.EncryptedFile
import androidx.security.crypto.MasterKeys
import com.vinayakmishra.afterburner.core.model.PendingOperation
import kotlinx.serialization.encodeToString
import kotlinx.serialization.json.Json
import java.io.File
import java.util.UUID

class OfflineQueue(context: Context) {

    private val masterKeyAlias = MasterKeys.getOrCreate(MasterKeys.AES256_GCM_SPEC)
    private val file = File(context.filesDir, "pending_ops.enc")

    private fun encryptedFile(context: Context): EncryptedFile =
        EncryptedFile.Builder(
            file,
            context,
            masterKeyAlias,
            EncryptedFile.FileEncryptionScheme.AES256_GCM_HKDF_4KB,
        ).build()

    private val appContext = context.applicationContext

    @Synchronized
    fun read(): List<PendingOperation> {
        if (!file.exists()) return emptyList()
        return try {
            val bytes = encryptedFile(appContext).openFileInput().use { it.readBytes() }
            Json.decodeFromString(bytes.decodeToString())
        } catch (_: Exception) {
            emptyList()
        }
    }

    @Synchronized
    fun enqueue(type: com.vinayakmishra.afterburner.core.model.OperationType, payload: String) {
        val ops = read().toMutableList()
        ops.add(
            PendingOperation(
                id = UUID.randomUUID().toString(),
                createdAt = System.currentTimeMillis(),
                type = type,
                payload = payload,
            )
        )
        write(ops)
    }

    @Synchronized
    fun remove(id: String) {
        val ops = read().filter { it.id != id }
        write(ops)
    }

    @Synchronized
    fun clear() {
        if (file.exists()) file.delete()
    }

    private fun write(ops: List<PendingOperation>) {
        if (file.exists()) file.delete()
        encryptedFile(appContext).openFileOutput().use { out ->
            out.write(Json.encodeToString(ops).toByteArray())
        }
    }

    fun isEmpty(): Boolean = read().isEmpty()
    fun size(): Int = read().size
}
