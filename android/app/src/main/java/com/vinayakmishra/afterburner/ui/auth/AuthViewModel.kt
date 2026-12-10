package com.vinayakmishra.afterburner.ui.auth

import android.content.Context
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.vinayakmishra.afterburner.data.AuthRepository
import io.github.jan.supabase.auth.status.SessionStatus
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.launch

class AuthViewModel : ViewModel() {

    private val repo = AuthRepository()

    val sessionStatus: StateFlow<SessionStatus> = repo.sessionStatus()
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), SessionStatus.Initializing)

    private val _signInError = MutableStateFlow<String?>(null)
    val signInError: StateFlow<String?> = _signInError.asStateFlow()

    private val _isLoading = MutableStateFlow(false)
    val isLoading: StateFlow<Boolean> = _isLoading.asStateFlow()

    fun signIn(context: Context) {
        viewModelScope.launch {
            _isLoading.value = true
            _signInError.value = null
            try {
                repo.signInWithGoogle(context)
            } catch (e: Exception) {
                _signInError.value = e.message ?: "Sign-in failed"
            } finally {
                _isLoading.value = false
            }
        }
    }

    fun signOut() {
        viewModelScope.launch {
            try {
                repo.signOut()
            } catch (_: Exception) {}
        }
    }

    fun clearError() {
        _signInError.value = null
    }
}
