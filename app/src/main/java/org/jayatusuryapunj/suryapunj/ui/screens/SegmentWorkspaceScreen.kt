package org.jayatusuryapunj.suryapunj.ui.screens

import android.content.Intent
import android.graphics.Bitmap
import android.net.Uri
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.filled.AutoAwesome
import androidx.compose.material.icons.filled.Badge
import androidx.compose.material.icons.filled.Campaign
import androidx.compose.material.icons.filled.CheckCircle
import androidx.compose.material.icons.filled.ChildCare
import androidx.compose.material.icons.filled.Assignment
import androidx.compose.material.icons.filled.Assessment
import androidx.compose.material.icons.filled.MenuBook
import androidx.compose.material.icons.filled.Palette
import androidx.compose.material.icons.filled.Phone
import androidx.compose.material.icons.filled.School
import androidx.compose.material.icons.filled.Science
import androidx.compose.material.icons.filled.VerifiedUser
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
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
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import org.jayatusuryapunj.suryapunj.data.OrganizationsData
import org.jayatusuryapunj.suryapunj.model.AttendanceType
import org.jayatusuryapunj.suryapunj.model.FeedTag
import org.jayatusuryapunj.suryapunj.model.GeneralEnquiryDetails
import org.jayatusuryapunj.suryapunj.model.Language
import org.jayatusuryapunj.suryapunj.model.StaffPermission
import org.jayatusuryapunj.suryapunj.ui.components.StaffAttendanceRecordCard
import org.jayatusuryapunj.suryapunj.ui.components.StaffRoleAndAttendanceSection
import org.jayatusuryapunj.suryapunj.ui.theme.AcademicBlue
import org.jayatusuryapunj.suryapunj.ui.theme.AcademicBorder
import org.jayatusuryapunj.suryapunj.ui.theme.AcademicGold
import org.jayatusuryapunj.suryapunj.ui.theme.AcademicNavy
import org.jayatusuryapunj.suryapunj.ui.theme.AcademicSkyBg
import org.jayatusuryapunj.suryapunj.ui.theme.CreamBackground
import org.jayatusuryapunj.suryapunj.ui.theme.MothersLapPlayfulBodyFamily
import org.jayatusuryapunj.suryapunj.ui.theme.MothersLapPlayfulDisplayFamily
import org.jayatusuryapunj.suryapunj.ui.theme.PlaySchoolCyan
import org.jayatusuryapunj.suryapunj.ui.theme.PlaySchoolCyanBg
import org.jayatusuryapunj.suryapunj.ui.theme.PlaySchoolMagenta
import org.jayatusuryapunj.suryapunj.ui.theme.PlaySchoolPinkBg
import org.jayatusuryapunj.suryapunj.ui.theme.PlaySchoolPinkBorder
import org.jayatusuryapunj.suryapunj.ui.theme.PlaySchoolPurple
import org.jayatusuryapunj.suryapunj.ui.theme.PlaySchoolPurpleBg
import org.jayatusuryapunj.suryapunj.ui.theme.PlaySchoolSunshine
import org.jayatusuryapunj.suryapunj.ui.theme.Saffron100
import org.jayatusuryapunj.suryapunj.ui.theme.Saffron200
import org.jayatusuryapunj.suryapunj.ui.theme.Saffron50
import org.jayatusuryapunj.suryapunj.ui.theme.Saffron700
import org.jayatusuryapunj.suryapunj.ui.theme.Saffron900
import org.jayatusuryapunj.suryapunj.ui.theme.SeaAcademicSansFamily
import org.jayatusuryapunj.suryapunj.ui.theme.SeaAcademicSerifFamily
import org.jayatusuryapunj.suryapunj.ui.theme.Slate500
import org.jayatusuryapunj.suryapunj.ui.theme.Slate600
import org.jayatusuryapunj.suryapunj.ui.theme.Slate700
import org.jayatusuryapunj.suryapunj.ui.theme.Slate900
import org.jayatusuryapunj.suryapunj.ui.theme.StatusApprovedBg
import org.jayatusuryapunj.suryapunj.ui.theme.StatusApprovedText
import org.jayatusuryapunj.suryapunj.ui.theme.SuryaBodyFamily
import org.jayatusuryapunj.suryapunj.ui.theme.SuryaDisplayFamily
import org.jayatusuryapunj.suryapunj.viewmodel.AppUiState

private data class SegmentHighlightModule(
    val titleHi: String,
    val titleEn: String,
    val subtitleHi: String,
    val subtitleEn: String,
    val badgeHi: String,
    val badgeEn: String,
    val accentColor: Color,
    val containerColor: Color
)

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun SegmentWorkspaceScreen(
    segmentId: String,
    uiState: AppUiState,
    onBackHome: () -> Unit,
    onSwitchSegment: (String) -> Unit,
    onSubmitAttendance: (
        segmentId: String,
        attendanceType: AttendanceType,
        latitude: Double,
        longitude: Double,
        accuracyMeters: Double,
        locationAddress: String,
        photoBitmap: Bitmap?,
        fallbackPhotoUri: Uri?,
        notes: String
    ) -> Unit,
    onClearAttendanceNotice: () -> Unit,
    onPublishSegmentNotice: (titleHi: String, bodyHi: String, location: String) -> Unit,
    onSubmitSegmentEnquiry: (GeneralEnquiryDetails) -> Unit
) {
    val context = LocalContext.current
    val hi = uiState.lang == Language.HI
    val org = remember(segmentId) {
        OrganizationsData.findSegment(segmentId) ?: OrganizationsData.otherSegments.first()
    }

    val isMothersLap = segmentId == "mothers-lap"
    val isSea = segmentId == "sea"

    // Segment-specific typography & palette
    val displayFont: FontFamily = when {
        isMothersLap -> MothersLapPlayfulDisplayFamily
        isSea -> SeaAcademicSerifFamily
        else -> SuryaDisplayFamily
    }
    val bodyFont: FontFamily = when {
        isMothersLap -> MothersLapPlayfulBodyFamily
        isSea -> SeaAcademicSansFamily
        else -> SuryaBodyFamily
    }
    val primaryAccent: Color = when {
        isMothersLap -> PlaySchoolMagenta
        isSea -> AcademicNavy
        else -> Saffron700
    }
    val secondaryAccent: Color = when {
        isMothersLap -> PlaySchoolPurple
        isSea -> AcademicBlue
        else -> Saffron900
    }
    val pageBackground: Color = when {
        isMothersLap -> PlaySchoolPinkBg
        isSea -> AcademicSkyBg
        else -> CreamBackground
    }
    val cardBorder: Color = when {
        isMothersLap -> PlaySchoolPinkBorder
        isSea -> AcademicBorder
        else -> Saffron200
    }

    val hasStaffAccess = uiState.hasSegmentStaffAccess(segmentId)
    val roleTitle = uiState.roleInSegment(segmentId)
    val segmentAttendanceRecords = remember(uiState.staffAttendance, segmentId) {
        uiState.staffAttendance
            .filter { it.segmentId == segmentId }
            .sortedByDescending { it.createdAt }
    }

    var noticeTitle by remember { mutableStateOf("") }
    var noticeBody by remember { mutableStateOf("") }
    var classLogNote by remember { mutableStateOf("") }
    var classLogSavedBanner by remember { mutableStateOf<String?>(null) }

    var enquiryName by remember { mutableStateOf("") }
    var enquiryPhone by remember { mutableStateOf("") }
    var enquiryCity by remember { mutableStateOf("शाहपुर / बुरहानपुर") }
    var enquiryMessage by remember { mutableStateOf("") }

    val highlightModules = remember(segmentId) {
        when {
            isMothersLap -> listOf(
                SegmentHighlightModule(
                    titleHi = "प्लेग्रुप एवं नर्सरी जॉय ज़ोन",
                    titleEn = "Playgroup & Nursery Joy Zone",
                    subtitleHi = "खेल-खेल में सीखने की रंगीन गतिविधियां, खिलौना लाइब्रेरी एवं सेंसरी लर्निंग।",
                    subtitleEn = "Play-way sensory activities, colourful toy library, and joyful early childhood learning.",
                    badgeHi = "2.5 - 4 वर्ष • Playful Kids Font",
                    badgeEn = "Ages 2.5 - 4 • Playful Kids Font",
                    accentColor = PlaySchoolMagenta,
                    containerColor = Color.White
                ),
                SegmentHighlightModule(
                    titleHi = "फोनिक्स, कहानी एवं राइम्स स्टूडियो",
                    titleEn = "Phonics, Storytelling & Rhymes Studio",
                    subtitleHi = "LKG व UKG के बच्चों के लिए इंटरएक्टिव ऑडियो-विजुअल भाषा विकास एवं आत्मविश्वास।",
                    subtitleEn = "Interactive bilingual phonics, puppet storytelling, and stage confidence for LKG & UKG.",
                    badgeHi = "LKG / UKG • स्मार्ट एक्टिविटी",
                    badgeEn = "LKG / UKG • Smart Activity",
                    accentColor = PlaySchoolPurple,
                    containerColor = PlaySchoolPurpleBg
                ),
                SegmentHighlightModule(
                    titleHi = "आर्ट, क्राफ्ट एवं मोटर स्किल्स लैब",
                    titleEn = "Art, Craft & Motor Skills Lab",
                    subtitleHi = "संगीत, चित्रकला, इनडोर गेम्स और सुरक्षित बाल-अनुकूल कैंपस।",
                    subtitleEn = "Music, creative finger-painting, indoor play park, and safe child-friendly campus.",
                    badgeHi = "क्रिएटिव स्टूडियो",
                    badgeEn = "Creative Studio",
                    accentColor = PlaySchoolCyan,
                    containerColor = PlaySchoolCyanBg
                )
            )
            isSea -> listOf(
                SegmentHighlightModule(
                    titleHi = "प्राइमरी एवं मिडिल अकादमिक विंग (कक्षा 1 से 8)",
                    titleEn = "Primary & Middle Academic Wing (Classes I - VIII)",
                    subtitleHi = "एनसीईआरटी/सीबीएसई पैटर्न पर आधारित मजबूत शैक्षणिक नींव, गणित व भाषा कौशल।",
                    subtitleEn = "Strong NCERT/CBSE-aligned academic foundation in Mathematics, Science, and Languages.",
                    badgeHi = "अकादमिक उत्कृष्टता",
                    badgeEn = "Academic Excellence",
                    accentColor = AcademicNavy,
                    containerColor = Color.White
                ),
                SegmentHighlightModule(
                    titleHi = "हाईस्कूल, विज्ञान एवं कंप्यूटर प्रयोगशाला",
                    titleEn = "High School, STEM & Computer Laboratories",
                    subtitleHi = "स्मार्ट क्लासरूम, प्रैक्टिकल साइंस लैब, डिजिटल कोडिंग एवं प्रतियोगी परीक्षा मार्गदर्शन।",
                    subtitleEn = "Smart classrooms, practical science labs, digital literacy, and scholarship exam prep.",
                    badgeHi = "STEM & Smart Lab",
                    badgeEn = "STEM & Smart Lab",
                    accentColor = AcademicBlue,
                    containerColor = Color.White
                ),
                SegmentHighlightModule(
                    titleHi = "अनुशासन, संस्कार एवं खेलकूद विकास",
                    titleEn = "Discipline, Values & Sports Leadership",
                    subtitleHi = "नैतिक शिक्षा, योग, शारीरिक प्रशिक्षण एवं मेधावी छात्र सम्मान।",
                    subtitleEn = "Value education, yoga, physical training, and annual meritorious student awards.",
                    badgeHi = "संपूर्ण व्यक्तित्व विकास",
                    badgeEn = "Holistic Development",
                    accentColor = Saffron700,
                    containerColor = Saffron50
                )
            )
            else -> listOf(
                SegmentHighlightModule(
                    titleHi = if (hi) org.nameHi else org.nameEn,
                    titleEn = org.nameEn,
                    subtitleHi = org.taglineHi,
                    subtitleEn = org.taglineEn,
                    badgeHi = org.categoryHi,
                    badgeEn = org.categoryEn,
                    accentColor = Saffron700,
                    containerColor = Color.White
                )
            )
        }
    }

    LazyColumn(
        modifier = Modifier
            .fillMaxSize()
            .background(pageBackground)
            .testTag("segment_workspace_screen_$segmentId"),
        contentPadding = PaddingValues(16.dp),
        verticalArrangement = Arrangement.spacedBy(16.dp)
    ) {
        // Top Back Bar + Typography Identity Pill
        item {
            Row(
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.SpaceBetween,
                modifier = Modifier.fillMaxWidth()
            ) {
                OutlinedButton(
                    onClick = onBackHome,
                    shape = RoundedCornerShape(50),
                    border = BorderStroke(1.dp, cardBorder),
                    modifier = Modifier.testTag("segment_back_home_button")
                ) {
                    Icon(
                        imageVector = Icons.AutoMirrored.Filled.ArrowBack,
                        contentDescription = null,
                        tint = primaryAccent,
                        modifier = Modifier.size(16.dp)
                    )
                    Spacer(modifier = Modifier.width(6.dp))
                    Text(
                        text = if (hi) "मुख्य पोर्टल" else "Home Portal",
                        fontFamily = bodyFont,
                        fontWeight = FontWeight.Bold,
                        color = primaryAccent
                    )
                }

                Surface(
                    shape = RoundedCornerShape(50),
                    color = primaryAccent.copy(alpha = 0.12f),
                    border = BorderStroke(1.dp, primaryAccent.copy(alpha = 0.3f))
                ) {
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        modifier = Modifier.padding(horizontal = 12.dp, vertical = 6.dp)
                    ) {
                        Icon(
                            imageVector = when {
                                isMothersLap -> Icons.Default.ChildCare
                                isSea -> Icons.Default.School
                                else -> Icons.Default.AutoAwesome
                            },
                            contentDescription = null,
                            tint = primaryAccent,
                            modifier = Modifier.size(15.dp)
                        )
                        Spacer(modifier = Modifier.width(6.dp))
                        Text(
                            text = when {
                                isMothersLap -> if (hi) "प्ले स्कूल थीम (Baloo 2 / Fredoka)" else "Play School Theme (Fredoka)"
                                isSea -> if (hi) "अकादमिक स्कूल थीम (Merriweather)" else "Academic Theme (Merriweather)"
                                else -> if (hi) org.categoryHi else org.categoryEn
                            },
                            fontFamily = bodyFont,
                            fontSize = 11.sp,
                            fontWeight = FontWeight.ExtraBold,
                            color = primaryAccent
                        )
                    }
                }
            }
        }

        // Segment Hero Banner with Custom Font Family
        item {
            Card(
                shape = RoundedCornerShape(28.dp),
                elevation = CardDefaults.cardElevation(defaultElevation = 4.dp),
                border = BorderStroke(1.5.dp, cardBorder),
                modifier = Modifier.fillMaxWidth()
            ) {
                Box(
                    modifier = Modifier
                        .fillMaxWidth()
                        .background(
                            Brush.linearGradient(
                                when {
                                    isMothersLap -> listOf(
                                        PlaySchoolMagenta,
                                        PlaySchoolPurple,
                                        PlaySchoolCyan
                                    )
                                    isSea -> listOf(
                                        AcademicNavy,
                                        AcademicBlue,
                                        Color(0xFF0F172A)
                                    )
                                    else -> listOf(Saffron900, Saffron700)
                                }
                            )
                        )
                        .padding(20.dp)
                ) {
                    Column {
                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(14.dp)
                        ) {
                            Surface(
                                shape = RoundedCornerShape(20.dp),
                                color = Color.White,
                                modifier = Modifier.size(72.dp)
                            ) {
                                Image(
                                    painter = painterResource(
                                        org.logoRes ?: OrganizationsData.primaryLogoRes
                                    ),
                                    contentDescription = if (hi) org.nameHi else org.nameEn,
                                    contentScale = ContentScale.Fit,
                                    modifier = Modifier
                                        .padding(8.dp)
                                        .fillMaxSize()
                                )
                            }

                            Column(modifier = Modifier.weight(1f)) {
                                Surface(
                                    shape = RoundedCornerShape(50),
                                    color = if (isMothersLap) PlaySchoolSunshine else AcademicGold
                                ) {
                                    Text(
                                        text = if (hi) org.categoryHi else org.categoryEn,
                                        fontFamily = bodyFont,
                                        fontSize = 11.sp,
                                        fontWeight = FontWeight.ExtraBold,
                                        color = Slate900,
                                        modifier = Modifier.padding(horizontal = 10.dp, vertical = 4.dp)
                                    )
                                }
                                Spacer(modifier = Modifier.height(6.dp))
                                Text(
                                    text = if (hi) org.nameHi else org.nameEn,
                                    fontFamily = displayFont,
                                    fontSize = if (isMothersLap) 23.sp else 21.sp,
                                    lineHeight = 28.sp,
                                    fontWeight = FontWeight.ExtraBold,
                                    color = Color.White
                                )
                                Text(
                                    text = if (hi) org.locationHi else org.locationEn,
                                    fontFamily = bodyFont,
                                    fontSize = 13.sp,
                                    fontWeight = FontWeight.SemiBold,
                                    color = Color.White.copy(alpha = 0.9f)
                                )
                            }
                        }

                        Spacer(modifier = Modifier.height(14.dp))

                        Text(
                            text = if (hi) org.taglineHi else org.taglineEn,
                            fontFamily = bodyFont,
                            fontSize = 13.sp,
                            lineHeight = 20.sp,
                            color = Color.White.copy(alpha = 0.92f)
                        )

                        Spacer(modifier = Modifier.height(14.dp))

                        // Logged-in Role Status Pill inside Segment
                        Surface(
                            shape = RoundedCornerShape(16.dp),
                            color = Color.White.copy(alpha = 0.16f),
                            border = BorderStroke(1.dp, Color.White.copy(alpha = 0.3f)),
                            modifier = Modifier.fillMaxWidth()
                        ) {
                            Row(
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.SpaceBetween,
                                modifier = Modifier.padding(horizontal = 14.dp, vertical = 10.dp)
                            ) {
                                Row(
                                    verticalAlignment = Alignment.CenterVertically,
                                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                                    modifier = Modifier.weight(1f)
                                ) {
                                    Icon(
                                        imageVector = if (hasStaffAccess) Icons.Default.VerifiedUser else Icons.Default.Badge,
                                        contentDescription = null,
                                        tint = if (isMothersLap) PlaySchoolSunshine else AcademicGold,
                                        modifier = Modifier.size(20.dp)
                                    )
                                    Column {
                                        Text(
                                            text = if (hasStaffAccess) {
                                                if (hi) "इस प्रकल्प में आपकी स्टाफ भूमिका:" else "Your Assigned Role in this Segment:"
                                            } else {
                                                if (hi) "आपका वर्तमान एक्सेस मोड:" else "Your Current Access Mode:"
                                            },
                                            fontFamily = bodyFont,
                                            fontSize = 11.sp,
                                            color = Color.White.copy(alpha = 0.85f)
                                        )
                                        Text(
                                            text = if (hasStaffAccess) {
                                                roleTitle
                                            } else {
                                                if (hi) "अभिभावक / नागरिक दृश्य (Public View)" else "Parent / Citizen Public View"
                                            },
                                            fontFamily = displayFont,
                                            fontSize = 14.sp,
                                            fontWeight = FontWeight.ExtraBold,
                                            color = Color.White
                                        )
                                    }
                                }

                                Button(
                                    onClick = {
                                        val phone = uiState.config.helplineNumbers.firstOrNull() ?: "9827391061"
                                        runCatching {
                                            context.startActivity(
                                                Intent(Intent.ACTION_DIAL, Uri.parse("tel:$phone"))
                                            )
                                        }
                                    },
                                    shape = RoundedCornerShape(50),
                                    colors = ButtonDefaults.buttonColors(
                                        containerColor = Color.White,
                                        contentColor = primaryAccent
                                    ),
                                    contentPadding = PaddingValues(horizontal = 12.dp, vertical = 6.dp)
                                ) {
                                    Icon(
                                        imageVector = Icons.Default.Phone,
                                        contentDescription = null,
                                        modifier = Modifier.size(14.dp)
                                    )
                                    Spacer(modifier = Modifier.width(4.dp))
                                    Text(
                                        text = if (hi) "संपर्क" else "Call",
                                        fontFamily = bodyFont,
                                        fontSize = 12.sp,
                                        fontWeight = FontWeight.ExtraBold
                                    )
                                }
                            }
                        }
                    }
                }
            }
        }

        // Multi-Segment Switcher Bar for Staff/Admins assigned to multiple segments
        if (uiState.isStaffOrAdmin && uiState.effectiveAssignedSegments.size > 1) {
            item {
                Card(
                    shape = RoundedCornerShape(20.dp),
                    colors = CardDefaults.cardColors(containerColor = Color.White),
                    border = BorderStroke(1.dp, cardBorder),
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Column(modifier = Modifier.padding(14.dp)) {
                        Text(
                            text = if (hi) {
                                "आपके अन्य असाइन किए गए प्रकल्प (Multi-Segment Staff Switcher):"
                            } else {
                                "Switch Between Your Assigned Segments:"
                            },
                            fontFamily = bodyFont,
                            fontSize = 12.sp,
                            fontWeight = FontWeight.ExtraBold,
                            color = Slate700
                        )
                        Spacer(modifier = Modifier.height(8.dp))
                        FlowRow(
                            horizontalArrangement = Arrangement.spacedBy(8.dp),
                            verticalArrangement = Arrangement.spacedBy(8.dp)
                        ) {
                            uiState.effectiveAssignedSegments.forEach { segId ->
                                val active = segId == segmentId
                                Surface(
                                    shape = RoundedCornerShape(50),
                                    color = if (active) primaryAccent else Saffron50,
                                    border = BorderStroke(1.dp, if (active) primaryAccent else cardBorder),
                                    modifier = Modifier
                                        .clickable { if (!active) onSwitchSegment(segId) }
                                        .testTag("switch_segment_chip_$segId")
                                ) {
                                    Text(
                                        text = OrganizationsData.segmentDisplayName(segId, uiState.lang),
                                        fontFamily = bodyFont,
                                        fontSize = 12.sp,
                                        fontWeight = FontWeight.Bold,
                                        color = if (active) Color.White else Slate900,
                                        modifier = Modifier.padding(horizontal = 12.dp, vertical = 6.dp)
                                    )
                                }
                            }
                        }
                    }
                }
            }
        }

        // Segment Wing / Highlight Cards (Playful for Mother's Lap, Formal Academic for SEA)
        item {
            Text(
                text = when {
                    isMothersLap -> if (hi) "🎨 मदर्स लैप प्ले स्कूल — लर्निंग ज़ोन" else "🎨 Mother's Lap Play School — Learning Zones"
                    isSea -> if (hi) "🎓 सूर्यपुंज एजुकेशनल एकेडमी — शैक्षणिक विभाग" else "🎓 Surya Punj Educational Academy — Academic Wings"
                    else -> if (hi) "प्रकल्प की प्रमुख विशेषताएँ" else "Key Initiative Highlights"
                },
                fontFamily = displayFont,
                fontSize = 18.sp,
                fontWeight = FontWeight.ExtraBold,
                color = primaryAccent
            )
        }

        items(highlightModules.size) { index ->
            val mod = highlightModules[index]
            Card(
                shape = RoundedCornerShape(if (isMothersLap) 26.dp else 18.dp),
                colors = CardDefaults.cardColors(containerColor = mod.containerColor),
                border = BorderStroke(1.5.dp, mod.accentColor.copy(alpha = 0.28f)),
                modifier = Modifier.fillMaxWidth()
            ) {
                Column(modifier = Modifier.padding(16.dp)) {
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.SpaceBetween,
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        Surface(
                            shape = RoundedCornerShape(50),
                            color = mod.accentColor.copy(alpha = 0.12f)
                        ) {
                            Text(
                                text = if (hi) mod.badgeHi else mod.badgeEn,
                                fontFamily = bodyFont,
                                fontSize = 11.sp,
                                fontWeight = FontWeight.ExtraBold,
                                color = mod.accentColor,
                                modifier = Modifier.padding(horizontal = 10.dp, vertical = 4.dp)
                            )
                        }
                        Icon(
                            imageVector = when {
                                isMothersLap -> Icons.Default.Palette
                                isSea -> Icons.Default.Science
                                else -> Icons.Default.AutoAwesome
                            },
                            contentDescription = null,
                            tint = mod.accentColor,
                            modifier = Modifier.size(20.dp)
                        )
                    }
                    Spacer(modifier = Modifier.height(8.dp))
                    Text(
                        text = if (hi) mod.titleHi else mod.titleEn,
                        fontFamily = displayFont,
                        fontSize = 17.sp,
                        fontWeight = FontWeight.ExtraBold,
                        color = Slate900
                    )
                    Spacer(modifier = Modifier.height(4.dp))
                    Text(
                        text = if (hi) mod.subtitleHi else mod.subtitleEn,
                        fontFamily = bodyFont,
                        fontSize = 13.sp,
                        lineHeight = 19.sp,
                        color = Slate600
                    )
                }
            }
        }

        // ROLE-BASED STAFF WORKSPACE (Visible when user has Staff/Admin access to this segment)
        if (hasStaffAccess) {
            item {
                Card(
                    shape = RoundedCornerShape(24.dp),
                    colors = CardDefaults.cardColors(containerColor = Color.White),
                    border = BorderStroke(2.dp, primaryAccent),
                    modifier = Modifier
                        .fillMaxWidth()
                        .testTag("segment_role_workspace_card")
                ) {
                    Column(modifier = Modifier.padding(16.dp)) {
                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(10.dp)
                        ) {
                            Surface(
                                shape = CircleShape,
                                color = primaryAccent.copy(alpha = 0.12f),
                                modifier = Modifier.size(42.dp)
                            ) {
                                Box(contentAlignment = Alignment.Center) {
                                    Icon(
                                        imageVector = Icons.Default.VerifiedUser,
                                        contentDescription = null,
                                        tint = primaryAccent,
                                        modifier = Modifier.size(22.dp)
                                    )
                                }
                            }
                            Column(modifier = Modifier.weight(1f)) {
                                Text(
                                    text = if (hi) {
                                        "स्टाफ कार्यक्षेत्र (Role-Based Staff Workspace)"
                                    } else {
                                        "Role-Based Staff Workspace"
                                    },
                                    fontFamily = displayFont,
                                    fontSize = 17.sp,
                                    fontWeight = FontWeight.ExtraBold,
                                    color = primaryAccent
                                )
                                Text(
                                    text = (if (hi) "आपकी भूमिका: " else "Assigned Role: ") + roleTitle,
                                    fontFamily = bodyFont,
                                    fontSize = 13.sp,
                                    fontWeight = FontWeight.Bold,
                                    color = secondaryAccent
                                )
                            }
                        }

                        Spacer(modifier = Modifier.height(14.dp))

                        // Permission 1: Academics & Class Management
                        if (uiState.hasStaffPermission(StaffPermission.ACADEMICS_CLASSES)) {
                            Surface(
                                shape = RoundedCornerShape(18.dp),
                                color = pageBackground,
                                border = BorderStroke(1.dp, cardBorder),
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .padding(bottom = 12.dp)
                            ) {
                                Column(modifier = Modifier.padding(14.dp)) {
                                    Row(
                                        verticalAlignment = Alignment.CenterVertically,
                                        horizontalArrangement = Arrangement.spacedBy(8.dp)
                                    ) {
                                        Icon(
                                            imageVector = Icons.Default.MenuBook,
                                            contentDescription = null,
                                            tint = primaryAccent,
                                            modifier = Modifier.size(18.dp)
                                        )
                                        Text(
                                            text = if (isMothersLap) {
                                                if (hi) "प्लेग्रुप / नर्सरी दैनिक एक्टिविटी व क्लास डायरी" else "Playgroup / Nursery Daily Activity & Class Diary"
                                            } else {
                                                if (hi) "शैक्षणिक कक्षा रजिस्टर एवं दैनिक पाठ योजना" else "Academic Class Register & Daily Lesson Log"
                                            },
                                            fontFamily = displayFont,
                                            fontSize = 15.sp,
                                            fontWeight = FontWeight.ExtraBold,
                                            color = Slate900
                                        )
                                    }
                                    Spacer(modifier = Modifier.height(8.dp))
                                    OutlinedTextField(
                                        value = classLogNote,
                                        onValueChange = { classLogNote = it },
                                        label = {
                                            Text(
                                                text = if (hi) "आज की कक्षा गतिविधि / होमवर्क नोट लिखें" else "Enter today's class activity / homework note",
                                                fontFamily = bodyFont
                                            )
                                        },
                                        shape = RoundedCornerShape(12.dp),
                                        modifier = Modifier.fillMaxWidth()
                                    )
                                    Spacer(modifier = Modifier.height(8.dp))
                                    Button(
                                        onClick = {
                                            if (classLogNote.isNotBlank()) {
                                                val segTitle = if (hi) org.nameHi else org.nameEn
                                                onPublishSegmentNotice(
                                                    "$segTitle — ${if (hi) "कक्षा अपडेट" else "Class Update"} ($roleTitle)",
                                                    classLogNote,
                                                    segTitle
                                                )
                                                classLogSavedBanner = if (hi) {
                                                    "कक्षा गतिविधि पोर्टल फीड में सुरक्षित हो गई।"
                                                } else {
                                                    "Class activity logged to portal feed."
                                                }
                                                classLogNote = ""
                                            }
                                        },
                                        enabled = classLogNote.isNotBlank(),
                                        shape = RoundedCornerShape(12.dp),
                                        colors = ButtonDefaults.buttonColors(
                                            containerColor = primaryAccent,
                                            contentColor = Color.White
                                        )
                                    ) {
                                        Icon(
                                            imageVector = Icons.Default.CheckCircle,
                                            contentDescription = null,
                                            modifier = Modifier.size(16.dp)
                                        )
                                        Spacer(modifier = Modifier.width(6.dp))
                                        Text(
                                            text = if (hi) "कक्षा डायरी अपडेट करें" else "Save Class Diary Entry",
                                            fontFamily = bodyFont,
                                            fontWeight = FontWeight.Bold
                                        )
                                    }
                                    if (classLogSavedBanner != null) {
                                        Text(
                                            text = classLogSavedBanner!!,
                                            fontFamily = bodyFont,
                                            fontSize = 12.sp,
                                            fontWeight = FontWeight.Bold,
                                            color = StatusApprovedText,
                                            modifier = Modifier.padding(top = 6.dp)
                                        )
                                    }
                                }
                            }
                        }

                        // Permission 2: Notices & Feed Publishing
                        if (uiState.hasStaffPermission(StaffPermission.NOTICES_FEED)) {
                            Surface(
                                shape = RoundedCornerShape(18.dp),
                                color = pageBackground,
                                border = BorderStroke(1.dp, cardBorder),
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .padding(bottom = 12.dp)
                            ) {
                                Column(modifier = Modifier.padding(14.dp)) {
                                    Row(
                                        verticalAlignment = Alignment.CenterVertically,
                                        horizontalArrangement = Arrangement.spacedBy(8.dp)
                                    ) {
                                        Icon(
                                            imageVector = Icons.Default.Campaign,
                                            contentDescription = null,
                                            tint = secondaryAccent,
                                            modifier = Modifier.size(18.dp)
                                        )
                                        Text(
                                            text = if (hi) "प्रकल्प सूचना एवं नोटिस बोर्ड प्रकाशन" else "Publish Segment Notice / Circular",
                                            fontFamily = displayFont,
                                            fontSize = 15.sp,
                                            fontWeight = FontWeight.ExtraBold,
                                            color = Slate900
                                        )
                                    }
                                    Spacer(modifier = Modifier.height(8.dp))
                                    OutlinedTextField(
                                        value = noticeTitle,
                                        onValueChange = { noticeTitle = it },
                                        label = {
                                            Text(
                                                text = if (hi) "सूचना का शीर्षक" else "Notice Title",
                                                fontFamily = bodyFont
                                            )
                                        },
                                        singleLine = true,
                                        shape = RoundedCornerShape(12.dp),
                                        modifier = Modifier.fillMaxWidth()
                                    )
                                    Spacer(modifier = Modifier.height(8.dp))
                                    OutlinedTextField(
                                        value = noticeBody,
                                        onValueChange = { noticeBody = it },
                                        label = {
                                            Text(
                                                text = if (hi) "सूचना का विवरण" else "Notice Details",
                                                fontFamily = bodyFont
                                            )
                                        },
                                        shape = RoundedCornerShape(12.dp),
                                        modifier = Modifier.fillMaxWidth()
                                    )
                                    Spacer(modifier = Modifier.height(8.dp))
                                    Button(
                                        onClick = {
                                            if (noticeTitle.isNotBlank() && noticeBody.isNotBlank()) {
                                                val segTitle = if (hi) org.nameHi else org.nameEn
                                                onPublishSegmentNotice(
                                                    noticeTitle,
                                                    noticeBody,
                                                    segTitle
                                                )
                                                noticeTitle = ""
                                                noticeBody = ""
                                            }
                                        },
                                        enabled = noticeTitle.isNotBlank() && noticeBody.isNotBlank(),
                                        shape = RoundedCornerShape(12.dp),
                                        colors = ButtonDefaults.buttonColors(
                                            containerColor = secondaryAccent,
                                            contentColor = Color.White
                                        )
                                    ) {
                                        Text(
                                            text = if (hi) "सूचना प्रकाशित करें" else "Publish Official Notice",
                                            fontFamily = bodyFont,
                                            fontWeight = FontWeight.Bold
                                        )
                                    }
                                }
                            }
                        }

                        // Permission 3: Admissions & Enquiries Desk
                        if (uiState.hasStaffPermission(StaffPermission.ADMISSIONS_FORMS)) {
                            val relatedSubmissions = uiState.submissions.take(5)
                            Surface(
                                shape = RoundedCornerShape(18.dp),
                                color = pageBackground,
                                border = BorderStroke(1.dp, cardBorder),
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .padding(bottom = 12.dp)
                            ) {
                                Column(modifier = Modifier.padding(14.dp)) {
                                    Row(
                                        verticalAlignment = Alignment.CenterVertically,
                                        horizontalArrangement = Arrangement.spacedBy(8.dp)
                                    ) {
                                        Icon(
                                            imageVector = Icons.Default.Assignment,
                                            contentDescription = null,
                                            tint = primaryAccent,
                                            modifier = Modifier.size(18.dp)
                                        )
                                        Text(
                                            text = if (hi) {
                                                "प्रवेश एवं पंजीयन डेस्क (${relatedSubmissions.size} हालिया फॉर्म)"
                                            } else {
                                                "Admissions & Registration Desk (${relatedSubmissions.size} recent)"
                                            },
                                            fontFamily = displayFont,
                                            fontSize = 15.sp,
                                            fontWeight = FontWeight.ExtraBold,
                                            color = Slate900
                                        )
                                    }
                                    Spacer(modifier = Modifier.height(6.dp))
                                    Text(
                                        text = if (hi) {
                                            "आपको इस प्रकल्प के प्रवेश फॉर्म, छात्र पुरस्कार नामांकन एवं अभिभावक पूछताछ देखने और दर्ज करने का अधिकार प्राप्त है।"
                                        } else {
                                            "You are authorized to process admissions, student nominations, and parent enquiries for this segment."
                                        },
                                        fontFamily = bodyFont,
                                        fontSize = 12.sp,
                                        color = Slate600
                                    )
                                }
                            }
                        }

                        // Permission 4: Segment Reports & Records
                        if (uiState.hasStaffPermission(StaffPermission.REPORTS_RECORDS)) {
                            Surface(
                                shape = RoundedCornerShape(18.dp),
                                color = StatusApprovedBg,
                                border = BorderStroke(1.dp, StatusApprovedText.copy(alpha = 0.25f)),
                                modifier = Modifier.fillMaxWidth()
                            ) {
                                Column(modifier = Modifier.padding(14.dp)) {
                                    Row(
                                        verticalAlignment = Alignment.CenterVertically,
                                        horizontalArrangement = Arrangement.spacedBy(8.dp)
                                    ) {
                                        Icon(
                                            imageVector = Icons.Default.Assessment,
                                            contentDescription = null,
                                            tint = StatusApprovedText,
                                            modifier = Modifier.size(18.dp)
                                        )
                                        Text(
                                            text = if (hi) {
                                                "प्रकल्प उपस्थिति एवं रिकॉर्ड सारांश (${segmentAttendanceRecords.size} लॉग)"
                                            } else {
                                                "Segment Attendance & Records Summary (${segmentAttendanceRecords.size} logs)"
                                            },
                                            fontFamily = displayFont,
                                            fontSize = 15.sp,
                                            fontWeight = FontWeight.ExtraBold,
                                            color = StatusApprovedText
                                        )
                                    }
                                    if (segmentAttendanceRecords.isNotEmpty()) {
                                        Spacer(modifier = Modifier.height(8.dp))
                                        segmentAttendanceRecords.take(3).forEach { rec ->
                                            PaddingValues(vertical = 4.dp)
                                            StaffAttendanceRecordCard(
                                                record = rec,
                                                lang = uiState.lang,
                                                showStaffIdentity = uiState.isAnyAdmin
                                            )
                                            Spacer(modifier = Modifier.height(6.dp))
                                        }
                                    }
                                }
                            }
                        }
                    }
                }
            }

            // Embedded Common GPS + Live Photo Attendance pre-selected for this segment
            item {
                StaffRoleAndAttendanceSection(
                    uiState = uiState,
                    preselectedSegmentId = segmentId,
                    onOpenSegment = onSwitchSegment,
                    onSubmitAttendance = onSubmitAttendance,
                    onClearAttendanceNotice = onClearAttendanceNotice
                )
            }
        }

        // Parent / Visitor Admission & Enquiry Card for this Segment
        item {
            Card(
                shape = RoundedCornerShape(24.dp),
                colors = CardDefaults.cardColors(containerColor = Color.White),
                border = BorderStroke(1.5.dp, cardBorder),
                modifier = Modifier.fillMaxWidth()
            ) {
                Column(modifier = Modifier.padding(16.dp)) {
                    Text(
                        text = when {
                            isMothersLap -> if (hi) "🎈 मदर्स लैप प्ले स्कूल — प्रवेश पूछताछ (Admission Enquiry)" else "🎈 Mother's Lap Play School — Admission Enquiry"
                            isSea -> if (hi) "📘 सूर्यपुंज एजुकेशनल एकेडमी — प्रवेश एवं छात्र पूछताछ" else "📘 Surya Punj Educational Academy — Admission Enquiry"
                            else -> if (hi) "प्रकल्प संपर्क एवं पूछताछ फॉर्म" else "Segment Enquiry Form"
                        },
                        fontFamily = displayFont,
                        fontSize = 17.sp,
                        fontWeight = FontWeight.ExtraBold,
                        color = primaryAccent
                    )
                    Spacer(modifier = Modifier.height(4.dp))
                    Text(
                        text = if (hi) {
                            "प्रवेश, शुल्क संरचना या कैंपस विजिट के लिए नीचे विवरण दर्ज करें:"
                        } else {
                            "Submit your details below for admission counselling, fee structure, or a campus tour:"
                        },
                        fontFamily = bodyFont,
                        fontSize = 12.sp,
                        color = Slate600
                    )
                    Spacer(modifier = Modifier.height(10.dp))

                    OutlinedTextField(
                        value = enquiryName,
                        onValueChange = { enquiryName = it },
                        label = {
                            Text(
                                text = if (hi) "अभिभावक / विद्यार्थी का नाम" else "Parent / Student Name",
                                fontFamily = bodyFont
                            )
                        },
                        singleLine = true,
                        shape = RoundedCornerShape(12.dp),
                        modifier = Modifier.fillMaxWidth()
                    )
                    Spacer(modifier = Modifier.height(8.dp))
                    Row(
                        horizontalArrangement = Arrangement.spacedBy(8.dp),
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        OutlinedTextField(
                            value = enquiryPhone,
                            onValueChange = { enquiryPhone = it },
                            label = {
                                Text(
                                    text = if (hi) "मोबाइल नंबर" else "Mobile Number",
                                    fontFamily = bodyFont
                                )
                            },
                            singleLine = true,
                            shape = RoundedCornerShape(12.dp),
                            modifier = Modifier.weight(1f)
                        )
                        OutlinedTextField(
                            value = enquiryCity,
                            onValueChange = { enquiryCity = it },
                            label = {
                                Text(
                                    text = if (hi) "शहर / ग्राम" else "City / Village",
                                    fontFamily = bodyFont
                                )
                            },
                            singleLine = true,
                            shape = RoundedCornerShape(12.dp),
                            modifier = Modifier.weight(1f)
                        )
                    }
                    Spacer(modifier = Modifier.height(8.dp))
                    OutlinedTextField(
                        value = enquiryMessage,
                        onValueChange = { enquiryMessage = it },
                        label = {
                            Text(
                                text = if (hi) "कक्षा / पूछताछ संदेश (जैसे Nursery, Class 5th)" else "Class / Enquiry Message",
                                fontFamily = bodyFont
                            )
                        },
                        shape = RoundedCornerShape(12.dp),
                        modifier = Modifier.fillMaxWidth()
                    )
                    Spacer(modifier = Modifier.height(12.dp))

                    Button(
                        onClick = {
                            if (enquiryName.isNotBlank() && enquiryPhone.isNotBlank()) {
                                onSubmitSegmentEnquiry(
                                    GeneralEnquiryDetails(
                                        fullName = enquiryName,
                                        phone = enquiryPhone,
                                        city = enquiryCity.ifBlank { "Shahpur" },
                                        interest = if (hi) org.nameHi else org.nameEn,
                                        message = enquiryMessage.ifBlank { "Admission Enquiry" }
                                    )
                                )
                                enquiryName = ""
                                enquiryPhone = ""
                                enquiryMessage = ""
                            }
                        },
                        enabled = enquiryName.isNotBlank() && enquiryPhone.isNotBlank() && !uiState.busy,
                        shape = RoundedCornerShape(14.dp),
                        colors = ButtonDefaults.buttonColors(
                            containerColor = primaryAccent,
                            contentColor = Color.White
                        ),
                        modifier = Modifier
                            .fillMaxWidth()
                            .height(50.dp)
                            .testTag("submit_segment_enquiry_button")
                    ) {
                        Text(
                            text = if (hi) "प्रवेश पूछताछ दर्ज करें" else "Submit Admission Enquiry",
                            fontFamily = bodyFont,
                            fontWeight = FontWeight.ExtraBold
                        )
                    }

                    if (!uiState.lastSubmissionRef.isNullOrBlank()) {
                        Spacer(modifier = Modifier.height(8.dp))
                        Text(
                            text = if (hi) {
                                "✓ आपकी पूछताछ दर्ज हो गई है! संदर्भ क्रमांक: ${uiState.lastSubmissionRef}"
                            } else {
                                "✓ Enquiry submitted! Reference Code: ${uiState.lastSubmissionRef}"
                            },
                            fontFamily = bodyFont,
                            fontSize = 12.sp,
                            fontWeight = FontWeight.Bold,
                            color = StatusApprovedText
                        )
                    }
                }
            }
        }
    }
}
