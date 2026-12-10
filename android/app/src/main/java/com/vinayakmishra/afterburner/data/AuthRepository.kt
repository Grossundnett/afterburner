package com.vinayakmishra.afterburner.data

import android.content.Context
import android.util.Log
import androidx.credentials.CredentialManager
import androidx.credentials.GetCredentialRequest
import com.google.android.libraries.identity.googleid.GetGoogleIdOption
import com.google.android.libraries.identity.googleid.GetSignInWithGoogleOption
import com.google.android.libraries.identity.googleid.GoogleIdTokenCredential
import com.vinayakmishra.afterburner.BuildConfig
import io.github.jan.supabase.auth.auth
import io.github.jan.supabase.auth.providers.Google
import io.github.jan.supabase.auth.providers.builtin.IDToken

class AuthRepository {

    private val supabase = SupabaseModule.client

    suspend fun signInWithGoogle(context: Context) {
        Log.d(TAG, "signInWithGoogle: webClientId=${BuildConfig.GOOGLE_WEB_CLIENT_ID.take(20)}…")

        val googleIdOption = GetGoogleIdOption.Builder()
            .setServerClientId(BuildConfig.GOOGLE_WEB_CLIENT_ID)
            .setFilterByAuthorizedAccounts(false)
            .build()

        val signInFallback = GetSignInWithGoogleOption.Builder(BuildConfig.GOOGLE_WEB_CLIENT_ID)
            .build()

        val request = GetCredentialRequest.Builder()
            .addCredentialOption(googleIdOption)
            .addCredentialOption(signInFallback)
            .build()

        val credentialManager = CredentialManager.create(context)
        Log.d(TAG, "Requesting credential (one-tap + web fallback)…")

        val result = try {
            credentialManager.getCredential(context, request)
        } catch (e: Exception) {
            Log.e(TAG, "getCredential failed: ${e::class.simpleName}: ${e.message}", e)
            throw e
        }

        Log.d(TAG, "Credential obtained, type=${result.credential.type}")
        val googleCredential = GoogleIdTokenCredential.createFrom(result.credential.data)
        Log.d(TAG, "ID token length=${googleCredential.idToken.length}")

        supabase.auth.signInWith(IDToken) {
            idToken = googleCredential.idToken
            provider = Google
        }
        Log.d(TAG, "Supabase sign-in complete")
    }

    companion object {
        private const val TAG = "AfterburnerAuth"
    }

    suspend fun signOut() {
        supabase.auth.signOut()
    }

    fun sessionStatus() = supabase.auth.sessionStatus
}
