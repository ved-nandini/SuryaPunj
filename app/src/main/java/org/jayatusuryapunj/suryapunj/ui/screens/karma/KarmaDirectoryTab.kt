package org.jayatusuryapunj.suryapunj.ui.screens.karma

import android.content.ClipData
import android.content.ClipboardManager
import android.content.Context
import android.content.Intent
import android.net.Uri
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.PickVisualMediaRequest
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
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
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Check
import androidx.compose.material.icons.filled.Close
import androidx.compose.material.icons.filled.ContentCopy
import androidx.compose.material.icons.filled.LocationOn
import androidx.compose.material.icons.filled.Lock
import androidx.compose.material.icons.filled.Person
import androidx.compose.material.icons.filled.Phone
import androidx.compose.material.icons.filled.Schedule
import androidx.compose.material.icons.filled.School
import androidx.compose.material.icons.filled.Search
import androidx.compose.material.icons.filled.Upload
import androidx.compose.material.icons.filled.VerifiedUser
import androidx.compose.material.icons.filled.Work
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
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
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.window.Dialog
import coil.compose.AsyncImage
import org.jayatusuryapunj.suryapunj.R
import org.jayatusuryapunj.suryapunj.model.KarmaSubmission
import org.jayatusuryapunj.suryapunj.model.Language
import org.jayatusuryapunj.suryapunj.model.MatrimonialGender
import org.jayatusuryapunj.suryapunj.model.ModerationStatus
import org.jayatusuryapunj.suryapunj.ui.components.DefaultUpiQrGraphic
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
import org.jayatusuryapunj.suryapunj.ui.theme.RoseBadgeBg
import org.jayatusuryapunj.suryapunj.ui.theme.RoseBadgeText
import org.jayatusuryapunj.suryapunj.ui.theme.RoyalCrimson
import org.jayatusuryapunj.suryapunj.ui.theme.SaffronPrimary
import org.jayatusuryapunj.suryapunj.ui.theme.SkyBadgeBg
import org.jayatusuryapunj.suryapunj.ui.theme.SkyBadgeText
import org.jayatusuryapunj.suryapunj.ui.theme.SlateBody
import org.jayatusuryapunj.suryapunj.ui.theme.SlateBorder
import org.jayatusuryapunj.suryapunj.ui.theme.SlateInk
import org.jayatusuryapunj.suryapunj.ui.theme.SlateMuted
import org.jayatusuryapunj.suryapunj.ui.theme.SoftAmberSurface
import org.jayatusuryapunj.suryapunj.viewmodel.AppUiState

@Composable
fun KarmaDirectoryTab(
    uiState: AppUiState,
    onSubmitPayment: (utrNumber: String, screenshotUri: Uri) -> Unit,
    modifier: Modifier = Modifier
) {
    if (!uiState.isDirectoryUnlocked) {
        LockedDirectoryPaywall(
            uiState = uiState,
            onSubmitPayment = onSubmitPayment,
            modifier = modifier
        )
    } else {
        UnlockedDirectoryContent(
            uiState = uiState,
            modifier = modifier
        )
    }
}

@Composable
private fun LockedDirectoryPaywall(
    uiState: AppUiState,
    onSubmitPayment: (String, Uri) -> Unit,
    modifier: Modifier = Modifier
) {
    val context = LocalContext.current
    val lang = uiState.lang
    val t = uiState.strings
    val config = uiState.config
    val latestPayment = uiState.userPayments.firstOrNull()
    val hasPendingPayment = latestPayment?.status == ModerationStatus.PENDING

    var utrNumber by remember { mutableStateOf("") }
    var screenshotUri by remember { mutableStateOf<Uri?>(null) }
    var copied by remember { mutableStateOf(false) }

    val screenshotPicker = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.PickVisualMedia()
    ) { uri -> if (uri != null) screenshotUri = uri }

    LazyColumn(
        modifier = modifier,
        contentPadding = PaddingValues(14.dp)
    ) {
        item {
            Surface(
                modifier = Modifier
                    .fillMaxWidth()
                    .border(2.dp, AmberGold, RoundedCornerShape(26.dp)),
                shape = RoundedCornerShape(26.dp),
                color = PureWhite,
                shadowElevation = 4.dp
            ) {
                Column {
                    // Header
                    Box(
                        modifier = Modifier
                            .fillMaxWidth()
                            .background(
                                Brush.horizontalGradient(
                                    listOf(DeepCrimson, RoyalCrimson, DeepSaffron)
                                )
                            )
                            .padding(18.dp)
                    ) {
                        Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                            Row(
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.spacedBy(12.dp)
                            ) {
                                Box(
                                    modifier = Modifier
                                        .size(46.dp)
                                        .clip(RoundedCornerShape(14.dp))
                                        .background(PureWhite.copy(alpha = 0.16f)),
                                    contentAlignment = Alignment.Center
                                ) {
                                    Icon(
                                        imageVector = Icons.Default.Lock,
                                        contentDescription = null,
                                        tint = AmberGold,
                                        modifier = Modifier.size(24.dp)
                                    )
                                }
                                Column {
                                    Text(
                                        text = t.lockedTitle,
                                        style = MaterialTheme.typography.titleMedium,
                                        color = PureWhite,
                                        fontWeight = FontWeight.ExtraBold
                                    )
                                    Text(
                                        text = t.directoryHeading,
                                        style = MaterialTheme.typography.bodySmall,
                                        color = AmberContainer
                                    )
                                }
                            }
                            Text(
                                text = t.lockedDesc,
                                style = MaterialTheme.typography.bodySmall,
                                color = PureWhite.copy(alpha = 0.92f)
                            )
                        }
                    }

                    Column(
                        modifier = Modifier.padding(18.dp),
                        verticalArrangement = Arrangement.spacedBy(14.dp)
                    ) {
                        if (hasPendingPayment && latestPayment != null) {
                            Column(
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .clip(RoundedCornerShape(20.dp))
                                    .background(SoftAmberSurface)
                                    .border(1.dp, AmberGold, RoundedCornerShape(20.dp))
                                    .padding(18.dp),
                                horizontalAlignment = Alignment.CenterHorizontally,
                                verticalArrangement = Arrangement.spacedBy(8.dp)
                            ) {
                                Icon(
                                    imageVector = Icons.Default.Schedule,
                                    contentDescription = null,
                                    tint = SaffronPrimary,
                                    modifier = Modifier.size(36.dp)
                                )
                                Text(
                                    text = t.pendingTitle,
                                    style = MaterialTheme.typography.titleSmall,
                                    color = AmberDarkText,
                                    fontWeight = FontWeight.ExtraBold,
                                    textAlign = TextAlign.Center
                                )
                                Text(
                                    text = t.pendingDesc,
                                    style = MaterialTheme.typography.bodySmall,
                                    color = AmberDarkText,
                                    textAlign = TextAlign.Center
                                )
                                Box(
                                    modifier = Modifier
                                        .clip(RoundedCornerShape(12.dp))
                                        .background(PureWhite)
                                        .padding(horizontal = 12.dp, vertical = 6.dp)
                                ) {
                                    Text(
                                        text = "UTR: ${latestPayment.utrNumber} • ₹${latestPayment.amount}",
                                        style = MaterialTheme.typography.labelMedium,
                                        color = SlateInk
                                    )
                                }
                            }
                        } else {
                            if (latestPayment?.status == ModerationStatus.REJECTED) {
                                Box(
                                    modifier = Modifier
                                        .fillMaxWidth()
                                        .clip(RoundedCornerShape(14.dp))
                                        .background(CrimsonLightBg)
                                        .border(1.dp, CrimsonBorder, RoundedCornerShape(14.dp))
                                        .padding(12.dp)
                                ) {
                                    Text(
                                        text = (if (lang == Language.HI) "पिछला भुगतान अस्वीकृत: " else "Previous payment rejected: ") +
                                            (latestPayment.adminNote ?: if (lang == Language.HI) "कृपया सही विवरण पुनः भेजें।" else "Please resubmit valid proof."),
                                        style = MaterialTheme.typography.bodySmall,
                                        color = RoyalCrimson
                                    )
                                }
                            }

                            // UPI QR Card
                            Column(
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .clip(RoundedCornerShape(22.dp))
                                    .background(SoftAmberSurface)
                                    .border(1.dp, AmberBorder, RoundedCornerShape(22.dp))
                                    .padding(16.dp),
                                horizontalAlignment = Alignment.CenterHorizontally,
                                verticalArrangement = Arrangement.spacedBy(10.dp)
                            ) {
                                Text(
                                    text = t.feeLabel,
                                    style = MaterialTheme.typography.labelMedium,
                                    color = SlateBody
                                )
                                Text(
                                    text = "₹${config.directoryFeeInr}",
                                    style = MaterialTheme.typography.headlineMedium,
                                    color = RoyalCrimson,
                                    fontWeight = FontWeight.Black
                                )

                                if (!config.qrImageUrl.isNullOrBlank()) {
                                    val qrModel = remember(config.qrImageUrl) {
                                        org.jayatusuryapunj.suryapunj.ui.components.resolveCoilImageModel(config.qrImageUrl)
                                    }
                                    AsyncImage(
                                        model = qrModel,
                                        contentDescription = stringResource(R.string.cd_upi_qr),
                                        contentScale = ContentScale.Fit,
                                        modifier = Modifier
                                            .size(174.dp)
                                            .clip(RoundedCornerShape(16.dp))
                                            .background(PureWhite)
                                            .border(1.dp, AmberBorder, RoundedCornerShape(16.dp))
                                            .padding(8.dp)
                                    )
                                } else {
                                    DefaultUpiQrGraphic()
                                }

                                Row(
                                    verticalAlignment = Alignment.CenterVertically,
                                    horizontalArrangement = Arrangement.spacedBy(8.dp)
                                ) {
                                    Box(
                                        modifier = Modifier
                                            .clip(RoundedCornerShape(10.dp))
                                            .background(PureWhite)
                                            .padding(horizontal = 10.dp, vertical = 7.dp)
                                    ) {
                                        Text(
                                            text = "${t.upiIdLabel}: ${config.upiId}",
                                            style = MaterialTheme.typography.labelMedium,
                                            color = SlateInk
                                        )
                                    }
                                    Row(
                                        modifier = Modifier
                                            .testTag("copy_upi_button")
                                            .clip(RoundedCornerShape(10.dp))
                                            .background(PureWhite)
                                            .border(1.dp, AmberBorder, RoundedCornerShape(10.dp))
                                            .clickable {
                                                val cm = context.getSystemService(Context.CLIPBOARD_SERVICE) as ClipboardManager
                                                cm.setPrimaryClip(ClipData.newPlainText("UPI ID", config.upiId))
                                                copied = true
                                            }
                                            .padding(horizontal = 10.dp, vertical = 7.dp),
                                        verticalAlignment = Alignment.CenterVertically
                                    ) {
                                        Icon(
                                            imageVector = if (copied) Icons.Default.Check else Icons.Default.ContentCopy,
                                            contentDescription = null,
                                            tint = if (copied) EmeraldSuccess else AmberDarkText,
                                            modifier = Modifier.size(14.dp)
                                        )
                                        Spacer(modifier = Modifier.width(4.dp))
                                        Text(
                                            text = if (copied) t.copied else t.copyUpi,
                                            style = MaterialTheme.typography.labelMedium,
                                            color = AmberDarkText
                                        )
                                    }
                                }

                                Button(
                                    onClick = {
                                        val upiUri = Uri.parse(
                                            "upi://pay?pa=${Uri.encode(config.upiId)}&pn=${Uri.encode(config.upiName)}&am=${config.directoryFeeInr}&cu=INR"
                                        )
                                        runCatching {
                                            context.startActivity(Intent(Intent.ACTION_VIEW, upiUri))
                                        }
                                    },
                                    shape = RoundedCornerShape(12.dp),
                                    colors = ButtonDefaults.buttonColors(containerColor = SaffronPrimary)
                                ) {
                                    Text(
                                        text = if (lang == Language.HI) "UPI ऐप से भुगतान करें" else "Open UPI App to Pay",
                                        style = MaterialTheme.typography.labelMedium
                                    )
                                }
                            }

                            // UTR + Screenshot Submission Form
                            OutlinedTextField(
                                value = utrNumber,
                                onValueChange = { utrNumber = it },
                                label = { Text("${t.utrLabel} *") },
                                placeholder = { Text("e.g. 432910847291") },
                                singleLine = true,
                                shape = RoundedCornerShape(14.dp),
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .testTag("payment_utr_input")
                            )

                            Row(
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .testTag("payment_screenshot_picker")
                                    .clip(RoundedCornerShape(16.dp))
                                    .background(SoftAmberSurface)
                                    .border(1.dp, AmberBorder, RoundedCornerShape(16.dp))
                                    .clickable {
                                        screenshotPicker.launch(
                                            PickVisualMediaRequest(ActivityResultContracts.PickVisualMedia.ImageOnly)
                                        )
                                    }
                                    .padding(14.dp),
                                horizontalArrangement = Arrangement.Center,
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                Icon(
                                    imageVector = Icons.Default.Upload,
                                    contentDescription = null,
                                    tint = DeepSaffron,
                                    modifier = Modifier.size(18.dp)
                                )
                                Spacer(modifier = Modifier.width(8.dp))
                                Text(
                                    text = if (screenshotUri != null) {
                                        if (lang == Language.HI) "पेमेंट स्क्रीनशॉट चयनित ✓" else "Payment screenshot selected ✓"
                                    } else {
                                        "${t.screenshotLabel} *"
                                    },
                                    style = MaterialTheme.typography.labelMedium,
                                    color = AmberDarkText
                                )
                            }

                            Button(
                                onClick = {
                                    val uri = screenshotUri ?: return@Button
                                    onSubmitPayment(utrNumber.trim(), uri)
                                    utrNumber = ""
                                    screenshotUri = null
                                },
                                enabled = utrNumber.isNotBlank() && screenshotUri != null && !uiState.busy,
                                shape = RoundedCornerShape(16.dp),
                                colors = ButtonDefaults.buttonColors(containerColor = DeepSaffron),
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .height(50.dp)
                                    .testTag("submit_payment_button")
                            ) {
                                Text(
                                    text = t.submitPaymentBtn,
                                    style = MaterialTheme.typography.labelLarge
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
private fun UnlockedDirectoryContent(
    uiState: AppUiState,
    modifier: Modifier = Modifier
) {
    val lang = uiState.lang
    val t = uiState.strings
    var search by remember { mutableStateOf("") }
    var genderFilter by remember { mutableStateOf<MatrimonialGender?>(null) }
    var selectedProfile by remember { mutableStateOf<KarmaSubmission?>(null) }

    val filtered = remember(uiState.approvedMatrimonialDirectory, search, genderFilter) {
        uiState.approvedMatrimonialDirectory.filter { sub ->
            val m = sub.matrimonial ?: return@filter false
            if (genderFilter != null && m.gender != genderFilter) return@filter false
            val q = search.trim().lowercase()
            if (q.isEmpty()) return@filter true
            m.candidateName.lowercase().contains(q) ||
                m.cityState.lowercase().contains(q) ||
                m.education.lowercase().contains(q) ||
                m.gotraOrKul.lowercase().contains(q) ||
                m.occupation.lowercase().contains(q)
        }
    }

    LazyColumn(
        modifier = modifier,
        contentPadding = PaddingValues(14.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        item {
            Surface(
                modifier = Modifier
                    .fillMaxWidth()
                    .border(1.dp, EmeraldBorder, RoundedCornerShape(24.dp)),
                shape = RoundedCornerShape(24.dp),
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
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Text(
                            text = t.directoryHeading,
                            style = MaterialTheme.typography.titleMedium,
                            color = SlateInk,
                            fontWeight = FontWeight.ExtraBold,
                            modifier = Modifier.weight(1f)
                        )
                        Row(
                            modifier = Modifier
                                .clip(RoundedCornerShape(50))
                                .background(EmeraldContainer)
                                .padding(horizontal = 10.dp, vertical = 4.dp),
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Icon(
                                imageVector = Icons.Default.VerifiedUser,
                                contentDescription = null,
                                tint = EmeraldSuccess,
                                modifier = Modifier.size(14.dp)
                            )
                            Spacer(modifier = Modifier.width(4.dp))
                            Text(
                                text = t.unlockedBadge,
                                style = MaterialTheme.typography.labelSmall,
                                color = EmeraldText,
                                fontWeight = FontWeight.ExtraBold
                            )
                        }
                    }

                    OutlinedTextField(
                        value = search,
                        onValueChange = { search = it },
                        placeholder = { Text(t.searchPlaceholder) },
                        leadingIcon = {
                            Icon(
                                imageVector = Icons.Default.Search,
                                contentDescription = null,
                                tint = SlateMuted
                            )
                        },
                        singleLine = true,
                        shape = RoundedCornerShape(14.dp),
                        modifier = Modifier
                            .fillMaxWidth()
                            .testTag("directory_search_input")
                    )

                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        listOf(
                            null to t.filterAll,
                            MatrimonialGender.GROOM to t.filterGroom,
                            MatrimonialGender.BRIDE to t.filterBride
                        ).forEach { (filterVal, label) ->
                            val active = genderFilter == filterVal
                            Box(
                                modifier = Modifier
                                    .weight(1f)
                                    .clip(RoundedCornerShape(12.dp))
                                    .background(if (active) SaffronPrimary else PureWhite)
                                    .border(
                                        1.dp,
                                        if (active) SaffronPrimary else SlateBorder,
                                        RoundedCornerShape(12.dp)
                                    )
                                    .clickable { genderFilter = filterVal }
                                    .padding(vertical = 8.dp),
                                contentAlignment = Alignment.Center
                            ) {
                                Text(
                                    text = label,
                                    style = MaterialTheme.typography.labelMedium,
                                    color = if (active) PureWhite else SlateBody
                                )
                            }
                        }
                    }
                }
            }
        }

        if (filtered.isEmpty()) {
            item {
                Surface(
                    modifier = Modifier
                        .fillMaxWidth()
                        .border(1.dp, AmberBorder, RoundedCornerShape(24.dp)),
                    shape = RoundedCornerShape(24.dp),
                    color = PureWhite
                ) {
                    Text(
                        text = t.directoryEmpty,
                        style = MaterialTheme.typography.bodyMedium,
                        color = SlateMuted,
                        textAlign = TextAlign.Center,
                        modifier = Modifier.padding(28.dp)
                    )
                }
            }
        } else {
            items(filtered, key = { it.id }) { item ->
                val m = item.matrimonial ?: return@items
                Surface(
                    modifier = Modifier
                        .fillMaxWidth()
                        .border(1.dp, AmberBorder, RoundedCornerShape(22.dp))
                        .clickable { selectedProfile = item },
                    shape = RoundedCornerShape(22.dp),
                    color = PureWhite,
                    shadowElevation = 2.dp
                ) {
                    Column(modifier = Modifier.padding(14.dp)) {
                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(12.dp)
                        ) {
                            if (!m.photoUrl.isNullOrBlank()) {
                                val photoModel = remember(m.photoUrl) {
                                    org.jayatusuryapunj.suryapunj.ui.components.resolveCoilImageModel(m.photoUrl)
                                }
                                AsyncImage(
                                    model = photoModel,
                                    contentDescription = stringResource(R.string.cd_candidate_photo),
                                    contentScale = ContentScale.Crop,
                                    modifier = Modifier
                                        .size(62.dp)
                                        .clip(RoundedCornerShape(16.dp))
                                        .border(1.dp, AmberContainer, RoundedCornerShape(16.dp))
                                )
                            } else {
                                Box(
                                    modifier = Modifier
                                        .size(62.dp)
                                        .clip(RoundedCornerShape(16.dp))
                                        .background(AmberContainer),
                                    contentAlignment = Alignment.Center
                                ) {
                                    Icon(
                                        imageVector = Icons.Default.Person,
                                        contentDescription = null,
                                        tint = AmberDarkText,
                                        modifier = Modifier.size(30.dp)
                                    )
                                }
                            }

                            Column(modifier = Modifier.weight(1f)) {
                                Box(
                                    modifier = Modifier
                                        .clip(RoundedCornerShape(50))
                                        .background(if (m.gender == MatrimonialGender.GROOM) SkyBadgeBg else RoseBadgeBg)
                                        .padding(horizontal = 8.dp, vertical = 2.dp)
                                ) {
                                    Text(
                                        text = if (m.gender == MatrimonialGender.GROOM) t.filterGroom else t.filterBride,
                                        style = MaterialTheme.typography.labelSmall,
                                        color = if (m.gender == MatrimonialGender.GROOM) SkyBadgeText else RoseBadgeText,
                                        fontWeight = FontWeight.ExtraBold
                                    )
                                }
                                Spacer(modifier = Modifier.height(3.dp))
                                Text(
                                    text = m.candidateName,
                                    style = MaterialTheme.typography.titleSmall,
                                    color = SlateInk,
                                    fontWeight = FontWeight.ExtraBold,
                                    maxLines = 1,
                                    overflow = TextOverflow.Ellipsis
                                )
                                Text(
                                    text = m.dobOrAge,
                                    style = MaterialTheme.typography.bodySmall,
                                    color = AmberDarkText
                                )
                            }
                        }

                        Spacer(modifier = Modifier.height(10.dp))
                        HorizontalDivider(color = AmberContainer, thickness = 1.dp)
                        Spacer(modifier = Modifier.height(8.dp))

                        Column(verticalArrangement = Arrangement.spacedBy(4.dp)) {
                            ProfileMetaRow(Icons.Default.School, m.education)
                            ProfileMetaRow(Icons.Default.Work, m.occupation)
                            ProfileMetaRow(Icons.Default.LocationOn, m.cityState)
                        }
                    }
                }
            }
        }
    }

    selectedProfile?.let { profile ->
        BiodataDetailDialog(
            submission = profile,
            lang = lang,
            onDismiss = { selectedProfile = null }
        )
    }
}

@Composable
private fun ProfileMetaRow(icon: androidx.compose.ui.graphics.vector.ImageVector, text: String) {
    Row(verticalAlignment = Alignment.CenterVertically) {
        Icon(
            imageVector = icon,
            contentDescription = null,
            tint = SaffronPrimary,
            modifier = Modifier.size(15.dp)
        )
        Spacer(modifier = Modifier.width(6.dp))
        Text(
            text = text,
            style = MaterialTheme.typography.bodySmall,
            color = SlateBody,
            maxLines = 1,
            overflow = TextOverflow.Ellipsis
        )
    }
}

@Composable
private fun BiodataDetailDialog(
    submission: KarmaSubmission,
    lang: Language,
    onDismiss: () -> Unit
) {
    val m = submission.matrimonial ?: return
    val context = LocalContext.current

    Dialog(onDismissRequest = onDismiss) {
        Surface(
            modifier = Modifier
                .fillMaxWidth()
                .border(1.dp, AmberBorder, RoundedCornerShape(24.dp)),
            shape = RoundedCornerShape(24.dp),
            color = PureWhite,
            shadowElevation = 10.dp
        ) {
            Column(
                modifier = Modifier
                    .verticalScroll(rememberScrollState())
                    .padding(18.dp),
                verticalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.Top
                ) {
                    Column(modifier = Modifier.weight(1f)) {
                        Text(
                            text = submission.refCode,
                            style = MaterialTheme.typography.labelSmall,
                            color = DeepSaffron,
                            fontWeight = FontWeight.Bold
                        )
                        Text(
                            text = m.candidateName,
                            style = MaterialTheme.typography.titleMedium,
                            color = SlateInk,
                            fontWeight = FontWeight.ExtraBold
                        )
                    }
                    IconButton(onClick = onDismiss) {
                        Icon(
                            imageVector = Icons.Default.Close,
                            contentDescription = stringResource(R.string.cd_close_dialog),
                            tint = SlateBody
                        )
                    }
                }

                HorizontalDivider(color = AmberContainer, thickness = 1.dp)

                DetailRow(if (lang == Language.HI) "आयु / जन्मतिथि" else "Age / DOB", m.dobOrAge)
                if (m.height.isNotBlank()) {
                    DetailRow(if (lang == Language.HI) "ऊंचाई" else "Height", m.height)
                }
                DetailRow(if (lang == Language.HI) "गोत्र / कुल" else "Gotra / Kul", m.gotraOrKul)
                DetailRow(if (lang == Language.HI) "शिक्षा" else "Education", m.education)
                DetailRow(if (lang == Language.HI) "व्यवसाय" else "Occupation", m.occupation)
                DetailRow(if (lang == Language.HI) "पिता" else "Father", m.fatherName)
                DetailRow(if (lang == Language.HI) "माता" else "Mother", m.motherName)
                DetailRow(if (lang == Language.HI) "शहर व राज्य" else "Location", m.cityState)

                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(vertical = 4.dp),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Text(
                        text = if (lang == Language.HI) "संपर्क" else "Phone",
                        style = MaterialTheme.typography.bodySmall,
                        color = SlateMuted
                    )
                    Row(
                        modifier = Modifier
                            .clip(RoundedCornerShape(8.dp))
                            .clickable {
                                runCatching {
                                    context.startActivity(
                                        Intent(Intent.ACTION_DIAL, Uri.parse("tel:${m.contactPhone}"))
                                    )
                                }
                            }
                            .padding(horizontal = 6.dp, vertical = 4.dp),
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Icon(
                            imageVector = Icons.Default.Phone,
                            contentDescription = null,
                            tint = AmberDarkText,
                            modifier = Modifier.size(14.dp)
                        )
                        Spacer(modifier = Modifier.width(4.dp))
                        Text(
                            text = m.contactPhone,
                            style = MaterialTheme.typography.labelMedium,
                            color = AmberDarkText,
                            fontWeight = FontWeight.ExtraBold
                        )
                    }
                }

                if (!m.about.isNullOrBlank()) {
                    Box(
                        modifier = Modifier
                            .fillMaxWidth()
                            .clip(RoundedCornerShape(14.dp))
                            .background(SoftAmberSurface)
                            .padding(12.dp)
                    ) {
                        Text(
                            text = m.about,
                            style = MaterialTheme.typography.bodySmall,
                            color = SlateBody
                        )
                    }
                }
            }
        }
    }
}

@Composable
private fun DetailRow(label: String, value: String) {
    Column {
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .padding(vertical = 4.dp),
            horizontalArrangement = Arrangement.SpaceBetween
        ) {
            Text(
                text = label,
                style = MaterialTheme.typography.bodySmall,
                color = SlateMuted,
                modifier = Modifier.weight(0.42f)
            )
            Text(
                text = value,
                style = MaterialTheme.typography.bodySmall,
                color = SlateInk,
                fontWeight = FontWeight.Bold,
                textAlign = TextAlign.End,
                modifier = Modifier.weight(0.58f)
            )
        }
        HorizontalDivider(color = SlateBorder.copy(alpha = 0.6f), thickness = 0.7.dp)
    }
}
