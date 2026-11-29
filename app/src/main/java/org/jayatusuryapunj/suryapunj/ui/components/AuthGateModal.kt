package org.jayatusuryapunj.suryapunj.ui.components

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.AccountCircle
import androidx.compose.material.icons.filled.Close
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.window.Dialog
import org.jayatusuryapunj.suryapunj.R
import org.jayatusuryapunj.suryapunj.data.OrganizationsData
import org.jayatusuryapunj.suryapunj.ui.theme.AmberBorder
import org.jayatusuryapunj.suryapunj.ui.theme.AmberContainer
import org.jayatusuryapunj.suryapunj.ui.theme.AmberDarkText
import org.jayatusuryapunj.suryapunj.ui.theme.CrimsonBorder
import org.jayatusuryapunj.suryapunj.ui.theme.CrimsonLightBg
import org.jayatusuryapunj.suryapunj.ui.theme.OrangeAccent
import org.jayatusuryapunj.suryapunj.ui.theme.PureWhite
import org.jayatusuryapunj.suryapunj.ui.theme.RoyalCrimson
import org.jayatusuryapunj.suryapunj.ui.theme.SaffronPrimary
import org.jayatusuryapunj.suryapunj.ui.theme.SlateBody
import org.jayatusuryapunj.suryapunj.ui.theme.SlateBorder
import org.jayatusuryapunj.suryapunj.ui.theme.SlateInk
import org.jayatusuryapunj.suryapunj.viewmodel.AuthSessionState

@Composable
fun AuthGateModal(
    authState: AuthSessionState,
    onDismiss: () -> Unit,
    onSignInWithGoogle: () -> Unit
) {
    if (!authState.loginModalOpen) return

    val t = authState.strings

    Dialog(onDismissRequest = { if (!authState.authLoading) onDismiss() }) {
        Surface(
            modifier = Modifier
                .fillMaxWidth()
                .border(1.dp, AmberBorder, RoundedCornerShape(28.dp)),
            shape = RoundedCornerShape(28.dp),
            color = PureWhite,
            shadowElevation = 12.dp
        ) {
            Column(modifier = Modifier.fillMaxWidth()) {
                // Warm saffron-to-crimson gradient header
                Box(
                    modifier = Modifier
                        .fillMaxWidth()
                        .background(
                            Brush.linearGradient(
                                colors = listOf(SaffronPrimary, OrangeAccent, RoyalCrimson)
                            )
                        )
                        .padding(horizontal = 20.dp, vertical = 18.dp)
                ) {
                    IconButton(
                        onClick = onDismiss,
                        enabled = !authState.authLoading,
                        modifier = Modifier
                            .align(Alignment.TopEnd)
                            .testTag("auth_modal_close_button")
                            .size(34.dp)
                            .clip(CircleShape)
                            .background(PureWhite.copy(alpha = 0.18f))
                    ) {
                        Icon(
                            imageVector = Icons.Default.Close,
                            contentDescription = stringResource(R.string.cd_close_dialog),
                            tint = PureWhite,
                            modifier = Modifier.size(18.dp)
                        )
                    }

                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        modifier = Modifier.padding(end = 36.dp)
                    ) {
                        Image(
                            painter = painterResource(OrganizationsData.primaryLogoRes),
                            contentDescription = stringResource(R.string.cd_sanstha_logo),
                            contentScale = ContentScale.Fit,
                            modifier = Modifier
                                .size(54.dp)
                                .clip(CircleShape)
                                .background(PureWhite)
                                .border(2.dp, AmberBorder, CircleShape)
                                .padding(3.dp)
                        )
                        Spacer(modifier = Modifier.width(12.dp))
                        Column {
                            Text(
                                text = t.signInGateTitle,
                                style = MaterialTheme.typography.titleMedium,
                                color = PureWhite,
                                fontWeight = FontWeight.ExtraBold
                            )
                            Text(
                                text = "जयतु सूर्य पुंज जन कल्याण बहुआयामी संस्था",
                                style = MaterialTheme.typography.labelSmall,
                                color = AmberContainer
                            )
                        }
                    }
                }

                // Body
                Column(
                    modifier = Modifier.padding(20.dp),
                    verticalArrangement = Arrangement.spacedBy(12.dp)
                ) {
                    Text(
                        text = t.signInGateDesc,
                        style = MaterialTheme.typography.bodyMedium,
                        color = SlateBody
                    )

                    Box(
                        modifier = Modifier
                            .fillMaxWidth()
                            .clip(RoundedCornerShape(14.dp))
                            .background(AmberContainer.copy(alpha = 0.65f))
                            .border(1.dp, AmberBorder, RoundedCornerShape(14.dp))
                            .padding(12.dp)
                    ) {
                        Text(
                            text = t.previewModeNote,
                            style = MaterialTheme.typography.bodySmall,
                            color = AmberDarkText
                        )
                    }

                    authState.authError?.let { errorMsg ->
                        Box(
                            modifier = Modifier
                                .fillMaxWidth()
                                .clip(RoundedCornerShape(12.dp))
                                .background(CrimsonLightBg)
                                .border(1.dp, CrimsonBorder, RoundedCornerShape(12.dp))
                                .padding(12.dp)
                        ) {
                            Text(
                                text = errorMsg,
                                style = MaterialTheme.typography.bodySmall,
                                color = RoyalCrimson
                            )
                        }
                    }

                    Button(
                        onClick = onSignInWithGoogle,
                        enabled = !authState.authLoading,
                        shape = RoundedCornerShape(16.dp),
                        colors = ButtonDefaults.buttonColors(
                            containerColor = PureWhite,
                            contentColor = SlateInk
                        ),
                        border = BorderStroke(1.dp, SlateBorder),
                        elevation = ButtonDefaults.buttonElevation(defaultElevation = 2.dp),
                        modifier = Modifier
                            .fillMaxWidth()
                            .height(52.dp)
                            .testTag("google_sign_in_button")
                    ) {
                        if (authState.authLoading) {
                            CircularProgressIndicator(
                                modifier = Modifier.size(20.dp),
                                strokeWidth = 2.dp,
                                color = SaffronPrimary
                            )
                            Spacer(modifier = Modifier.width(10.dp))
                        } else {
                            Icon(
                                imageVector = Icons.Default.AccountCircle,
                                contentDescription = null,
                                tint = SaffronPrimary,
                                modifier = Modifier.size(22.dp)
                            )
                            Spacer(modifier = Modifier.width(8.dp))
                        }
                        Text(
                            text = t.signInWithGoogle,
                            style = MaterialTheme.typography.labelLarge
                        )
                    }
                }
            }
        }
    }
}
