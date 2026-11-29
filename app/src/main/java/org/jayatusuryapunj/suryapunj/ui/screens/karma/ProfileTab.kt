package org.jayatusuryapunj.suryapunj.ui.screens.karma

import android.graphics.Bitmap
import android.net.Uri
import androidx.compose.foundation.background
import androidx.compose.foundation.border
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
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.Logout
import androidx.compose.material.icons.filled.AutoAwesome
import androidx.compose.material.icons.filled.Lock
import androidx.compose.material.icons.filled.LockOpen
import androidx.compose.material.icons.filled.VerifiedUser
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import org.jayatusuryapunj.suryapunj.model.AttendanceType
import org.jayatusuryapunj.suryapunj.ui.components.ModerationStatusPill
import org.jayatusuryapunj.suryapunj.ui.components.StaffRoleAndAttendanceSection
import org.jayatusuryapunj.suryapunj.ui.theme.AmberBorder
import org.jayatusuryapunj.suryapunj.ui.theme.AmberContainer
import org.jayatusuryapunj.suryapunj.ui.theme.AmberDarkText
import org.jayatusuryapunj.suryapunj.ui.theme.CrimsonBorder
import org.jayatusuryapunj.suryapunj.ui.theme.CrimsonLightBg
import org.jayatusuryapunj.suryapunj.ui.theme.DeepSaffron
import org.jayatusuryapunj.suryapunj.ui.theme.EmeraldContainer
import org.jayatusuryapunj.suryapunj.ui.theme.EmeraldText
import org.jayatusuryapunj.suryapunj.ui.theme.PureWhite
import org.jayatusuryapunj.suryapunj.ui.theme.RoyalCrimson
import org.jayatusuryapunj.suryapunj.ui.theme.SaffronPrimary
import org.jayatusuryapunj.suryapunj.ui.theme.SlateInk
import org.jayatusuryapunj.suryapunj.ui.theme.SlateMuted
import org.jayatusuryapunj.suryapunj.ui.theme.SlateSurface
import org.jayatusuryapunj.suryapunj.ui.theme.SoftAmberSurface
import org.jayatusuryapunj.suryapunj.viewmodel.AppUiState

@Composable
fun ProfileTab(
    uiState: AppUiState,
    onOpenAdmin: () -> Unit,
    onOpenSegment: (String) -> Unit = {},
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
    val t = uiState.strings
    val submissions = uiState.userSubmissions

    LazyColumn(
        modifier = modifier,
        contentPadding = PaddingValues(14.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp)
    ) {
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
                                        text = "${t.roleLabel}: ${t.roleLabels[user.role] ?: user.role.name}",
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
                            Button(
                                onClick = onOpenAdmin,
                                shape = RoundedCornerShape(14.dp),
                                colors = ButtonDefaults.buttonColors(containerColor = RoyalCrimson),
                                modifier = Modifier
                                    .weight(1f)
                                    .testTag("profile_admin_panel_button")
                            ) {
                                Icon(
                                    imageVector = if (uiState.isMasterAdmin) Icons.Default.AutoAwesome else Icons.Default.VerifiedUser,
                                    contentDescription = null,
                                    modifier = Modifier.size(16.dp)
                                )
                                Spacer(modifier = Modifier.width(6.dp))
                                Text(
                                    text = if (uiState.isMasterAdmin) t.openMasterPanel else t.openAdminPanel,
                                    style = MaterialTheme.typography.labelMedium,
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
