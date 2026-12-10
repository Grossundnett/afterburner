package com.vinayakmishra.afterburner

import android.os.Bundle
import androidx.fragment.app.FragmentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.biometric.BiometricManager
import androidx.biometric.BiometricPrompt
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.sp
import androidx.core.content.ContextCompat
import androidx.lifecycle.viewmodel.compose.viewModel
import com.vinayakmishra.afterburner.data.AppLockManager
import com.vinayakmishra.afterburner.ui.auth.AuthViewModel
import com.vinayakmishra.afterburner.ui.auth.SignInScreen
import com.vinayakmishra.afterburner.ui.home.HomeScreen
import com.vinayakmishra.afterburner.ui.progress.ProgressScreen
import com.vinayakmishra.afterburner.ui.progress.ProgressViewModel
import com.vinayakmishra.afterburner.ui.settings.AccountScreen
import com.vinayakmishra.afterburner.ui.settings.AccountViewModel
import com.vinayakmishra.afterburner.ui.quicklog.QuickLogScreen
import com.vinayakmishra.afterburner.ui.quicklog.QuickLogViewModel
import com.vinayakmishra.afterburner.ui.healthconnect.HealthConnectScreen
import com.vinayakmishra.afterburner.ui.healthconnect.HealthConnectViewModel
import com.vinayakmishra.afterburner.ui.races.RacesScreen
import com.vinayakmishra.afterburner.ui.races.RacesViewModel
import com.vinayakmishra.afterburner.ui.theme.Accent
import com.vinayakmishra.afterburner.ui.theme.AfterburnerTheme
import com.vinayakmishra.afterburner.ui.theme.Bg
import com.vinayakmishra.afterburner.ui.theme.CascadiaMono
import com.vinayakmishra.afterburner.ui.theme.TextPrimary
import io.github.jan.supabase.auth.status.SessionStatus

class MainActivity : FragmentActivity() {

    private val appLockManager by lazy { AppLockManager(this) }
    private var unlocked = false

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()

        if (savedInstanceState != null) {
            unlocked = savedInstanceState.getBoolean("unlocked", false)
        }

        setContent {
            AfterburnerTheme {
                if (appLockManager.isAppLockEnabled && !unlocked) {
                    LockScreen()
                } else {
                    AfterburnerRoot()
                }
            }
        }

        if (appLockManager.isAppLockEnabled && !unlocked) {
            showBiometricPrompt()
        }
    }

    override fun onSaveInstanceState(outState: Bundle) {
        super.onSaveInstanceState(outState)
        outState.putBoolean("unlocked", unlocked)
    }

    private fun showBiometricPrompt() {
        val executor = ContextCompat.getMainExecutor(this)
        val prompt = BiometricPrompt(this, executor, object : BiometricPrompt.AuthenticationCallback() {
            override fun onAuthenticationSucceeded(result: BiometricPrompt.AuthenticationResult) {
                unlocked = true
                setContent {
                    AfterburnerTheme { AfterburnerRoot() }
                }
            }
            override fun onAuthenticationFailed() {}
            override fun onAuthenticationError(errorCode: Int, errString: CharSequence) {
                if (errorCode == BiometricPrompt.ERROR_USER_CANCELED ||
                    errorCode == BiometricPrompt.ERROR_NEGATIVE_BUTTON) {
                    finish()
                }
            }
        })

        val info = BiometricPrompt.PromptInfo.Builder()
            .setTitle("Afterburner")
            .setSubtitle("Unlock to continue")
            .setAllowedAuthenticators(
                BiometricManager.Authenticators.BIOMETRIC_STRONG or
                BiometricManager.Authenticators.DEVICE_CREDENTIAL
            )
            .build()

        prompt.authenticate(info)
    }
}

@Composable
fun LockScreen() {
    Box(
        Modifier.fillMaxSize().background(Bg),
        contentAlignment = Alignment.Center,
    ) {
        Text(
            text = "AFTERBURNER",
            fontFamily = CascadiaMono,
            fontWeight = FontWeight.Bold,
            fontSize = 24.sp,
            color = Accent,
            letterSpacing = 4.sp,
        )
    }
}

@Composable
fun AfterburnerRoot(authViewModel: AuthViewModel = viewModel()) {
    val session by authViewModel.sessionStatus.collectAsState()
    var currentScreen by rememberSaveable { mutableStateOf("home") }

    when (val s = session) {
        is SessionStatus.Initializing -> {
            Box(
                Modifier.fillMaxSize().background(Bg),
                contentAlignment = Alignment.Center,
            ) {
                CircularProgressIndicator(color = Accent)
            }
        }
        is SessionStatus.NotAuthenticated, is SessionStatus.RefreshFailure -> {
            SignInScreen(authViewModel)
        }
        is SessionStatus.Authenticated -> {
            when (currentScreen) {
                "quicklog" -> {
                    val quickLogVm: QuickLogViewModel = viewModel()
                    QuickLogScreen(viewModel = quickLogVm)
                }
                "progress" -> {
                    val progressVm: ProgressViewModel = viewModel()
                    ProgressScreen(viewModel = progressVm)
                }
                "races" -> {
                    val racesVm: RacesViewModel = viewModel()
                    RacesScreen(viewModel = racesVm)
                }
                "healthconnect" -> {
                    val hcVm: HealthConnectViewModel = viewModel()
                    HealthConnectScreen(viewModel = hcVm)
                }
                "account" -> {
                    val accountVm: AccountViewModel = viewModel()
                    AccountScreen(viewModel = accountVm)
                }
                else -> {
                    HomeScreen(
                        userEmail = s.session.user?.email,
                        onSignOut = { authViewModel.signOut() },
                        onQuickLog = { currentScreen = "quicklog" },
                        onProgress = { currentScreen = "progress" },
                        onRaces = { currentScreen = "races" },
                        onHealthConnect = { currentScreen = "healthconnect" },
                        onAccount = { currentScreen = "account" },
                    )
                }
            }
        }
    }
}
