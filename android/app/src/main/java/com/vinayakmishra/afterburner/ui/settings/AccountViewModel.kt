package com.vinayakmishra.afterburner.ui.settings

import android.app.Application
import android.content.Context
import android.content.Intent
import androidx.core.content.FileProvider
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.viewModelScope
import com.vinayakmishra.afterburner.data.AccountRepository
import com.vinayakmishra.afterburner.data.AppLockManager
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.launch
import java.io.File
import java.time.LocalDate

data class AccountState(
    val isExporting: Boolean = false,
    val isDeleting: Boolean = false,
    val confirmDelete: Boolean = false,
    val appLockEnabled: Boolean = false,
    val canUseBiometric: Boolean = false,
    val message: String? = null,
)

class AccountViewModel(app: Application) : AndroidViewModel(app) {

    private val repo = AccountRepository()
    private val appLock = AppLockManager(app)

    private val _state = MutableStateFlow(AccountState(
        appLockEnabled = appLock.isAppLockEnabled,
        canUseBiometric = appLock.canUseBiometric(app),
    ))
    val state: StateFlow<AccountState> = _state.asStateFlow()

    fun export(context: Context) {
        viewModelScope.launch {
            _state.value = _state.value.copy(isExporting = true, message = null)
            try {
                val json = repo.exportAll()
                val dir = File(context.cacheDir, "exports")
                dir.mkdirs()
                val file = File(dir, "afterburner-export-${LocalDate.now()}.json")
                file.writeText(json)

                val uri = FileProvider.getUriForFile(
                    context,
                    "${context.packageName}.fileprovider",
                    file,
                )
                val intent = Intent(Intent.ACTION_SEND).apply {
                    type = "application/json"
                    putExtra(Intent.EXTRA_STREAM, uri)
                    addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
                }
                context.startActivity(Intent.createChooser(intent, "Export data"))
                _state.value = _state.value.copy(isExporting = false, message = "Export ready.")
            } catch (e: Exception) {
                _state.value = _state.value.copy(
                    isExporting = false,
                    message = e.message ?: "Export failed",
                )
            }
        }
    }

    fun requestDelete() {
        val s = _state.value
        if (!s.confirmDelete) {
            _state.value = s.copy(confirmDelete = true, message = null)
            return
        }
        viewModelScope.launch {
            _state.value = _state.value.copy(isDeleting = true)
            try {
                repo.deleteAccount()
                _state.value = AccountState(message = "Account deleted.")
            } catch (e: Exception) {
                _state.value = _state.value.copy(
                    isDeleting = false,
                    confirmDelete = false,
                    message = e.message ?: "Delete failed",
                )
            }
        }
    }

    fun cancelDelete() {
        _state.value = _state.value.copy(confirmDelete = false)
    }

    fun toggleAppLock(enabled: Boolean) {
        appLock.isAppLockEnabled = enabled
        _state.value = _state.value.copy(appLockEnabled = enabled)
    }
}
