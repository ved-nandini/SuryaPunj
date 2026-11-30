package org.jayatusuryapunj.suryapunj.ui.screens.karma

import android.graphics.Bitmap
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
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.Logout
import androidx.compose.material.icons.filled.Assignment
import androidx.compose.material.icons.filled.AutoAwesome
import androidx.compose.material.icons.filled.Cancel
import androidx.compose.material.icons.filled.CheckCircle
import androidx.compose.material.icons.filled.CurrencyRupee
import androidx.compose.material.icons.filled.LocationOn
import androidx.compose.material.icons.filled.Lock
import androidx.compose.material.icons.filled.LockOpen
import androidx.compose.material.icons.filled.Newspaper
import androidx.compose.material.icons.filled.Phone
import androidx.compose.material.icons.filled.PlayCircle
import androidx.compose.material.icons.filled.Settings
import androidx.compose.material.icons.filled.VerifiedUser
import androidx.compose.material.icons.filled.Visibility
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import coil.compose.AsyncImage
import org.jayatusuryapunj.suryapunj.data.OrganizationsData
import org.jayatusuryapunj.suryapunj.model.AttendanceType
import org.jayatusuryapunj.suryapunj.model.FeedTag
import org.jayatusuryapunj.suryapunj.model.Language
import org.jayatusuryapunj.suryapunj.model.ModerationStatus
import org.jayatusuryapunj.suryapunj.model.UserRole
import org.jayatusuryapunj.suryapunj.ui.components.ModerationStatusPill
import org.jayatusuryapunj.suryapunj.ui.components.StaffRoleAndAttendanceSection
import org.jayatusuryapunj.suryapunj.ui.components.resolveCoilImageModel
import org.jayatusuryapunj.suryapunj.ui.screens.admin.AdminCreatePostSection
import org.jayatusuryapunj.suryapunj.ui.screens.admin.MasterAdminSettingsSection
import org.jayatusuryapunj.suryapunj.ui.theme.AmberBorder
import org.jayatusuryapunj.suryapunj.ui.theme.AmberContainer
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
import org.jayatusuryapunj.suryapunj.ui.theme.PureWhite
import org.jayatusuryapunj.suryapunj.ui.theme.RoyalCrimson
import org.jayatusuryapunj.suryapunj.ui.theme.SaffronPrimary
import org.jayatusuryapunj.suryapunj.ui.theme.SlateBorder
import org.jayatusuryapunj.suryapunj.ui.theme.SlateInk
import org.jayatusuryapunj.suryapunj.ui.theme.SlateMuted
import org.jayatusuryapunj.suryapunj.ui.theme.SlateSurface
import org.jayatusuryapunj.suryapunj.ui.theme.SoftAmberSurface
import org.jayatusuryapunj.suryapunj.viewmodel.AppUiState

private enum class InlineProfileAdminTab { VIDEOS, SUBMISSIONS, POSTS, PAYMENTS, MASTER }

@Composable
fun ProfileTab(
    uiState: AppUiState,
    onOpenAdmin: () -> Unit,
    onOpenSegment: (String) -> Unit = {},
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
    onClearAttendanceNotice: () -> Unit = {},
    onSignOut: () -> Unit,
    modifier: Modifier = Modifier
) {
    val user = uiState.user ?: return
    val lang = uiState.lang
    val t = uiState.strings
    val submissions = uiState.userSubmissions
    var inlineAdminTab by rememberSaveable { mutableStateOf(InlineProfileAdminTab.VIDEOS) }

    LaunchedEffect(uiState.isMasterAdmin) {
        if (!uiState.isMasterAdmin && inlineAdminTab == InlineProfileAdminTab.MASTER) {
            inlineAdminTab = InlineProfileAdminTab.VIDEOS
        }
    }

    LazyColumn(
        modifier = modifier,
        contentPadding = PaddingValues(14.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp)
    ) {
        // Master Admin Only: View-As Role Switcher
        if (uiState.realIsMasterAdmin) {
            item {
                Surface(
                    modifier = Modifier
                        .fillMaxWidth()
                        .border(1.5.dp, AmberGold, RoundedCornerShape(22.dp)),
                    shape = RoundedCornerShape(22.dp),
                    color = SoftAmberSurface,
                    shadowElevation = 2.dp
                ) {
                    Column(
                        modifier = Modifier.padding(14.dp),
                        verticalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(6.dp)
                        ) {
                            Icon(
                                imageVector = Icons.Default.Visibility,
                                contentDescription = null,
                                tint = RoyalCrimson,
                                modifier = Modifier.size(16.dp)
                            )
                            Text(
                                text = if (lang == Language.HI) {
                                    "मास्टर एडमिन व्यू स्विचर (प्रोफ़ाइल प्रीव्यू)"
                                } else {
                                    "Master Admin View Switcher"
                                },
                                style = MaterialTheme.typography.labelLarge,
                                color = DeepCrimson,
                                fontWeight = FontWeight.ExtraBold
                            )
                        }
                        Text(
                            text = if (lang == Language.HI) {
                                "Admin, Staff या User मोड में जाकर देखें कि अन्य कैटेगरी की प्रोफ़ाइल कैसी दिखती है।"
                            } else {
                                "Preview Profile & app controls as Admin, Staff, or User."
                            },
                            style = MaterialTheme.typography.bodySmall,
                            color = SlateMuted
                        )
                        Row(
                            modifier = Modifier
                                .fillMaxWidth()
                                .horizontalScroll(rememberScrollState()),
                            horizontalArrangement = Arrangement.spacedBy(6.dp)
                        ) {
                            listOf(
                                UserRole.MASTER_ADMIN to "Master Admin",
                                UserRole.ADMIN to "Admin",
                                UserRole.STAFF to "Staff",
                                UserRole.USER to "User"
                            ).forEach { (role, label) ->
                                val selected = uiState.effectiveRole == role
                                Box(
                                    modifier = Modifier
                                        .clip(RoundedCornerShape(12.dp))
                                        .background(if (selected) RoyalCrimson else PureWhite)
                                        .border(
                                            1.dp,
                                            if (selected) RoyalCrimson else AmberBorder,
                                            RoundedCornerShape(12.dp)
                                        )
                                        .clickable { onSetViewAsRole(role) }
                                        .padding(horizontal = 12.dp, vertical = 8.dp)
                                ) {
                                    Text(
                                        text = label,
                                        style = MaterialTheme.typography.labelMedium,
                                        color = if (selected) PureWhite else SlateInk,
                                        fontWeight = FontWeight.ExtraBold
                                    )
                                }
                            }
                        }
                    }
                }
            }
        }

        // Unified Profile Card
        item {
            Surface(
                modifier = Modifier
                    .fillMaxWidth()
                    .border(1.dp, AmberBorder, RoundedCornerShape(24.dp)),
                shape = RoundedCornerShape(24.dp),
                color = PureWhite,
                shadowElevation = 2.dp
            ) {
                Column(
                    modifier = Modifier.padding(18.dp),
                    verticalArrangement = Arrangement.spacedBy(12.dp)
                ) {
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(14.dp)
                    ) {
                        Box(
                            modifier = Modifier
                                .size(62.dp)
                                .clip(CircleShape)
                                .background(
                                    Brush.linearGradient(listOf(SaffronPrimary, RoyalCrimson))
                                ),
                            contentAlignment = Alignment.Center
                        ) {
                            Text(
                                text = user.displayName.firstOrNull()?.uppercase() ?: "S",
                                style = MaterialTheme.typography.headlineSmall,
                                color = PureWhite,
                                fontWeight = FontWeight.ExtraBold
                            )
                        }

                        Column(modifier = Modifier.weight(1f)) {
                            Text(
                                text = user.displayName,
                                style = MaterialTheme.typography.titleMedium,
                                color = SlateInk,
                                fontWeight = FontWeight.ExtraBold,
                                maxLines = 1,
                                overflow = TextOverflow.Ellipsis
                            )
                            Text(
                                text = user.email,
                                style = MaterialTheme.typography.bodySmall,
                                color = SlateMuted,
                                maxLines = 1,
                                overflow = TextOverflow.Ellipsis
                            )
                            Spacer(modifier = Modifier.height(6.dp))
                            Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                                Box(
                                    modifier = Modifier
                                        .clip(RoundedCornerShape(50))
                                        .background(AmberContainer)
                                        .padding(horizontal = 9.dp, vertical = 3.dp)
                                ) {
                                    Text(
                                        text = "${t.roleLabel}: ${t.roleLabels[uiState.effectiveRole] ?: uiState.effectiveRole.name}",
                                        style = MaterialTheme.typography.labelSmall,
                                        color = AmberDarkText
                                    )
                                }
                            }
                            Spacer(modifier = Modifier.height(4.dp))
                            Row(
                                modifier = Modifier
                                    .clip(RoundedCornerShape(50))
                                    .background(if (uiState.isDirectoryUnlocked) EmeraldContainer else SlateSurface)
                                    .padding(horizontal = 9.dp, vertical = 3.dp),
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                Icon(
                                    imageVector = if (uiState.isDirectoryUnlocked) Icons.Default.LockOpen else Icons.Default.Lock,
                                    contentDescription = null,
                                    tint = if (uiState.isDirectoryUnlocked) EmeraldText else SlateMuted,
                                    modifier = Modifier.size(12.dp)
                                )
                                Spacer(modifier = Modifier.width(4.dp))
                                Text(
                                    text = if (uiState.isDirectoryUnlocked) t.accessUnlocked else t.accessLocked,
                                    style = MaterialTheme.typography.labelSmall,
                                    color = if (uiState.isDirectoryUnlocked) EmeraldText else SlateMuted
                                )
                            }
                        }
                    }

                    // Common Member Contact & Address Details when available
                    val addressParts = listOfNotNull(
                        user.fullAddress?.takeIf { it.isNotBlank() },
                        user.city?.takeIf { it.isNotBlank() },
                        user.district?.takeIf { it.isNotBlank() },
                        user.state?.takeIf { it.isNotBlank() }
                    )
                    if (!user.phone.isNullOrBlank() || addressParts.isNotEmpty() || !user.interestedSegment.isNullOrBlank()) {
                        Column(
                            modifier = Modifier
                                .fillMaxWidth()
                                .clip(RoundedCornerShape(14.dp))
                                .background(SoftAmberSurface)
                                .border(1.dp, AmberContainer, RoundedCornerShape(14.dp))
                                .padding(12.dp),
                            verticalArrangement = Arrangement.spacedBy(6.dp)
                        ) {
                            user.phone?.takeIf { it.isNotBlank() }?.let { phone ->
                                Row(verticalAlignment = Alignment.CenterVertically) {
                                    Icon(Icons.Default.Phone, null, tint = DeepSaffron, modifier = Modifier.size(14.dp))
                                    Spacer(modifier = Modifier.width(6.dp))
                                    Text(phone, style = MaterialTheme.typography.bodySmall, color = SlateInk, fontWeight = FontWeight.SemiBold)
                                }
                            }
                            user.interestedSegment?.takeIf { it.isNotBlank() }?.let { seg ->
                                val segLabel = if (seg == "sanstha") {
                                    if (lang == Language.HI) "जयतु सूर्य पुंज मुख्य संस्था" else "Jayatu Surya Punj Sanstha"
                                } else {
                                    OrganizationsData.segmentDisplayName(seg, lang)
                                }
                                Row(verticalAlignment = Alignment.CenterVertically) {
                                    Icon(Icons.Default.AutoAwesome, null, tint = DeepSaffron, modifier = Modifier.size(14.dp))
                                    Spacer(modifier = Modifier.width(6.dp))
                                    Text(segLabel, style = MaterialTheme.typography.bodySmall, color = AmberDarkText, fontWeight = FontWeight.Bold)
                                }
                            }
                            if (addressParts.isNotEmpty()) {
                                Row(verticalAlignment = Alignment.Top) {
                                    Icon(Icons.Default.LocationOn, null, tint = DeepSaffron, modifier = Modifier.size(14.dp))
                                    Spacer(modifier = Modifier.width(6.dp))
                                    Text(addressParts.joinToString(", "), style = MaterialTheme.typography.bodySmall, color = SlateMuted)
                                }
                            }
                        }
                    }

                    Box(
                        modifier = Modifier
                            .fillMaxWidth()
                            .clip(RoundedCornerShape(12.dp))
                            .background(SoftAmberSurface)
                            .padding(10.dp)
                    ) {
                        Text(
                            text = t.globalNote,
                            style = MaterialTheme.typography.bodySmall,
                            color = AmberDarkText
                        )
                    }

                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        if (uiState.isAnyAdmin) {
                            OutlinedButton(
                                onClick = onOpenAdmin,
                                shape = RoundedCornerShape(14.dp),
                                border = androidx.compose.foundation.BorderStroke(1.dp, AmberBorder),
                                modifier = Modifier
                                    .weight(1f)
                                    .testTag("profile_admin_panel_button")
                            ) {
                                Icon(
                                    imageVector = if (uiState.isMasterAdmin) Icons.Default.AutoAwesome else Icons.Default.VerifiedUser,
                                    contentDescription = null,
                                    tint = RoyalCrimson,
                                    modifier = Modifier.size(16.dp)
                                )
                                Spacer(modifier = Modifier.width(6.dp))
                                Text(
                                    text = if (uiState.isMasterAdmin) t.openMasterPanel else t.openAdminPanel,
                                    style = MaterialTheme.typography.labelMedium,
                                    color = RoyalCrimson,
                                    maxLines = 1,
                                    overflow = TextOverflow.Ellipsis
                                )
                            }
                        }

                        OutlinedButton(
                            onClick = onSignOut,
                            shape = RoundedCornerShape(14.dp),
                            border = androidx.compose.foundation.BorderStroke(1.dp, CrimsonBorder),
                            colors = ButtonDefaults.outlinedButtonColors(
                                containerColor = CrimsonLightBg,
                                contentColor = RoyalCrimson
                            ),
                            modifier = Modifier.testTag("profile_signout_button")
                        ) {
                            Icon(
                                imageVector = Icons.AutoMirrored.Filled.Logout,
                                contentDescription = null,
                                modifier = Modifier.size(16.dp)
                            )
                            Spacer(modifier = Modifier.width(5.dp))
                            Text(
                                text = t.signOut,
                                style = MaterialTheme.typography.labelMedium
                            )
                        }
                    }
                }
            }
        }

        // Inline Master Admin & Admin Approvals / Settings Directly Inside Profile Tab
        if (uiState.isKarmaAdmin || uiState.isMasterAdmin) {
            item {
                Surface(
                    modifier = Modifier
                        .fillMaxWidth()
                        .border(1.dp, AmberBorder, RoundedCornerShape(24.dp)),
                    shape = RoundedCornerShape(24.dp),
                    color = PureWhite,
                    shadowElevation = 2.dp
                ) {
                    Column(
                        modifier = Modifier.padding(16.dp),
                        verticalArrangement = Arrangement.spacedBy(12.dp)
                    ) {
                        Text(
                            text = if (uiState.isMasterAdmin) {
                                if (lang == Language.HI) "मास्टर एडमिन अप्रूवल व सेटिंग्स" else "Master Admin Approvals & Settings"
                            } else {
                                if (lang == Language.HI) "एडमिन अप्रूवल व पोस्ट" else "Admin Approvals & Posts"
                            },
                            style = MaterialTheme.typography.titleSmall,
                            color = RoyalCrimson,
                            fontWeight = FontWeight.ExtraBold
                        )

                        uiState.adminBannerMessage?.let { msg ->
                            Box(
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .clip(RoundedCornerShape(12.dp))
                                    .background(EmeraldContainer)
                                    .border(1.dp, EmeraldBorder, RoundedCornerShape(12.dp))
                                    .padding(10.dp)
                            ) {
                                Text(msg, style = MaterialTheme.typography.labelMedium, color = EmeraldText)
                            }
                        }

                        val tabItems = buildList {
                            add(Triple(InlineProfileAdminTab.VIDEOS, t.adminTabVideos to uiState.pendingVideosCount, Icons.Default.PlayCircle))
                            add(Triple(InlineProfileAdminTab.SUBMISSIONS, t.adminTabSubmissions to uiState.pendingSubmissionsCount, Icons.Default.Assignment))
                            add(Triple(InlineProfileAdminTab.POSTS, t.adminTabPosts to 0, Icons.Default.Newspaper))
                            add(Triple(InlineProfileAdminTab.PAYMENTS, t.adminTabPayments to uiState.pendingPaymentsCount, Icons.Default.CurrencyRupee))
                            if (uiState.isMasterAdmin) {
                                add(Triple(InlineProfileAdminTab.MASTER, t.adminTabMaster to 0, Icons.Default.Settings))
                            }
                        }

                        Row(
                            modifier = Modifier
                                .fillMaxWidth()
                                .horizontalScroll(rememberScrollState()),
                            horizontalArrangement = Arrangement.spacedBy(6.dp)
                        ) {
                            tabItems.forEach { (tab, labelAndCount, icon) ->
                                val (label, count) = labelAndCount
                                val active = inlineAdminTab == tab
                                Row(
                                    modifier = Modifier
                                        .clip(RoundedCornerShape(14.dp))
                                        .background(if (active) RoyalCrimson else SoftAmberSurface)
                                        .border(1.dp, if (active) RoyalCrimson else AmberBorder, RoundedCornerShape(14.dp))
                                        .clickable { inlineAdminTab = tab }
                                        .padding(horizontal = 10.dp, vertical = 8.dp),
                                    verticalAlignment = Alignment.CenterVertically
                                ) {
                                    Icon(
                                        imageVector = icon,
                                        contentDescription = null,
                                        tint = if (active) PureWhite else SlateInk,
                                        modifier = Modifier.size(14.dp)
                                    )
                                    Spacer(modifier = Modifier.width(5.dp))
                                    Text(
                                        text = label,
                                        style = MaterialTheme.typography.labelSmall,
                                        color = if (active) PureWhite else SlateInk,
                                        fontWeight = FontWeight.Bold
                                    )
                                    if (count > 0) {
                                        Spacer(modifier = Modifier.width(4.dp))
                                        Box(
                                            modifier = Modifier
                                                .clip(RoundedCornerShape(50))
                                                .background(if (active) AmberGold else CrimsonLightBg)
                                                .padding(horizontal = 5.dp, vertical = 1.dp)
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

                        when (inlineAdminTab) {
                            InlineProfileAdminTab.VIDEOS -> {
                                if (uiState.videos.isEmpty()) {
                                    Text(t.emptyQueue, style = MaterialTheme.typography.bodySmall, color = SlateMuted)
                                } else {
                                    uiState.videos.forEach { vid ->
                                        Column(
                                            modifier = Modifier
                                                .fillMaxWidth()
                                                .clip(RoundedCornerShape(16.dp))
                                                .background(SoftAmberSurface)
                                                .border(1.dp, AmberContainer, RoundedCornerShape(16.dp))
                                                .padding(12.dp),
                                            verticalArrangement = Arrangement.spacedBy(6.dp)
                                        ) {
                                            Row(
                                                modifier = Modifier.fillMaxWidth(),
                                                horizontalArrangement = Arrangement.SpaceBetween,
                                                verticalAlignment = Alignment.CenterVertically
                                            ) {
                                                Text(
                                                    text = vid.title,
                                                    style = MaterialTheme.typography.labelLarge,
                                                    color = SlateInk,
                                                    fontWeight = FontWeight.ExtraBold,
                                                    modifier = Modifier.weight(1f)
                                                )
                                                ModerationStatusPill(status = vid.status, label = vid.status.name)
                                            }
                                            Text(
                                                text = "${vid.uploadedByName} • ${vid.videoUrl}",
                                                style = MaterialTheme.typography.bodySmall,
                                                color = SlateMuted,
                                                maxLines = 2,
                                                overflow = TextOverflow.Ellipsis
                                            )
                                            ProfileApproveRejectRow(
                                                approveLabel = t.approve,
                                                rejectLabel = t.reject,
                                                onApprove = { onModerateVideo(vid.id, ModerationStatus.APPROVED) },
                                                onReject = { onModerateVideo(vid.id, ModerationStatus.REJECTED) }
                                            )
                                        }
                                    }
                                }
                            }

                            InlineProfileAdminTab.SUBMISSIONS -> {
                                if (uiState.submissions.isEmpty()) {
                                    Text(t.emptyQueue, style = MaterialTheme.typography.bodySmall, color = SlateMuted)
                                } else {
                                    uiState.submissions.forEach { sub ->
                                        val title = sub.matrimonial?.candidateName
                                            ?: sub.studentAward?.studentName
                                            ?: sub.samajGaurav?.nomineeName
                                            ?: sub.enquiry?.fullName
                                            ?: sub.refCode
                                        Column(
                                            modifier = Modifier
                                                .fillMaxWidth()
                                                .clip(RoundedCornerShape(16.dp))
                                                .background(SoftAmberSurface)
                                                .border(1.dp, AmberContainer, RoundedCornerShape(16.dp))
                                                .padding(12.dp),
                                            verticalArrangement = Arrangement.spacedBy(6.dp)
                                        ) {
                                            Row(
                                                modifier = Modifier.fillMaxWidth(),
                                                horizontalArrangement = Arrangement.SpaceBetween,
                                                verticalAlignment = Alignment.CenterVertically
                                            ) {
                                                Column(modifier = Modifier.weight(1f)) {
                                                    Text(
                                                        text = "${sub.refCode} • ${t.categoryLabels[sub.formType] ?: sub.formType.name}",
                                                        style = MaterialTheme.typography.labelSmall,
                                                        color = DeepSaffron,
                                                        fontWeight = FontWeight.Bold
                                                    )
                                                    Text(
                                                        text = title,
                                                        style = MaterialTheme.typography.labelLarge,
                                                        color = SlateInk,
                                                        fontWeight = FontWeight.ExtraBold
                                                    )
                                                }
                                                ModerationStatusPill(status = sub.status, label = sub.status.name)
                                            }
                                            ProfileApproveRejectRow(
                                                approveLabel = t.approve,
                                                rejectLabel = t.reject,
                                                onApprove = { onModerateSubmission(sub.id, ModerationStatus.APPROVED) },
                                                onReject = { onModerateSubmission(sub.id, ModerationStatus.REJECTED) }
                                            )
                                        }
                                    }
                                }
                            }

                            InlineProfileAdminTab.POSTS -> {
                                AdminCreatePostSection(
                                    uiState = uiState,
                                    onCreatePost = onCreatePost
                                )
                            }

                            InlineProfileAdminTab.PAYMENTS -> {
                                if (uiState.payments.isEmpty()) {
                                    Text(t.emptyQueue, style = MaterialTheme.typography.bodySmall, color = SlateMuted)
                                } else {
                                    uiState.payments.forEach { pay ->
                                        Column(
                                            modifier = Modifier
                                                .fillMaxWidth()
                                                .clip(RoundedCornerShape(16.dp))
                                                .background(SoftAmberSurface)
                                                .border(1.dp, AmberContainer, RoundedCornerShape(16.dp))
                                                .padding(12.dp),
                                            verticalArrangement = Arrangement.spacedBy(6.dp)
                                        ) {
                                            Row(
                                                modifier = Modifier.fillMaxWidth(),
                                                horizontalArrangement = Arrangement.SpaceBetween,
                                                verticalAlignment = Alignment.CenterVertically
                                            ) {
                                                Column(modifier = Modifier.weight(1f)) {
                                                    Text(pay.userName, style = MaterialTheme.typography.labelLarge, color = SlateInk, fontWeight = FontWeight.ExtraBold)
                                                    Text("₹${pay.amount} • UTR: ${pay.utrNumber}", style = MaterialTheme.typography.bodySmall, color = AmberDarkText)
                                                }
                                                if (pay.screenshotUrl.isNotBlank()) {
                                                    val shotModel = remember(pay.screenshotUrl) { resolveCoilImageModel(pay.screenshotUrl) }
                                                    AsyncImage(
                                                        model = shotModel,
                                                        contentDescription = null,
                                                        contentScale = ContentScale.Crop,
                                                        modifier = Modifier
                                                            .size(56.dp)
                                                            .clip(RoundedCornerShape(10.dp))
                                                            .border(1.dp, SlateBorder, RoundedCornerShape(10.dp))
                                                    )
                                                }
                                            }
                                            if (pay.status == ModerationStatus.PENDING) {
                                                ProfileApproveRejectRow(
                                                    approveLabel = t.approve,
                                                    rejectLabel = t.reject,
                                                    onApprove = { onVerifyPayment(pay.id, ModerationStatus.APPROVED) },
                                                    onReject = { onVerifyPayment(pay.id, ModerationStatus.REJECTED) }
                                                )
                                            } else {
                                                ModerationStatusPill(status = pay.status, label = pay.status.name)
                                            }
                                        }
                                    }
                                }
                            }

                            InlineProfileAdminTab.MASTER -> {
                                if (uiState.isMasterAdmin) {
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

        // Staff Profile Details + Common Real-Time GPS & Live Camera Photo Attendance
        if (uiState.isStaffOrAdmin) {
            item {
                StaffRoleAndAttendanceSection(
                    uiState = uiState,
                    onOpenSegment = onOpenSegment,
                    onSubmitAttendance = onSubmitStaffAttendance,
                    onClearAttendanceNotice = onClearAttendanceNotice
                )
            }
        }

        // My Submissions
        item {
            Surface(
                modifier = Modifier
                    .fillMaxWidth()
                    .border(1.dp, AmberBorder, RoundedCornerShape(24.dp)),
                shape = RoundedCornerShape(24.dp),
                color = PureWhite,
                shadowElevation = 2.dp
            ) {
                Column(
                    modifier = Modifier.padding(16.dp),
                    verticalArrangement = Arrangement.spacedBy(10.dp)
                ) {
                    Text(
                        text = t.mySubmissions,
                        style = MaterialTheme.typography.titleSmall,
                        color = SlateInk,
                        fontWeight = FontWeight.ExtraBold
                    )

                    if (submissions.isEmpty()) {
                        Text(
                            text = t.noSubmissions,
                            style = MaterialTheme.typography.bodySmall,
                            color = SlateMuted
                        )
                    } else {
                        submissions.forEach { sub ->
                            val title = sub.matrimonial?.candidateName
                                ?: sub.studentAward?.studentName
                                ?: sub.samajGaurav?.nomineeName
                                ?: sub.enquiry?.fullName
                                ?: sub.refCode

                            Row(
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .clip(RoundedCornerShape(16.dp))
                                    .background(SoftAmberSurface)
                                    .border(1.dp, AmberContainer, RoundedCornerShape(16.dp))
                                    .padding(12.dp),
                                horizontalArrangement = Arrangement.SpaceBetween,
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                Column(modifier = Modifier.weight(1f)) {
                                    Text(
                                        text = "${sub.refCode} • ${t.categoryLabels[sub.formType] ?: sub.formType.name}",
                                        style = MaterialTheme.typography.labelSmall,
                                        color = DeepSaffron,
                                        fontWeight = FontWeight.Bold
                                    )
                                    Text(
                                        text = title,
                                        style = MaterialTheme.typography.labelLarge,
                                        color = SlateInk,
                                        maxLines = 1,
                                        overflow = TextOverflow.Ellipsis
                                    )
                                }
                                Spacer(modifier = Modifier.width(8.dp))
                                ModerationStatusPill(
                                    status = sub.status,
                                    label = t.statusLabels[sub.status] ?: sub.status.name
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
private fun ProfileApproveRejectRow(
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
            Icon(Icons.Default.CheckCircle, null, modifier = Modifier.size(15.dp))
            Spacer(modifier = Modifier.width(4.dp))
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
            Icon(Icons.Default.Cancel, null, modifier = Modifier.size(15.dp))
            Spacer(modifier = Modifier.width(4.dp))
            Text(rejectLabel, style = MaterialTheme.typography.labelMedium)
        }
    }
}
