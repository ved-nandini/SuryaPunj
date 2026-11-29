package org.jayatusuryapunj.suryapunj.ui.components

import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.automirrored.filled.Login
import androidx.compose.material.icons.filled.Language
import androidx.compose.material.icons.filled.VerifiedUser
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.minimumInteractiveComponentSize
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import org.jayatusuryapunj.suryapunj.R
import org.jayatusuryapunj.suryapunj.data.OrganizationsData
import org.jayatusuryapunj.suryapunj.model.Language
import org.jayatusuryapunj.suryapunj.ui.theme.AmberBorder
import org.jayatusuryapunj.suryapunj.ui.theme.AmberDarkText
import org.jayatusuryapunj.suryapunj.ui.theme.AmberDeepText
import org.jayatusuryapunj.suryapunj.ui.theme.DeepSaffron
import org.jayatusuryapunj.suryapunj.ui.theme.PureWhite
import org.jayatusuryapunj.suryapunj.ui.theme.RoyalCrimson
import org.jayatusuryapunj.suryapunj.ui.theme.SaffronPrimary
import org.jayatusuryapunj.suryapunj.ui.theme.SoftAmberSurface
import org.jayatusuryapunj.suryapunj.viewmodel.AppUiState

@Composable
fun SuryaTopBar(
    uiState: AppUiState,
    title: String? = null,
    showBack: Boolean = false,
    onBack: () -> Unit = {},
    onToggleLanguage: () -> Unit,
    onOpenAdmin: () -> Unit,
    onOpenProfile: () -> Unit,
    onOpenLogin: () -> Unit,
    modifier: Modifier = Modifier
) {
    val t = uiState.strings
    Surface(
        modifier = modifier.fillMaxWidth(),
        color = PureWhite.copy(alpha = 0.96f),
        tonalElevation = 2.dp
    ) {
        androidx.compose.foundation.layout.Column {
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .statusBarsPadding()
                    .padding(horizontal = 12.dp, vertical = 8.dp),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.SpaceBetween
            ) {
                Row(
                    modifier = Modifier.weight(1f),
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    if (showBack) {
                        Row(
                            modifier = Modifier
                                .testTag("topbar_back_button")
                                .minimumInteractiveComponentSize()
                                .clip(RoundedCornerShape(12.dp))
                                .background(SoftAmberSurface)
                                .border(1.dp, AmberBorder, RoundedCornerShape(12.dp))
                                .clickable(onClick = onBack)
                                .padding(horizontal = 10.dp, vertical = 8.dp),
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Icon(
                                imageVector = Icons.AutoMirrored.Filled.ArrowBack,
                                contentDescription = stringResource(R.string.cd_back),
                                tint = AmberDarkText,
                                modifier = Modifier.size(16.dp)
                            )
                            Spacer(modifier = Modifier.width(4.dp))
                            Text(
                                text = t.backHome,
                                style = MaterialTheme.typography.labelMedium,
                                color = AmberDarkText
                            )
                        }
                    } else {
                        Image(
                            painter = painterResource(OrganizationsData.primaryLogoRes),
                            contentDescription = stringResource(R.string.cd_sanstha_logo),
                            contentScale = ContentScale.Fit,
                            modifier = Modifier
                                .size(38.dp)
                                .clip(CircleShape)
                                .background(PureWhite)
                                .border(1.dp, AmberBorder, CircleShape)
                                .padding(2.dp)
                        )
                    }

                    Spacer(modifier = Modifier.width(8.dp))
                    Text(
                        text = title ?: t.appTitle,
                        style = MaterialTheme.typography.titleSmall,
                        fontWeight = FontWeight.ExtraBold,
                        color = AmberDeepText,
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis
                    )
                }

                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(6.dp)
                ) {
                    if (uiState.isAnyAdmin) {
                        Row(
                            modifier = Modifier
                                .testTag("topbar_admin_button")
                                .clip(RoundedCornerShape(50))
                                .background(RoyalCrimson)
                                .clickable(onClick = onOpenAdmin)
                                .padding(horizontal = 10.dp, vertical = 7.dp),
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Icon(
                                imageVector = Icons.Default.VerifiedUser,
                                contentDescription = stringResource(R.string.cd_admin_panel),
                                tint = PureWhite,
                                modifier = Modifier.size(14.dp)
                            )
                            Spacer(modifier = Modifier.width(4.dp))
                            Text(
                                text = if (uiState.isMasterAdmin) "Master" else "Admin",
                                style = MaterialTheme.typography.labelSmall,
                                color = PureWhite
                            )
                        }
                    } else if (uiState.isStaff) {
                        Row(
                            modifier = Modifier
                                .testTag("topbar_staff_badge")
                                .clip(RoundedCornerShape(50))
                                .background(DeepSaffron)
                                .clickable(onClick = onOpenProfile)
                                .padding(horizontal = 10.dp, vertical = 7.dp),
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Icon(
                                imageVector = Icons.Default.VerifiedUser,
                                contentDescription = null,
                                tint = PureWhite,
                                modifier = Modifier.size(14.dp)
                            )
                            Spacer(modifier = Modifier.width(4.dp))
                            Text(
                                text = if (uiState.lang == Language.HI) "स्टाफ" else "Staff",
                                style = MaterialTheme.typography.labelSmall,
                                color = PureWhite
                            )
                        }
                    }

                    Row(
                        modifier = Modifier
                            .testTag("topbar_language_toggle")
                            .clip(RoundedCornerShape(50))
                            .background(SoftAmberSurface)
                            .border(1.dp, AmberBorder, RoundedCornerShape(50))
                            .clickable(onClick = onToggleLanguage)
                            .padding(horizontal = 10.dp, vertical = 7.dp),
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Icon(
                            imageVector = Icons.Default.Language,
                            contentDescription = stringResource(R.string.cd_toggle_language),
                            tint = DeepSaffron,
                            modifier = Modifier.size(14.dp)
                        )
                        Spacer(modifier = Modifier.width(4.dp))
                        Text(
                            text = if (uiState.lang == Language.HI) "EN" else "हिंदी",
                            style = MaterialTheme.typography.labelMedium,
                            color = AmberDarkText
                        )
                    }

                    val user = uiState.user
                    if (user != null) {
                        Box(
                            modifier = Modifier
                                .testTag("topbar_profile_avatar")
                                .size(34.dp)
                                .clip(CircleShape)
                                .background(SaffronPrimary)
                                .border(1.dp, AmberBorder, CircleShape)
                                .clickable(onClick = onOpenProfile),
                            contentAlignment = Alignment.Center
                        ) {
                            Text(
                                text = user.displayName.firstOrNull()?.uppercase() ?: "S",
                                style = MaterialTheme.typography.labelLarge,
                                color = PureWhite
                            )
                        }
                    } else {
                        Row(
                            modifier = Modifier
                                .testTag("topbar_login_button")
                                .clip(RoundedCornerShape(50))
                                .background(SaffronPrimary)
                                .clickable(onClick = onOpenLogin)
                                .padding(horizontal = 10.dp, vertical = 7.dp),
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Icon(
                                imageVector = Icons.AutoMirrored.Filled.Login,
                                contentDescription = null,
                                tint = PureWhite,
                                modifier = Modifier.size(14.dp)
                            )
                            Spacer(modifier = Modifier.width(4.dp))
                            Text(
                                text = if (uiState.lang == Language.HI) "लॉगिन" else "Login",
                                style = MaterialTheme.typography.labelMedium,
                                color = PureWhite
                            )
                        }
                    }
                }
            }
            HorizontalDivider(color = AmberBorder.copy(alpha = 0.8f), thickness = 1.dp)
        }
    }
}
