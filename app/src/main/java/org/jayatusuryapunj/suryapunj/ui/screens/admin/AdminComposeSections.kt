package org.jayatusuryapunj.suryapunj.ui.screens.admin

import android.net.Uri
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.PickVisualMediaRequest
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.AutoAwesome
import androidx.compose.material.icons.filled.Badge
import androidx.compose.material.icons.filled.CheckCircle
import androidx.compose.material.icons.filled.Delete
import androidx.compose.material.icons.filled.Edit
import androidx.compose.material.icons.filled.GpsFixed
import androidx.compose.material.icons.filled.PersonAdd
import androidx.compose.material.icons.filled.Upload
import androidx.compose.material.icons.filled.VerifiedUser
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Checkbox
import androidx.compose.material3.CheckboxDefaults
import androidx.compose.material3.FilterChip
import androidx.compose.material3.FilterChipDefaults
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import coil.compose.AsyncImage
import org.jayatusuryapunj.suryapunj.R
import org.jayatusuryapunj.suryapunj.data.OrganizationsData
import org.jayatusuryapunj.suryapunj.model.FeedTag
import org.jayatusuryapunj.suryapunj.model.Language
import org.jayatusuryapunj.suryapunj.model.StaffPermission
import org.jayatusuryapunj.suryapunj.model.UserRole
import org.jayatusuryapunj.suryapunj.ui.components.DefaultUpiQrGraphic
import org.jayatusuryapunj.suryapunj.ui.components.StaffAttendanceRecordCard
import org.jayatusuryapunj.suryapunj.ui.theme.AcademicNavy
import org.jayatusuryapunj.suryapunj.ui.theme.AcademicSkyBg
import org.jayatusuryapunj.suryapunj.ui.theme.AmberBorder
import org.jayatusuryapunj.suryapunj.ui.theme.AmberContainer
import org.jayatusuryapunj.suryapunj.ui.theme.AmberDarkText
import org.jayatusuryapunj.suryapunj.ui.theme.DeepSaffron
import org.jayatusuryapunj.suryapunj.ui.theme.PlaySchoolMagenta
import org.jayatusuryapunj.suryapunj.ui.theme.PureWhite
import org.jayatusuryapunj.suryapunj.ui.theme.RoyalCrimson
import org.jayatusuryapunj.suryapunj.ui.theme.SaffronPrimary
import org.jayatusuryapunj.suryapunj.ui.theme.SlateBody
import org.jayatusuryapunj.suryapunj.ui.theme.SlateBorder
import org.jayatusuryapunj.suryapunj.ui.theme.SlateInk
import org.jayatusuryapunj.suryapunj.ui.theme.SlateMuted
import org.jayatusuryapunj.suryapunj.ui.theme.SoftAmberSurface
import org.jayatusuryapunj.suryapunj.ui.theme.StatusApprovedBg
import org.jayatusuryapunj.suryapunj.ui.theme.StatusApprovedText
import org.jayatusuryapunj.suryapunj.viewmodel.AppUiState

@Composable
fun AdminCreatePostSection(
    uiState: AppUiState,
    onCreatePost: (
        titleHi: String,
        titleEn: String,
        bodyHi: String,
        bodyEn: String,
        tag: FeedTag,
        location: String,
        pinned: Boolean,
        imageUri: Uri?
    ) -> Unit
) {
    val lang = uiState.lang
    val t = uiState.strings
    var titleHi by remember { mutableStateOf("") }
    var titleEn by remember { mutableStateOf("") }
    var bodyHi by remember { mutableStateOf("") }
    var bodyEn by remember { mutableStateOf("") }
    var tag by remember { mutableStateOf(FeedTag.EVENT) }
    var location by remember { mutableStateOf("") }
    var pinned by remember { mutableStateOf(false) }
    var imageUri by remember { mutableStateOf<Uri?>(null) }

    val imagePicker = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.PickVisualMedia()
    ) { uri -> if (uri != null) imageUri = uri }

    Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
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
                    text = if (lang == Language.HI) "कर्मा होम फीड पर नई पोस्ट डालें" else "Publish New Karma Feed Post",
                    style = MaterialTheme.typography.titleSmall,
                    color = SlateInk,
                    fontWeight = FontWeight.ExtraBold
                )

                OutlinedTextField(
                    value = titleHi,
                    onValueChange = { titleHi = it },
                    label = { Text(if (lang == Language.HI) "शीर्षक (हिंदी) *" else "Title (Hindi) *") },
                    singleLine = true,
                    shape = RoundedCornerShape(12.dp),
                    modifier = Modifier.fillMaxWidth()
                )
                OutlinedTextField(
                    value = titleEn,
                    onValueChange = { titleEn = it },
                    label = { Text(if (lang == Language.HI) "शीर्षक (English)" else "Title (English)") },
                    singleLine = true,
                    shape = RoundedCornerShape(12.dp),
                    modifier = Modifier.fillMaxWidth()
                )
                OutlinedTextField(
                    value = bodyHi,
                    onValueChange = { bodyHi = it },
                    label = { Text(if (lang == Language.HI) "विवरण (हिंदी) *" else "Details (Hindi) *") },
                    minLines = 3,
                    shape = RoundedCornerShape(12.dp),
                    modifier = Modifier.fillMaxWidth()
                )
                OutlinedTextField(
                    value = bodyEn,
                    onValueChange = { bodyEn = it },
                    label = { Text(if (lang == Language.HI) "विवरण (English)" else "Details (English)") },
                    minLines = 2,
                    shape = RoundedCornerShape(12.dp),
                    modifier = Modifier.fillMaxWidth()
                )

                // Category chips
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(6.dp)
                ) {
                    FeedTag.entries.forEach { item ->
                        val active = tag == item
                        Box(
                            modifier = Modifier
                                .weight(1f)
                                .clip(RoundedCornerShape(10.dp))
                                .background(if (active) SaffronPrimary else PureWhite)
                                .border(1.dp, if (active) SaffronPrimary else SlateBorder, RoundedCornerShape(10.dp))
                                .clickable { tag = item }
                                .padding(vertical = 8.dp),
                            contentAlignment = Alignment.Center
                        ) {
                            Text(
                                text = t.tagLabels[item] ?: item.name,
                                style = MaterialTheme.typography.labelSmall,
                                color = if (active) PureWhite else SlateBody,
                                maxLines = 1,
                                overflow = TextOverflow.Ellipsis
                            )
                        }
                    }
                }

                OutlinedTextField(
                    value = location,
                    onValueChange = { location = it },
                    label = { Text(if (lang == Language.HI) "स्थान (Location)" else "Location") },
                    placeholder = { Text("शाहपुर / बुरहानपुर") },
                    singleLine = true,
                    shape = RoundedCornerShape(12.dp),
                    modifier = Modifier.fillMaxWidth()
                )

                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Row(
                        modifier = Modifier
                            .clip(RoundedCornerShape(12.dp))
                            .background(SoftAmberSurface)
                            .border(1.dp, AmberBorder, RoundedCornerShape(12.dp))
                            .clickable {
                                imagePicker.launch(
                                    PickVisualMediaRequest(ActivityResultContracts.PickVisualMedia.ImageOnly)
                                )
                            }
                            .padding(horizontal = 12.dp, vertical = 9.dp),
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Icon(
                            imageVector = Icons.Default.Upload,
                            contentDescription = null,
                            tint = DeepSaffron,
                            modifier = Modifier.size(16.dp)
                        )
                        Spacer(modifier = Modifier.width(6.dp))
                        Text(
                            text = if (imageUri != null) {
                                if (lang == Language.HI) "फोटो चयनित ✓" else "Image selected ✓"
                            } else {
                                if (lang == Language.HI) "फोटो जोड़ें" else "Add Image"
                            },
                            style = MaterialTheme.typography.labelMedium,
                            color = AmberDarkText
                        )
                    }

                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        modifier = Modifier.clickable { pinned = !pinned }
                    ) {
                        Checkbox(
                            checked = pinned,
                            onCheckedChange = { pinned = it },
                            colors = CheckboxDefaults.colors(checkedColor = SaffronPrimary)
                        )
                        Text(
                            text = if (lang == Language.HI) "पिन करें" else "Pin",
                            style = MaterialTheme.typography.labelMedium,
                            color = SlateInk
                        )
                    }
                }

                Button(
                    onClick = {
                        onCreatePost(titleHi, titleEn, bodyHi, bodyEn, tag, location, pinned, imageUri)
                        titleHi = ""
                        titleEn = ""
                        bodyHi = ""
                        bodyEn = ""
                        location = ""
                        pinned = false
                        imageUri = null
                    },
                    enabled = titleHi.isNotBlank() && bodyHi.isNotBlank() && !uiState.busy,
                    shape = RoundedCornerShape(14.dp),
                    colors = ButtonDefaults.buttonColors(containerColor = SaffronPrimary),
                    modifier = Modifier
                        .fillMaxWidth()
                        .height(48.dp)
                        .testTag("admin_publish_post_button")
                ) {
                    Text(t.addPostBtn, style = MaterialTheme.typography.labelLarge)
                }
            }
        }

        // Existing posts summary
        uiState.sortedFeed.forEach { post ->
            Surface(
                modifier = Modifier
                    .fillMaxWidth()
                    .border(1.dp, AmberContainer, RoundedCornerShape(16.dp)),
                shape = RoundedCornerShape(16.dp),
                color = PureWhite
            ) {
                Text(
                    text = "${t.tagLabels[post.tag] ?: post.tag.name} • ${if (lang == Language.HI) post.titleHi else post.titleEn}",
                    style = MaterialTheme.typography.bodySmall,
                    color = SlateInk,
                    fontWeight = FontWeight.Bold,
                    modifier = Modifier.padding(12.dp)
                )
            }
        }
    }
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun StaffManagementAdminSection(
    uiState: AppUiState,
    onSaveRole: (
        email: String,
        role: UserRole,
        assignedSegments: List<String>,
        segmentRoles: Map<String, String>,
        staffPermissions: List<String>
    ) -> Unit,
    onDeleteRole: (email: String) -> Unit
) {
    val lang = uiState.lang
    val hi = lang == Language.HI

    var roleEmail by remember { mutableStateOf("") }
    var roleType by remember { mutableStateOf(UserRole.STAFF) }
    var selectedSegments by remember { mutableStateOf(setOf("sea", "mothers-lap")) }
    var segmentRoleTitles by remember {
        mutableStateOf(
            mapOf(
                "sea" to "वरिष्ठ शिक्षक (Senior Teacher)",
                "mothers-lap" to "प्लेग्रुप समन्वयक (Playgroup Coordinator)"
            )
        )
    }
    var selectedPermissions by remember {
        mutableStateOf(
            setOf(
                StaffPermission.ATTENDANCE.wireKey,
                StaffPermission.ACADEMICS_CLASSES.wireKey,
                StaffPermission.NOTICES_FEED.wireKey
            )
        )
    }

    val assignableSegments = remember {
        listOf(
            "sea",
            "mothers-lap",
            "karma",
            "vasudev-gaushala",
            "riddhima-farms",
            "sfs"
        )
    }

    val availableRoles = remember(uiState.isMasterAdmin) {
        if (uiState.isMasterAdmin) {
            listOf(
                UserRole.STAFF to (if (hi) "स्टाफ (Staff)" else "Staff"),
                UserRole.ADMIN to (if (hi) "प्रकल्प एडमिन" else "Admin"),
                UserRole.MASTER_ADMIN to (if (hi) "मास्टर एडमिन" else "Master Admin"),
                UserRole.USER to (if (hi) "यूज़र" else "User")
            )
        } else {
            // Regular Admin can add/manage Staff members (and demote to User)
            listOf(
                UserRole.STAFF to (if (hi) "स्टाफ (Staff)" else "Staff"),
                UserRole.USER to (if (hi) "यूज़र" else "User")
            )
        }
    }

    Column(verticalArrangement = Arrangement.spacedBy(14.dp)) {
        Surface(
            modifier = Modifier
                .fillMaxWidth()
                .border(1.5.dp, AmberBorder, RoundedCornerShape(24.dp))
                .testTag("admin_staff_management_card"),
            shape = RoundedCornerShape(24.dp),
            color = PureWhite,
            shadowElevation = 2.dp
        ) {
            Column(
                modifier = Modifier.padding(16.dp),
                verticalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Icon(
                        imageVector = Icons.Default.PersonAdd,
                        contentDescription = null,
                        tint = SaffronPrimary,
                        modifier = Modifier.size(22.dp)
                    )
                    Spacer(modifier = Modifier.width(8.dp))
                    Column {
                        Text(
                            text = if (hi) {
                                "स्टाफ एवं मल्टी-प्रकल्प रोल असाइनमेंट"
                            } else {
                                "Staff & Multi-Segment Role Assignment"
                            },
                            style = MaterialTheme.typography.titleSmall,
                            color = SlateInk,
                            fontWeight = FontWeight.ExtraBold
                        )
                        Text(
                            text = if (hi) {
                                "ईमेल के माध्यम से स्टाफ जोड़ें — जब वे उसी ईमेल से Google लॉगिन करेंगे तो स्टाफ के रूप में अपने असाइन प्रकल्प व रोल एक्सेस कर पाएंगे।"
                            } else {
                                "Add Staff by Google email — when they sign in with the same email, they enter as Staff with their assigned segments & permissions."
                            },
                            style = MaterialTheme.typography.labelSmall,
                            color = SlateMuted
                        )
                    }
                }

                // Email Input
                OutlinedTextField(
                    value = roleEmail,
                    onValueChange = { roleEmail = it },
                    label = {
                        Text(
                            if (hi) "स्टाफ / सदस्य का Google ईमेल पता *"
                            else "Staff / Member Google Email Address *"
                        )
                    },
                    placeholder = { Text("staff.member@gmail.com") },
                    singleLine = true,
                    keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Email),
                    shape = RoundedCornerShape(12.dp),
                    modifier = Modifier
                        .fillMaxWidth()
                        .testTag("staff_email_input")
                )

                // Profile Role Selector
                Text(
                    text = if (hi) "1. प्रोफाइल श्रेणी चुनें (Profile Type):" else "1. Select Profile Type:",
                    style = MaterialTheme.typography.labelLarge,
                    fontWeight = FontWeight.Bold,
                    color = SlateInk
                )
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(6.dp)
                ) {
                    availableRoles.forEach { (r, label) ->
                        val active = roleType == r
                        Box(
                            modifier = Modifier
                                .weight(1f)
                                .clip(RoundedCornerShape(10.dp))
                                .background(if (active) SaffronPrimary else PureWhite)
                                .border(
                                    1.dp,
                                    if (active) SaffronPrimary else SlateBorder,
                                    RoundedCornerShape(10.dp)
                                )
                                .clickable { roleType = r }
                                .padding(vertical = 9.dp)
                                .testTag("role_type_chip_${r.name.lowercase()}"),
                            contentAlignment = Alignment.Center
                        ) {
                            Text(
                                text = label,
                                style = MaterialTheme.typography.labelSmall,
                                fontWeight = FontWeight.Bold,
                                color = if (active) PureWhite else SlateBody,
                                maxLines = 1,
                                overflow = TextOverflow.Ellipsis
                            )
                        }
                    }
                }

                if (roleType != UserRole.MASTER_ADMIN && roleType != UserRole.USER) {
                    // Step 2: Single or Multiple Segment Selection
                    Text(
                        text = if (hi) {
                            "2. एक या एकाधिक प्रकल्प चुनें (Single / Multiple Segments):"
                        } else {
                            "2. Assign Single or Multiple Segments:"
                        },
                        style = MaterialTheme.typography.labelLarge,
                        fontWeight = FontWeight.Bold,
                        color = SlateInk
                    )

                    FlowRow(
                        horizontalArrangement = Arrangement.spacedBy(8.dp),
                        verticalArrangement = Arrangement.spacedBy(6.dp)
                    ) {
                        assignableSegments.forEach { segId ->
                            val isSelected = selectedSegments.contains(segId)
                            val segLabel = OrganizationsData.segmentDisplayName(segId, lang)
                            FilterChip(
                                selected = isSelected,
                                onClick = {
                                    selectedSegments = if (isSelected && selectedSegments.size > 1) {
                                        selectedSegments - segId
                                    } else {
                                        selectedSegments + segId
                                    }
                                },
                                label = {
                                    Text(
                                        text = segLabel,
                                        style = MaterialTheme.typography.labelSmall,
                                        fontWeight = if (isSelected) FontWeight.ExtraBold else FontWeight.Medium
                                    )
                                },
                                colors = FilterChipDefaults.filterChipColors(
                                    selectedContainerColor = when (segId) {
                                        "mothers-lap" -> PlaySchoolMagenta
                                        "sea" -> AcademicNavy
                                        else -> SaffronPrimary
                                    },
                                    selectedLabelColor = PureWhite
                                ),
                                modifier = Modifier.testTag("assign_segment_chip_$segId")
                            )
                        }
                    }

                    // Step 3: Per-Segment Role / Designation
                    Text(
                        text = if (hi) {
                            "3. प्रत्येक चयनित प्रकल्प में स्टाफ का पद / रोल (Per-Segment Role):"
                        } else {
                            "3. Staff Role / Designation in Each Assigned Segment:"
                        },
                        style = MaterialTheme.typography.labelLarge,
                        fontWeight = FontWeight.Bold,
                        color = SlateInk
                    )

                    selectedSegments.forEach { segId ->
                        val segName = OrganizationsData.segmentDisplayName(segId, lang)
                        val currentRoleValue = segmentRoleTitles[segId].orEmpty()

                        Surface(
                            shape = RoundedCornerShape(16.dp),
                            color = SoftAmberSurface,
                            border = BorderStroke(1.dp, AmberBorder),
                            modifier = Modifier.fillMaxWidth()
                        ) {
                            Column(
                                modifier = Modifier.padding(12.dp),
                                verticalArrangement = Arrangement.spacedBy(6.dp)
                            ) {
                                Text(
                                    text = segName,
                                    style = MaterialTheme.typography.labelMedium,
                                    fontWeight = FontWeight.ExtraBold,
                                    color = AmberDarkText
                                )
                                OutlinedTextField(
                                    value = currentRoleValue,
                                    onValueChange = { newTitle ->
                                        segmentRoleTitles = segmentRoleTitles + (segId to newTitle)
                                    },
                                    label = {
                                        Text(
                                            if (hi) "इस प्रकल्प में पद / भूमिका (जैसे वरिष्ठ शिक्षक)"
                                            else "Role / Designation in this segment"
                                        )
                                    },
                                    singleLine = true,
                                    shape = RoundedCornerShape(10.dp),
                                    modifier = Modifier
                                        .fillMaxWidth()
                                        .testTag("segment_role_input_$segId")
                                )
                                // Preset role chips
                                Row(
                                    horizontalArrangement = Arrangement.spacedBy(6.dp),
                                    modifier = Modifier
                                        .fillMaxWidth()
                                        .horizontalScroll(rememberScrollState())
                                ) {
                                    OrganizationsData.DEFAULT_STAFF_ROLE_PRESETS.forEach { (presetHi, presetEn) ->
                                        val presetLabel = if (hi) presetHi else presetEn
                                        Surface(
                                            shape = RoundedCornerShape(50),
                                            color = PureWhite,
                                            border = BorderStroke(1.dp, AmberBorder),
                                            modifier = Modifier.clickable {
                                                segmentRoleTitles = segmentRoleTitles + (segId to presetLabel)
                                            }
                                        ) {
                                            Text(
                                                text = presetLabel,
                                                style = MaterialTheme.typography.labelSmall,
                                                color = SlateInk,
                                                modifier = Modifier.padding(horizontal = 10.dp, vertical = 5.dp)
                                            )
                                        }
                                    }
                                }
                            }
                        }
                    }

                    // Step 4: Role-Based Permissions Selection
                    Text(
                        text = if (hi) {
                            "4. रोल के अनुसार ऐप एक्सेस व अधिकार (Permissions):"
                        } else {
                            "4. Role-Based App Access Permissions:"
                        },
                        style = MaterialTheme.typography.labelLarge,
                        fontWeight = FontWeight.Bold,
                        color = SlateInk
                    )

                    FlowRow(
                        horizontalArrangement = Arrangement.spacedBy(8.dp),
                        verticalArrangement = Arrangement.spacedBy(6.dp)
                    ) {
                        StaffPermission.entries.forEach { perm ->
                            val isGranted = selectedPermissions.contains(perm.wireKey)
                            FilterChip(
                                selected = isGranted,
                                onClick = {
                                    selectedPermissions = if (isGranted && selectedPermissions.size > 1) {
                                        selectedPermissions - perm.wireKey
                                    } else {
                                        selectedPermissions + perm.wireKey
                                    }
                                },
                                label = {
                                    Text(
                                        text = if (hi) perm.labelHi else perm.labelEn,
                                        style = MaterialTheme.typography.labelSmall,
                                        fontWeight = if (isGranted) FontWeight.Bold else FontWeight.Normal
                                    )
                                },
                                colors = FilterChipDefaults.filterChipColors(
                                    selectedContainerColor = StatusApprovedBg,
                                    selectedLabelColor = StatusApprovedText
                                ),
                                modifier = Modifier.testTag("staff_perm_chip_${perm.wireKey}")
                            )
                        }
                    }
                }

                Button(
                    onClick = {
                        val finalSegments = when (roleType) {
                            UserRole.MASTER_ADMIN -> listOf("all")
                            UserRole.USER -> emptyList()
                            else -> selectedSegments.toList().ifEmpty { listOf("sea") }
                        }
                        val finalSegmentRoles = if (roleType == UserRole.STAFF || roleType == UserRole.ADMIN) {
                            finalSegments.associateWith { segId ->
                                segmentRoleTitles[segId]?.trim()?.takeIf { it.isNotEmpty() }
                                    ?: (if (hi) "अधिकृत स्टाफ" else "Authorized Staff")
                            }
                        } else {
                            emptyMap()
                        }
                        val finalPermissions = if (roleType == UserRole.STAFF || roleType == UserRole.ADMIN) {
                            selectedPermissions.toList()
                        } else {
                            emptyList()
                        }

                        onSaveRole(
                            roleEmail,
                            roleType,
                            finalSegments,
                            finalSegmentRoles,
                            finalPermissions
                        )
                        roleEmail = ""
                    },
                    enabled = roleEmail.contains("@") && !uiState.busy,
                    shape = RoundedCornerShape(14.dp),
                    colors = ButtonDefaults.buttonColors(containerColor = SaffronPrimary),
                    modifier = Modifier
                        .fillMaxWidth()
                        .height(50.dp)
                        .testTag("save_staff_role_assignment_button")
                ) {
                    Icon(
                        imageVector = Icons.Default.CheckCircle,
                        contentDescription = null,
                        modifier = Modifier.size(18.dp)
                    )
                    Spacer(modifier = Modifier.width(8.dp))
                    Text(
                        text = if (hi) {
                            "स्टाफ / रोल असाइनमेंट सुरक्षित करें"
                        } else {
                            "Save Staff / Role Assignment"
                        },
                        style = MaterialTheme.typography.labelLarge,
                        fontWeight = FontWeight.ExtraBold
                    )
                }

                // Existing Staff & Admin Assignments List
                if (uiState.roleAssignments.isNotEmpty()) {
                    HorizontalDivider(color = AmberContainer, thickness = 1.dp)
                    Text(
                        text = if (hi) {
                            "पंजीकृत स्टाफ एवं एडमिन सूची (${uiState.roleAssignments.size})"
                        } else {
                            "Assigned Staff & Admin Directory (${uiState.roleAssignments.size})"
                        },
                        style = MaterialTheme.typography.titleSmall,
                        fontWeight = FontWeight.ExtraBold,
                        color = SlateInk
                    )

                    uiState.roleAssignments.forEach { assignment ->
                        Surface(
                            shape = RoundedCornerShape(16.dp),
                            color = SoftAmberSurface,
                            border = BorderStroke(1.dp, AmberBorder),
                            modifier = Modifier.fillMaxWidth()
                        ) {
                            Column(
                                modifier = Modifier.padding(12.dp),
                                verticalArrangement = Arrangement.spacedBy(6.dp)
                            ) {
                                Row(
                                    verticalAlignment = Alignment.CenterVertically,
                                    horizontalArrangement = Arrangement.SpaceBetween,
                                    modifier = Modifier.fillMaxWidth()
                                ) {
                                    Column(modifier = Modifier.weight(1f)) {
                                        Text(
                                            text = assignment.email,
                                            style = MaterialTheme.typography.bodyMedium,
                                            fontWeight = FontWeight.ExtraBold,
                                            color = SlateInk,
                                            maxLines = 1,
                                            overflow = TextOverflow.Ellipsis
                                        )
                                        Text(
                                            text = uiState.strings.roleLabels[assignment.role] ?: assignment.role.name,
                                            style = MaterialTheme.typography.labelSmall,
                                            fontWeight = FontWeight.Bold,
                                            color = RoyalCrimson
                                        )
                                    }

                                    Row {
                                        IconButton(
                                            onClick = {
                                                roleEmail = assignment.email
                                                roleType = assignment.role
                                                if (assignment.assignedSegments.isNotEmpty() &&
                                                    !assignment.assignedSegments.contains("all")
                                                ) {
                                                    selectedSegments = assignment.assignedSegments.toSet()
                                                }
                                                if (assignment.segmentRoles.isNotEmpty()) {
                                                    segmentRoleTitles = segmentRoleTitles + assignment.segmentRoles
                                                }
                                                if (assignment.staffPermissions.isNotEmpty()) {
                                                    selectedPermissions = assignment.staffPermissions.toSet()
                                                }
                                            }
                                        ) {
                                            Icon(
                                                imageVector = Icons.Default.Edit,
                                                contentDescription = "Edit ${assignment.email}",
                                                tint = AcademicNavy,
                                                modifier = Modifier.size(18.dp)
                                            )
                                        }
                                        if (uiState.isMasterAdmin || assignment.role == UserRole.STAFF || assignment.role == UserRole.USER) {
                                            IconButton(onClick = { onDeleteRole(assignment.email) }) {
                                                Icon(
                                                    imageVector = Icons.Default.Delete,
                                                    contentDescription = "Remove ${assignment.email}",
                                                    tint = RoyalCrimson,
                                                    modifier = Modifier.size(18.dp)
                                                )
                                            }
                                        }
                                    }
                                }

                                // Assigned Segments & Per-Segment Roles Summary
                                assignment.assignedSegments.forEach { segId ->
                                    val segName = OrganizationsData.segmentDisplayName(segId, lang)
                                    val segRole = assignment.segmentRoles[segId]
                                    Text(
                                        text = "• $segName" + (if (!segRole.isNullOrBlank()) " — $segRole" else ""),
                                        style = MaterialTheme.typography.labelSmall,
                                        fontWeight = FontWeight.SemiBold,
                                        color = AmberDarkText
                                    )
                                }

                                if (assignment.staffPermissions.isNotEmpty()) {
                                    Text(
                                        text = (if (hi) "एक्सेस: " else "Access: ") +
                                            assignment.staffPermissions.mapNotNull { key ->
                                                val p = StaffPermission.fromWireKey(key)
                                                if (hi) p?.labelHi else p?.labelEn
                                            }.joinToString(", "),
                                        style = MaterialTheme.typography.labelSmall,
                                        color = SlateBody
                                    )
                                }
                            }
                        }
                    }
                }
            }
        }
    }
}

@Composable
fun AdminStaffAttendanceSection(
    uiState: AppUiState
) {
    val lang = uiState.lang
    val hi = lang == Language.HI
    var selectedSegmentFilter by remember { mutableStateOf("all") }

    val filterSegments = remember {
        listOf(
            "all",
            "sea",
            "mothers-lap",
            "karma",
            "vasudev-gaushala",
            "riddhima-farms",
            "sfs"
        )
    }

    val filteredRecords = remember(uiState.allAttendanceRecords, selectedSegmentFilter) {
        if (selectedSegmentFilter == "all") {
            uiState.allAttendanceRecords
        } else {
            uiState.allAttendanceRecords.filter { it.segmentId == selectedSegmentFilter }
        }
    }

    Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
        Surface(
            modifier = Modifier
                .fillMaxWidth()
                .border(1.5.dp, AmberBorder, RoundedCornerShape(24.dp))
                .testTag("admin_attendance_database_card"),
            shape = RoundedCornerShape(24.dp),
            color = PureWhite,
            shadowElevation = 2.dp
        ) {
            Column(
                modifier = Modifier.padding(16.dp),
                verticalArrangement = Arrangement.spacedBy(10.dp)
            ) {
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(10.dp)
                ) {
                    Icon(
                        imageVector = Icons.Default.GpsFixed,
                        contentDescription = null,
                        tint = AcademicNavy,
                        modifier = Modifier.size(22.dp)
                    )
                    Column(modifier = Modifier.weight(1f)) {
                        Text(
                            text = if (hi) {
                                "स्टाफ रियल-टाइम GPS एवं फोटो उपस्थिति डेटाबेस (${filteredRecords.size})"
                            } else {
                                "Staff Real-Time GPS & Photo Attendance Database (${filteredRecords.size})"
                            },
                            style = MaterialTheme.typography.titleSmall,
                            fontWeight = FontWeight.ExtraBold,
                            color = SlateInk
                        )
                        Text(
                            text = if (hi) {
                                "सभी प्रकल्पों के स्टाफ द्वारा दर्ज लाइव फोटो और GPS लोकेशन लॉग"
                            } else {
                                "Live camera photos and GPS location logs submitted by Staff across segments"
                            },
                            style = MaterialTheme.typography.labelSmall,
                            color = SlateMuted
                        )
                    }
                }

                // Segment Filter Bar
                Row(
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                    modifier = Modifier
                        .fillMaxWidth()
                        .horizontalScroll(rememberScrollState())
                ) {
                    filterSegments.forEach { segId ->
                        val active = selectedSegmentFilter == segId
                        FilterChip(
                            selected = active,
                            onClick = { selectedSegmentFilter = segId },
                            label = {
                                Text(
                                    text = if (segId == "all") {
                                        if (hi) "सभी प्रकल्प (${uiState.allAttendanceRecords.size})"
                                        else "All Segments (${uiState.allAttendanceRecords.size})"
                                    } else {
                                        OrganizationsData.segmentDisplayName(segId, lang)
                                    },
                                    style = MaterialTheme.typography.labelSmall,
                                    fontWeight = if (active) FontWeight.ExtraBold else FontWeight.Medium
                                )
                            },
                            colors = FilterChipDefaults.filterChipColors(
                                selectedContainerColor = AcademicNavy,
                                selectedLabelColor = PureWhite
                            )
                        )
                    }
                }
            }
        }

        if (filteredRecords.isEmpty()) {
            Surface(
                modifier = Modifier
                    .fillMaxWidth()
                    .border(1.dp, AmberBorder, RoundedCornerShape(22.dp)),
                shape = RoundedCornerShape(22.dp),
                color = PureWhite
            ) {
                Text(
                    text = if (hi) {
                        "इस प्रकल्प में अभी तक कोई स्टाफ GPS उपस्थिति दर्ज नहीं हुई है।"
                    } else {
                        "No staff GPS attendance records found for this segment yet."
                    },
                    style = MaterialTheme.typography.bodyMedium,
                    color = SlateMuted,
                    modifier = Modifier.padding(24.dp)
                )
            }
        } else {
            filteredRecords.forEach { record ->
                StaffAttendanceRecordCard(
                    record = record,
                    lang = lang,
                    showStaffIdentity = true
                )
            }
        }
    }
}

@Composable
fun MasterAdminSettingsSection(
    uiState: AppUiState,
    onSaveConfig: (upiId: String, feeInr: Int, qrUri: Uri?) -> Unit,
    onSaveRole: (
        email: String,
        role: UserRole,
        assignedSegments: List<String>,
        segmentRoles: Map<String, String>,
        staffPermissions: List<String>
    ) -> Unit,
    onDeleteRole: (email: String) -> Unit
) {
    val lang = uiState.lang
    val config = uiState.config
    var upiId by remember(config.upiId) { mutableStateOf(config.upiId) }
    var feeInr by remember(config.directoryFeeInr) { mutableStateOf(config.directoryFeeInr.toString()) }
    var qrUri by remember { mutableStateOf<Uri?>(null) }

    val qrPicker = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.PickVisualMedia()
    ) { uri -> if (uri != null) qrUri = uri }

    Column(verticalArrangement = Arrangement.spacedBy(14.dp)) {
        // UPI QR & Fee Configuration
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
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Icon(
                        imageVector = Icons.Default.AutoAwesome,
                        contentDescription = null,
                        tint = SaffronPrimary,
                        modifier = Modifier.size(18.dp)
                    )
                    Spacer(modifier = Modifier.width(6.dp))
                    Text(
                        text = if (lang == Language.HI) "डायरेक्टरी QR कोड एवं शुल्क सेटिंग्स" else "Directory QR & Fee Settings",
                        style = MaterialTheme.typography.titleSmall,
                        color = SlateInk,
                        fontWeight = FontWeight.ExtraBold
                    )
                }

                OutlinedTextField(
                    value = upiId,
                    onValueChange = { upiId = it },
                    label = { Text("UPI ID") },
                    singleLine = true,
                    shape = RoundedCornerShape(12.dp),
                    modifier = Modifier.fillMaxWidth()
                )
                OutlinedTextField(
                    value = feeInr,
                    onValueChange = { feeInr = it },
                    label = { Text(if (lang == Language.HI) "सदस्यता शुल्क (₹)" else "Fee Amount (INR)") },
                    singleLine = true,
                    keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                    shape = RoundedCornerShape(12.dp),
                    modifier = Modifier.fillMaxWidth()
                )

                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(12.dp)
                ) {
                    if (!config.qrImageUrl.isNullOrBlank()) {
                        val qrModel = remember(config.qrImageUrl) {
                            org.jayatusuryapunj.suryapunj.ui.components.resolveCoilImageModel(config.qrImageUrl)
                        }
                        AsyncImage(
                            model = qrModel,
                            contentDescription = stringResource(R.string.cd_upi_qr),
                            contentScale = ContentScale.Fit,
                            modifier = Modifier
                                .size(76.dp)
                                .clip(RoundedCornerShape(12.dp))
                                .border(1.dp, AmberBorder, RoundedCornerShape(12.dp))
                                .padding(4.dp)
                        )
                    } else {
                        DefaultUpiQrGraphic(modifier = Modifier.size(84.dp))
                    }

                    Row(
                        modifier = Modifier
                            .weight(1f)
                            .clip(RoundedCornerShape(12.dp))
                            .background(SoftAmberSurface)
                            .border(1.dp, AmberBorder, RoundedCornerShape(12.dp))
                            .clickable {
                                qrPicker.launch(
                                    PickVisualMediaRequest(ActivityResultContracts.PickVisualMedia.ImageOnly)
                                )
                            }
                            .padding(12.dp),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.Center
                    ) {
                        Icon(
                            imageVector = Icons.Default.Upload,
                            contentDescription = null,
                            tint = DeepSaffron,
                            modifier = Modifier.size(16.dp)
                        )
                        Spacer(modifier = Modifier.width(6.dp))
                        Text(
                            text = if (qrUri != null) {
                                if (lang == Language.HI) "नया QR चयनित ✓" else "New QR selected ✓"
                            } else {
                                if (lang == Language.HI) "नया UPI QR अपलोड करें" else "Upload New UPI QR"
                            },
                            style = MaterialTheme.typography.labelMedium,
                            color = AmberDarkText
                        )
                    }
                }

                Button(
                    onClick = {
                        onSaveConfig(upiId, feeInr.toIntOrNull() ?: 500, qrUri)
                        qrUri = null
                    },
                    enabled = upiId.isNotBlank() && !uiState.busy,
                    shape = RoundedCornerShape(14.dp),
                    colors = ButtonDefaults.buttonColors(containerColor = RoyalCrimson),
                    modifier = Modifier.testTag("master_save_config_button")
                ) {
                    Text(
                        text = if (lang == Language.HI) "सेटिंग्स सेव करें" else "Save Settings",
                        style = MaterialTheme.typography.labelLarge
                    )
                }
            }
        }

        // Full Multi-Segment Staff & Admin Role Assignment Card
        StaffManagementAdminSection(
            uiState = uiState,
            onSaveRole = onSaveRole,
            onDeleteRole = onDeleteRole
        )
    }
}
