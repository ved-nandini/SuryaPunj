package org.jayatusuryapunj.suryapunj.ui.screens

import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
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
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.KeyboardArrowRight
import androidx.compose.material.icons.filled.Apartment
import androidx.compose.material.icons.filled.AutoAwesome
import androidx.compose.material.icons.filled.Badge
import androidx.compose.material.icons.filled.ChildCare
import androidx.compose.material.icons.filled.GpsFixed
import androidx.compose.material.icons.filled.Language
import androidx.compose.material.icons.filled.Layers
import androidx.compose.material.icons.filled.LocationOn
import androidx.compose.material.icons.filled.Lock
import androidx.compose.material.icons.filled.Phone
import androidx.compose.material.icons.filled.School
import androidx.compose.material.icons.filled.VerifiedUser
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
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
import androidx.compose.ui.draw.shadow
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import org.jayatusuryapunj.suryapunj.R
import org.jayatusuryapunj.suryapunj.data.OrganizationsData
import org.jayatusuryapunj.suryapunj.model.Language
import org.jayatusuryapunj.suryapunj.model.OrganizationSegment
import org.jayatusuryapunj.suryapunj.ui.components.sansthaDotPatternBackground
import org.jayatusuryapunj.suryapunj.ui.theme.AcademicBorder
import org.jayatusuryapunj.suryapunj.ui.theme.AcademicNavy
import org.jayatusuryapunj.suryapunj.ui.theme.AcademicSkyBg
import org.jayatusuryapunj.suryapunj.ui.theme.AmberBorder
import org.jayatusuryapunj.suryapunj.ui.theme.AmberContainer
import org.jayatusuryapunj.suryapunj.ui.theme.AmberDarkText
import org.jayatusuryapunj.suryapunj.ui.theme.AmberGold
import org.jayatusuryapunj.suryapunj.ui.theme.DeepCrimson
import org.jayatusuryapunj.suryapunj.ui.theme.DeepSaffron
import org.jayatusuryapunj.suryapunj.ui.theme.MothersLapPlayfulBodyFamily
import org.jayatusuryapunj.suryapunj.ui.theme.MothersLapPlayfulDisplayFamily
import org.jayatusuryapunj.suryapunj.ui.theme.OrangeAccent
import org.jayatusuryapunj.suryapunj.ui.theme.PlaySchoolMagenta
import org.jayatusuryapunj.suryapunj.ui.theme.PlaySchoolPinkBg
import org.jayatusuryapunj.suryapunj.ui.theme.PlaySchoolPinkBorder
import org.jayatusuryapunj.suryapunj.ui.theme.PlaySchoolPurple
import org.jayatusuryapunj.suryapunj.ui.theme.PureWhite
import org.jayatusuryapunj.suryapunj.ui.theme.RoyalCrimson
import org.jayatusuryapunj.suryapunj.ui.theme.SaffronPrimary
import org.jayatusuryapunj.suryapunj.ui.theme.SeaAcademicSansFamily
import org.jayatusuryapunj.suryapunj.ui.theme.SeaAcademicSerifFamily
import org.jayatusuryapunj.suryapunj.ui.theme.SlateInk
import org.jayatusuryapunj.suryapunj.ui.theme.SlateMuted
import org.jayatusuryapunj.suryapunj.ui.theme.SlateSurface
import org.jayatusuryapunj.suryapunj.ui.theme.SoftAmberSurface
import org.jayatusuryapunj.suryapunj.ui.theme.SuryaBodyFamily
import org.jayatusuryapunj.suryapunj.viewmodel.AppUiState

private enum class HomeSectionTab { SANSTHA, PRAKALP }

@Composable
fun HomeScreen(
    uiState: AppUiState,
    onOpenKarma: () -> Unit,
    onOpenSegment: (String) -> Unit = {},
    onToggleLanguage: () -> Unit,
    onOpenAiAssistant: () -> Unit
) {
    val lang = uiState.lang
    val t = uiState.strings
    var selectedTab by rememberSaveable { mutableStateOf(HomeSectionTab.SANSTHA) }

    BoxWithConstraints(
        modifier = Modifier
            .fillMaxSize()
            .sansthaDotPatternBackground()
    ) {
        val gridColumns = if (maxWidth >= 600.dp) 3 else 2

        LazyColumn(
            modifier = Modifier
                .fillMaxSize()
                .statusBarsPadding()
                .navigationBarsPadding(),
            contentPadding = PaddingValues(horizontal = 14.dp, vertical = 16.dp),
            horizontalAlignment = Alignment.CenterHorizontally,
            verticalArrangement = Arrangement.spacedBy(18.dp)
        ) {
            // Top utility bar: AI Assistant pill + Language toggle pill
            item {
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .widthIn(max = 840.dp),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Row(
                        modifier = Modifier
                            .testTag("home_ai_assistant_button")
                            .clip(RoundedCornerShape(50))
                            .background(
                                Brush.horizontalGradient(
                                    colors = listOf(SaffronPrimary, OrangeAccent, RoyalCrimson)
                                )
                            )
                            .border(1.dp, AmberGold, RoundedCornerShape(50))
                            .clickable(onClick = onOpenAiAssistant)
                            .padding(horizontal = 14.dp, vertical = 9.dp),
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Icon(
                            imageVector = Icons.Default.AutoAwesome,
                            contentDescription = stringResource(R.string.cd_open_ai_assistant),
                            tint = AmberGold,
                            modifier = Modifier.size(16.dp)
                        )
                        Spacer(modifier = Modifier.width(6.dp))
                        Text(
                            text = if (lang == Language.HI) "सूर्यपुंज AI सहायक" else "SuryaPunj AI",
                            style = MaterialTheme.typography.labelMedium,
                            color = PureWhite,
                            fontWeight = FontWeight.Bold
                        )
                    }

                    Row(
                        modifier = Modifier
                            .testTag("home_language_toggle")
                            .clip(RoundedCornerShape(50))
                            .background(PureWhite)
                            .border(1.dp, AmberBorder, RoundedCornerShape(50))
                            .clickable(onClick = onToggleLanguage)
                            .padding(horizontal = 14.dp, vertical = 9.dp),
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Icon(
                            imageVector = Icons.Default.Language,
                            contentDescription = stringResource(R.string.cd_toggle_language),
                            tint = DeepSaffron,
                            modifier = Modifier.size(15.dp)
                        )
                        Spacer(modifier = Modifier.width(5.dp))
                        Text(
                            text = if (lang == Language.HI) "English" else "हिंदी",
                            style = MaterialTheme.typography.labelMedium,
                            color = AmberDarkText
                        )
                    }
                }
            }

            // 0B. Two-Tab Home Switcher: Tab 1 = Sanstha Info, Tab 2 = All Prakalp
            item {
                Surface(
                    modifier = Modifier
                        .fillMaxWidth()
                        .widthIn(max = 840.dp)
                        .border(1.dp, AmberBorder, RoundedCornerShape(18.dp)),
                    shape = RoundedCornerShape(18.dp),
                    color = PureWhite,
                    shadowElevation = 2.dp
                ) {
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(5.dp),
                        horizontalArrangement = Arrangement.spacedBy(6.dp)
                    ) {
                        val isSanstha = selectedTab == HomeSectionTab.SANSTHA
                        Row(
                            modifier = Modifier
                                .weight(1f)
                                .clip(RoundedCornerShape(14.dp))
                                .background(
                                    if (isSanstha) {
                                        Brush.horizontalGradient(listOf(SaffronPrimary, RoyalCrimson))
                                    } else {
                                        Brush.horizontalGradient(listOf(Color.Transparent, Color.Transparent))
                                    }
                                )
                                .clickable { selectedTab = HomeSectionTab.SANSTHA }
                                .padding(vertical = 11.dp, horizontal = 8.dp),
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.Center
                        ) {
                            Icon(
                                imageVector = Icons.Default.Apartment,
                                contentDescription = null,
                                tint = if (isSanstha) PureWhite else SlateInk,
                                modifier = Modifier.size(16.dp)
                            )
                            Spacer(modifier = Modifier.width(6.dp))
                            Text(
                                text = if (lang == Language.HI) "संस्था परिचय" else "Sanstha",
                                style = MaterialTheme.typography.labelLarge,
                                color = if (isSanstha) PureWhite else SlateInk,
                                fontWeight = FontWeight.ExtraBold
                            )
                        }

                        val isPrakalp = selectedTab == HomeSectionTab.PRAKALP
                        Row(
                            modifier = Modifier
                                .weight(1f)
                                .clip(RoundedCornerShape(14.dp))
                                .background(
                                    if (isPrakalp) {
                                        Brush.horizontalGradient(listOf(SaffronPrimary, RoyalCrimson))
                                    } else {
                                        Brush.horizontalGradient(listOf(Color.Transparent, Color.Transparent))
                                    }
                                )
                                .clickable { selectedTab = HomeSectionTab.PRAKALP }
                                .padding(vertical = 11.dp, horizontal = 8.dp),
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.Center
                        ) {
                            Icon(
                                imageVector = Icons.Default.Layers,
                                contentDescription = null,
                                tint = if (isPrakalp) PureWhite else SlateInk,
                                modifier = Modifier.size(16.dp)
                            )
                            Spacer(modifier = Modifier.width(6.dp))
                            Text(
                                text = if (lang == Language.HI) "हमारे प्रकल्प (12)" else "All Prakalp (12)",
                                style = MaterialTheme.typography.labelLarge,
                                color = if (isPrakalp) PureWhite else SlateInk,
                                fontWeight = FontWeight.ExtraBold
                            )
                        }
                    }
                }
            }

            if (selectedTab == HomeSectionTab.SANSTHA) {
                // TAB 1: Primary Sanstha Hero Card + Institutional Information Only
                item {
                    Surface(
                        modifier = Modifier
                            .fillMaxWidth()
                            .widthIn(max = 840.dp)
                            .border(1.dp, AmberBorder, RoundedCornerShape(28.dp)),
                        shape = RoundedCornerShape(28.dp),
                        color = PureWhite,
                        shadowElevation = 4.dp
                    ) {
                        Column(
                            modifier = Modifier
                                .fillMaxWidth()
                                .padding(horizontal = 18.dp, vertical = 22.dp),
                            horizontalAlignment = Alignment.CenterHorizontally
                        ) {
                            Box(
                                modifier = Modifier
                                    .size(104.dp)
                                    .shadow(6.dp, CircleShape)
                                    .clip(CircleShape)
                                    .background(PureWhite)
                                    .border(4.dp, AmberContainer, CircleShape)
                                    .padding(6.dp),
                                contentAlignment = Alignment.Center
                            ) {
                                Image(
                                    painter = painterResource(OrganizationsData.primaryLogoRes),
                                    contentDescription = stringResource(R.string.cd_sanstha_logo),
                                    contentScale = ContentScale.Fit,
                                    modifier = Modifier.fillMaxSize()
                                )
                            }

                            Spacer(modifier = Modifier.height(12.dp))

                            Row(
                                modifier = Modifier
                                    .clip(RoundedCornerShape(50))
                                    .background(AmberContainer)
                                    .padding(horizontal = 12.dp, vertical = 4.dp),
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                Icon(
                                    imageVector = Icons.Default.AutoAwesome,
                                    contentDescription = null,
                                    tint = SaffronPrimary,
                                    modifier = Modifier.size(13.dp)
                                )
                                Spacer(modifier = Modifier.width(4.dp))
                                Text(
                                    text = t.homeSubtitle,
                                    style = MaterialTheme.typography.labelSmall,
                                    color = AmberDarkText,
                                    fontWeight = FontWeight.Bold
                                )
                            }

                            Spacer(modifier = Modifier.height(8.dp))

                            Text(
                                text = if (lang == Language.HI) OrganizationsData.NAME_HI else OrganizationsData.NAME_EN,
                                style = MaterialTheme.typography.titleLarge,
                                color = RoyalCrimson,
                                textAlign = TextAlign.Center
                            )

                            Spacer(modifier = Modifier.height(4.dp))

                            Text(
                                text = if (lang == Language.HI) OrganizationsData.MOTTO_HI else OrganizationsData.MOTTO_EN,
                                style = MaterialTheme.typography.bodySmall,
                                color = AmberDarkText,
                                textAlign = TextAlign.Center
                            )

                            Spacer(modifier = Modifier.height(16.dp))
                            HorizontalDivider(color = AmberContainer, thickness = 1.dp)
                            Spacer(modifier = Modifier.height(14.dp))

                            // 4 Core Values Strip
                            Row(
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .widthIn(max = 420.dp),
                                horizontalArrangement = Arrangement.SpaceEvenly
                            ) {
                                OrganizationsData.coreValues.forEach { value ->
                                    Column(
                                        horizontalAlignment = Alignment.CenterHorizontally,
                                        verticalArrangement = Arrangement.spacedBy(4.dp)
                                    ) {
                                        Image(
                                            painter = painterResource(value.iconRes),
                                            contentDescription = if (lang == Language.HI) value.labelHi else value.labelEn,
                                            contentScale = ContentScale.Fit,
                                            modifier = Modifier.size(48.dp)
                                        )
                                        if (lang == Language.EN) {
                                            Text(
                                                text = value.labelEn,
                                                style = MaterialTheme.typography.labelSmall,
                                                color = SlateInk
                                            )
                                        }
                                    }
                                }
                            }
                        }
                    }
                }

                item {
                    Surface(
                        modifier = Modifier
                            .fillMaxWidth()
                            .widthIn(max = 840.dp)
                            .border(1.dp, AmberBorder, RoundedCornerShape(24.dp)),
                        shape = RoundedCornerShape(24.dp),
                        color = PureWhite,
                        shadowElevation = 2.dp
                    ) {
                        Column(
                            modifier = Modifier.padding(18.dp),
                            verticalArrangement = Arrangement.spacedBy(10.dp)
                        ) {
                            Text(
                                text = if (lang == Language.HI) "संस्था का परिचय एवं उद्देश्य" else "About the Institution & Mission",
                                style = MaterialTheme.typography.titleMedium,
                                color = RoyalCrimson,
                                fontWeight = FontWeight.ExtraBold
                            )
                            Text(
                                text = if (lang == Language.HI) {
                                    "जयतु सूर्य पुंज जन कल्याण बहुआयामी संस्था, शाहपुर (जिला बुरहानपुर, म.प्र.) शिक्षा, संस्कार, गौ-सेवा, कृषि, उद्यमशीलता और सामाजिक एकता के विभिन्न प्रकल्पों के माध्यम से समाज के सर्वांगीण उत्थान हेतु समर्पित बहुआयामी संस्था है।"
                                } else {
                                    "Jayatu Surya Punj Jan Kalyan Bahu Aayami Sanstha, Shahpur (Dist. Burhanpur, M.P.) is dedicated to holistic community upliftment through education, cultural values, cow welfare, agriculture, enterprise, and social unity."
                                },
                                style = MaterialTheme.typography.bodyMedium,
                                color = SlateInk
                            )
                            HorizontalDivider(color = AmberContainer, thickness = 1.dp)
                            Text(
                                text = if (lang == Language.HI) {
                                    "संस्थापक / अध्यक्ष: महेश सिंह सूर्यकांत सिंह चौहान"
                                } else {
                                    "Founder / President: Mahesh Singh Suryakant Singh Chouhan"
                                },
                                style = MaterialTheme.typography.labelLarge,
                                color = SlateInk,
                                fontWeight = FontWeight.Bold
                            )
                            Row(
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.spacedBy(6.dp)
                            ) {
                                Icon(
                                    imageVector = Icons.Default.Phone,
                                    contentDescription = null,
                                    tint = DeepSaffron,
                                    modifier = Modifier.size(15.dp)
                                )
                                Text(
                                    text = "+91 94250 85379 • +91 93001 42171 • +91 98273 91061",
                                    style = MaterialTheme.typography.bodySmall,
                                    color = AmberDarkText,
                                    fontWeight = FontWeight.SemiBold
                                )
                            }
                            Row(
                                verticalAlignment = Alignment.Top,
                                horizontalArrangement = Arrangement.spacedBy(6.dp)
                            ) {
                                Icon(
                                    imageVector = Icons.Default.LocationOn,
                                    contentDescription = null,
                                    tint = DeepSaffron,
                                    modifier = Modifier.size(15.dp)
                                )
                                Text(
                                    text = "\"Surya Niketan\", Ward No. 9, Post-Shahpur, Dist. Burhanpur (M.P.) 450445",
                                    style = MaterialTheme.typography.bodySmall,
                                    color = SlateMuted
                                )
                            }

                            Button(
                                onClick = { selectedTab = HomeSectionTab.PRAKALP },
                                shape = RoundedCornerShape(16.dp),
                                colors = ButtonDefaults.buttonColors(
                                    containerColor = SaffronPrimary,
                                    contentColor = PureWhite
                                ),
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .height(48.dp)
                            ) {
                                Text(
                                    text = if (lang == Language.HI) "सभी प्रकल्प देखें →" else "Explore All Prakalp →",
                                    style = MaterialTheme.typography.labelLarge,
                                    fontWeight = FontWeight.ExtraBold
                                )
                            }
                        }
                    }
                }
            } else {

            // 1B. Staff / Admin Quick Multi-Segment Workspace & GPS Attendance Card
            if (uiState.isStaffOrAdmin && uiState.user != null) {
                item {
                    Surface(
                        modifier = Modifier
                            .fillMaxWidth()
                            .widthIn(max = 840.dp)
                            .testTag("home_staff_workspace_banner")
                            .border(1.5.dp, AcademicNavy.copy(alpha = 0.35f), RoundedCornerShape(24.dp)),
                        shape = RoundedCornerShape(24.dp),
                        color = PureWhite,
                        shadowElevation = 3.dp
                    ) {
                        Column(
                            modifier = Modifier.padding(16.dp),
                            verticalArrangement = Arrangement.spacedBy(10.dp)
                        ) {
                            Row(
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.SpaceBetween,
                                modifier = Modifier.fillMaxWidth()
                            ) {
                                Row(
                                    verticalAlignment = Alignment.CenterVertically,
                                    horizontalArrangement = Arrangement.spacedBy(10.dp),
                                    modifier = Modifier.weight(1f)
                                ) {
                                    Box(
                                        modifier = Modifier
                                            .size(40.dp)
                                            .clip(CircleShape)
                                            .background(AcademicSkyBg),
                                        contentAlignment = Alignment.Center
                                    ) {
                                        Icon(
                                            imageVector = Icons.Default.Badge,
                                            contentDescription = null,
                                            tint = AcademicNavy,
                                            modifier = Modifier.size(20.dp)
                                        )
                                    }
                                    Column {
                                        Text(
                                            text = if (lang == Language.HI) {
                                                "स्टाफ / एडमिन पोर्टल — ${uiState.user.displayName}"
                                            } else {
                                                "Staff / Admin Workspace — ${uiState.user.displayName}"
                                            },
                                            style = MaterialTheme.typography.titleSmall,
                                            fontWeight = FontWeight.ExtraBold,
                                            color = SlateInk
                                        )
                                        Text(
                                            text = if (lang == Language.HI) {
                                                "अपने असाइन किए गए प्रकल्प खोलें या रियल-टाइम GPS व फोटो अटेंडेंस लगाएं"
                                            } else {
                                                "Open your assigned segments or mark real-time GPS & camera attendance"
                                            },
                                            style = MaterialTheme.typography.labelSmall,
                                            color = SlateMuted
                                        )
                                    }
                                }

                                Row(
                                    modifier = Modifier
                                        .clip(RoundedCornerShape(50))
                                        .background(AcademicNavy)
                                        .clickable(onClick = onOpenKarma)
                                        .padding(horizontal = 12.dp, vertical = 7.dp),
                                    verticalAlignment = Alignment.CenterVertically
                                ) {
                                    Icon(
                                        imageVector = Icons.Default.GpsFixed,
                                        contentDescription = null,
                                        tint = PureWhite,
                                        modifier = Modifier.size(14.dp)
                                    )
                                    Spacer(modifier = Modifier.width(4.dp))
                                    Text(
                                        text = if (lang == Language.HI) "GPS अटेंडेंस" else "GPS Attendance",
                                        style = MaterialTheme.typography.labelSmall,
                                        color = PureWhite,
                                        fontWeight = FontWeight.Bold
                                    )
                                }
                            }

                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.spacedBy(8.dp)
                            ) {
                                uiState.effectiveAssignedSegments.take(3).forEach { segId ->
                                    val segName = OrganizationsData.segmentDisplayName(segId, lang)
                                    val roleInSeg = uiState.roleInSegment(segId)
                                    val chipColor = when (segId) {
                                        "mothers-lap" -> PlaySchoolMagenta
                                        "sea" -> AcademicNavy
                                        else -> SaffronPrimary
                                    }
                                    Column(
                                        modifier = Modifier
                                            .weight(1f)
                                            .clip(RoundedCornerShape(14.dp))
                                            .background(chipColor.copy(alpha = 0.08f))
                                            .border(1.dp, chipColor.copy(alpha = 0.3f), RoundedCornerShape(14.dp))
                                            .clickable {
                                                if (segId == "karma") onOpenKarma() else onOpenSegment(segId)
                                            }
                                            .padding(10.dp)
                                    ) {
                                        Text(
                                            text = segName,
                                            style = MaterialTheme.typography.labelMedium,
                                            fontWeight = FontWeight.ExtraBold,
                                            color = SlateInk,
                                            maxLines = 1,
                                            overflow = TextOverflow.Ellipsis
                                        )
                                        Text(
                                            text = roleInSeg,
                                            style = MaterialTheme.typography.labelSmall,
                                            color = chipColor,
                                            fontWeight = FontWeight.Bold,
                                            maxLines = 1,
                                            overflow = TextOverflow.Ellipsis
                                        )
                                    }
                                }
                            }
                        }
                    }
                }
            }

            // 2. Featured Wide Card: KARMA (Active Phase 1 Portal)
            item {
                val karma = OrganizationsData.karmaSegment
                Box(
                    modifier = Modifier
                        .fillMaxWidth()
                        .widthIn(max = 840.dp)
                        .testTag("featured_karma_card")
                        .shadow(10.dp, RoundedCornerShape(28.dp))
                        .clip(RoundedCornerShape(28.dp))
                        .background(
                            Brush.linearGradient(
                                colors = listOf(SaffronPrimary, OrangeAccent, RoyalCrimson)
                            )
                        )
                        .border(2.dp, AmberGold, RoundedCornerShape(28.dp))
                        .clickable(onClick = onOpenKarma)
                        .padding(18.dp)
                ) {
                    Column(verticalArrangement = Arrangement.spacedBy(14.dp)) {
                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(14.dp)
                        ) {
                            Box(
                                modifier = Modifier
                                    .size(82.dp)
                                    .clip(RoundedCornerShape(20.dp))
                                    .background(PureWhite)
                                    .border(2.dp, AmberBorder, RoundedCornerShape(20.dp))
                                    .padding(6.dp),
                                contentAlignment = Alignment.Center
                            ) {
                                Image(
                                    painter = painterResource(karma.logoRes ?: R.drawable.logo_karma_emblem),
                                    contentDescription = stringResource(R.string.cd_karma_emblem),
                                    contentScale = ContentScale.Fit,
                                    modifier = Modifier.fillMaxSize()
                                )
                            }

                            Column(
                                modifier = Modifier.weight(1f),
                                verticalArrangement = Arrangement.spacedBy(4.dp)
                            ) {
                                Row(
                                    modifier = Modifier
                                        .clip(RoundedCornerShape(50))
                                        .background(AmberGold)
                                        .padding(horizontal = 10.dp, vertical = 3.dp),
                                    verticalAlignment = Alignment.CenterVertically
                                ) {
                                    Icon(
                                        imageVector = Icons.Default.AutoAwesome,
                                        contentDescription = null,
                                        tint = DeepCrimson,
                                        modifier = Modifier.size(12.dp)
                                    )
                                    Spacer(modifier = Modifier.width(4.dp))
                                    Text(
                                        text = t.featuredBadge,
                                        style = MaterialTheme.typography.labelSmall,
                                        color = DeepCrimson,
                                        fontWeight = FontWeight.ExtraBold
                                    )
                                }

                                Text(
                                    text = if (lang == Language.HI) karma.nameHi else karma.nameEn,
                                    style = MaterialTheme.typography.titleMedium,
                                    color = PureWhite,
                                    fontWeight = FontWeight.ExtraBold
                                )

                                Text(
                                    text = if (lang == Language.HI) karma.taglineHi else karma.taglineEn,
                                    style = MaterialTheme.typography.bodySmall,
                                    color = AmberContainer
                                )

                                Row(verticalAlignment = Alignment.CenterVertically) {
                                    Icon(
                                        imageVector = Icons.Default.LocationOn,
                                        contentDescription = null,
                                        tint = AmberGold,
                                        modifier = Modifier.size(13.dp)
                                    )
                                    Spacer(modifier = Modifier.width(3.dp))
                                    Text(
                                        text = if (lang == Language.HI) karma.locationHi else karma.locationEn,
                                        style = MaterialTheme.typography.labelSmall,
                                        color = AmberBorder
                                    )
                                }
                            }
                        }

                        Row(
                            modifier = Modifier
                                .fillMaxWidth()
                                .clip(RoundedCornerShape(16.dp))
                                .background(PureWhite.copy(alpha = 0.18f))
                                .padding(horizontal = 16.dp, vertical = 11.dp),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Text(
                                text = t.enterKarma,
                                style = MaterialTheme.typography.labelLarge,
                                color = PureWhite
                            )
                            Icon(
                                imageVector = Icons.AutoMirrored.Filled.KeyboardArrowRight,
                                contentDescription = null,
                                tint = PureWhite,
                                modifier = Modifier.size(20.dp)
                            )
                        }
                    }
                }
            }

            // 3. Sister Organizations Section Heading
            item {
                Column(
                    modifier = Modifier
                        .fillMaxWidth()
                        .widthIn(max = 840.dp)
                        .padding(horizontal = 4.dp)
                ) {
                    Text(
                        text = t.sisterOrgsHeading,
                        style = MaterialTheme.typography.titleSmall,
                        color = SlateInk,
                        fontWeight = FontWeight.ExtraBold
                    )
                    Text(
                        text = t.sisterOrgsHint,
                        style = MaterialTheme.typography.labelSmall,
                        color = SlateMuted
                    )
                }
            }

            // 4. Sister Organizations Grid Rows
            val chunked = OrganizationsData.otherSegments.chunked(gridColumns)
            items(chunked.size) { rowIndex ->
                val rowItems = chunked[rowIndex]
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .widthIn(max = 840.dp),
                    horizontalArrangement = Arrangement.spacedBy(12.dp)
                ) {
                    rowItems.forEach { org ->
                        val isStaffAssigned = uiState.hasSegmentStaffAccess(org.id)
                        val canOpen = org.clickable || isStaffAssigned
                        SisterOrgCard(
                            org = org,
                            lang = lang,
                            isInteractive = canOpen,
                            staffRoleBadge = if (isStaffAssigned) uiState.roleInSegment(org.id) else null,
                            comingSoonText = t.comingSoon,
                            logoPlaceholder = t.logoPlaceholder,
                            onClick = {
                                if (canOpen) {
                                    onOpenSegment(org.id)
                                }
                            },
                            modifier = Modifier.weight(1f)
                        )
                    }
                    repeat(gridColumns - rowItems.size) {
                        Spacer(modifier = Modifier.weight(1f))
                    }
                }
            }
            }

            // 5. Positive Institutional Quote Footer
            item {
                Box(
                    modifier = Modifier
                        .fillMaxWidth()
                        .widthIn(max = 840.dp)
                        .clip(RoundedCornerShape(24.dp))
                        .background(
                            Brush.horizontalGradient(
                                colors = listOf(SoftAmberSurface, PureWhite, SoftAmberSurface)
                            )
                        )
                        .border(1.dp, AmberBorder, RoundedCornerShape(24.dp))
                        .padding(horizontal = 18.dp, vertical = 16.dp),
                    contentAlignment = Alignment.Center
                ) {
                    Column(horizontalAlignment = Alignment.CenterHorizontally) {
                        Text(
                            text = if (lang == Language.HI) {
                                OrganizationsData.POSITIVE_QUOTE_HI
                            } else {
                                OrganizationsData.POSITIVE_QUOTE_EN
                            },
                            style = MaterialTheme.typography.bodySmall,
                            fontWeight = FontWeight.Bold,
                            color = RoyalCrimson,
                            textAlign = TextAlign.Center
                        )
                        Spacer(modifier = Modifier.height(4.dp))
                        Text(
                            text = if (lang == Language.HI) OrganizationsData.NAME_HI else OrganizationsData.NAME_EN,
                            style = MaterialTheme.typography.labelSmall,
                            color = AmberDarkText,
                            textAlign = TextAlign.Center
                        )
                    }
                }
            }
        }
    }
}

@Composable
private fun SisterOrgCard(
    org: OrganizationSegment,
    lang: Language,
    isInteractive: Boolean,
    staffRoleBadge: String?,
    comingSoonText: String,
    logoPlaceholder: String,
    onClick: () -> Unit,
    modifier: Modifier = Modifier
) {
    val isMothersLap = org.id == "mothers-lap"
    val isSea = org.id == "sea"

    // Segment-specific typography & palette
    val titleFontFamily = when {
        isMothersLap -> MothersLapPlayfulDisplayFamily
        isSea -> SeaAcademicSerifFamily
        else -> SuryaBodyFamily
    }
    val subFontFamily = when {
        isMothersLap -> MothersLapPlayfulBodyFamily
        isSea -> SeaAcademicSansFamily
        else -> SuryaBodyFamily
    }
    val cardBorderColor = when {
        isMothersLap -> PlaySchoolPinkBorder
        isSea -> AcademicBorder
        else -> AmberBorder.copy(alpha = 0.85f)
    }
    val cardContainerColor = when {
        isMothersLap -> PlaySchoolPinkBg
        isSea -> AcademicSkyBg
        else -> PureWhite.copy(alpha = 0.94f)
    }
    val accentColor = when {
        isMothersLap -> PlaySchoolMagenta
        isSea -> AcademicNavy
        else -> DeepSaffron
    }

    Surface(
        modifier = modifier
            .testTag("sister_org_card_${org.id}")
            .border(if (isInteractive) 1.5.dp else 1.dp, cardBorderColor, RoundedCornerShape(22.dp))
            .then(
                if (isInteractive) Modifier.clickable(onClick = onClick) else Modifier
            ),
        shape = RoundedCornerShape(22.dp),
        color = cardContainerColor,
        shadowElevation = if (isInteractive) 4.dp else 2.dp
    ) {
        Box(modifier = Modifier.padding(12.dp)) {
            // Top-right status pill: Play School / Academic School / Staff Assigned / Coming Soon
            Row(
                modifier = Modifier
                    .align(Alignment.TopEnd)
                    .clip(RoundedCornerShape(50))
                    .background(
                        when {
                            isMothersLap -> PlaySchoolMagenta
                            isSea -> AcademicNavy
                            isInteractive -> SaffronPrimary
                            else -> SlateSurface
                        }
                    )
                    .padding(horizontal = 8.dp, vertical = 3.dp),
                verticalAlignment = Alignment.CenterVertically
            ) {
                Icon(
                    imageVector = when {
                        isMothersLap -> Icons.Default.ChildCare
                        isSea -> Icons.Default.School
                        isInteractive -> Icons.Default.VerifiedUser
                        else -> Icons.Default.Lock
                    },
                    contentDescription = null,
                    tint = if (isInteractive) Color.White else SlateMuted,
                    modifier = Modifier.size(11.dp)
                )
                Spacer(modifier = Modifier.width(3.dp))
                Text(
                    text = when {
                        isMothersLap -> if (lang == Language.HI) "प्ले स्कूल पोर्टल" else "Play School"
                        isSea -> if (lang == Language.HI) "अकादमिक पोर्टल" else "Academic Portal"
                        isInteractive -> if (lang == Language.HI) "प्रकल्प खोलें" else "Open Portal"
                        else -> comingSoonText
                    },
                    fontFamily = subFontFamily,
                    fontSize = 10.sp,
                    fontWeight = FontWeight.ExtraBold,
                    color = if (isInteractive) Color.White else SlateMuted
                )
            }

            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(top = 24.dp),
                horizontalAlignment = Alignment.CenterHorizontally
            ) {
                Box(
                    modifier = Modifier
                        .size(76.dp)
                        .clip(RoundedCornerShape(16.dp))
                        .background(PureWhite)
                        .border(1.dp, cardBorderColor, RoundedCornerShape(16.dp))
                        .padding(8.dp),
                    contentAlignment = Alignment.Center
                ) {
                    if (org.logoRes != null) {
                        Image(
                            painter = painterResource(org.logoRes),
                            contentDescription = if (lang == Language.HI) org.nameHi else org.nameEn,
                            contentScale = ContentScale.Fit,
                            modifier = Modifier.fillMaxSize()
                        )
                    } else {
                        val initials = org.nameEn
                            .split(" ")
                            .take(2)
                            .mapNotNull { it.firstOrNull()?.uppercaseChar() }
                            .joinToString("")
                        Column(
                            modifier = Modifier
                                .fillMaxSize()
                                .clip(RoundedCornerShape(12.dp))
                                .background(PureWhite)
                                .border(1.dp, AmberBorder, RoundedCornerShape(12.dp)),
                            horizontalAlignment = Alignment.CenterHorizontally,
                            verticalArrangement = Arrangement.Center
                        ) {
                            Text(
                                text = logoPlaceholder,
                                style = MaterialTheme.typography.labelMedium,
                                color = AmberDarkText,
                                fontWeight = FontWeight.ExtraBold
                            )
                            Text(
                                text = initials,
                                style = MaterialTheme.typography.labelSmall,
                                color = DeepSaffron
                            )
                        }
                    }
                }

                Spacer(modifier = Modifier.height(10.dp))

                Text(
                    text = if (lang == Language.HI) org.nameHi else org.nameEn,
                    fontFamily = titleFontFamily,
                    fontSize = if (isMothersLap) 15.sp else 14.sp,
                    lineHeight = 19.sp,
                    fontWeight = FontWeight.ExtraBold,
                    color = if (isMothersLap) PlaySchoolPurple else if (isSea) AcademicNavy else SlateInk,
                    textAlign = TextAlign.Center,
                    maxLines = 2,
                    overflow = TextOverflow.Ellipsis
                )

                Spacer(modifier = Modifier.height(2.dp))

                Text(
                    text = if (lang == Language.HI) org.locationHi else org.locationEn,
                    fontFamily = subFontFamily,
                    fontSize = 11.sp,
                    fontWeight = FontWeight.Bold,
                    color = accentColor,
                    textAlign = TextAlign.Center
                )

                Spacer(modifier = Modifier.height(4.dp))

                Text(
                    text = if (lang == Language.HI) org.categoryHi else org.categoryEn,
                    fontFamily = subFontFamily,
                    fontSize = 11.sp,
                    color = SlateMuted,
                    textAlign = TextAlign.Center,
                    maxLines = 2,
                    overflow = TextOverflow.Ellipsis
                )

                if (!staffRoleBadge.isNullOrBlank()) {
                    Spacer(modifier = Modifier.height(6.dp))
                    Surface(
                        shape = RoundedCornerShape(50),
                        color = accentColor.copy(alpha = 0.12f)
                    ) {
                        Text(
                            text = "★ $staffRoleBadge",
                            fontFamily = subFontFamily,
                            fontSize = 10.sp,
                            fontWeight = FontWeight.ExtraBold,
                            color = accentColor,
                            maxLines = 1,
                            overflow = TextOverflow.Ellipsis,
                            modifier = Modifier.padding(horizontal = 8.dp, vertical = 3.dp)
                        )
                    }
                }
            }
        }
    }
}
