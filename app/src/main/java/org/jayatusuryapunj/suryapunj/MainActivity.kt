package org.jayatusuryapunj.suryapunj

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.SystemBarStyle
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.lifecycle.viewmodel.compose.viewModel
import org.jayatusuryapunj.suryapunj.ai.SuryaPunjAiViewModel
import org.jayatusuryapunj.suryapunj.ai.configureAppCheck
import org.jayatusuryapunj.suryapunj.ui.navigation.SuryaPunjApp
import org.jayatusuryapunj.suryapunj.ui.theme.SuryaPunjTheme
import org.jayatusuryapunj.suryapunj.viewmodel.AuthSessionViewModel

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        // Configure Firebase App Check with launch intent before any UI, ViewModels, or Firebase calls
        configureAppCheck(this, intent)

        enableEdgeToEdge(
            statusBarStyle = SystemBarStyle.light(
                android.graphics.Color.TRANSPARENT,
                android.graphics.Color.TRANSPARENT
            ),
            navigationBarStyle = SystemBarStyle.light(
                android.graphics.Color.TRANSPARENT,
                android.graphics.Color.TRANSPARENT
            )
        )
        setContent {
            SuryaPunjTheme {
                val authViewModel: AuthSessionViewModel = viewModel()
                val aiViewModel: SuryaPunjAiViewModel = viewModel()
                SuryaPunjApp(
                    authViewModel = authViewModel,
                    aiViewModel = aiViewModel
                )
            }
        }
    }
}
