package com.vinayakmishra.afterburner

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.runtime.Composable
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.lifecycle.viewmodel.compose.viewModel
import com.vinayakmishra.afterburner.ui.auth.AuthViewModel
import com.vinayakmishra.afterburner.ui.auth.SignInScreen
import com.vinayakmishra.afterburner.ui.home.HomeScreen
import com.vinayakmishra.afterburner.ui.progress.ProgressScreen
import com.vinayakmishra.afterburner.ui.progress.ProgressViewModel
import com.vinayakmishra.afterburner.ui.settings.AccountScreen
import com.vinayakmishra.afterburner.ui.settings.AccountViewModel
import com.vinayakmishra.afterburner.ui.quicklog.QuickLogScreen
import com.vinayakmishra.afterburner.ui.quicklog.QuickLogViewModel
import com.vinayakmishra.afterburner.ui.theme.Accent
import com.vinayakmishra.afterburner.ui.theme.AfterburnerTheme
import com.vinayakmishra.afterburner.ui.theme.Bg
import io.github.jan.supabase.auth.status.SessionStatus

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        setContent {
            AfterburnerTheme {
                AfterburnerRoot()
            }
        }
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
                        onAccount = { currentScreen = "account" },
                    )
                }
            }
        }
    }
}
