package org.jayatusuryapunj.suryapunj.ui.screens.karma

import android.content.Intent
import android.net.Uri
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
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.AddCircleOutline
import androidx.compose.material.icons.filled.CalendarMonth
import androidx.compose.material.icons.filled.LocationOn
import androidx.compose.material.icons.filled.Phone
import androidx.compose.material.icons.filled.PushPin
import androidx.compose.material.icons.filled.Schedule
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import coil.compose.AsyncImage
import org.jayatusuryapunj.suryapunj.R
import org.jayatusuryapunj.suryapunj.model.KarmaFeedPost
import org.jayatusuryapunj.suryapunj.model.Language
import org.jayatusuryapunj.suryapunj.ui.components.calculateDaysLeft
import org.jayatusuryapunj.suryapunj.ui.components.formatDisplayDate
import org.jayatusuryapunj.suryapunj.ui.components.resolveFeedDrawable
import org.jayatusuryapunj.suryapunj.ui.theme.AmberBorder
import org.jayatusuryapunj.suryapunj.ui.theme.AmberContainer
import org.jayatusuryapunj.suryapunj.ui.theme.AmberDarkText
import org.jayatusuryapunj.suryapunj.ui.theme.AmberGold
import org.jayatusuryapunj.suryapunj.ui.theme.CrimsonLightBg
import org.jayatusuryapunj.suryapunj.ui.theme.DeepCrimson
import org.jayatusuryapunj.suryapunj.ui.theme.DeepSaffron
import org.jayatusuryapunj.suryapunj.ui.theme.PureWhite
import org.jayatusuryapunj.suryapunj.ui.theme.RoyalCrimson
import org.jayatusuryapunj.suryapunj.ui.theme.SaffronPrimary
import org.jayatusuryapunj.suryapunj.ui.theme.SlateBody
import org.jayatusuryapunj.suryapunj.ui.theme.SlateInk
import org.jayatusuryapunj.suryapunj.ui.theme.SlateMuted
import org.jayatusuryapunj.suryapunj.ui.theme.SoftAmberSurface
import org.jayatusuryapunj.suryapunj.viewmodel.AppUiState

@Composable
fun KarmaFeedTab(
    uiState: AppUiState,
    onOpenAdminPosts: () -> Unit,
    modifier: Modifier = Modifier
) {
    val context = LocalContext.current
    val lang = uiState.lang
    val t = uiState.strings
    val config = uiState.config
    val daysLeft = remember(config.eventDateIso) { calculateDaysLeft(config.eventDateIso) }
    val primaryPhone = config.helplineNumbers.firstOrNull() ?: "9827391061"

    LazyColumn(
        modifier = modifier,
        contentPadding = PaddingValues(14.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp)
    ) {
        // Pinned Event Hero Card
        item {
            Box(
                modifier = Modifier
                    .fillMaxWidth()
                    .clip(RoundedCornerShape(26.dp))
                    .background(
                        Brush.linearGradient(
                            colors = listOf(DeepCrimson, RoyalCrimson, DeepSaffron)
                        )
                    )
                    .border(1.dp, AmberGold.copy(alpha = 0.7f), RoundedCornerShape(26.dp))
                    .padding(18.dp)
            ) {
                Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.Top
                    ) {
                        Column(
                            modifier = Modifier.weight(1f),
                            verticalArrangement = Arrangement.spacedBy(8.dp)
                        ) {
                            Row(
                                modifier = Modifier
                                    .clip(RoundedCornerShape(50))
                                    .background(AmberGold)
                                    .padding(horizontal = 10.dp, vertical = 4.dp),
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                Icon(
                                    imageVector = Icons.Default.CalendarMonth,
                                    contentDescription = null,
                                    tint = DeepCrimson,
                                    modifier = Modifier.size(13.dp)
                                )
                                Spacer(modifier = Modifier.width(4.dp))
                                Text(
                                    text = t.eventDate,
                                    style = MaterialTheme.typography.labelSmall,
                                    color = DeepCrimson,
                                    fontWeight = FontWeight.ExtraBold
                                )
                            }
                            Text(
                                text = t.eventBannerTitle,
                                style = MaterialTheme.typography.titleLarge,
                                color = PureWhite
                            )
                        }

                        Spacer(modifier = Modifier.width(10.dp))

                        Column(
                            modifier = Modifier
                                .clip(RoundedCornerShape(16.dp))
                                .background(PureWhite.copy(alpha = 0.16f))
                                .border(1.dp, AmberGold.copy(alpha = 0.45f), RoundedCornerShape(16.dp))
                                .padding(horizontal = 12.dp, vertical = 8.dp),
                            horizontalAlignment = Alignment.CenterHorizontally
                        ) {
                            Text(
                                text = daysLeft.toString(),
                                style = MaterialTheme.typography.headlineSmall,
                                color = AmberGold,
                                fontWeight = FontWeight.Black
                            )
                            Text(
                                text = t.daysLeft,
                                style = MaterialTheme.typography.labelSmall,
                                color = AmberContainer
                            )
                        }
                    }

                    Row(verticalAlignment = Alignment.Top) {
                        Icon(
                            imageVector = Icons.Default.LocationOn,
                            contentDescription = null,
                            tint = AmberGold,
                            modifier = Modifier
                                .padding(top = 2.dp)
                                .size(15.dp)
                        )
                        Spacer(modifier = Modifier.width(5.dp))
                        Text(
                            text = if (lang == Language.HI) config.venueHi else config.venueEn,
                            style = MaterialTheme.typography.bodySmall,
                            color = AmberContainer
                        )
                    }

                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        Row(
                            modifier = Modifier
                                .testTag("feed_map_button")
                                .clip(RoundedCornerShape(12.dp))
                                .background(PureWhite)
                                .clickable {
                                    val mapUri = Uri.parse(
                                        "https://www.google.com/maps/search/?api=1&query=Swastik+Mangal+Parisar+Shahpur+Burhanpur+MP"
                                    )
                                    runCatching {
                                        context.startActivity(Intent(Intent.ACTION_VIEW, mapUri))
                                    }
                                }
                                .padding(horizontal = 12.dp, vertical = 9.dp),
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Icon(
                                imageVector = Icons.Default.LocationOn,
                                contentDescription = null,
                                tint = RoyalCrimson,
                                modifier = Modifier.size(15.dp)
                            )
                            Spacer(modifier = Modifier.width(5.dp))
                            Text(
                                text = t.mapBtn,
                                style = MaterialTheme.typography.labelMedium,
                                color = RoyalCrimson
                            )
                        }

                        Row(
                            modifier = Modifier
                                .testTag("feed_call_button")
                                .clip(RoundedCornerShape(12.dp))
                                .background(PureWhite.copy(alpha = 0.14f))
                                .border(1.dp, PureWhite.copy(alpha = 0.35f), RoundedCornerShape(12.dp))
                                .clickable {
                                    runCatching {
                                        context.startActivity(
                                            Intent(Intent.ACTION_DIAL, Uri.parse("tel:+91$primaryPhone"))
                                        )
                                    }
                                }
                                .padding(horizontal = 12.dp, vertical = 9.dp),
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Icon(
                                imageVector = Icons.Default.Phone,
                                contentDescription = null,
                                tint = PureWhite,
                                modifier = Modifier.size(15.dp)
                            )
                            Spacer(modifier = Modifier.width(5.dp))
                            Text(
                                text = "${t.callBtn}: $primaryPhone",
                                style = MaterialTheme.typography.labelMedium,
                                color = PureWhite
                            )
                        }
                    }
                }
            }
        }

        // Feed Heading + Admin Publish Post button
        item {
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(horizontal = 4.dp),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Text(
                    text = t.feedHeading,
                    style = MaterialTheme.typography.titleSmall,
                    color = SlateInk,
                    fontWeight = FontWeight.ExtraBold,
                    modifier = Modifier.weight(1f)
                )
                if (uiState.isKarmaAdmin) {
                    Row(
                        modifier = Modifier
                            .testTag("feed_add_post_button")
                            .clip(RoundedCornerShape(50))
                            .background(SaffronPrimary)
                            .clickable(onClick = onOpenAdminPosts)
                            .padding(horizontal = 12.dp, vertical = 7.dp),
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Icon(
                            imageVector = Icons.Default.AddCircleOutline,
                            contentDescription = null,
                            tint = PureWhite,
                            modifier = Modifier.size(15.dp)
                        )
                        Spacer(modifier = Modifier.width(5.dp))
                        Text(
                            text = t.addPostBtn,
                            style = MaterialTheme.typography.labelMedium,
                            color = PureWhite
                        )
                    }
                }
            }
        }

        items(uiState.sortedFeed, key = { it.id }) { post ->
            FeedPostCard(post = post, uiState = uiState)
        }
    }
}

@Composable
private fun FeedPostCard(
    post: KarmaFeedPost,
    uiState: AppUiState
) {
    val lang = uiState.lang
    val t = uiState.strings
    val title = if (lang == Language.HI) post.titleHi else post.titleEn
    val body = if (lang == Language.HI) post.bodyHi else post.bodyEn
    val drawableRes = resolveFeedDrawable(post.drawableKey)

    Surface(
        modifier = Modifier
            .fillMaxWidth()
            .border(1.dp, AmberBorder, RoundedCornerShape(24.dp)),
        shape = RoundedCornerShape(24.dp),
        color = PureWhite,
        shadowElevation = 2.dp
    ) {
        Column(modifier = Modifier.fillMaxWidth()) {
            // Card Header
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(horizontal = 14.dp, vertical = 10.dp),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Row(
                    horizontalArrangement = Arrangement.spacedBy(6.dp),
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Box(
                        modifier = Modifier
                            .clip(RoundedCornerShape(50))
                            .background(AmberContainer)
                            .padding(horizontal = 10.dp, vertical = 4.dp)
                    ) {
                        Text(
                            text = t.tagLabels[post.tag] ?: post.tag.name,
                            style = MaterialTheme.typography.labelSmall,
                            color = AmberDarkText,
                            fontWeight = FontWeight.Bold
                        )
                    }
                    if (post.pinned) {
                        Row(
                            modifier = Modifier
                                .clip(RoundedCornerShape(50))
                                .background(CrimsonLightBg)
                                .padding(horizontal = 8.dp, vertical = 4.dp),
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Icon(
                                imageVector = Icons.Default.PushPin,
                                contentDescription = null,
                                tint = RoyalCrimson,
                                modifier = Modifier.size(11.dp)
                            )
                            Spacer(modifier = Modifier.width(3.dp))
                            Text(
                                text = t.pinned,
                                style = MaterialTheme.typography.labelSmall,
                                color = RoyalCrimson,
                                fontWeight = FontWeight.Bold
                            )
                        }
                    }
                }

                Row(verticalAlignment = Alignment.CenterVertically) {
                    Icon(
                        imageVector = Icons.Default.Schedule,
                        contentDescription = null,
                        tint = SlateMuted,
                        modifier = Modifier.size(13.dp)
                    )
                    Spacer(modifier = Modifier.width(4.dp))
                    Text(
                        text = formatDisplayDate(post.createdAt, lang),
                        style = MaterialTheme.typography.labelSmall,
                        color = SlateMuted
                    )
                }
            }

            HorizontalDivider(color = AmberContainer, thickness = 1.dp)

            Column(
                modifier = Modifier.padding(14.dp),
                verticalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                Text(
                    text = title,
                    style = MaterialTheme.typography.titleMedium,
                    color = SlateInk,
                    fontWeight = FontWeight.ExtraBold
                )
                Text(
                    text = body,
                    style = MaterialTheme.typography.bodyMedium,
                    color = SlateBody
                )

                if (!post.location.isNullOrBlank()) {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Icon(
                            imageVector = Icons.Default.LocationOn,
                            contentDescription = null,
                            tint = DeepSaffron,
                            modifier = Modifier.size(15.dp)
                        )
                        Spacer(modifier = Modifier.width(4.dp))
                        Text(
                            text = post.location,
                            style = MaterialTheme.typography.labelMedium,
                            color = AmberDarkText
                        )
                    }
                }

                if (drawableRes != null) {
                    Box(
                        modifier = Modifier
                            .fillMaxWidth()
                            .clip(RoundedCornerShape(16.dp))
                            .background(SoftAmberSurface)
                            .border(1.dp, AmberContainer, RoundedCornerShape(16.dp))
                    ) {
                        Image(
                            painter = painterResource(drawableRes),
                            contentDescription = stringResource(R.string.cd_feed_post_image),
                            contentScale = ContentScale.FillWidth,
                            modifier = Modifier
                                .fillMaxWidth()
                                .heightIn(max = 360.dp)
                        )
                    }
                } else if (!post.imageUrl.isNullOrBlank()) {
                    Box(
                        modifier = Modifier
                            .fillMaxWidth()
                            .clip(RoundedCornerShape(16.dp))
                            .background(SoftAmberSurface)
                            .border(1.dp, AmberContainer, RoundedCornerShape(16.dp))
                    ) {
                        val imgModel = remember(post.imageUrl) {
                            org.jayatusuryapunj.suryapunj.ui.components.resolveCoilImageModel(post.imageUrl)
                        }
                        AsyncImage(
                            model = imgModel,
                            contentDescription = stringResource(R.string.cd_feed_post_image),
                            contentScale = ContentScale.Crop,
                            modifier = Modifier
                                .fillMaxWidth()
                                .height(220.dp)
                        )
                    }
                }

                Text(
                    text = post.authorName,
                    style = MaterialTheme.typography.labelSmall,
                    color = SlateMuted
                )
            }
        }
    }
}
