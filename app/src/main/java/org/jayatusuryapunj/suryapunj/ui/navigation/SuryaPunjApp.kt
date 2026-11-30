package org.jayatusuryapunj.suryapunj.ui.navigation

import android.app.Application
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.key
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.platform.LocalContext
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.viewmodel.compose.viewModel
import androidx.navigation.compose.NavHost
import androidx.navigation.compose.composable
import androidx.navigation.compose.rememberNavController
import androidx.navigation.toRoute
import com.google.firebase.auth.FirebaseUser
import kotlinx.serialization.Serializable
import org.jayatusuryapunj.suryapunj.ai.SuryaPunjAiViewModel
import org.jayatusuryapunj.suryapunj.model.FeedTag
import org.jayatusuryapunj.suryapunj.ui.components.AiAssistantModal
import org.jayatusuryapunj.suryapunj.ui.components.AuthGateModal
import org.jayatusuryapunj.suryapunj.ui.components.UserOnboardingModal
import org.jayatusuryapunj.suryapunj.ui.screens.HomeScreen
import org.jayatusuryapunj.suryapunj.ui.screens.SegmentWorkspaceScreen
import org.jayatusuryapunj.suryapunj.ui.screens.admin.AdminDashboardScreen
import org.jayatusuryapunj.suryapunj.ui.screens.karma.KarmaShellScreen
import org.jayatusuryapunj.suryapunj.viewmodel.AdminTab
import org.jayatusuryapunj.suryapunj.viewmodel.AppUiState
import org.jayatusuryapunj.suryapunj.viewmodel.AuthSessionState
import org.jayatusuryapunj.suryapunj.viewmodel.AuthSessionViewModel
import org.jayatusuryapunj.suryapunj.viewmodel.KarmaPortalViewModel

@Serializable
data object HomeRoute

@Serializable
data object KarmaRoute

@Serializable
data class SegmentRoute(val segmentId: String)

@Serializable
data class AdminRoute(val initialTabName: String = AdminTab.STAFF.name)

@Composable
fun SuryaPunjApp(
    authViewModel: AuthSessionViewModel,
    aiViewModel: SuryaPunjAiViewModel
) {
    val authState by authViewModel.state.collectAsStateWithLifecycle()
    val aiState by aiViewModel.uiState.collectAsStateWithLifecycle()
    val context = LocalContext.current
    var pendingSegmentAfterLogin by remember { mutableStateOf<String?>(null) }

    LaunchedEffect(Unit) {
        authViewModel.trySilentAutoSignIn(context)
    }

    AuthGateModal(
        authState = authState,
        onDismiss = authViewModel::closeLoginModal,
        onSignInWithGoogle = { authViewModel.signInWithGoogle(context) }
    )

    AiAssistantModal(
        aiState = aiState,
        lang = authState.lang,
        onDismiss = aiViewModel::closeAssistant,
        onClear = aiViewModel::clearConversation,
        onSend = { prompt -> aiViewModel.sendMessage(prompt, authState.lang) }
    )

    val currentUser = authState.firebaseUser
    if (currentUser == null) {
        UnauthenticatedShell(
            authState = authState,
            onOpenKarma = {
                authViewModel.openLoginModal(navigateToKarmaAfter = true)
            },
            onOpenSegment = { segId ->
                pendingSegmentAfterLogin = segId
                authViewModel.openLoginModal(navigateToKarmaAfter = false)
            },
            onToggleLanguage = { authViewModel.toggleLanguage() },
            onOpenAiAssistant = aiViewModel::openAssistant
        )
    } else {
        key(currentUser.uid) {
            AuthenticatedPortalShell(
                firebaseUser = currentUser,
                authState = authState,
                authViewModel = authViewModel,
                pendingSegmentId = pendingSegmentAfterLogin,
                onConsumePendingSegment = { pendingSegmentAfterLogin = null },
                onOpenAiAssistant = aiViewModel::openAssistant
            )
        }
    }
}

@Composable
private fun UnauthenticatedShell(
    authState: AuthSessionState,
    onOpenKarma: () -> Unit,
    onOpenSegment: (String) -> Unit,
    onToggleLanguage: () -> Unit,
    onOpenAiAssistant: () -> Unit
) {
    val landingUiState = AppUiState(
        loading = !authState.authInitialized,
        lang = authState.lang,
        user = null,
        loginModalOpen = authState.loginModalOpen,
        authLoading = authState.authLoading,
        authError = authState.authError
    )
    HomeScreen(
        uiState = landingUiState,
        onOpenKarma = onOpenKarma,
        onOpenSegment = onOpenSegment,
        onToggleLanguage = onToggleLanguage,
        onOpenAiAssistant = onOpenAiAssistant
    )
}

@Composable
private fun AuthenticatedPortalShell(
    firebaseUser: FirebaseUser,
    authState: AuthSessionState,
    authViewModel: AuthSessionViewModel,
    pendingSegmentId: String?,
    onConsumePendingSegment: () -> Unit,
    onOpenAiAssistant: () -> Unit
) {
    val context = LocalContext.current
    val application = context.applicationContext as Application
    val portalViewModel: KarmaPortalViewModel = viewModel(
        key = firebaseUser.uid,
        factory = KarmaPortalViewModel.Factory(application, firebaseUser)
    )
    val portalState by portalViewModel.uiState.collectAsStateWithLifecycle()
    val navController = rememberNavController()
    var autoRoutedStaffUid by remember(firebaseUser.uid) { mutableStateOf(false) }

    LaunchedEffect(authState.lang) {
        portalViewModel.syncLanguage(authState.lang)
    }

    LaunchedEffect(portalState.user?.uid, portalState.isStaffOrAdmin, portalState.loading) {
        if (!portalState.loading && !autoRoutedStaffUid && portalState.isStaffOrAdmin) {
            autoRoutedStaffUid = true
            if (!authState.pendingNavigateToKarma && pendingSegmentId.isNullOrBlank()) {
                val target = portalState.resolvedStaffAdminLandingTarget()
                if (target == "karma") {
                    navController.navigate(KarmaRoute) { launchSingleTop = true }
                } else if (!target.isNullOrBlank()) {
                    navController.navigate(SegmentRoute(segmentId = target)) { launchSingleTop = true }
                }
            }
        }
    }

    val currentProfile = portalState.user
    if (currentProfile != null && portalState.needsOnboarding) {
        UserOnboardingModal(
            user = currentProfile,
            lang = authState.lang,
            busy = portalState.busy,
            serverError = portalState.errorMessage,
            onSignOut = { authViewModel.signOut(context) },
            onSubmit = { displayName, phone, state, district, city, fullAddress, interestedSegment ->
                portalViewModel.completeUserOnboarding(
                    displayName = displayName,
                    phone = phone,
                    state = state,
                    district = district,
                    city = city,
                    fullAddress = fullAddress,
                    interestedSegment = interestedSegment
                ) { chosenSegment ->
                    if (chosenSegment == "karma") {
                        navController.navigate(KarmaRoute) { launchSingleTop = true }
                    } else if (chosenSegment != "sanstha" && chosenSegment.isNotBlank()) {
                        navController.navigate(SegmentRoute(segmentId = chosenSegment)) { launchSingleTop = true }
                    }
                }
            }
        )
    }

    LaunchedEffect(authState.pendingNavigateToKarma) {
        if (authState.pendingNavigateToKarma) {
            authViewModel.consumePendingKarmaNavigation()
            navController.navigate(KarmaRoute) {
                launchSingleTop = true
            }
        }
    }

    LaunchedEffect(pendingSegmentId) {
        if (!pendingSegmentId.isNullOrBlank()) {
            val target = pendingSegmentId
            onConsumePendingSegment()
            if (target == "karma") {
                navController.navigate(KarmaRoute) { launchSingleTop = true }
            } else {
                navController.navigate(SegmentRoute(segmentId = target)) { launchSingleTop = true }
            }
        }
    }

    val mergedUiState = portalState.copy(
        lang = authState.lang,
        loginModalOpen = authState.loginModalOpen,
        authLoading = authState.authLoading,
        authError = authState.authError
    )

    NavHost(
        navController = navController,
        startDestination = HomeRoute
    ) {
        composable<HomeRoute> {
            HomeScreen(
                uiState = mergedUiState,
                onOpenKarma = {
                    navController.navigate(KarmaRoute) {
                        launchSingleTop = true
                    }
                },
                onOpenSegment = { segId ->
                    if (segId == "karma") {
                        navController.navigate(KarmaRoute) {
                            launchSingleTop = true
                        }
                    } else {
                        navController.navigate(SegmentRoute(segmentId = segId)) {
                            launchSingleTop = true
                        }
                    }
                },
                onToggleLanguage = {
                    val next = authViewModel.toggleLanguage()
                    portalViewModel.syncLanguage(next)
                },
                onOpenAiAssistant = onOpenAiAssistant
            )
        }

        composable<SegmentRoute> { backStackEntry ->
            val route = backStackEntry.toRoute<SegmentRoute>()
            SegmentWorkspaceScreen(
                segmentId = route.segmentId,
                uiState = mergedUiState,
                onBackHome = {
                    navController.popBackStack(HomeRoute, inclusive = false)
                },
                onSwitchSegment = { nextSegId ->
                    if (nextSegId == "karma") {
                        navController.navigate(KarmaRoute) {
                            launchSingleTop = true
                        }
                    } else {
                        navController.navigate(SegmentRoute(segmentId = nextSegId)) {
                            launchSingleTop = true
                        }
                    }
                },
                onSubmitAttendance = portalViewModel::submitStaffAttendance,
                onClearAttendanceNotice = portalViewModel::clearAttendanceNotice,
                onPublishSegmentNotice = { titleHi, bodyHi, location ->
                    portalViewModel.createFeedPost(
                        titleHi = titleHi,
                        titleEn = titleHi,
                        bodyHi = bodyHi,
                        bodyEn = bodyHi,
                        tag = FeedTag.ANNOUNCEMENT,
                        location = location,
                        pinned = false,
                        imageUri = null
                    )
                },
                onSubmitSegmentEnquiry = portalViewModel::submitEnquiryForm
            )
        }

        composable<KarmaRoute> {
            KarmaShellScreen(
                uiState = mergedUiState,
                onBackHome = {
                    navController.popBackStack(HomeRoute, inclusive = false)
                },
                onOpenSegment = { segId ->
                    if (segId != "karma") {
                        navController.navigate(SegmentRoute(segmentId = segId)) {
                            launchSingleTop = true
                        }
                    }
                },
                onToggleLanguage = {
                    val next = authViewModel.toggleLanguage()
                    portalViewModel.syncLanguage(next)
                },
                onOpenLogin = { authViewModel.openLoginModal() },
                onOpenAdmin = { tab ->
                    navController.navigate(AdminRoute(initialTabName = tab.name)) {
                        launchSingleTop = true
                    }
                },
                onSignOut = {
                    authViewModel.signOut(context) {
                        navController.popBackStack(HomeRoute, inclusive = false)
                    }
                },
                onClearFormSuccess = portalViewModel::clearSubmissionSuccess,
                onClearAttendanceNotice = portalViewModel::clearAttendanceNotice,
                onSubmitVideo = portalViewModel::submitVideo,
                onSubmitMatrimonial = portalViewModel::submitMatrimonialForm,
                onSubmitStudentAward = portalViewModel::submitStudentAwardForm,
                onSubmitSamajGaurav = portalViewModel::submitSamajGauravForm,
                onSubmitEnquiry = portalViewModel::submitEnquiryForm,
                onSubmitPayment = portalViewModel::submitDirectoryPayment,
                onSubmitStaffAttendance = portalViewModel::submitStaffAttendance,
                onSetViewAsRole = portalViewModel::setMasterViewAsRole,
                onVerifyPayment = { id, status -> portalViewModel.verifyPayment(id, status) },
                onModerateSubmission = portalViewModel::moderateSubmission,
                onModerateVideo = portalViewModel::moderateVideo,
                onCreatePost = portalViewModel::createFeedPost,
                onSaveMasterConfig = portalViewModel::updateMasterConfig,
                onSaveRole = portalViewModel::saveRoleAssignment,
                onDeleteRole = portalViewModel::deleteRoleAssignment,
                onOpenAiAssistant = onOpenAiAssistant
            )
        }

        composable<AdminRoute> { backStackEntry ->
            val route = backStackEntry.toRoute<AdminRoute>()
            val initialTab = runCatching { AdminTab.valueOf(route.initialTabName) }
                .getOrDefault(AdminTab.STAFF)

            AdminDashboardScreen(
                uiState = mergedUiState,
                initialTab = initialTab,
                onBack = { navController.popBackStack() },
                onBackHome = { navController.popBackStack(HomeRoute, inclusive = false) },
                onToggleLanguage = {
                    val next = authViewModel.toggleLanguage()
                    portalViewModel.syncLanguage(next)
                },
                onOpenLogin = { authViewModel.openLoginModal() },
                onClearBanner = portalViewModel::clearAdminBanner,
                onVerifyPayment = portalViewModel::verifyPayment,
                onModerateSubmission = portalViewModel::moderateSubmission,
                onModerateVideo = portalViewModel::moderateVideo,
                onCreatePost = portalViewModel::createFeedPost,
                onSaveMasterConfig = portalViewModel::updateMasterConfig,
                onSaveRole = portalViewModel::saveRoleAssignment,
                onDeleteRole = portalViewModel::deleteRoleAssignment
            )
        }
    }
}
