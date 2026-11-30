package org.jayatusuryapunj.suryapunj.ui.screens.karma

import android.graphics.Bitmap
import android.net.Uri
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.navigationBars
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Assignment
import androidx.compose.material.icons.filled.AutoAwesome
import androidx.compose.material.icons.filled.Contacts
import androidx.compose.material.icons.filled.Home
import androidx.compose.material.icons.filled.Person
import androidx.compose.material.icons.filled.PlayCircle
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.FloatingActionButton
import androidx.compose.material3.FloatingActionButtonDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.NavigationBar
import androidx.compose.material3.NavigationBarItem
import androidx.compose.material3.NavigationBarItemDefaults
import androidx.compose.material3.NavigationRail
import androidx.compose.material3.NavigationRailItem
import androidx.compose.material3.NavigationRailItemDefaults
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import org.jayatusuryapunj.suryapunj.R
import org.jayatusuryapunj.suryapunj.model.AttendanceType
import org.jayatusuryapunj.suryapunj.model.FeedTag
import org.jayatusuryapunj.suryapunj.model.GeneralEnquiryDetails
import org.jayatusuryapunj.suryapunj.model.Language
import org.jayatusuryapunj.suryapunj.model.MatrimonialDetails
import org.jayatusuryapunj.suryapunj.model.ModerationStatus
import org.jayatusuryapunj.suryapunj.model.SamajGauravDetails
import org.jayatusuryapunj.suryapunj.model.StudentAwardDetails
import org.jayatusuryapunj.suryapunj.model.UserRole
import org.jayatusuryapunj.suryapunj.model.VideoSourceType
import org.jayatusuryapunj.suryapunj.ui.components.SuryaTopBar
import org.jayatusuryapunj.suryapunj.ui.components.sansthaDotPatternBackground
import org.jayatusuryapunj.suryapunj.ui.theme.AmberBorder
import org.jayatusuryapunj.suryapunj.ui.theme.AmberContainer
import org.jayatusuryapunj.suryapunj.ui.theme.DeepSaffron
import org.jayatusuryapunj.suryapunj.ui.theme.PureWhite
import org.jayatusuryapunj.suryapunj.ui.theme.SaffronPrimary
import org.jayatusuryapunj.suryapunj.ui.theme.SlateBody
import org.jayatusuryapunj.suryapunj.ui.theme.SlateInk
import org.jayatusuryapunj.suryapunj.ui.theme.SlateMuted
import org.jayatusuryapunj.suryapunj.viewmodel.AdminTab
import org.jayatusuryapunj.suryapunj.viewmodel.AppUiState

enum class KarmaTab { FEED, VIDEOS, FORMS, DIRECTORY, PROFILE }

@Composable
fun KarmaShellScreen(
    uiState: AppUiState,
    onBackHome: () -> Unit,
    onOpenSegment: (String) -> Unit = {},
    onToggleLanguage: () -> Unit,
    onOpenLogin: () -> Unit,
    onOpenAdmin: (AdminTab) -> Unit,
    onSignOut: () -> Unit,
    onClearFormSuccess: () -> Unit,
    onClearAttendanceNotice: () -> Unit = {},
    onSubmitVideo: (String, String, String, Uri?, VideoSourceType, Boolean) -> Unit,
    onSubmitMatrimonial: (MatrimonialDetails, Uri?) -> Unit,
    onSubmitStudentAward: (StudentAwardDetails, Uri?) -> Unit,
    onSubmitSamajGaurav: (SamajGauravDetails) -> Unit,
    onSubmitEnquiry: (GeneralEnquiryDetails) -> Unit,
    onSubmitPayment: (String, Uri) -> Unit,
    onSubmitStaffAttendance: (
        segmentId: String,
        attendanceType: AttendanceType,
        latitude: Double,
        longitude: Double,
        accuracyMeters: Double,
        locationAddress: String,
        photoBitmap: Bitmap?,
        fallbackPhotoUri: Uri?,
        notes: String
    ) -> Unit = { _, _, _, _, _, _, _, _, _ -> },
    onSetViewAsRole: (UserRole?) -> Unit = {},
    onVerifyPayment: (String, ModerationStatus) -> Unit = { _, _ -> },
    onModerateSubmission: (String, ModerationStatus) -> Unit = { _, _ -> },
    onModerateVideo: (String, ModerationStatus) -> Unit = { _, _ -> },
    onCreatePost: (
        titleHi: String,
        titleEn: String,
        bodyHi: String,
        bodyEn: String,
        tag: FeedTag,
        location: String,
        pinned: Boolean,
        imageUri: Uri?
    ) -> Unit = { _, _, _, _, _, _, _, _ -> },
    onSaveMasterConfig: (upiId: String, feeInr: Int, qrUri: Uri?) -> Unit = { _, _, _ -> },
    onSaveRole: (
        email: String,
        role: UserRole,
        assignedSegments: List<String>,
        segmentRoles: Map<String, String>,
        staffPermissions: List<String>
    ) -> Unit = { _, _, _, _, _ -> },
    onDeleteRole: (String) -> Unit = {},
    onOpenAiAssistant: () -> Unit
) {
    var selectedTab by rememberSaveable { mutableStateOf(KarmaTab.FEED) }
    val lang = uiState.lang
    val t = uiState.strings

    LaunchedEffect(uiState.loading, uiState.user) {
        if (!uiState.loading && uiState.user == null) {
            onOpenLogin()
        }
    }

    if (uiState.user == null) {
        Scaffold(
            topBar = {
                SuryaTopBar(
                    uiState = uiState,
                    title = if (lang == Language.HI) "कर्मा — लॉगिन आवश्यक" else "Karma — Sign In Required",
                    showBack = true,
                    onBack = onBackHome,
                    onToggleLanguage = onToggleLanguage,
                    onOpenAdmin = { onOpenAdmin(AdminTab.PAYMENTS) },
                    onOpenProfile = { selectedTab = KarmaTab.PROFILE },
                    onOpenLogin = onOpenLogin
                )
            }
        ) { innerPadding ->
            Box(
                modifier = Modifier
                    .fillMaxSize()
                    .sansthaDotPatternBackground()
                    .padding(innerPadding)
                    .padding(20.dp),
                contentAlignment = Alignment.Center
            ) {
                Surface(
                    modifier = Modifier
                        .fillMaxWidth()
                        .widthIn(max = 420.dp)
                        .border(1.dp, AmberBorder, RoundedCornerShape(24.dp)),
                    shape = RoundedCornerShape(24.dp),
                    color = PureWhite,
                    shadowElevation = 4.dp
                ) {
                    Column(
                        modifier = Modifier.padding(22.dp),
                        horizontalAlignment = Alignment.CenterHorizontally,
                        verticalArrangement = Arrangement.spacedBy(12.dp)
                    ) {
                        Text(
                            text = if (lang == Language.HI) "आगे बढ़ने के लिए Google लॉगिन करें" else "Sign in with Google to continue",
                            style = MaterialTheme.typography.titleMedium,
                            color = SlateInk,
                            fontWeight = FontWeight.ExtraBold,
                            textAlign = TextAlign.Center
                        )
                        Text(
                            text = if (lang == Language.HI) {
                                "कर्मा प्रकल्प में प्रवेश के लिए एक बार Google लॉगिन आवश्यक है।"
                            } else {
                                "One-time Google Sign-In is required before entering the Karma portal."
                            },
                            style = MaterialTheme.typography.bodySmall,
                            color = SlateBody,
                            textAlign = TextAlign.Center
                        )
                        Button(
                            onClick = onOpenLogin,
                            shape = RoundedCornerShape(14.dp),
                            colors = ButtonDefaults.buttonColors(containerColor = SaffronPrimary),
                            modifier = Modifier.fillMaxWidth()
                        ) {
                            Text(if (lang == Language.HI) "लॉगिन विकल्प खोलें" else "Open Sign-In")
                        }
                        OutlinedButton(
                            onClick = onBackHome,
                            shape = RoundedCornerShape(14.dp),
                            modifier = Modifier.fillMaxWidth()
                        ) {
                            Text(if (lang == Language.HI) "होम पर वापस जाएं" else "Back to Home")
                        }
                    }
                }
            }
        }
        return
    }

    val navItems: List<Triple<KarmaTab, String, ImageVector>> = listOf(
        Triple(KarmaTab.FEED, t.tabFeed, Icons.Default.Home),
        Triple(KarmaTab.VIDEOS, t.tabVideos, Icons.Default.PlayCircle),
        Triple(KarmaTab.FORMS, t.tabForms, Icons.Default.Assignment),
        Triple(KarmaTab.DIRECTORY, t.tabDirectory, Icons.Default.Contacts),
        Triple(KarmaTab.PROFILE, t.tabProfile, Icons.Default.Person)
    )

    BoxWithConstraints(modifier = Modifier.fillMaxSize()) {
        val useRail = maxWidth >= 700.dp

        Scaffold(
            topBar = {
                SuryaTopBar(
                    uiState = uiState,
                    title = if (lang == Language.HI) "कर्मा • क्षत्रिय राजपूत एकता सम्मेलन" else "Karma • Rajput Ekta Sammelan",
                    showBack = true,
                    onBack = onBackHome,
                    onToggleLanguage = onToggleLanguage,
                    onOpenAdmin = { onOpenAdmin(AdminTab.PAYMENTS) },
                    onOpenProfile = { selectedTab = KarmaTab.PROFILE },
                    onOpenLogin = onOpenLogin
                )
            },
            floatingActionButton = {
                FloatingActionButton(
                    onClick = onOpenAiAssistant,
                    containerColor = SaffronPrimary,
                    contentColor = PureWhite,
                    shape = RoundedCornerShape(18.dp),
                    elevation = FloatingActionButtonDefaults.elevation(defaultElevation = 6.dp),
                    modifier = Modifier.testTag("karma_ai_fab")
                ) {
                    Icon(
                        imageVector = Icons.Default.AutoAwesome,
                        contentDescription = stringResource(R.string.cd_open_ai_assistant)
                    )
                }
            },
            bottomBar = {
                if (!useRail) {
                    NavigationBar(
                        containerColor = PureWhite,
                        tonalElevation = 4.dp,
                        windowInsets = WindowInsets.navigationBars
                    ) {
                        navItems.forEach { (tab, label, icon) ->
                            val selected = selectedTab == tab
                            NavigationBarItem(
                                selected = selected,
                                onClick = { selectedTab = tab },
                                icon = {
                                    Icon(
                                        imageVector = icon,
                                        contentDescription = label
                                    )
                                },
                                label = {
                                    Text(
                                        text = label,
                                        style = MaterialTheme.typography.labelSmall,
                                        maxLines = 1,
                                        overflow = TextOverflow.Ellipsis
                                    )
                                },
                                colors = NavigationBarItemDefaults.colors(
                                    selectedIconColor = DeepSaffron,
                                    selectedTextColor = DeepSaffron,
                                    indicatorColor = AmberContainer,
                                    unselectedIconColor = SlateMuted,
                                    unselectedTextColor = SlateMuted
                                ),
                                modifier = Modifier.testTag("nav_tab_${tab.name.lowercase()}")
                            )
                        }
                    }
                }
            }
        ) { innerPadding ->
            Row(
                modifier = Modifier
                    .fillMaxSize()
                    .sansthaDotPatternBackground()
                    .padding(innerPadding)
            ) {
                if (useRail) {
                    NavigationRail(
                        containerColor = PureWhite,
                        modifier = Modifier.fillMaxHeight()
                    ) {
                        Spacer(modifier = Modifier.height(12.dp))
                        navItems.forEach { (tab, label, icon) ->
                            NavigationRailItem(
                                selected = selectedTab == tab,
                                onClick = { selectedTab = tab },
                                icon = { Icon(icon, contentDescription = label) },
                                label = { Text(label, maxLines = 1, overflow = TextOverflow.Ellipsis) },
                                colors = NavigationRailItemDefaults.colors(
                                    selectedIconColor = DeepSaffron,
                                    selectedTextColor = DeepSaffron,
                                    indicatorColor = AmberContainer,
                                    unselectedIconColor = SlateMuted,
                                    unselectedTextColor = SlateMuted
                                )
                            )
                        }
                    }
                }

                Column(
                    modifier = Modifier
                        .weight(1f)
                        .fillMaxHeight(),
                    horizontalAlignment = Alignment.CenterHorizontally
                ) {
                    uiState.errorMessage?.let { err ->
                        Surface(
                            modifier = Modifier
                                .fillMaxWidth()
                                .widthIn(max = 680.dp)
                                .padding(horizontal = 14.dp, vertical = 6.dp)
                                .border(1.dp, org.jayatusuryapunj.suryapunj.ui.theme.CrimsonBorder, RoundedCornerShape(14.dp)),
                            shape = RoundedCornerShape(14.dp),
                            color = org.jayatusuryapunj.suryapunj.ui.theme.CrimsonLightBg
                        ) {
                            Text(
                                text = err,
                                style = MaterialTheme.typography.bodySmall,
                                color = org.jayatusuryapunj.suryapunj.ui.theme.RoyalCrimson,
                                modifier = Modifier.padding(horizontal = 12.dp, vertical = 8.dp)
                            )
                        }
                    }

                    val contentModifier = Modifier
                        .weight(1f)
                        .fillMaxWidth()
                        .widthIn(max = 680.dp)

                    when (selectedTab) {
                        KarmaTab.FEED -> KarmaFeedTab(
                            uiState = uiState,
                            onOpenAdminPosts = { onOpenAdmin(AdminTab.POSTS) },
                            modifier = contentModifier
                        )
                        KarmaTab.VIDEOS -> KarmaVideosTab(
                            uiState = uiState,
                            onSubmitVideo = onSubmitVideo,
                            modifier = contentModifier
                        )
                        KarmaTab.FORMS -> KarmaFormsTab(
                            uiState = uiState,
                            onClearSuccess = onClearFormSuccess,
                            onSubmitMatrimonial = onSubmitMatrimonial,
                            onSubmitStudentAward = onSubmitStudentAward,
                            onSubmitSamajGaurav = onSubmitSamajGaurav,
                            onSubmitEnquiry = onSubmitEnquiry,
                            modifier = contentModifier
                        )
                        KarmaTab.DIRECTORY -> KarmaDirectoryTab(
                            uiState = uiState,
                            onSubmitPayment = onSubmitPayment,
                            modifier = contentModifier
                        )
                        KarmaTab.PROFILE -> ProfileTab(
                            uiState = uiState,
                            onOpenAdmin = { onOpenAdmin(AdminTab.STAFF) },
                            onOpenSegment = onOpenSegment,
                            onSetViewAsRole = onSetViewAsRole,
                            onVerifyPayment = onVerifyPayment,
                            onModerateSubmission = onModerateSubmission,
                            onModerateVideo = onModerateVideo,
                            onCreatePost = onCreatePost,
                            onSaveMasterConfig = onSaveMasterConfig,
                            onSaveRole = onSaveRole,
                            onDeleteRole = onDeleteRole,
                            onSubmitStaffAttendance = onSubmitStaffAttendance,
                            onClearAttendanceNotice = onClearAttendanceNotice,
                            onSignOut = onSignOut,
                            modifier = contentModifier
                        )
                    }
                }
            }
        }
    }
}
