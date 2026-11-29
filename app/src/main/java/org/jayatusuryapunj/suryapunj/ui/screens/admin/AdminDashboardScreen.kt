package org.jayatusuryapunj.suryapunj.ui.screens.admin

import android.content.Intent
import android.net.Uri
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Assignment
import androidx.compose.material.icons.filled.Badge
import androidx.compose.material.icons.filled.Cancel
import androidx.compose.material.icons.filled.CheckCircle
import androidx.compose.material.icons.filled.CurrencyRupee
import androidx.compose.material.icons.filled.GppBad
import androidx.compose.material.icons.filled.GpsFixed
import androidx.compose.material.icons.filled.Newspaper
import androidx.compose.material.icons.filled.PlayCircle
import androidx.compose.material.icons.filled.Settings
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import coil.compose.AsyncImage
import org.jayatusuryapunj.suryapunj.R
import org.jayatusuryapunj.suryapunj.model.FeedTag
import org.jayatusuryapunj.suryapunj.model.Language
import org.jayatusuryapunj.suryapunj.model.MatrimonialGender
import org.jayatusuryapunj.suryapunj.model.ModerationStatus
import org.jayatusuryapunj.suryapunj.model.StudentClass
import org.jayatusuryapunj.suryapunj.model.UserRole
import org.jayatusuryapunj.suryapunj.ui.components.ModerationStatusPill
import org.jayatusuryapunj.suryapunj.ui.components.SuryaTopBar
import org.jayatusuryapunj.suryapunj.ui.components.sansthaDotPatternBackground
import org.jayatusuryapunj.suryapunj.ui.theme.AmberBorder
import org.jayatusuryapunj.suryapunj.ui.theme.AmberDarkText
import org.jayatusuryapunj.suryapunj.ui.theme.AmberGold
import org.jayatusuryapunj.suryapunj.ui.theme.CrimsonBorder
import org.jayatusuryapunj.suryapunj.ui.theme.CrimsonLightBg
import org.jayatusuryapunj.suryapunj.ui.theme.DeepCrimson
import org.jayatusuryapunj.suryapunj.ui.theme.DeepSaffron
import org.jayatusuryapunj.suryapunj.ui.theme.EmeraldBorder
import org.jayatusuryapunj.suryapunj.ui.theme.EmeraldContainer
import org.jayatusuryapunj.suryapunj.ui.theme.EmeraldSuccess
import org.jayatusuryapunj.suryapunj.ui.theme.EmeraldText
import org.jayatusuryapunj.suryapunj.ui.theme.OrangeAccent
import org.jayatusuryapunj.suryapunj.ui.theme.PureWhite
import org.jayatusuryapunj.suryapunj.ui.theme.RoyalCrimson
import org.jayatusuryapunj.suryapunj.ui.theme.SaffronPrimary
import org.jayatusuryapunj.suryapunj.ui.theme.SlateBody
import org.jayatusuryapunj.suryapunj.ui.theme.SlateBorder
import org.jayatusuryapunj.suryapunj.ui.theme.SlateInk
import org.jayatusuryapunj.suryapunj.ui.theme.SlateMuted
import org.jayatusuryapunj.suryapunj.viewmodel.AdminTab
import org.jayatusuryapunj.suryapunj.viewmodel.AppUiState

@Composable
fun AdminDashboardScreen(
    uiState: AppUiState,
    initialTab: AdminTab,
    onBack: () -> Unit,
    onBackHome: () -> Unit,
    onToggleLanguage: () -> Unit,
    onOpenLogin: () -> Unit,
    onClearBanner: () -> Unit,
    onVerifyPayment: (String, ModerationStatus, String?) -> Unit,
    onModerateSubmission: (String, ModerationStatus) -> Unit,
    onModerateVideo: (String, ModerationStatus) -> Unit,
    onCreatePost: (String, String, String, String, FeedTag, String, Boolean, Uri?) -> Unit,
    onSaveMasterConfig: (String, Int, Uri?) -> Unit,
    onSaveRole: (
        email: String,
        role: UserRole,
        assignedSegments: List<String>,
        segmentRoles: Map<String, String>,
        staffPermissions: List<String>
    ) -> Unit,
    onDeleteRole: (String) -> Unit
) {
    val lang = uiState.lang
    val t = uiState.strings
    val context = LocalContext.current
    var activeTab by rememberSaveable(initialTab) { mutableStateOf(initialTab) }

    if (uiState.user == null || !uiState.isAnyAdmin) {
        Scaffold(
            topBar = {
                SuryaTopBar(
                    uiState = uiState,
                    title = "Access Restricted",
                    showBack = true,
                    onBack = onBackHome,
                    onToggleLanguage = onToggleLanguage,
                    onOpenAdmin = {},
                    onOpenProfile = onBack,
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
                        .border(1.dp, CrimsonBorder, RoundedCornerShape(24.dp)),
                    shape = RoundedCornerShape(24.dp),
                    color = PureWhite,
                    shadowElevation = 4.dp
                ) {
                    Column(
                        modifier = Modifier.padding(22.dp),
                        horizontalAlignment = Alignment.CenterHorizontally,
                        verticalArrangement = Arrangement.spacedBy(10.dp)
                    ) {
                        Icon(
                            imageVector = Icons.Default.GppBad,
                            contentDescription = null,
                            tint = RoyalCrimson,
                            modifier = Modifier.size(44.dp)
                        )
                        Text(
                            text = if (lang == Language.HI) "केवल एडमिन के लिए" else "Admin Access Only",
                            style = MaterialTheme.typography.titleMedium,
                            color = SlateInk,
                            fontWeight = FontWeight.ExtraBold
                        )
                        Text(
                            text = if (lang == Language.HI) {
                                "इस पैनल को खोलने के लिए Admin या Master Admin अधिकार आवश्यक हैं।"
                            } else {
                                "You need Admin or Master Admin permissions to open this dashboard."
                            },
                            style = MaterialTheme.typography.bodySmall,
                            color = SlateBody,
                            textAlign = TextAlign.Center
                        )
                        Button(
                            onClick = onBackHome,
                            shape = RoundedCornerShape(14.dp),
                            colors = ButtonDefaults.buttonColors(containerColor = SaffronPrimary)
                        ) {
                            Text(t.backHome)
                        }
                    }
                }
            }
        }
        return
    }

    val tabs: List<Triple<AdminTab, String, Pair<ImageVector, Int?>>> = buildList {
        add(
            Triple(
                AdminTab.STAFF,
                if (lang == Language.HI) "स्टाफ व रोल" else "Staff & Roles",
                Icons.Default.Badge to uiState.roleAssignments.size
            )
        )
        add(
            Triple(
                AdminTab.ATTENDANCE,
                if (lang == Language.HI) "GPS उपस्थिति" else "GPS Attendance",
                Icons.Default.GpsFixed to uiState.allAttendanceRecords.size
            )
        )
        add(Triple(AdminTab.PAYMENTS, t.adminTabPayments, Icons.Default.CurrencyRupee to uiState.pendingPaymentsCount))
        add(Triple(AdminTab.SUBMISSIONS, t.adminTabSubmissions, Icons.Default.Assignment to uiState.pendingSubmissionsCount))
        add(Triple(AdminTab.VIDEOS, t.adminTabVideos, Icons.Default.PlayCircle to uiState.pendingVideosCount))
        add(Triple(AdminTab.POSTS, t.adminTabPosts, Icons.Default.Newspaper to null))
        if (uiState.isMasterAdmin) {
            add(Triple(AdminTab.MASTER, t.adminTabMaster, Icons.Default.Settings to null))
        }
    }

    Scaffold(
        topBar = {
            SuryaTopBar(
                uiState = uiState,
                title = if (uiState.isMasterAdmin) t.masterTitle else t.adminTitle,
                showBack = true,
                onBack = onBack,
                onToggleLanguage = onToggleLanguage,
                onOpenAdmin = {},
                onOpenProfile = onBack,
                onOpenLogin = onOpenLogin
            )
        }
    ) { innerPadding ->
        Box(
            modifier = Modifier
                .fillMaxSize()
                .sansthaDotPatternBackground()
                .padding(innerPadding)
                .navigationBarsPadding(),
            contentAlignment = Alignment.TopCenter
        ) {
            LazyColumn(
                modifier = Modifier
                    .fillMaxSize()
                    .widthIn(max = 820.dp),
                contentPadding = PaddingValues(14.dp),
                verticalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                // Summary Stats Row
                item {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.spacedBy(10.dp)
                    ) {
                        StatCard(uiState.pendingPaymentsCount, t.adminTabPayments, RoyalCrimson, Modifier.weight(1f))
                        StatCard(uiState.pendingSubmissionsCount, t.adminTabSubmissions, DeepSaffron, Modifier.weight(1f))
                        StatCard(uiState.pendingVideosCount, t.adminTabVideos, OrangeAccent, Modifier.weight(1f))
                    }
                }

                // Tab Bar
                item {
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .horizontalScroll(rememberScrollState()),
                        horizontalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        tabs.forEach { (tab, label, meta) ->
                            val (icon, count) = meta
                            val active = activeTab == tab
                            Row(
                                modifier = Modifier
                                    .testTag("admin_tab_${tab.name.lowercase()}")
                                    .clip(RoundedCornerShape(16.dp))
                                    .background(if (active) RoyalCrimson else PureWhite)
                                    .border(
                                        1.dp,
                                        if (active) RoyalCrimson else AmberBorder,
                                        RoundedCornerShape(16.dp)
                                    )
                                    .clickable {
                                        activeTab = tab
                                        onClearBanner()
                                    }
                                    .padding(horizontal = 12.dp, vertical = 9.dp),
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                Icon(
                                    imageVector = icon,
                                    contentDescription = null,
                                    tint = if (active) PureWhite else SlateInk,
                                    modifier = Modifier.size(15.dp)
                                )
                                Spacer(modifier = Modifier.width(6.dp))
                                Text(
                                    text = label,
                                    style = MaterialTheme.typography.labelMedium,
                                    color = if (active) PureWhite else SlateInk
                                )
                                if (count != null && count > 0) {
                                    Spacer(modifier = Modifier.width(6.dp))
                                    Box(
                                        modifier = Modifier
                                            .clip(RoundedCornerShape(50))
                                            .background(if (active) AmberGold else CrimsonLightBg)
                                            .padding(horizontal = 6.dp, vertical = 1.dp)
                                    ) {
                                        Text(
                                            text = count.toString(),
                                            style = MaterialTheme.typography.labelSmall,
                                            color = if (active) DeepCrimson else RoyalCrimson,
                                            fontWeight = FontWeight.ExtraBold
                                        )
                                    }
                                }
                            }
                        }
                    }
                }

                uiState.adminBannerMessage?.let { msg ->
                    item {
                        Box(
                            modifier = Modifier
                                .fillMaxWidth()
                                .clip(RoundedCornerShape(16.dp))
                                .background(EmeraldContainer)
                                .border(1.dp, EmeraldBorder, RoundedCornerShape(16.dp))
                                .padding(horizontal = 14.dp, vertical = 10.dp)
                        ) {
                            Text(
                                text = msg,
                                style = MaterialTheme.typography.labelMedium,
                                color = EmeraldText
                            )
                        }
                    }
                }

                uiState.errorMessage?.let { err ->
                    item {
                        Box(
                            modifier = Modifier
                                .fillMaxWidth()
                                .clip(RoundedCornerShape(16.dp))
                                .background(CrimsonLightBg)
                                .border(1.dp, CrimsonBorder, RoundedCornerShape(16.dp))
                                .padding(horizontal = 14.dp, vertical = 10.dp)
                        ) {
                            Text(
                                text = err,
                                style = MaterialTheme.typography.labelMedium,
                                color = RoyalCrimson
                            )
                        }
                    }
                }

                when (activeTab) {
                    AdminTab.PAYMENTS -> {
                        if (uiState.payments.isEmpty()) {
                            item { EmptyAdminQueueCard(t.emptyQueue) }
                        } else {
                            items(uiState.payments, key = { it.id }) { pay ->
                                Surface(
                                    modifier = Modifier
                                        .fillMaxWidth()
                                        .border(1.dp, AmberBorder, RoundedCornerShape(22.dp)),
                                    shape = RoundedCornerShape(22.dp),
                                    color = PureWhite,
                                    shadowElevation = 2.dp
                                ) {
                                    Column(
                                        modifier = Modifier.padding(14.dp),
                                        verticalArrangement = Arrangement.spacedBy(10.dp)
                                    ) {
                                        Row(
                                            modifier = Modifier.fillMaxWidth(),
                                            horizontalArrangement = Arrangement.SpaceBetween,
                                            verticalAlignment = Alignment.Top
                                        ) {
                                            Column(
                                                modifier = Modifier.weight(1f),
                                                verticalArrangement = Arrangement.spacedBy(3.dp)
                                            ) {
                                                ModerationStatusPill(
                                                    status = pay.status,
                                                    label = pay.status.name
                                                )
                                                Text(
                                                    text = pay.userName,
                                                    style = MaterialTheme.typography.titleSmall,
                                                    color = SlateInk,
                                                    fontWeight = FontWeight.ExtraBold
                                                )
                                                Text(
                                                    text = pay.userEmail,
                                                    style = MaterialTheme.typography.bodySmall,
                                                    color = SlateMuted
                                                )
                                                Text(
                                                    text = "₹${pay.amount} • UTR: ${pay.utrNumber}",
                                                    style = MaterialTheme.typography.labelMedium,
                                                    color = AmberDarkText
                                                )
                                            }
                                            if (pay.screenshotUrl.isNotBlank()) {
                                                val shotModel = androidx.compose.runtime.remember(pay.screenshotUrl) {
                                                    org.jayatusuryapunj.suryapunj.ui.components.resolveCoilImageModel(pay.screenshotUrl)
                                                }
                                                AsyncImage(
                                                    model = shotModel,
                                                    contentDescription = stringResource(R.string.cd_payment_proof),
                                                    contentScale = ContentScale.Crop,
                                                    modifier = Modifier
                                                        .size(74.dp)
                                                        .clip(RoundedCornerShape(12.dp))
                                                        .border(1.dp, SlateBorder, RoundedCornerShape(12.dp))
                                                )
                                            }
                                        }

                                        if (pay.status == ModerationStatus.PENDING) {
                                            ApproveRejectRow(
                                                approveLabel = t.approve,
                                                rejectLabel = t.reject,
                                                onApprove = { onVerifyPayment(pay.id, ModerationStatus.APPROVED, null) },
                                                onReject = {
                                                    onVerifyPayment(
                                                        pay.id,
                                                        ModerationStatus.REJECTED,
                                                        "Invalid or unclear UTR screenshot"
                                                    )
                                                }
                                            )
                                        }
                                    }
                                }
                            }
                        }
                    }

                    AdminTab.SUBMISSIONS -> {
                        if (uiState.submissions.isEmpty()) {
                            item { EmptyAdminQueueCard(t.emptyQueue) }
                        } else {
                            items(uiState.submissions, key = { it.id }) { sub ->
                                Surface(
                                    modifier = Modifier
                                        .fillMaxWidth()
                                        .border(1.dp, AmberBorder, RoundedCornerShape(22.dp)),
                                    shape = RoundedCornerShape(22.dp),
                                    color = PureWhite,
                                    shadowElevation = 2.dp
                                ) {
                                    Column(
                                        modifier = Modifier.padding(14.dp),
                                        verticalArrangement = Arrangement.spacedBy(8.dp)
                                    ) {
                                        Row(
                                            modifier = Modifier.fillMaxWidth(),
                                            horizontalArrangement = Arrangement.SpaceBetween,
                                            verticalAlignment = Alignment.CenterVertically
                                        ) {
                                            Text(
                                                text = "${sub.refCode} • ${t.categoryLabels[sub.formType] ?: sub.formType.name}",
                                                style = MaterialTheme.typography.labelMedium,
                                                color = DeepSaffron,
                                                modifier = Modifier.weight(1f)
                                            )
                                            ModerationStatusPill(status = sub.status, label = sub.status.name)
                                        }

                                        sub.matrimonial?.let { m ->
                                            Text(
                                                text = "${m.candidateName} (${if (m.gender == MatrimonialGender.GROOM) "वर" else "वधू"})",
                                                style = MaterialTheme.typography.titleSmall,
                                                color = SlateInk,
                                                fontWeight = FontWeight.ExtraBold
                                            )
                                            Text(
                                                text = "${m.dobOrAge} • ${m.education} • ${m.occupation}",
                                                style = MaterialTheme.typography.bodySmall,
                                                color = SlateBody
                                            )
                                            Text(
                                                text = "${m.gotraOrKul} • ${m.cityState} • ${m.contactPhone}",
                                                style = MaterialTheme.typography.bodySmall,
                                                color = SlateBody
                                            )
                                        }

                                        sub.studentAward?.let { s ->
                                            val clsText = if (s.className == StudentClass.TENTH) "10th" else "12th"
                                            Text(
                                                text = "${s.studentName} — $clsText (${s.percentage}%)",
                                                style = MaterialTheme.typography.titleSmall,
                                                color = SlateInk,
                                                fontWeight = FontWeight.ExtraBold
                                            )
                                            Text(
                                                text = "${s.schoolName}, ${s.district} • ${s.contactPhone}",
                                                style = MaterialTheme.typography.bodySmall,
                                                color = SlateBody
                                            )
                                        }

                                        sub.samajGaurav?.let { g ->
                                            Text(
                                                text = "${g.nomineeName} (${g.field})",
                                                style = MaterialTheme.typography.titleSmall,
                                                color = SlateInk,
                                                fontWeight = FontWeight.ExtraBold
                                            )
                                            Text(
                                                text = g.achievements,
                                                style = MaterialTheme.typography.bodySmall,
                                                color = SlateBody
                                            )
                                        }

                                        sub.enquiry?.let { e ->
                                            Text(
                                                text = "${e.fullName} (${e.city})",
                                                style = MaterialTheme.typography.titleSmall,
                                                color = SlateInk,
                                                fontWeight = FontWeight.ExtraBold
                                            )
                                            Text(
                                                text = e.message,
                                                style = MaterialTheme.typography.bodySmall,
                                                color = SlateBody
                                            )
                                        }

                                        if (sub.status == ModerationStatus.PENDING) {
                                            ApproveRejectRow(
                                                approveLabel = t.approve,
                                                rejectLabel = t.reject,
                                                onApprove = { onModerateSubmission(sub.id, ModerationStatus.APPROVED) },
                                                onReject = { onModerateSubmission(sub.id, ModerationStatus.REJECTED) }
                                            )
                                        }
                                    }
                                }
                            }
                        }
                    }

                    AdminTab.VIDEOS -> {
                        if (uiState.videos.isEmpty()) {
                            item { EmptyAdminQueueCard(t.emptyQueue) }
                        } else {
                            items(uiState.videos, key = { it.id }) { v ->
                                Surface(
                                    modifier = Modifier
                                        .fillMaxWidth()
                                        .border(1.dp, AmberBorder, RoundedCornerShape(22.dp)),
                                    shape = RoundedCornerShape(22.dp),
                                    color = PureWhite,
                                    shadowElevation = 2.dp
                                ) {
                                    Column(
                                        modifier = Modifier.padding(14.dp),
                                        verticalArrangement = Arrangement.spacedBy(8.dp)
                                    ) {
                                        Row(
                                            modifier = Modifier.fillMaxWidth(),
                                            horizontalArrangement = Arrangement.SpaceBetween,
                                            verticalAlignment = Alignment.Top
                                        ) {
                                            Column(modifier = Modifier.weight(1f)) {
                                                Text(
                                                    text = v.title,
                                                    style = MaterialTheme.typography.titleSmall,
                                                    color = SlateInk,
                                                    fontWeight = FontWeight.ExtraBold
                                                )
                                                Text(
                                                    text = "${v.uploadedByName} • ${v.sourceType.name}",
                                                    style = MaterialTheme.typography.bodySmall,
                                                    color = SlateMuted
                                                )
                                                Text(
                                                    text = if (lang == Language.HI) "वीडियो लिंक खोलें" else "Preview Video Link",
                                                    style = MaterialTheme.typography.labelMedium,
                                                    color = DeepSaffron,
                                                    modifier = Modifier
                                                        .clickable {
                                                            runCatching {
                                                                context.startActivity(
                                                                    Intent(Intent.ACTION_VIEW, Uri.parse(v.videoUrl))
                                                                )
                                                            }
                                                        }
                                                        .padding(vertical = 4.dp)
                                                )
                                            }
                                            ModerationStatusPill(status = v.status, label = v.status.name)
                                        }

                                        if (v.status == ModerationStatus.PENDING) {
                                            ApproveRejectRow(
                                                approveLabel = t.approve,
                                                rejectLabel = t.reject,
                                                onApprove = { onModerateVideo(v.id, ModerationStatus.APPROVED) },
                                                onReject = { onModerateVideo(v.id, ModerationStatus.REJECTED) }
                                            )
                                        }
                                    }
                                }
                            }
                        }
                    }

                    AdminTab.POSTS -> {
                        item {
                            AdminCreatePostSection(
                                uiState = uiState,
                                onCreatePost = onCreatePost
                            )
                        }
                    }

                    AdminTab.STAFF -> {
                        item {
                            StaffManagementAdminSection(
                                uiState = uiState,
                                onSaveRole = onSaveRole,
                                onDeleteRole = onDeleteRole
                            )
                        }
                    }

                    AdminTab.ATTENDANCE -> {
                        item {
                            AdminStaffAttendanceSection(
                                uiState = uiState
                            )
                        }
                    }

                    AdminTab.MASTER -> {
                        if (uiState.isMasterAdmin) {
                            item {
                                MasterAdminSettingsSection(
                                    uiState = uiState,
                                    onSaveConfig = onSaveMasterConfig,
                                    onSaveRole = onSaveRole,
                                    onDeleteRole = onDeleteRole
                                )
                            }
                        }
                    }
                }
            }
        }
    }
}

@Composable
private fun StatCard(count: Int, label: String, accentColor: Color, modifier: Modifier = Modifier) {
    Surface(
        modifier = modifier.border(1.dp, AmberBorder, RoundedCornerShape(18.dp)),
        shape = RoundedCornerShape(18.dp),
        color = PureWhite,
        shadowElevation = 1.dp
    ) {
        Column(
            modifier = Modifier.padding(vertical = 12.dp, horizontal = 8.dp),
            horizontalAlignment = Alignment.CenterHorizontally
        ) {
            Text(
                text = count.toString(),
                style = MaterialTheme.typography.headlineSmall,
                color = accentColor,
                fontWeight = FontWeight.Black
            )
            Text(
                text = label,
                style = MaterialTheme.typography.labelSmall,
                color = SlateBody,
                textAlign = TextAlign.Center
            )
        }
    }
}

@Composable
private fun EmptyAdminQueueCard(message: String) {
    Surface(
        modifier = Modifier
            .fillMaxWidth()
            .border(1.dp, AmberBorder, RoundedCornerShape(22.dp)),
        shape = RoundedCornerShape(22.dp),
        color = PureWhite
    ) {
        Text(
            text = message,
            style = MaterialTheme.typography.bodyMedium,
            color = SlateMuted,
            textAlign = TextAlign.Center,
            modifier = Modifier.padding(28.dp)
        )
    }
}

@Composable
private fun ApproveRejectRow(
    approveLabel: String,
    rejectLabel: String,
    onApprove: () -> Unit,
    onReject: () -> Unit
) {
    Row(
        modifier = Modifier.fillMaxWidth(),
        horizontalArrangement = Arrangement.spacedBy(8.dp)
    ) {
        Button(
            onClick = onApprove,
            shape = RoundedCornerShape(12.dp),
            colors = ButtonDefaults.buttonColors(containerColor = EmeraldSuccess),
            modifier = Modifier.weight(1f)
        ) {
            Icon(Icons.Default.CheckCircle, contentDescription = null, modifier = Modifier.size(16.dp))
            Spacer(modifier = Modifier.width(5.dp))
            Text(approveLabel, style = MaterialTheme.typography.labelMedium)
        }
        OutlinedButton(
            onClick = onReject,
            shape = RoundedCornerShape(12.dp),
            border = androidx.compose.foundation.BorderStroke(1.dp, CrimsonBorder),
            colors = ButtonDefaults.outlinedButtonColors(
                containerColor = CrimsonLightBg,
                contentColor = RoyalCrimson
            ),
            modifier = Modifier.weight(1f)
        ) {
            Icon(Icons.Default.Cancel, contentDescription = null, modifier = Modifier.size(16.dp))
            Spacer(modifier = Modifier.width(5.dp))
            Text(rejectLabel, style = MaterialTheme.typography.labelMedium)
        }
    }
}
