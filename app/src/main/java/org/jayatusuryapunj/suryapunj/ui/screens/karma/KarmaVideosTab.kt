package org.jayatusuryapunj.suryapunj.ui.screens.karma

import android.content.Intent
import android.net.Uri
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.PickVisualMediaRequest
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.filled.AutoAwesome
import androidx.compose.material.icons.filled.CheckCircle
import androidx.compose.material.icons.filled.Close
import androidx.compose.material.icons.filled.Movie
import androidx.compose.material.icons.filled.PlayArrow
import androidx.compose.material.icons.filled.Upload
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Checkbox
import androidx.compose.material3.CheckboxDefaults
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
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.window.Dialog
import coil.compose.AsyncImage
import org.jayatusuryapunj.suryapunj.R
import org.jayatusuryapunj.suryapunj.model.KarmaVideo
import org.jayatusuryapunj.suryapunj.model.Language
import org.jayatusuryapunj.suryapunj.model.ModerationStatus
import org.jayatusuryapunj.suryapunj.model.UserRole
import org.jayatusuryapunj.suryapunj.model.VideoSourceType
import org.jayatusuryapunj.suryapunj.ui.components.extractYoutubeVideoId
import org.jayatusuryapunj.suryapunj.ui.theme.AmberBorder
import org.jayatusuryapunj.suryapunj.ui.theme.AmberContainer
import org.jayatusuryapunj.suryapunj.ui.theme.AmberDarkText
import org.jayatusuryapunj.suryapunj.ui.theme.AmberGold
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
import org.jayatusuryapunj.suryapunj.ui.theme.SkyBadgeBg
import org.jayatusuryapunj.suryapunj.ui.theme.SkyBadgeText
import org.jayatusuryapunj.suryapunj.ui.theme.SlateBody
import org.jayatusuryapunj.suryapunj.ui.theme.SlateBorder
import org.jayatusuryapunj.suryapunj.ui.theme.SlateInk
import org.jayatusuryapunj.suryapunj.ui.theme.SlateMuted
import org.jayatusuryapunj.suryapunj.ui.theme.SoftAmberSurface
import org.jayatusuryapunj.suryapunj.viewmodel.AppUiState

@Composable
fun KarmaVideosTab(
    uiState: AppUiState,
    onSubmitVideo: (
        title: String,
        description: String,
        videoUrl: String,
        pickedUri: Uri?,
        sourceType: VideoSourceType,
        withEventFrame: Boolean
    ) -> Unit,
    modifier: Modifier = Modifier
) {
    val t = uiState.strings
    val lang = uiState.lang
    val videos = uiState.visibleVideos
    var uploadDialogOpen by remember { mutableStateOf(false) }

    LazyColumn(
        modifier = modifier,
        contentPadding = PaddingValues(14.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp)
    ) {
        // Header + Upload Button
        item {
            Surface(
                modifier = Modifier
                    .fillMaxWidth()
                    .border(1.dp, AmberBorder, RoundedCornerShape(24.dp)),
                shape = RoundedCornerShape(24.dp),
                color = PureWhite,
                shadowElevation = 2.dp
            ) {
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(14.dp),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Column(modifier = Modifier.weight(1f)) {
                        Text(
                            text = t.videosHeading,
                            style = MaterialTheme.typography.titleMedium,
                            color = SlateInk,
                            fontWeight = FontWeight.ExtraBold
                        )
                        Text(
                            text = t.videosSubtext,
                            style = MaterialTheme.typography.bodySmall,
                            color = SlateMuted
                        )
                    }
                    Spacer(modifier = Modifier.width(8.dp))
                    Row(
                        modifier = Modifier
                            .testTag("videos_upload_button")
                            .clip(RoundedCornerShape(16.dp))
                            .background(Brush.horizontalGradient(listOf(SaffronPrimary, OrangeAccent)))
                            .clickable { uploadDialogOpen = true }
                            .padding(horizontal = 12.dp, vertical = 10.dp),
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Icon(
                            imageVector = Icons.Default.Add,
                            contentDescription = null,
                            tint = PureWhite,
                            modifier = Modifier.size(16.dp)
                        )
                        Spacer(modifier = Modifier.width(4.dp))
                        Text(
                            text = t.uploadVideoBtn,
                            style = MaterialTheme.typography.labelMedium,
                            color = PureWhite
                        )
                    }
                }
            }
        }

        if (uiState.videoSubmittedNotice) {
            item {
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clip(RoundedCornerShape(18.dp))
                        .background(EmeraldContainer)
                        .border(1.dp, EmeraldBorder, RoundedCornerShape(18.dp))
                        .padding(12.dp),
                    verticalAlignment = Alignment.Top
                ) {
                    Icon(
                        imageVector = Icons.Default.CheckCircle,
                        contentDescription = null,
                        tint = EmeraldSuccess,
                        modifier = Modifier.size(18.dp)
                    )
                    Spacer(modifier = Modifier.width(8.dp))
                    Text(
                        text = t.videoPendingNotice,
                        style = MaterialTheme.typography.bodySmall,
                        color = EmeraldText,
                        fontWeight = FontWeight.SemiBold
                    )
                }
            }
        }

        if (videos.isEmpty()) {
            item {
                Surface(
                    modifier = Modifier
                        .fillMaxWidth()
                        .border(1.dp, AmberBorder, RoundedCornerShape(24.dp)),
                    shape = RoundedCornerShape(24.dp),
                    color = PureWhite
                ) {
                    Column(
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(32.dp),
                        horizontalAlignment = Alignment.CenterHorizontally
                    ) {
                        Icon(
                            imageVector = Icons.Default.Movie,
                            contentDescription = null,
                            tint = SaffronPrimary,
                            modifier = Modifier.size(36.dp)
                        )
                        Spacer(modifier = Modifier.height(8.dp))
                        Text(
                            text = t.videosEmpty,
                            style = MaterialTheme.typography.bodyMedium,
                            color = SlateMuted,
                            textAlign = TextAlign.Center
                        )
                    }
                }
            }
        } else {
            items(videos, key = { it.id }) { video ->
                VideoCard(video = video, uiState = uiState)
            }
        }
    }

    if (uploadDialogOpen) {
        UploadVideoDialog(
            lang = lang,
            uploadTitle = t.uploadVideoBtn,
            busy = uiState.busy,
            onDismiss = { uploadDialogOpen = false },
            onSubmit = { title, desc, url, uri, type, framed ->
                onSubmitVideo(title, desc, url, uri, type, framed)
                uploadDialogOpen = false
            }
        )
    }
}

@Composable
private fun VideoCard(
    video: KarmaVideo,
    uiState: AppUiState
) {
    val context = LocalContext.current
    val t = uiState.strings
    val lang = uiState.lang
    val ytId = remember(video.videoUrl) { extractYoutubeVideoId(video.videoUrl) }
    val thumbUrl = ytId?.let { "https://img.youtube.com/vi/$it/hqdefault.jpg" }

    Surface(
        modifier = Modifier
            .fillMaxWidth()
            .border(1.dp, AmberBorder, RoundedCornerShape(24.dp)),
        shape = RoundedCornerShape(24.dp),
        color = PureWhite,
        shadowElevation = 2.dp
    ) {
        Column(modifier = Modifier.fillMaxWidth()) {
            // Optional Sammelan Event Frame
            Box(
                modifier = Modifier
                    .fillMaxWidth()
                    .then(
                        if (video.withEventFrame) {
                            Modifier
                                .background(
                                    Brush.horizontalGradient(
                                        listOf(DeepCrimson, DeepSaffron, DeepCrimson)
                                    )
                                )
                                .border(3.dp, SaffronPrimary, RoundedCornerShape(topStart = 24.dp, topEnd = 24.dp))
                                .padding(8.dp)
                        } else {
                            Modifier.background(SlateInk)
                        }
                    )
            ) {
                Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
                    if (video.withEventFrame) {
                        Row(
                            modifier = Modifier
                                .fillMaxWidth()
                                .padding(horizontal = 4.dp),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Row(
                                verticalAlignment = Alignment.CenterVertically,
                                modifier = Modifier.weight(1f)
                            ) {
                                Image(
                                    painter = painterResource(R.drawable.logo_karma_emblem),
                                    contentDescription = stringResource(R.string.cd_karma_emblem),
                                    contentScale = ContentScale.Fit,
                                    modifier = Modifier
                                        .size(24.dp)
                                        .clip(CircleShape)
                                        .background(PureWhite)
                                        .padding(2.dp)
                                )
                                Spacer(modifier = Modifier.width(6.dp))
                                Text(
                                    text = "क्षत्रिय राजपूत एकता सम्मेलन • 13 दिसंबर 2026",
                                    style = MaterialTheme.typography.labelSmall,
                                    color = AmberGold,
                                    fontWeight = FontWeight.ExtraBold
                                )
                            }
                            Box(
                                modifier = Modifier
                                    .clip(RoundedCornerShape(50))
                                    .background(AmberGold)
                                    .padding(horizontal = 8.dp, vertical = 2.dp)
                            ) {
                                Text(
                                    text = "शाहपुर",
                                    style = MaterialTheme.typography.labelSmall,
                                    color = DeepCrimson,
                                    fontWeight = FontWeight.ExtraBold
                                )
                            }
                        }
                    }

                    // 16:9 Interactive Video Preview Tile
                    Box(
                        modifier = Modifier
                            .fillMaxWidth()
                            .aspectRatio(16f / 9f)
                            .clip(RoundedCornerShape(14.dp))
                            .background(Color.Black)
                            .clickable {
                                runCatching {
                                    val intent = Intent(Intent.ACTION_VIEW, Uri.parse(video.videoUrl))
                                    context.startActivity(intent)
                                }
                            },
                        contentAlignment = Alignment.Center
                    ) {
                        if (thumbUrl != null) {
                            AsyncImage(
                                model = thumbUrl,
                                contentDescription = video.title,
                                contentScale = ContentScale.Crop,
                                modifier = Modifier.fillMaxSize()
                            )
                        } else {
                            Box(
                                modifier = Modifier
                                    .fillMaxSize()
                                    .background(
                                        Brush.linearGradient(
                                            listOf(SlateInk, DeepCrimson)
                                        )
                                    )
                            )
                        }

                        Box(
                            modifier = Modifier
                                .size(56.dp)
                                .clip(CircleShape)
                                .background(RoyalCrimson.copy(alpha = 0.88f))
                                .border(2.dp, AmberGold, CircleShape),
                            contentAlignment = Alignment.Center
                        ) {
                            Icon(
                                imageVector = Icons.Default.PlayArrow,
                                contentDescription = stringResource(R.string.cd_play_video),
                                tint = PureWhite,
                                modifier = Modifier.size(32.dp)
                            )
                        }
                    }
                }
            }

            // Video Details
            Column(
                modifier = Modifier.padding(14.dp),
                verticalArrangement = Arrangement.spacedBy(6.dp)
            ) {
                Row(
                    horizontalArrangement = Arrangement.spacedBy(6.dp),
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    val isCommunity = video.uploaderRole == UserRole.USER
                    Box(
                        modifier = Modifier
                            .clip(RoundedCornerShape(50))
                            .background(if (isCommunity) SkyBadgeBg else AmberContainer)
                            .padding(horizontal = 9.dp, vertical = 3.dp)
                    ) {
                        Text(
                            text = if (isCommunity) t.communityBadge else t.officialBadge,
                            style = MaterialTheme.typography.labelSmall,
                            color = if (isCommunity) SkyBadgeText else AmberDarkText,
                            fontWeight = FontWeight.Bold
                        )
                    }

                    if (video.withEventFrame) {
                        Row(
                            modifier = Modifier
                                .clip(RoundedCornerShape(50))
                                .background(SoftAmberSurface)
                                .border(1.dp, AmberBorder, RoundedCornerShape(50))
                                .padding(horizontal = 8.dp, vertical = 3.dp),
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Icon(
                                imageVector = Icons.Default.AutoAwesome,
                                contentDescription = null,
                                tint = OrangeAccent,
                                modifier = Modifier.size(11.dp)
                            )
                            Spacer(modifier = Modifier.width(3.dp))
                            Text(
                                text = t.framedBadge,
                                style = MaterialTheme.typography.labelSmall,
                                color = AmberDarkText
                            )
                        }
                    }

                    if (video.status == ModerationStatus.PENDING) {
                        Box(
                            modifier = Modifier
                                .clip(RoundedCornerShape(50))
                                .background(AmberContainer)
                                .padding(horizontal = 8.dp, vertical = 3.dp)
                        ) {
                            Text(
                                text = if (lang == Language.HI) "अप्रूवल लंबित" else "Pending Approval",
                                style = MaterialTheme.typography.labelSmall,
                                color = AmberDarkText
                            )
                        }
                    }
                }

                Text(
                    text = video.title,
                    style = MaterialTheme.typography.titleSmall,
                    color = SlateInk,
                    fontWeight = FontWeight.ExtraBold
                )
                if (video.description.isNotBlank()) {
                    Text(
                        text = video.description,
                        style = MaterialTheme.typography.bodySmall,
                        color = SlateBody
                    )
                }
                Text(
                    text = video.uploadedByName,
                    style = MaterialTheme.typography.labelSmall,
                    color = SlateMuted
                )
            }
        }
    }
}

@Composable
private fun UploadVideoDialog(
    lang: Language,
    uploadTitle: String,
    busy: Boolean,
    onDismiss: () -> Unit,
    onSubmit: (
        title: String,
        description: String,
        videoUrl: String,
        pickedUri: Uri?,
        sourceType: VideoSourceType,
        withEventFrame: Boolean
    ) -> Unit
) {
    var title by remember { mutableStateOf("") }
    var description by remember { mutableStateOf("") }
    var videoUrl by remember { mutableStateOf("") }
    var withEventFrame by remember { mutableStateOf(true) }

    val trimmedUrl = videoUrl.trim()
    val urlLooksValid = trimmedUrl.startsWith("https://") || trimmedUrl.startsWith("http://")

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
                modifier = Modifier.padding(18.dp),
                verticalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Text(
                        text = uploadTitle,
                        style = MaterialTheme.typography.titleMedium,
                        color = SlateInk,
                        fontWeight = FontWeight.ExtraBold
                    )
                    IconButton(onClick = onDismiss) {
                        Icon(
                            imageVector = Icons.Default.Close,
                            contentDescription = stringResource(R.string.cd_close_dialog),
                            tint = SlateBody
                        )
                    }
                }

                OutlinedTextField(
                    value = title,
                    onValueChange = { title = it },
                    label = { Text(if (lang == Language.HI) "वीडियो का शीर्षक *" else "Video Title *") },
                    singleLine = true,
                    shape = RoundedCornerShape(14.dp),
                    modifier = Modifier.fillMaxWidth()
                )

                OutlinedTextField(
                    value = description,
                    onValueChange = { description = it },
                    label = { Text(if (lang == Language.HI) "विवरण" else "Description") },
                    minLines = 2,
                    shape = RoundedCornerShape(14.dp),
                    modifier = Modifier.fillMaxWidth()
                )

                OutlinedTextField(
                    value = videoUrl,
                    onValueChange = { videoUrl = it },
                    label = { Text(if (lang == Language.HI) "YouTube या HTTPS वीडियो लिंक *" else "YouTube or HTTPS Video URL *") },
                    placeholder = { Text("https://www.youtube.com/watch?v=...") },
                    isError = trimmedUrl.isNotEmpty() && !urlLooksValid,
                    supportingText = if (trimmedUrl.isNotEmpty() && !urlLooksValid) {
                        { Text(if (lang == Language.HI) "कृपया https:// से शुरू होने वाला लिंक दर्ज करें" else "Please enter a valid https:// link") }
                    } else null,
                    singleLine = true,
                    shape = RoundedCornerShape(14.dp),
                    modifier = Modifier.fillMaxWidth()
                )

                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clip(RoundedCornerShape(12.dp))
                        .background(SoftAmberSurface)
                        .border(1.dp, AmberBorder, RoundedCornerShape(12.dp))
                        .clickable { withEventFrame = !withEventFrame }
                        .padding(horizontal = 8.dp, vertical = 4.dp),
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Checkbox(
                        checked = withEventFrame,
                        onCheckedChange = { withEventFrame = it },
                        colors = CheckboxDefaults.colors(checkedColor = SaffronPrimary)
                    )
                    Text(
                        text = if (lang == Language.HI) {
                            "सम्मेलन के आधिकारिक फ्रेम (Branding Frame) के साथ दिखाएं"
                        } else {
                            "Display with official Sammelan Event Frame"
                        },
                        style = MaterialTheme.typography.bodySmall,
                        color = AmberDarkText
                    )
                }

                val canSubmit = title.isNotBlank() && urlLooksValid

                Button(
                    onClick = {
                        onSubmit(title, description, trimmedUrl, null, VideoSourceType.YOUTUBE, withEventFrame)
                    },
                    enabled = canSubmit && !busy,
                    shape = RoundedCornerShape(16.dp),
                    colors = ButtonDefaults.buttonColors(containerColor = SaffronPrimary),
                    modifier = Modifier
                        .fillMaxWidth()
                        .height(48.dp)
                        .testTag("submit_video_button")
                ) {
                    Text(
                        text = if (lang == Language.HI) "अप्रूवल के लिए भेजें" else "Submit for Approval",
                        style = MaterialTheme.typography.labelLarge
                    )
                }
            }
        }
    }
}
