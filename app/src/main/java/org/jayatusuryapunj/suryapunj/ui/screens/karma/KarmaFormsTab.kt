package org.jayatusuryapunj.suryapunj.ui.screens.karma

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
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.CheckCircle
import androidx.compose.material.icons.filled.EmojiEvents
import androidx.compose.material.icons.filled.Favorite
import androidx.compose.material.icons.filled.Forum
import androidx.compose.material.icons.filled.School
import androidx.compose.material.icons.filled.Upload
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Icon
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
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import org.jayatusuryapunj.suryapunj.model.GeneralEnquiryDetails
import org.jayatusuryapunj.suryapunj.model.Language
import org.jayatusuryapunj.suryapunj.model.MatrimonialDetails
import org.jayatusuryapunj.suryapunj.model.MatrimonialGender
import org.jayatusuryapunj.suryapunj.model.SamajGauravDetails
import org.jayatusuryapunj.suryapunj.model.StudentAwardDetails
import org.jayatusuryapunj.suryapunj.model.StudentClass
import org.jayatusuryapunj.suryapunj.model.SubmissionType
import org.jayatusuryapunj.suryapunj.model.SubmitterRelation
import org.jayatusuryapunj.suryapunj.ui.theme.AmberBorder
import org.jayatusuryapunj.suryapunj.ui.theme.AmberContainer
import org.jayatusuryapunj.suryapunj.ui.theme.AmberDarkText
import org.jayatusuryapunj.suryapunj.ui.theme.BlueInfoBg
import org.jayatusuryapunj.suryapunj.ui.theme.BlueInfoBorder
import org.jayatusuryapunj.suryapunj.ui.theme.BlueInfoText
import org.jayatusuryapunj.suryapunj.ui.theme.DeepSaffron
import org.jayatusuryapunj.suryapunj.ui.theme.EmeraldBorder
import org.jayatusuryapunj.suryapunj.ui.theme.EmeraldContainer
import org.jayatusuryapunj.suryapunj.ui.theme.EmeraldSuccess
import org.jayatusuryapunj.suryapunj.ui.theme.EmeraldText
import org.jayatusuryapunj.suryapunj.ui.theme.PureWhite
import org.jayatusuryapunj.suryapunj.ui.theme.RoyalCrimson
import org.jayatusuryapunj.suryapunj.ui.theme.SaffronPrimary
import org.jayatusuryapunj.suryapunj.ui.theme.SlateBody
import org.jayatusuryapunj.suryapunj.ui.theme.SlateBorder
import org.jayatusuryapunj.suryapunj.ui.theme.SlateInk
import org.jayatusuryapunj.suryapunj.ui.theme.SlateMuted
import org.jayatusuryapunj.suryapunj.ui.theme.SoftAmberSurface
import org.jayatusuryapunj.suryapunj.viewmodel.AppUiState

@Composable
fun KarmaFormsTab(
    uiState: AppUiState,
    onClearSuccess: () -> Unit,
    onSubmitMatrimonial: (MatrimonialDetails, Uri?) -> Unit,
    onSubmitStudentAward: (StudentAwardDetails, Uri?) -> Unit,
    onSubmitSamajGaurav: (SamajGauravDetails) -> Unit,
    onSubmitEnquiry: (GeneralEnquiryDetails) -> Unit,
    modifier: Modifier = Modifier
) {
    val lang = uiState.lang
    val t = uiState.strings
    var formType by remember { mutableStateOf(SubmissionType.MATRIMONIAL) }

    // Matrimonial state
    var relation by remember { mutableStateOf(SubmitterRelation.FATHER) }
    var gender by remember { mutableStateOf(MatrimonialGender.GROOM) }
    var candidateName by remember { mutableStateOf("") }
    var dobOrAge by remember { mutableStateOf("") }
    var height by remember { mutableStateOf("") }
    var gotraOrKul by remember { mutableStateOf("") }
    var education by remember { mutableStateOf("") }
    var occupation by remember { mutableStateOf("") }
    var fatherName by remember { mutableStateOf("") }
    var motherName by remember { mutableStateOf("") }
    var cityState by remember { mutableStateOf("") }
    var contactPhone by remember { mutableStateOf("") }
    var about by remember { mutableStateOf("") }
    var photoUri by remember { mutableStateOf<Uri?>(null) }

    // Student Award state
    var studentName by remember { mutableStateOf("") }
    var studentClass by remember { mutableStateOf(StudentClass.TWELFTH) }
    var percentage by remember { mutableStateOf("") }
    var schoolName by remember { mutableStateOf("") }
    var studentDistrict by remember { mutableStateOf("बुरहानपुर") }
    var parentName by remember { mutableStateOf("") }
    var studentPhone by remember { mutableStateOf("") }
    var marksheetUri by remember { mutableStateOf<Uri?>(null) }

    // Samaj Gaurav state
    var nomineeName by remember { mutableStateOf("") }
    var gauravField by remember { mutableStateOf("") }
    var gauravDistrict by remember { mutableStateOf("बुरहानपुर") }
    var gauravPhone by remember { mutableStateOf("") }
    var achievements by remember { mutableStateOf("") }

    // Enquiry state
    var enqName by remember { mutableStateOf(uiState.user?.displayName.orEmpty()) }
    var enqPhone by remember { mutableStateOf("") }
    var enqCity by remember { mutableStateOf("") }
    var enqInterest by remember { mutableStateOf("सम्मेलन सहयोग / स्वयंसेवक") }
    var enqMessage by remember { mutableStateOf("") }

    var formError by remember { mutableStateOf<String?>(null) }

    val photoPicker = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.PickVisualMedia()
    ) { uri -> if (uri != null) photoUri = uri }

    val marksheetPicker = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.PickVisualMedia()
    ) { uri -> if (uri != null) marksheetUri = uri }

    val categories: List<Triple<SubmissionType, String, ImageVector>> = listOf(
        Triple(SubmissionType.MATRIMONIAL, t.categoryLabels[SubmissionType.MATRIMONIAL] ?: "", Icons.Default.Favorite),
        Triple(SubmissionType.MERITORIOUS_STUDENT, t.categoryLabels[SubmissionType.MERITORIOUS_STUDENT] ?: "", Icons.Default.School),
        Triple(SubmissionType.SAMAJ_GAURAV, t.categoryLabels[SubmissionType.SAMAJ_GAURAV] ?: "", Icons.Default.EmojiEvents),
        Triple(SubmissionType.ENQUIRY, t.categoryLabels[SubmissionType.ENQUIRY] ?: "", Icons.Default.Forum)
    )

    LazyColumn(
        modifier = modifier,
        contentPadding = PaddingValues(14.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp)
    ) {
        // Category Selector Card
        item {
            Surface(
                modifier = Modifier
                    .fillMaxWidth()
                    .border(1.dp, AmberBorder, RoundedCornerShape(24.dp)),
                shape = RoundedCornerShape(24.dp),
                color = PureWhite,
                shadowElevation = 2.dp
            ) {
                Column(modifier = Modifier.padding(14.dp)) {
                    Text(
                        text = t.formsHeading,
                        style = MaterialTheme.typography.titleMedium,
                        color = SlateInk,
                        fontWeight = FontWeight.ExtraBold
                    )
                    Text(
                        text = t.formsSubtext,
                        style = MaterialTheme.typography.bodySmall,
                        color = SlateMuted
                    )
                    Spacer(modifier = Modifier.height(12.dp))

                    categories.chunked(2).forEach { rowCats ->
                        Row(
                            modifier = Modifier
                                .fillMaxWidth()
                                .padding(bottom = 8.dp),
                            horizontalArrangement = Arrangement.spacedBy(8.dp)
                        ) {
                            rowCats.forEach { (type, label, icon) ->
                                val active = formType == type
                                Row(
                                    modifier = Modifier
                                        .weight(1f)
                                        .testTag("form_category_${type.name.lowercase()}")
                                        .clip(RoundedCornerShape(16.dp))
                                        .background(if (active) SoftAmberSurface else PureWhite)
                                        .border(
                                            1.dp,
                                            if (active) SaffronPrimary else SlateBorder,
                                            RoundedCornerShape(16.dp)
                                        )
                                        .clickable {
                                            formType = type
                                            formError = null
                                            onClearSuccess()
                                        }
                                        .padding(10.dp),
                                    verticalAlignment = Alignment.CenterVertically
                                ) {
                                    Icon(
                                        imageVector = icon,
                                        contentDescription = null,
                                        tint = if (active) SaffronPrimary else SlateMuted,
                                        modifier = Modifier.size(18.dp)
                                    )
                                    Spacer(modifier = Modifier.width(6.dp))
                                    Text(
                                        text = label,
                                        style = MaterialTheme.typography.labelSmall,
                                        color = if (active) AmberDarkText else SlateBody,
                                        fontWeight = FontWeight.Bold
                                    )
                                }
                            }
                        }
                    }
                }
            }
        }

        // Success Banner
        uiState.lastSubmissionRef?.let { refCode ->
            item {
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .testTag("form_success_banner")
                        .clip(RoundedCornerShape(22.dp))
                        .background(EmeraldContainer)
                        .border(1.dp, EmeraldBorder, RoundedCornerShape(22.dp))
                        .padding(14.dp),
                    verticalAlignment = Alignment.Top
                ) {
                    Icon(
                        imageVector = Icons.Default.CheckCircle,
                        contentDescription = null,
                        tint = EmeraldSuccess,
                        modifier = Modifier.size(22.dp)
                    )
                    Spacer(modifier = Modifier.width(10.dp))
                    Column {
                        Text(
                            text = t.submitSuccessTitle,
                            style = MaterialTheme.typography.titleSmall,
                            color = EmeraldText,
                            fontWeight = FontWeight.ExtraBold
                        )
                        Text(
                            text = t.submitSuccessDesc,
                            style = MaterialTheme.typography.bodySmall,
                            color = EmeraldText
                        )
                        Spacer(modifier = Modifier.height(6.dp))
                        Box(
                            modifier = Modifier
                                .clip(RoundedCornerShape(8.dp))
                                .background(PureWhite)
                                .padding(horizontal = 10.dp, vertical = 4.dp)
                        ) {
                            Text(
                                text = "Ref ID: $refCode",
                                style = MaterialTheme.typography.labelMedium,
                                color = EmeraldText,
                                fontWeight = FontWeight.ExtraBold
                            )
                        }
                    }
                }
            }
        }

        // Form Card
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
                    verticalArrangement = Arrangement.spacedBy(12.dp)
                ) {
                    when (formType) {
                        SubmissionType.MATRIMONIAL -> {
                            // Relation chips
                            Column(
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .clip(RoundedCornerShape(16.dp))
                                    .background(SoftAmberSurface)
                                    .padding(12.dp),
                                verticalArrangement = Arrangement.spacedBy(8.dp)
                            ) {
                                Text(
                                    text = if (lang == Language.HI) "आप किस रूप में जानकारी भर रहे हैं?" else "Submitting on behalf of",
                                    style = MaterialTheme.typography.labelMedium,
                                    color = AmberDarkText,
                                    fontWeight = FontWeight.ExtraBold
                                )
                                SubmitterRelation.entries.chunked(2).forEach { pair ->
                                    Row(
                                        modifier = Modifier.fillMaxWidth(),
                                        horizontalArrangement = Arrangement.spacedBy(8.dp)
                                    ) {
                                        pair.forEach { rel ->
                                            val selected = relation == rel
                                            Box(
                                                modifier = Modifier
                                                    .weight(1f)
                                                    .clip(RoundedCornerShape(12.dp))
                                                    .background(if (selected) SaffronPrimary else PureWhite)
                                                    .border(
                                                        1.dp,
                                                        if (selected) SaffronPrimary else AmberBorder,
                                                        RoundedCornerShape(12.dp)
                                                    )
                                                    .clickable { relation = rel }
                                                    .padding(vertical = 8.dp, horizontal = 6.dp),
                                                contentAlignment = Alignment.Center
                                            ) {
                                                Text(
                                                    text = t.relationLabels[rel] ?: rel.name,
                                                    style = MaterialTheme.typography.labelSmall,
                                                    color = if (selected) PureWhite else SlateInk,
                                                    fontWeight = FontWeight.Bold
                                                )
                                            }
                                        }
                                    }
                                }
                            }

                            // Gender Toggle
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.spacedBy(8.dp)
                            ) {
                                listOf(
                                    MatrimonialGender.GROOM to if (lang == Language.HI) "युवक (वर)" else "Groom (Male)",
                                    MatrimonialGender.BRIDE to if (lang == Language.HI) "युवती (वधू)" else "Bride (Female)"
                                ).forEach { (g, label) ->
                                    val selected = gender == g
                                    Box(
                                        modifier = Modifier
                                            .weight(1f)
                                            .clip(RoundedCornerShape(12.dp))
                                            .background(if (selected) RoyalCrimson else PureWhite)
                                            .border(
                                                1.dp,
                                                if (selected) RoyalCrimson else SlateBorder,
                                                RoundedCornerShape(12.dp)
                                            )
                                            .clickable { gender = g }
                                            .padding(vertical = 11.dp),
                                        contentAlignment = Alignment.Center
                                    ) {
                                        Text(
                                            text = label,
                                            style = MaterialTheme.typography.labelMedium,
                                            color = if (selected) PureWhite else SlateInk,
                                            fontWeight = FontWeight.ExtraBold
                                        )
                                    }
                                }
                            }

                            FormField(candidateName, { candidateName = it }, if (lang == Language.HI) "युवक / युवती का पूरा नाम *" else "Full Name *")
                            FormField(dobOrAge, { dobOrAge = it }, if (lang == Language.HI) "जन्मतिथि / आयु *" else "DOB / Age *", placeholder = if (lang == Language.HI) "उदा. 25 वर्ष (12/04/2001)" else "e.g. 25 yrs (12/04/2001)")
                            FormField(height, { height = it }, if (lang == Language.HI) "ऊंचाई (Height)" else "Height", placeholder = "5' 8\"")
                            FormField(gotraOrKul, { gotraOrKul = it }, if (lang == Language.HI) "गोत्र / कुल *" else "Gotra / Kul *")
                            FormField(education, { education = it }, if (lang == Language.HI) "शिक्षा (Education) *" else "Education *")
                            FormField(occupation, { occupation = it }, if (lang == Language.HI) "व्यवसाय / नौकरी *" else "Occupation *")
                            FormField(fatherName, { fatherName = it }, if (lang == Language.HI) "पिता का नाम *" else "Father's Name *")
                            FormField(motherName, { motherName = it }, if (lang == Language.HI) "माता का नाम *" else "Mother's Name *")
                            FormField(cityState, { cityState = it }, if (lang == Language.HI) "शहर व राज्य *" else "City & State *")
                            FormField(contactPhone, { contactPhone = it }, if (lang == Language.HI) "संपर्क मोबाइल नंबर *" else "Contact Mobile *", keyboardType = KeyboardType.Phone)
                            FormField(about, { about = it }, if (lang == Language.HI) "परिवार व अतिरिक्त जानकारी" else "Family & Additional Details", minLines = 2)

                            UploadPickerRow(
                                label = if (photoUri != null) {
                                    if (lang == Language.HI) "फोटो चयनित ✓" else "Photo selected ✓"
                                } else {
                                    if (lang == Language.HI) "फोटो अपलोड करें (वैकल्पिक)" else "Upload Photo (Optional)"
                                },
                                onClick = {
                                    photoPicker.launch(
                                        PickVisualMediaRequest(ActivityResultContracts.PickVisualMedia.ImageOnly)
                                    )
                                }
                            )
                        }

                        SubmissionType.MERITORIOUS_STUDENT -> {
                            Box(
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .clip(RoundedCornerShape(14.dp))
                                    .background(BlueInfoBg)
                                    .border(1.dp, BlueInfoBorder, RoundedCornerShape(14.dp))
                                    .padding(12.dp)
                            ) {
                                Text(
                                    text = if (lang == Language.HI) {
                                        "पात्रता: कक्षा 10वीं या 12वीं में 75% या अधिक अंक प्राप्त करने वाले विद्यार्थी (नोट: अभी केवल बुरहानपुर जिले के लिए)।"
                                    } else {
                                        "Eligibility: 75% or above in Class 10th or 12th (Currently for Burhanpur District)."
                                    },
                                    style = MaterialTheme.typography.bodySmall,
                                    color = BlueInfoText
                                )
                            }

                            FormField(studentName, { studentName = it }, if (lang == Language.HI) "विद्यार्थी का नाम *" else "Student Name *")

                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.spacedBy(8.dp)
                            ) {
                                listOf(
                                    StudentClass.TENTH to if (lang == Language.HI) "कक्षा 10वीं" else "Class 10th",
                                    StudentClass.TWELFTH to if (lang == Language.HI) "कक्षा 12वीं" else "Class 12th"
                                ).forEach { (cls, label) ->
                                    val selected = studentClass == cls
                                    Box(
                                        modifier = Modifier
                                            .weight(1f)
                                            .clip(RoundedCornerShape(12.dp))
                                            .background(if (selected) SaffronPrimary else PureWhite)
                                            .border(1.dp, if (selected) SaffronPrimary else SlateBorder, RoundedCornerShape(12.dp))
                                            .clickable { studentClass = cls }
                                            .padding(vertical = 10.dp),
                                        contentAlignment = Alignment.Center
                                    ) {
                                        Text(
                                            text = label,
                                            style = MaterialTheme.typography.labelMedium,
                                            color = if (selected) PureWhite else SlateInk
                                        )
                                    }
                                }
                            }

                            FormField(percentage, { percentage = it }, if (lang == Language.HI) "प्राप्त प्रतिशत (न्यूनतम 75%) *" else "Percentage (Min 75%) *", placeholder = "86.5", keyboardType = KeyboardType.Decimal)
                            FormField(schoolName, { schoolName = it }, if (lang == Language.HI) "विद्यालय का नाम *" else "School Name *")
                            FormField(studentDistrict, { studentDistrict = it }, if (lang == Language.HI) "जिला *" else "District *")
                            FormField(parentName, { parentName = it }, if (lang == Language.HI) "अभिभावक का नाम *" else "Parent Name *")
                            FormField(studentPhone, { studentPhone = it }, if (lang == Language.HI) "संपर्क मोबाइल नंबर *" else "Contact Phone *", keyboardType = KeyboardType.Phone)

                            UploadPickerRow(
                                label = if (marksheetUri != null) {
                                    if (lang == Language.HI) "अंकसूची चयनित ✓" else "Marksheet selected ✓"
                                } else {
                                    if (lang == Language.HI) "अंकसूची (Marksheet) फोटो अपलोड करें" else "Upload Marksheet Photo"
                                },
                                onClick = {
                                    marksheetPicker.launch(
                                        PickVisualMediaRequest(ActivityResultContracts.PickVisualMedia.ImageOnly)
                                    )
                                }
                            )
                        }

                        SubmissionType.SAMAJ_GAURAV -> {
                            Box(
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .clip(RoundedCornerShape(14.dp))
                                    .background(SoftAmberSurface)
                                    .border(1.dp, AmberBorder, RoundedCornerShape(14.dp))
                                    .padding(12.dp)
                            ) {
                                Text(
                                    text = if (lang == Language.HI) {
                                        "बुरहानपुर जिले में विभिन्न क्षेत्रों में उल्लेखनीय योगदान देकर समाज का गौरव बढ़ाने वाले समाजजनों हेतु नामांकन।"
                                    } else {
                                        "Nomination for community members in Burhanpur who have made notable contributions."
                                    },
                                    style = MaterialTheme.typography.bodySmall,
                                    color = AmberDarkText
                                )
                            }

                            FormField(nomineeName, { nomineeName = it }, if (lang == Language.HI) "नामांकित व्यक्ति का नाम *" else "Nominee Name *")
                            FormField(gauravField, { gauravField = it }, if (lang == Language.HI) "कार्य क्षेत्र (शिक्षा, समाज सेवा, कला आदि) *" else "Field of Contribution *")
                            FormField(gauravDistrict, { gauravDistrict = it }, if (lang == Language.HI) "जिला / क्षेत्र *" else "District / Area *")
                            FormField(gauravPhone, { gauravPhone = it }, if (lang == Language.HI) "संपर्क नंबर *" else "Contact Phone *", keyboardType = KeyboardType.Phone)
                            FormField(achievements, { achievements = it }, if (lang == Language.HI) "उल्लेखनीय कार्य व उपलब्धियां *" else "Achievements & Summary *", minLines = 3)
                        }

                        SubmissionType.ENQUIRY -> {
                            FormField(enqName, { enqName = it }, if (lang == Language.HI) "आपका नाम *" else "Your Name *")
                            FormField(enqPhone, { enqPhone = it }, if (lang == Language.HI) "मोबाइल नंबर *" else "Phone Number *", keyboardType = KeyboardType.Phone)
                            FormField(enqCity, { enqCity = it }, if (lang == Language.HI) "शहर / ग्राम *" else "City / Village *")
                            FormField(enqInterest, { enqInterest = it }, if (lang == Language.HI) "जुड़ने का उद्देश्य" else "Purpose")
                            FormField(enqMessage, { enqMessage = it }, if (lang == Language.HI) "संदेश / विवरण *" else "Message *", minLines = 3)
                        }
                    }

                    formError?.let { err ->
                        Text(
                            text = err,
                            style = MaterialTheme.typography.bodySmall,
                            color = RoyalCrimson,
                            fontWeight = FontWeight.Bold
                        )
                    }

                    Button(
                        onClick = {
                            formError = null
                            when (formType) {
                                SubmissionType.MATRIMONIAL -> {
                                    if (candidateName.isBlank() || dobOrAge.isBlank() || gotraOrKul.isBlank() ||
                                        education.isBlank() || occupation.isBlank() || fatherName.isBlank() ||
                                        motherName.isBlank() || cityState.isBlank() || contactPhone.isBlank()
                                    ) {
                                        formError = if (lang == Language.HI) "कृपया सभी आवश्यक (*) विवरण भरें।" else "Please fill all required (*) fields."
                                    } else {
                                        onSubmitMatrimonial(
                                            MatrimonialDetails(
                                                submittedByRelation = relation,
                                                gender = gender,
                                                candidateName = candidateName.trim(),
                                                dobOrAge = dobOrAge.trim(),
                                                height = height.trim(),
                                                education = education.trim(),
                                                occupation = occupation.trim(),
                                                gotraOrKul = gotraOrKul.trim(),
                                                fatherName = fatherName.trim(),
                                                motherName = motherName.trim(),
                                                cityState = cityState.trim(),
                                                contactPhone = contactPhone.trim(),
                                                about = about.trim().takeIf { it.isNotEmpty() }
                                            ),
                                            photoUri
                                        )
                                        candidateName = ""
                                        dobOrAge = ""
                                        education = ""
                                        occupation = ""
                                        gotraOrKul = ""
                                        about = ""
                                        photoUri = null
                                    }
                                }

                                SubmissionType.MERITORIOUS_STUDENT -> {
                                    val pct = percentage.toDoubleOrNull()
                                    if (studentName.isBlank() || pct == null || pct < 75.0 || pct > 100.0 ||
                                        schoolName.isBlank() || studentDistrict.isBlank() || parentName.isBlank() || studentPhone.isBlank()
                                    ) {
                                        formError = if (lang == Language.HI) {
                                            "कृपया सभी आवश्यक विवरण भरें (प्रतिशत 75% से 100% के बीच)।"
                                        } else {
                                            "Please fill all required fields (Percentage between 75% and 100%)."
                                        }
                                    } else {
                                        onSubmitStudentAward(
                                            StudentAwardDetails(
                                                studentName = studentName.trim(),
                                                className = studentClass,
                                                percentage = pct,
                                                schoolName = schoolName.trim(),
                                                district = studentDistrict.trim(),
                                                parentName = parentName.trim(),
                                                contactPhone = studentPhone.trim()
                                            ),
                                            marksheetUri
                                        )
                                        studentName = ""
                                        percentage = ""
                                        schoolName = ""
                                        marksheetUri = null
                                    }
                                }

                                SubmissionType.SAMAJ_GAURAV -> {
                                    if (nomineeName.isBlank() || gauravField.isBlank() || gauravDistrict.isBlank() ||
                                        gauravPhone.isBlank() || achievements.isBlank()
                                    ) {
                                        formError = if (lang == Language.HI) "कृपया सभी आवश्यक (*) विवरण भरें।" else "Please fill all required (*) fields."
                                    } else {
                                        onSubmitSamajGaurav(
                                            SamajGauravDetails(
                                                nomineeName = nomineeName.trim(),
                                                field = gauravField.trim(),
                                                district = gauravDistrict.trim(),
                                                achievements = achievements.trim(),
                                                contactPhone = gauravPhone.trim()
                                            )
                                        )
                                        nomineeName = ""
                                        achievements = ""
                                    }
                                }

                                SubmissionType.ENQUIRY -> {
                                    if (enqName.isBlank() || enqPhone.isBlank() || enqCity.isBlank() || enqMessage.isBlank()) {
                                        formError = if (lang == Language.HI) "कृपया सभी आवश्यक (*) विवरण भरें।" else "Please fill all required (*) fields."
                                    } else {
                                        onSubmitEnquiry(
                                            GeneralEnquiryDetails(
                                                fullName = enqName.trim(),
                                                phone = enqPhone.trim(),
                                                city = enqCity.trim(),
                                                interest = enqInterest.trim(),
                                                message = enqMessage.trim()
                                            )
                                        )
                                        enqMessage = ""
                                    }
                                }
                            }
                        },
                        enabled = !uiState.busy,
                        shape = RoundedCornerShape(16.dp),
                        colors = ButtonDefaults.buttonColors(containerColor = DeepSaffron),
                        modifier = Modifier
                            .fillMaxWidth()
                            .height(50.dp)
                            .testTag("form_submit_button")
                    ) {
                        Text(
                            text = t.submitBtn,
                            style = MaterialTheme.typography.labelLarge,
                            fontWeight = FontWeight.ExtraBold
                        )
                    }
                }
            }
        }
    }
}

@Composable
private fun FormField(
    value: String,
    onValueChange: (String) -> Unit,
    label: String,
    placeholder: String? = null,
    keyboardType: KeyboardType = KeyboardType.Text,
    minLines: Int = 1
) {
    OutlinedTextField(
        value = value,
        onValueChange = onValueChange,
        label = { Text(label) },
        placeholder = placeholder?.let { { Text(it) } },
        singleLine = minLines == 1,
        minLines = minLines,
        keyboardOptions = KeyboardOptions(keyboardType = keyboardType),
        shape = RoundedCornerShape(14.dp),
        modifier = Modifier.fillMaxWidth()
    )
}

@Composable
private fun UploadPickerRow(
    label: String,
    onClick: () -> Unit
) {
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .clip(RoundedCornerShape(16.dp))
            .background(SoftAmberSurface)
            .border(1.dp, AmberBorder, RoundedCornerShape(16.dp))
            .clickable(onClick = onClick)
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
            text = label,
            style = MaterialTheme.typography.labelMedium,
            color = AmberDarkText
        )
    }
}
