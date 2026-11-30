package org.jayatusuryapunj.suryapunj.ui.components

import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.ArrowDropDown
import androidx.compose.material.icons.filled.CheckCircle
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.DropdownMenu
import androidx.compose.material3.DropdownMenuItem
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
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
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import androidx.compose.ui.window.Dialog
import androidx.compose.ui.window.DialogProperties
import org.jayatusuryapunj.suryapunj.data.IndiaLocationsData
import org.jayatusuryapunj.suryapunj.data.OrganizationsData
import org.jayatusuryapunj.suryapunj.model.Language
import org.jayatusuryapunj.suryapunj.model.UserProfile
import org.jayatusuryapunj.suryapunj.ui.theme.AmberBorder
import org.jayatusuryapunj.suryapunj.ui.theme.AmberContainer
import org.jayatusuryapunj.suryapunj.ui.theme.CrimsonBorder
import org.jayatusuryapunj.suryapunj.ui.theme.CrimsonLightBg
import org.jayatusuryapunj.suryapunj.ui.theme.OrangeAccent
import org.jayatusuryapunj.suryapunj.ui.theme.PureWhite
import org.jayatusuryapunj.suryapunj.ui.theme.RoyalCrimson
import org.jayatusuryapunj.suryapunj.ui.theme.SaffronPrimary
import org.jayatusuryapunj.suryapunj.ui.theme.SlateBorder
import org.jayatusuryapunj.suryapunj.ui.theme.SlateInk
import org.jayatusuryapunj.suryapunj.ui.theme.SlateMuted

@Composable
fun UserOnboardingModal(
    user: UserProfile,
    lang: Language,
    busy: Boolean,
    serverError: String?,
    onSignOut: () -> Unit,
    onSubmit: (
        displayName: String,
        phone: String,
        state: String,
        district: String,
        city: String,
        fullAddress: String,
        interestedSegment: String
    ) -> Unit
) {
    var displayName by remember(user.uid) { mutableStateOf(user.displayName) }
    var phone by remember(user.uid) { mutableStateOf(user.phone.orEmpty()) }
    var selectedState by remember(user.uid) {
        mutableStateOf(user.state?.takeIf { it.isNotBlank() } ?: "Madhya Pradesh")
    }
    var selectedDistrict by remember(user.uid) {
        val initialDistricts = IndiaLocationsData.districtsFor(selectedState)
        mutableStateOf(
            user.district?.takeIf { initialDistricts.contains(it) }
                ?: initialDistricts.firstOrNull()
                ?: ""
        )
    }
    var city by remember(user.uid) { mutableStateOf(user.city.orEmpty()) }
    var fullAddress by remember(user.uid) { mutableStateOf(user.fullAddress.orEmpty()) }
    var interestedSegment by remember(user.uid) {
        mutableStateOf(user.interestedSegment?.takeIf { it.isNotBlank() } ?: "karma")
    }

    var stateMenuOpen by remember { mutableStateOf(false) }
    var districtMenuOpen by remember { mutableStateOf(false) }
    var prakalpMenuOpen by remember { mutableStateOf(false) }
    var localError by remember { mutableStateOf<String?>(null) }

    val districts = remember(selectedState) { IndiaLocationsData.districtsFor(selectedState) }
    val allSegments = remember { OrganizationsData.allSegments }
    val prakalpLabel = remember(interestedSegment, lang) {
        if (interestedSegment == "sanstha") {
            if (lang == Language.HI) "जयतु सूर्य पुंज मुख्य संस्था (सामान्य सदस्य)" else "Jayatu Surya Punj Main Sanstha (General)"
        } else {
            OrganizationsData.segmentDisplayName(interestedSegment, lang)
        }
    }

    Dialog(
        onDismissRequest = {},
        properties = DialogProperties(
            dismissOnBackPress = false,
            dismissOnClickOutside = false,
            usePlatformDefaultWidth = false
        )
    ) {
        Surface(
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 14.dp, vertical = 20.dp)
                .border(1.dp, AmberBorder, RoundedCornerShape(26.dp)),
            shape = RoundedCornerShape(26.dp),
            color = PureWhite,
            shadowElevation = 12.dp
        ) {
            Column(modifier = Modifier.fillMaxWidth()) {
                // Header
                Box(
                    modifier = Modifier
                        .fillMaxWidth()
                        .background(
                            Brush.linearGradient(
                                colors = listOf(SaffronPrimary, OrangeAccent, RoyalCrimson)
                            )
                        )
                        .padding(horizontal = 18.dp, vertical = 14.dp)
                ) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.SpaceBetween
                    ) {
                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            modifier = Modifier.weight(1f)
                        ) {
                            Image(
                                painter = painterResource(OrganizationsData.primaryLogoRes),
                                contentDescription = null,
                                contentScale = ContentScale.Fit,
                                modifier = Modifier
                                    .size(46.dp)
                                    .clip(CircleShape)
                                    .background(PureWhite)
                                    .border(2.dp, AmberBorder, CircleShape)
                                    .padding(3.dp)
                            )
                            Spacer(modifier = Modifier.width(10.dp))
                            Column {
                                Text(
                                    text = if (lang == Language.HI) "सदस्य पंजीयन पूरा करें" else "Complete Registration",
                                    style = MaterialTheme.typography.titleMedium,
                                    color = PureWhite,
                                    fontWeight = FontWeight.ExtraBold
                                )
                                Text(
                                    text = if (lang == Language.HI) {
                                        "आगे बढ़ने के लिए अपनी जानकारी भरें"
                                    } else {
                                        "Fill your profile details to continue"
                                    },
                                    style = MaterialTheme.typography.labelSmall,
                                    color = AmberContainer
                                )
                            }
                        }
                        TextButton(onClick = onSignOut, enabled = !busy) {
                            Text(
                                text = if (lang == Language.HI) "लॉगआउट" else "Sign Out",
                                color = PureWhite,
                                style = MaterialTheme.typography.labelMedium,
                                fontWeight = FontWeight.Bold
                            )
                        }
                    }
                }

                // Scrollable Form Body
                Column(
                    modifier = Modifier
                        .fillMaxWidth()
                        .heightIn(max = 560.dp)
                        .verticalScroll(rememberScrollState())
                        .padding(16.dp),
                    verticalArrangement = Arrangement.spacedBy(12.dp)
                ) {
                    // Verified Google Email
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .clip(RoundedCornerShape(14.dp))
                            .background(Color(0xFFECFDF5))
                            .border(1.dp, Color(0xFFA7F3D0), RoundedCornerShape(14.dp))
                            .padding(horizontal = 12.dp, vertical = 10.dp),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.SpaceBetween
                    ) {
                        Column(modifier = Modifier.weight(1f)) {
                            Text(
                                text = if (lang == Language.HI) "सत्यापित ईमेल (Google Verified)" else "Verified Email",
                                style = MaterialTheme.typography.labelSmall,
                                color = Color(0xFF065F46),
                                fontWeight = FontWeight.Bold
                            )
                            Text(
                                text = user.email,
                                style = MaterialTheme.typography.bodyMedium,
                                color = SlateInk,
                                fontWeight = FontWeight.SemiBold
                            )
                        }
                        Icon(
                            imageVector = Icons.Default.CheckCircle,
                            contentDescription = null,
                            tint = Color(0xFF059669),
                            modifier = Modifier.size(20.dp)
                        )
                    }

                    val errorText = localError ?: serverError
                    if (!errorText.isNullOrBlank()) {
                        Box(
                            modifier = Modifier
                                .fillMaxWidth()
                                .clip(RoundedCornerShape(12.dp))
                                .background(CrimsonLightBg)
                                .border(1.dp, CrimsonBorder, RoundedCornerShape(12.dp))
                                .padding(10.dp)
                        ) {
                            Text(
                                text = errorText,
                                style = MaterialTheme.typography.bodySmall,
                                color = RoyalCrimson
                            )
                        }
                    }

                    OutlinedTextField(
                        value = displayName,
                        onValueChange = {
                            displayName = it
                            localError = null
                        },
                        label = {
                            Text(if (lang == Language.HI) "पूरा नाम / यूज़रनेम *" else "Full Name / Username *")
                        },
                        singleLine = true,
                        modifier = Modifier.fillMaxWidth()
                    )

                    OutlinedTextField(
                        value = phone,
                        onValueChange = {
                            phone = it.filter { ch -> ch.isDigit() }.take(12)
                            localError = null
                        },
                        label = {
                            Text(if (lang == Language.HI) "मोबाइल नंबर *" else "Mobile Number *")
                        },
                        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Phone),
                        singleLine = true,
                        modifier = Modifier.fillMaxWidth()
                    )

                    // State Dropdown
                    Box(modifier = Modifier.fillMaxWidth()) {
                        Surface(
                            modifier = Modifier
                                .fillMaxWidth()
                                .clip(RoundedCornerShape(12.dp))
                                .border(1.dp, SlateBorder, RoundedCornerShape(12.dp))
                                .clickable { stateMenuOpen = true },
                            color = PureWhite
                        ) {
                            Row(
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .padding(horizontal = 14.dp, vertical = 12.dp),
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.SpaceBetween
                            ) {
                                Column {
                                    Text(
                                        text = if (lang == Language.HI) "राज्य (State) *" else "State *",
                                        style = MaterialTheme.typography.labelSmall,
                                        color = SlateMuted
                                    )
                                    Text(
                                        text = selectedState,
                                        style = MaterialTheme.typography.bodyMedium,
                                        color = SlateInk,
                                        fontWeight = FontWeight.SemiBold
                                    )
                                }
                                Icon(Icons.Default.ArrowDropDown, contentDescription = null, tint = SlateInk)
                            }
                        }

                        DropdownMenu(
                            expanded = stateMenuOpen,
                            onDismissRequest = { stateMenuOpen = false },
                            modifier = Modifier.heightIn(max = 320.dp)
                        ) {
                            IndiaLocationsData.allStates.forEach { st ->
                                DropdownMenuItem(
                                    text = { Text(st) },
                                    onClick = {
                                        selectedState = st
                                        selectedDistrict = IndiaLocationsData.districtsFor(st).firstOrNull().orEmpty()
                                        stateMenuOpen = false
                                        localError = null
                                    }
                                )
                            }
                        }
                    }

                    // District Dropdown
                    Box(modifier = Modifier.fillMaxWidth()) {
                        Surface(
                            modifier = Modifier
                                .fillMaxWidth()
                                .clip(RoundedCornerShape(12.dp))
                                .border(1.dp, SlateBorder, RoundedCornerShape(12.dp))
                                .clickable { districtMenuOpen = true },
                            color = PureWhite
                        ) {
                            Row(
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .padding(horizontal = 14.dp, vertical = 12.dp),
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.SpaceBetween
                            ) {
                                Column {
                                    Text(
                                        text = if (lang == Language.HI) "जिला (District) *" else "District *",
                                        style = MaterialTheme.typography.labelSmall,
                                        color = SlateMuted
                                    )
                                    Text(
                                        text = selectedDistrict.ifBlank {
                                            if (lang == Language.HI) "जिला चुनें" else "Select District"
                                        },
                                        style = MaterialTheme.typography.bodyMedium,
                                        color = SlateInk,
                                        fontWeight = FontWeight.SemiBold
                                    )
                                }
                                Icon(Icons.Default.ArrowDropDown, contentDescription = null, tint = SlateInk)
                            }
                        }

                        DropdownMenu(
                            expanded = districtMenuOpen,
                            onDismissRequest = { districtMenuOpen = false },
                            modifier = Modifier.heightIn(max = 320.dp)
                        ) {
                            districts.forEach { dist ->
                                DropdownMenuItem(
                                    text = { Text(dist) },
                                    onClick = {
                                        selectedDistrict = dist
                                        districtMenuOpen = false
                                        localError = null
                                    }
                                )
                            }
                        }
                    }

                    OutlinedTextField(
                        value = city,
                        onValueChange = {
                            city = it
                            localError = null
                        },
                        label = {
                            Text(if (lang == Language.HI) "शहर / ग्राम का नाम *" else "City / Town / Village *")
                        },
                        singleLine = true,
                        modifier = Modifier.fillMaxWidth()
                    )

                    OutlinedTextField(
                        value = fullAddress,
                        onValueChange = {
                            fullAddress = it
                            localError = null
                        },
                        label = {
                            Text(if (lang == Language.HI) "पूरा पता (Complete Address) *" else "Complete Address *")
                        },
                        minLines = 2,
                        maxLines = 3,
                        modifier = Modifier.fillMaxWidth()
                    )

                    // Interested Prakalp Dropdown
                    Box(modifier = Modifier.fillMaxWidth()) {
                        Surface(
                            modifier = Modifier
                                .fillMaxWidth()
                                .clip(RoundedCornerShape(12.dp))
                                .border(1.dp, SlateBorder, RoundedCornerShape(12.dp))
                                .clickable { prakalpMenuOpen = true },
                            color = PureWhite
                        ) {
                            Row(
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .padding(horizontal = 14.dp, vertical = 12.dp),
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.SpaceBetween
                            ) {
                                Column(modifier = Modifier.weight(1f)) {
                                    Text(
                                        text = if (lang == Language.HI) {
                                            "किस प्रकल्प से जुड़ना चाहते हैं? *"
                                        } else {
                                            "Preferred Prakalp / Initiative *"
                                        },
                                        style = MaterialTheme.typography.labelSmall,
                                        color = SlateMuted
                                    )
                                    Text(
                                        text = prakalpLabel,
                                        style = MaterialTheme.typography.bodyMedium,
                                        color = SlateInk,
                                        fontWeight = FontWeight.SemiBold
                                    )
                                }
                                Icon(Icons.Default.ArrowDropDown, contentDescription = null, tint = SlateInk)
                            }
                        }

                        DropdownMenu(
                            expanded = prakalpMenuOpen,
                            onDismissRequest = { prakalpMenuOpen = false },
                            modifier = Modifier.heightIn(max = 320.dp)
                        ) {
                            allSegments.forEach { seg ->
                                DropdownMenuItem(
                                    text = { Text(if (lang == Language.HI) seg.nameHi else seg.nameEn) },
                                    onClick = {
                                        interestedSegment = seg.id
                                        prakalpMenuOpen = false
                                    }
                                )
                            }
                            DropdownMenuItem(
                                text = {
                                    Text(
                                        if (lang == Language.HI) {
                                            "जयतु सूर्य पुंज मुख्य संस्था (सामान्य सदस्य)"
                                        } else {
                                            "Jayatu Surya Punj Main Sanstha (General)"
                                        }
                                    )
                                },
                                onClick = {
                                    interestedSegment = "sanstha"
                                    prakalpMenuOpen = false
                                }
                            )
                        }
                    }

                    Button(
                        onClick = {
                            val cleanName = displayName.trim()
                            val cleanPhone = phone.filter { it.isDigit() }
                            val cleanCity = city.trim()
                            val cleanAddr = fullAddress.trim()

                            when {
                                cleanName.length < 2 -> localError =
                                    if (lang == Language.HI) "कृपया अपना पूरा नाम दर्ज करें।" else "Please enter your full name."
                                cleanPhone.length < 10 -> localError =
                                    if (lang == Language.HI) "कृपया 10 अंकों का मोबाइल नंबर दर्ज करें।" else "Please enter a valid 10-digit mobile number."
                                selectedState.isBlank() || selectedDistrict.isBlank() -> localError =
                                    if (lang == Language.HI) "कृपया राज्य और जिला चुनें।" else "Please select state and district."
                                cleanCity.isBlank() || cleanAddr.isBlank() -> localError =
                                    if (lang == Language.HI) "कृपया शहर का नाम और पूरा पता भरें।" else "Please enter city and complete address."
                                else -> onSubmit(
                                    cleanName,
                                    cleanPhone,
                                    selectedState,
                                    selectedDistrict,
                                    cleanCity,
                                    cleanAddr,
                                    interestedSegment
                                )
                            }
                        },
                        enabled = !busy,
                        shape = RoundedCornerShape(16.dp),
                        colors = ButtonDefaults.buttonColors(
                            containerColor = SaffronPrimary,
                            contentColor = PureWhite
                        ),
                        modifier = Modifier
                            .fillMaxWidth()
                            .height(50.dp)
                    ) {
                        if (busy) {
                            CircularProgressIndicator(
                                modifier = Modifier.size(20.dp),
                                strokeWidth = 2.dp,
                                color = PureWhite
                            )
                            Spacer(modifier = Modifier.width(8.dp))
                        }
                        Text(
                            text = if (lang == Language.HI) "जानकारी सेव करें और आगे बढ़ें" else "Save & Continue",
                            style = MaterialTheme.typography.labelLarge,
                            fontWeight = FontWeight.ExtraBold
                        )
                    }
                }
            }
        }
    }
}
