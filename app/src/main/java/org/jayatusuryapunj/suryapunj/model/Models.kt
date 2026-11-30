package org.jayatusuryapunj.suryapunj.model

import androidx.annotation.DrawableRes
import kotlinx.serialization.Serializable

@Serializable
enum class Language { HI, EN }

@Serializable
enum class UserRole { USER, STAFF, ADMIN, MASTER_ADMIN }

@Serializable
enum class StaffPermission(
    val wireKey: String,
    val labelHi: String,
    val labelEn: String
) {
    ATTENDANCE("attendance", "GPS व फोटो उपस्थिति", "GPS & Photo Attendance"),
    ACADEMICS_CLASSES("academics_classes", "कक्षा एवं शिक्षण प्रबंधन", "Classes & Academic Operations"),
    ADMISSIONS_FORMS("admissions_forms", "प्रवेश एवं पंजीयन सत्यापन", "Admissions & Form Verification"),
    NOTICES_FEED("notices_feed", "सूचना एवं गतिविधि पोस्ट", "Notices & Activity Feed"),
    REPORTS_RECORDS("reports_records", "दैनिक रिपोर्ट एवं रिकॉर्ड्स", "Daily Reports & Records");

    companion object {
        val DEFAULT_STAFF_KEYS: List<String> = listOf(
            ATTENDANCE.wireKey,
            ACADEMICS_CLASSES.wireKey,
            NOTICES_FEED.wireKey
        )

        fun fromWireKey(key: String): StaffPermission? =
            entries.firstOrNull { it.wireKey == key }
    }
}

@Serializable
enum class AttendanceType(
    val wireKey: String,
    val labelHi: String,
    val labelEn: String
) {
    CHECK_IN("check_in", "आगमन (Check-In)", "Check-In"),
    CHECK_OUT("check_out", "प्रस्थान (Check-Out)", "Check-Out")
}

@Serializable
enum class ModerationStatus { PENDING, APPROVED, REJECTED }

@Serializable
enum class SubmissionType { MATRIMONIAL, MERITORIOUS_STUDENT, SAMAJ_GAURAV, ENQUIRY }

@Serializable
enum class SubmitterRelation { SELF, FATHER, MOTHER, RELATIVE }

@Serializable
enum class FeedTag { EVENT, MEETING, ANNOUNCEMENT, DISCUSSION }

@Serializable
enum class VideoSourceType { YOUTUBE, UPLOAD }

@Serializable
enum class MatrimonialGender { GROOM, BRIDE }

@Serializable
enum class StudentClass { TENTH, TWELFTH }

@Serializable
data class UserProfile(
    val uid: String,
    val email: String,
    val displayName: String,
    val photoUrl: String? = null,
    val role: UserRole = UserRole.USER,
    val assignedSegments: List<String> = emptyList(),
    val segmentRoles: Map<String, String> = emptyMap(),
    val staffPermissions: List<String> = emptyList(),
    val karmaDirectoryPaid: Boolean = false,
    val language: Language = Language.HI,
    val createdAt: String = "",
    val phone: String? = null,
    val state: String? = null,
    val district: String? = null,
    val city: String? = null,
    val fullAddress: String? = null,
    val interestedSegment: String? = null,
    val onboardingCompleted: Boolean = false
)

data class CoreValueItem(
    val id: String,
    val labelHi: String,
    val labelEn: String,
    @DrawableRes val iconRes: Int
)

data class OrganizationSegment(
    val id: String,
    val order: Int,
    val featured: Boolean = false,
    val clickable: Boolean = false,
    val externalUrl: String? = null,
    @DrawableRes val logoRes: Int? = null,
    val nameHi: String,
    val nameEn: String,
    val locationHi: String,
    val locationEn: String,
    val categoryHi: String,
    val categoryEn: String,
    val taglineHi: String,
    val taglineEn: String
)

@Serializable
data class KarmaFeedPost(
    val id: String,
    val titleHi: String,
    val titleEn: String,
    val bodyHi: String,
    val bodyEn: String,
    val imageUrl: String? = null,
    val drawableKey: String? = null,
    val tag: FeedTag = FeedTag.EVENT,
    val location: String? = null,
    val pinned: Boolean = false,
    val authorName: String,
    val createdAt: String
)

@Serializable
data class KarmaVideo(
    val id: String,
    val title: String,
    val description: String = "",
    val videoUrl: String,
    val sourceType: VideoSourceType = VideoSourceType.YOUTUBE,
    val withEventFrame: Boolean = true,
    val uploadedByUid: String,
    val uploadedByName: String,
    val uploaderRole: UserRole = UserRole.USER,
    val status: ModerationStatus = ModerationStatus.PENDING,
    val createdAt: String
)

@Serializable
data class MatrimonialDetails(
    val submittedByRelation: SubmitterRelation = SubmitterRelation.FATHER,
    val gender: MatrimonialGender = MatrimonialGender.GROOM,
    val candidateName: String,
    val dobOrAge: String,
    val height: String = "",
    val education: String,
    val occupation: String,
    val gotraOrKul: String,
    val fatherName: String,
    val motherName: String,
    val cityState: String,
    val contactPhone: String,
    val about: String? = null,
    val photoUrl: String? = null
)

@Serializable
data class StudentAwardDetails(
    val studentName: String,
    val className: StudentClass = StudentClass.TWELFTH,
    val percentage: Double,
    val schoolName: String,
    val district: String,
    val parentName: String,
    val contactPhone: String,
    val marksheetUrl: String? = null
)

@Serializable
data class SamajGauravDetails(
    val nomineeName: String,
    val field: String,
    val district: String,
    val achievements: String,
    val contactPhone: String
)

@Serializable
data class GeneralEnquiryDetails(
    val fullName: String,
    val phone: String,
    val city: String,
    val interest: String,
    val message: String
)

@Serializable
data class KarmaSubmission(
    val id: String,
    val refCode: String,
    val formType: SubmissionType,
    val submittedByUid: String,
    val submittedByEmail: String,
    val submittedByName: String,
    val status: ModerationStatus = ModerationStatus.PENDING,
    val adminNote: String? = null,
    val createdAt: String,
    val matrimonial: MatrimonialDetails? = null,
    val studentAward: StudentAwardDetails? = null,
    val samajGaurav: SamajGauravDetails? = null,
    val enquiry: GeneralEnquiryDetails? = null
)

@Serializable
data class KarmaPayment(
    val id: String,
    val uid: String,
    val userEmail: String,
    val userName: String,
    val amount: Int,
    val utrNumber: String,
    val screenshotUrl: String,
    val status: ModerationStatus = ModerationStatus.PENDING,
    val adminNote: String? = null,
    val createdAt: String,
    val reviewedAt: String? = null
)

@Serializable
data class AppKarmaConfig(
    val upiId: String,
    val upiName: String,
    val qrImageUrl: String? = null,
    val directoryFeeInr: Int = 500,
    val eventDateIso: String = "2026-12-13T08:00:00+05:30",
    val venueHi: String,
    val venueEn: String,
    val helplineNumbers: List<String> = listOf("9827391061", "9425085379", "9300142171")
)

@Serializable
data class AdminRoleAssignment(
    val email: String,
    val role: UserRole,
    val assignedSegments: List<String>,
    val segmentRoles: Map<String, String> = emptyMap(),
    val staffPermissions: List<String> = emptyList(),
    val updatedAt: String
)

@Serializable
data class StaffAttendanceRecord(
    val id: String,
    val uid: String,
    val staffEmail: String,
    val staffName: String,
    val segmentId: String,
    val segmentName: String,
    val roleInSegment: String,
    val attendanceType: AttendanceType = AttendanceType.CHECK_IN,
    val latitude: Double,
    val longitude: Double,
    val accuracyMeters: Double,
    val locationAddress: String,
    val photoUrl: String,
    val notes: String? = null,
    val createdAt: String
)

@Serializable
data class PersistedStore(
    val config: AppKarmaConfig,
    val feed: List<KarmaFeedPost>,
    val videos: List<KarmaVideo>,
    val submissions: List<KarmaSubmission>,
    val payments: List<KarmaPayment>,
    val users: Map<String, UserProfile>,
    val roleAssignments: List<AdminRoleAssignment>
)
