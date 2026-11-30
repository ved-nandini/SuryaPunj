package org.jayatusuryapunj.suryapunj.data

import android.content.Context
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.net.Uri
import android.util.Base64
import android.util.Log
import com.google.firebase.Firebase
import com.google.firebase.Timestamp
import com.google.firebase.auth.FirebaseUser
import com.google.firebase.auth.auth
import com.google.firebase.firestore.DocumentSnapshot
import com.google.firebase.firestore.FieldValue
import com.google.firebase.firestore.FirebaseFirestore
import com.google.firebase.firestore.SetOptions
import com.google.firebase.firestore.snapshots
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.combine
import kotlinx.coroutines.flow.flowOf
import kotlinx.coroutines.flow.map
import kotlinx.coroutines.tasks.await
import kotlinx.coroutines.withContext
import org.jayatusuryapunj.suryapunj.R
import org.jayatusuryapunj.suryapunj.model.AdminRoleAssignment
import org.jayatusuryapunj.suryapunj.model.AppKarmaConfig
import org.jayatusuryapunj.suryapunj.model.AttendanceType
import org.jayatusuryapunj.suryapunj.model.FeedTag
import org.jayatusuryapunj.suryapunj.model.GeneralEnquiryDetails
import org.jayatusuryapunj.suryapunj.model.KarmaFeedPost
import org.jayatusuryapunj.suryapunj.model.KarmaPayment
import org.jayatusuryapunj.suryapunj.model.KarmaSubmission
import org.jayatusuryapunj.suryapunj.model.KarmaVideo
import org.jayatusuryapunj.suryapunj.model.Language
import org.jayatusuryapunj.suryapunj.model.MatrimonialDetails
import org.jayatusuryapunj.suryapunj.model.MatrimonialGender
import org.jayatusuryapunj.suryapunj.model.ModerationStatus
import org.jayatusuryapunj.suryapunj.model.SamajGauravDetails
import org.jayatusuryapunj.suryapunj.model.StaffAttendanceRecord
import org.jayatusuryapunj.suryapunj.model.StudentAwardDetails
import org.jayatusuryapunj.suryapunj.model.StudentClass
import org.jayatusuryapunj.suryapunj.model.SubmissionType
import org.jayatusuryapunj.suryapunj.model.SubmitterRelation
import org.jayatusuryapunj.suryapunj.model.UserProfile
import org.jayatusuryapunj.suryapunj.model.UserRole
import org.jayatusuryapunj.suryapunj.model.VideoSourceType
import java.io.ByteArrayOutputStream
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale
import java.util.TimeZone
import kotlin.math.max
import kotlin.random.Random

class FirestoreSuryaPunjRepository(private val context: Context) {

    private val db: FirebaseFirestore = FirebaseFirestore.getInstance(
        context.getString(R.string.firestore_database_id)
    )
    private val prefs = context.getSharedPreferences("suryapunj_prefs", Context.MODE_PRIVATE)

    companion object {
        private const val TAG = "FirestoreRepo"
        private const val MAX_MEDIA_DATA_URI_LEN = 340_000

        val MASTER_ADMIN_EMAILS = setOf(
            "breakingnewswala.com@gmail.com",
            "suryapunj.official@gmail.com",
            "riturajtomarorchha@gmail.com"
        )

        fun isMasterAdminEmail(email: String?): Boolean {
            if (email.isNullOrBlank()) return false
            return MASTER_ADMIN_EMAILS.contains(email.trim().lowercase(Locale.ROOT))
        }

        val DEFAULT_CONFIG = AppKarmaConfig(
            upiId = "jayatusuryapunj@upi",
            upiName = "Jayatu Surya Punj Sanstha, Shahpur",
            qrImageUrl = null,
            directoryFeeInr = 500,
            eventDateIso = "2026-12-13T08:00:00+05:30",
            venueHi = "स्वास्तिक मंगल परिसर, महात्मा ज्योतिबा फुले चौक, शाहपुर, जिला- बुरहानपुर (म.प्र.) 450445",
            venueEn = "Swastik Mangal Parisar, Mahatma Jyotiba Phule Chowk, Shahpur, Dist. Burhanpur (M.P.) 450445",
            helplineNumbers = listOf("9827391061", "9425085379", "9300142171")
        )

        val DEFAULT_OFFICIAL_FEED = listOf(
            KarmaFeedPost(
                id = "seed-feed-1",
                titleHi = "क्षत्रिय राजपूत एकता सम्मेलन — 13 दिसंबर 2026 (आमंत्रण)",
                titleEn = "Kshatriya Rajput Ekta Sammelan — 13 Dec 2026 Invitation",
                bodyHi = "जयतु सूर्य पुंज जन कल्याण बहुआयामी संस्था, शाहपुर एवं क्षत्रिय राजपूत एकता मंच, जिला- बुरहानपुर के संयुक्त तत्वावधान में मेधावी छात्र सम्मान, विवाह योग्य युवक-युवती परिचय सम्मेलन एवं समाज गौरव सम्मान समारोह का भव्य आयोजन 13 दिसंबर 2026 को शाहपुर में आयोजित किया जा रहा है। देश के विभिन्न राज्यों से पंजीयन आमंत्रित हैं।",
                bodyEn = "Organized jointly by Jayatu Surya Punj Sanstha, Shahpur & Kshatriya Rajput Ekta Manch, Burhanpur: Meritorious Student Awards (75%+ in 10th/12th), Matrimonial Parichay Sammelan, and Samaj Gaurav Honour on Sunday, 13 December 2026 at Swastik Mangal Parisar, Shahpur.",
                drawableKey = "media_sammelan_poster",
                tag = FeedTag.EVENT,
                location = "स्वास्तिक मंगल परिसर, शाहपुर",
                pinned = true,
                authorName = "महेश सिंह सूर्यकांत सिंह चौहान",
                createdAt = "2026-11-20T10:00:00+05:30"
            ),
            KarmaFeedPost(
                id = "seed-feed-2",
                titleHi = "तैयारी बैठक एवं पंजीयन अभियान — बुरहानपुर व शाहपुर मंडल",
                titleEn = "Preparation Meeting & Registration Drive — Burhanpur & Shahpur",
                bodyHi = "सम्मेलन की रूपरेखा, मंच व्यवस्था, अतिथि सत्कार एवं परिचय पुस्तिका/डिजिटल डायरेक्टरी के लिए प्रमुख कार्यकर्ताओं की बैठक संपन्न हुई। समाजजनों से अनुरोध है कि अधिक से अधिक युवक-युवतियों व मेधावी विद्यार्थियों का पंजीयन फॉर्म टैब से भरें।",
                bodyEn = "Key coordinators met to finalize stage setup, hospitality, and the digital matrimonial directory. Families are encouraged to submit profiles and meritorious student nominations via the Forms tab.",
                drawableKey = "media_sammelan_flyer",
                tag = FeedTag.MEETING,
                location = "सूर्य निकेतन, शाहपुर",
                pinned = false,
                authorName = "आयोजन समिति, शाहपुर",
                createdAt = "2026-11-25T16:30:00+05:30"
            )
        )

        private fun timestampToIso(ts: Timestamp?): String {
            val date = ts?.toDate() ?: Date()
            val sdf = SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ss'Z'", Locale.US)
            sdf.timeZone = TimeZone.getTimeZone("UTC")
            return sdf.format(date)
        }
    }

    private fun requireUserId(): String {
        return Firebase.auth.currentUser?.uid?.takeIf { it.isNotBlank() }
            ?: throw IllegalStateException("User must be signed in before accessing Firestore.")
    }

    fun getSavedLanguage(): Language {
        return if (prefs.getString("lang", "hi") == "en") Language.EN else Language.HI
    }

    fun saveLanguageLocally(language: Language) {
        prefs.edit().putString("lang", if (language == Language.EN) "en" else "hi").apply()
    }

    /**
     * Compresses a picked photo/screenshot/QR into a compact JPEG data URI safe for Firestore (<340KB).
     */
    suspend fun encodePickedImageToDataUri(uri: Uri): Result<String> = withContext(Dispatchers.IO) {
        try {
            val resolver = context.contentResolver
            val boundsOpts = BitmapFactory.Options().apply { inJustDecodeBounds = true }
            resolver.openInputStream(uri)?.use { BitmapFactory.decodeStream(it, null, boundsOpts) }

            val srcW = boundsOpts.outWidth.coerceAtLeast(1)
            val srcH = boundsOpts.outHeight.coerceAtLeast(1)
            var sampleSize = 1
            val targetMax = 560
            while (max(srcW / sampleSize, srcH / sampleSize) > targetMax * 2) {
                sampleSize *= 2
            }

            val decodeOpts = BitmapFactory.Options().apply { inSampleSize = sampleSize }
            val decoded = resolver.openInputStream(uri)?.use {
                BitmapFactory.decodeStream(it, null, decodeOpts)
            } ?: return@withContext Result.failure(IllegalArgumentException("Could not read selected image."))

            val scale = minOf(1f, targetMax.toFloat() / max(decoded.width, decoded.height).toFloat())
            val scaled = if (scale < 1f) {
                Bitmap.createScaledBitmap(
                    decoded,
                    (decoded.width * scale).toInt().coerceAtLeast(1),
                    (decoded.height * scale).toInt().coerceAtLeast(1),
                    true
                ).also { if (it !== decoded) decoded.recycle() }
            } else {
                decoded
            }

            var quality = 70
            var dataUri = ""
            while (quality >= 30) {
                val out = ByteArrayOutputStream()
                scaled.compress(Bitmap.CompressFormat.JPEG, quality, out)
                val b64 = Base64.encodeToString(out.toByteArray(), Base64.NO_WRAP)
                dataUri = "data:image/jpeg;base64,$b64"
                if (dataUri.length <= MAX_MEDIA_DATA_URI_LEN) break
                quality -= 15
            }
            scaled.recycle()

            if (dataUri.length > MAX_MEDIA_DATA_URI_LEN) {
                Result.failure(IllegalArgumentException("Image is too large even after compression."))
            } else {
                Result.success(dataUri)
            }
        } catch (e: CancellationException) {
            throw e
        } catch (e: Exception) {
            Log.e(TAG, "Image encoding failed", e)
            Result.failure(e)
        }
    }

    /**
     * Compresses a live camera Bitmap into a compact JPEG data URI safe for Firestore (<340KB).
     */
    suspend fun encodeBitmapToDataUri(bitmap: Bitmap): Result<String> = withContext(Dispatchers.IO) {
        try {
            val targetMax = 560
            val scale = minOf(1f, targetMax.toFloat() / max(bitmap.width, bitmap.height).toFloat())
            val scaled = if (scale < 1f) {
                Bitmap.createScaledBitmap(
                    bitmap,
                    (bitmap.width * scale).toInt().coerceAtLeast(1),
                    (bitmap.height * scale).toInt().coerceAtLeast(1),
                    true
                )
            } else {
                bitmap
            }

            var quality = 75
            var dataUri = ""
            while (quality >= 30) {
                val out = ByteArrayOutputStream()
                scaled.compress(Bitmap.CompressFormat.JPEG, quality, out)
                val b64 = Base64.encodeToString(out.toByteArray(), Base64.NO_WRAP)
                dataUri = "data:image/jpeg;base64,$b64"
                if (dataUri.length <= MAX_MEDIA_DATA_URI_LEN) break
                quality -= 15
            }
            if (scaled !== bitmap) {
                scaled.recycle()
            }

            if (dataUri.length > MAX_MEDIA_DATA_URI_LEN) {
                Result.failure(IllegalArgumentException("Captured photo is too large even after compression."))
            } else {
                Result.success(dataUri)
            }
        } catch (e: CancellationException) {
            throw e
        } catch (e: Exception) {
            Log.e(TAG, "Bitmap encoding failed", e)
            Result.failure(e)
        }
    }

    private data class ResolvedRoleSpec(
        val role: UserRole,
        val assignedSegments: List<String>,
        val segmentRoles: Map<String, String>,
        val staffPermissions: List<String>,
        val fromRoleAssignmentDoc: Boolean
    )

    /**
     * Ensures the authenticated user's profile document exists in `users/{uid}` and stays synced
     * with `roleAssignments/{email}` when added as Staff or Admin.
     */
    suspend fun ensureUserProfile(firebaseUser: FirebaseUser): Result<UserProfile> {
        val uid = firebaseUser.uid
        val email = firebaseUser.email?.trim()?.lowercase(Locale.ROOT)
            ?: return Result.failure(IllegalStateException("Google account has no email address."))
        val path = "users/$uid"

        return try {
            val userRef = db.collection("users").document(uid)
            val snap = userRef.get().await()

            if (!snap.exists()) {
                val resolved = resolveInitialRole(email)
                val photoUrl = firebaseUser.photoUrl?.toString()?.takeIf {
                    (it.startsWith("https://") || it.startsWith("http://")) && it.length <= 1000
                }
                val displayName = firebaseUser.displayName?.trim()?.takeIf { it.isNotEmpty() }
                    ?: email.substringBefore("@").take(100)
                val lang = getSavedLanguage()

                val payload = mapOf<String, Any?>(
                    "uid" to uid,
                    "email" to email,
                    "displayName" to displayName.take(100),
                    "photoURL" to photoUrl,
                    "role" to resolved.role.toFirestoreString(),
                    "assignedSegments" to resolved.assignedSegments,
                    "segmentRoles" to resolved.segmentRoles,
                    "staffPermissions" to resolved.staffPermissions,
                    "karmaDirectoryPaid" to false,
                    "language" to lang.toFirestoreString(),
                    "createdAt" to FieldValue.serverTimestamp()
                ).filterValues { it != null }

                userRef.set(payload).await()
                val created = userRef.get().await()
                val profile = created.toUserProfile() ?: UserProfile(
                    uid = uid,
                    email = email,
                    displayName = displayName,
                    photoUrl = photoUrl,
                    role = resolved.role,
                    assignedSegments = resolved.assignedSegments,
                    segmentRoles = resolved.segmentRoles,
                    staffPermissions = resolved.staffPermissions,
                    karmaDirectoryPaid = false,
                    language = lang,
                    createdAt = timestampToIso(null)
                )
                if (isMasterAdminEmail(email)) {
                    seedInitialDataIfEmpty()
                }
                Result.success(profile)
            } else {
                var existing = snap.toUserProfile()
                    ?: return Result.failure(IllegalStateException("Malformed user profile document."))

                if (isMasterAdminEmail(email) && existing.role != UserRole.MASTER_ADMIN) {
                    runCatching {
                        userRef.update(
                            mapOf(
                                "role" to "master_admin",
                                "assignedSegments" to listOf("all")
                            )
                        ).await()
                        existing = existing.copy(role = UserRole.MASTER_ADMIN, assignedSegments = listOf("all"))
                    }
                } else if (!isMasterAdminEmail(email)) {
                    // Sync with roleAssignments/{email} if an Admin/Master Admin added or updated this email
                    runCatching {
                        val resolved = resolveInitialRole(email)
                        if (resolved.fromRoleAssignmentDoc && (
                                existing.role != resolved.role ||
                                    existing.assignedSegments != resolved.assignedSegments ||
                                    existing.segmentRoles != resolved.segmentRoles ||
                                    existing.staffPermissions != resolved.staffPermissions
                                )
                        ) {
                            userRef.update(
                                mapOf(
                                    "role" to resolved.role.toFirestoreString(),
                                    "assignedSegments" to resolved.assignedSegments,
                                    "segmentRoles" to resolved.segmentRoles,
                                    "staffPermissions" to resolved.staffPermissions
                                )
                            ).await()
                            existing = existing.copy(
                                role = resolved.role,
                                assignedSegments = resolved.assignedSegments,
                                segmentRoles = resolved.segmentRoles,
                                staffPermissions = resolved.staffPermissions
                            )
                        }
                    }
                }
                if (isMasterAdminEmail(email)) {
                    seedInitialDataIfEmpty()
                }
                Result.success(existing)
            }
        } catch (e: CancellationException) {
            throw e
        } catch (e: Exception) {
            FirestoreErrorHandler.handleFirestoreError(e, OperationType.WRITE, path)
            Result.failure(e)
        }
    }

    @Suppress("UNCHECKED_CAST")
    private suspend fun resolveInitialRole(email: String): ResolvedRoleSpec {
        if (isMasterAdminEmail(email)) {
            return ResolvedRoleSpec(
                role = UserRole.MASTER_ADMIN,
                assignedSegments = listOf("all"),
                segmentRoles = emptyMap(),
                staffPermissions = emptyList(),
                fromRoleAssignmentDoc = false
            )
        }
        return try {
            val snap = db.collection("roleAssignments").document(email).get().await()
            if (snap.exists()) {
                val role = parseUserRole(snap.getString("role"))
                val segments = (snap.get("assignedSegments") as? List<*>)
                    ?.mapNotNull { it as? String }
                    ?.take(20)
                    ?: emptyList()
                val rawMap = snap.get("segmentRoles") as? Map<*, *>
                val segmentRoles = rawMap
                    ?.mapNotNull { (k, v) ->
                        val key = k as? String ?: return@mapNotNull null
                        val value = v as? String ?: return@mapNotNull null
                        key to value
                    }
                    ?.toMap()
                    ?: emptyMap()
                val permissions = (snap.get("staffPermissions") as? List<*>)
                    ?.mapNotNull { it as? String }
                    ?.take(20)
                    ?: emptyList()
                ResolvedRoleSpec(
                    role = role,
                    assignedSegments = segments,
                    segmentRoles = segmentRoles,
                    staffPermissions = permissions,
                    fromRoleAssignmentDoc = true
                )
            } else {
                ResolvedRoleSpec(
                    role = UserRole.USER,
                    assignedSegments = emptyList(),
                    segmentRoles = emptyMap(),
                    staffPermissions = emptyList(),
                    fromRoleAssignmentDoc = false
                )
            }
        } catch (e: CancellationException) {
            throw e
        } catch (e: Exception) {
            ResolvedRoleSpec(
                role = UserRole.USER,
                assignedSegments = emptyList(),
                segmentRoles = emptyMap(),
                staffPermissions = emptyList(),
                fromRoleAssignmentDoc = false
            )
        }
    }

    private suspend fun seedInitialDataIfEmpty() {
        runCatching {
            val configRef = db.collection("appConfig").document("karma")
            val configSnap = configRef.get().await()
            if (!configSnap.exists()) {
                configRef.set(
                    mapOf(
                        "upiId" to DEFAULT_CONFIG.upiId,
                        "upiName" to DEFAULT_CONFIG.upiName,
                        "directoryFeeInr" to DEFAULT_CONFIG.directoryFeeInr,
                        "eventDateIso" to DEFAULT_CONFIG.eventDateIso,
                        "venueHi" to DEFAULT_CONFIG.venueHi,
                        "venueEn" to DEFAULT_CONFIG.venueEn,
                        "helplineNumbers" to DEFAULT_CONFIG.helplineNumbers,
                        "updatedAt" to FieldValue.serverTimestamp()
                    )
                ).await()
            }

            val feedSnap = db.collection("karmaFeed").limit(1).get().await()
            if (feedSnap.isEmpty) {
                DEFAULT_OFFICIAL_FEED.forEach { post ->
                    val payload = mapOf<String, Any?>(
                        "titleHi" to post.titleHi,
                        "titleEn" to post.titleEn,
                        "bodyHi" to post.bodyHi,
                        "bodyEn" to post.bodyEn,
                        "drawableKey" to post.drawableKey,
                        "tag" to post.tag.toFirestoreString(),
                        "location" to post.location,
                        "pinned" to post.pinned,
                        "authorName" to post.authorName,
                        "createdAt" to FieldValue.serverTimestamp()
                    ).filterValues { it != null }
                    db.collection("karmaFeed").document(post.id).set(payload).await()
                }
            }
        }.onFailure { err ->
            Log.w(TAG, "Seed check skipped: ${err.message}")
        }
    }

    // =========================================================================
    // Real-time Snapshot Flows (Auth-Gated & Query-Aligned with firestore.rules)
    // =========================================================================

    fun observeUserProfile(uid: String): Flow<UserProfile?> {
        require(uid.isNotBlank()) { "uid must not be blank" }
        return db.collection("users").document(uid)
            .snapshots()
            .map { snapshot -> snapshot.toUserProfile() }
    }

    fun observeConfig(): Flow<AppKarmaConfig> {
        requireUserId()
        return db.collection("appConfig").document("karma")
            .snapshots()
            .map { snapshot -> snapshot.toAppKarmaConfig() ?: DEFAULT_CONFIG }
    }

    fun observeFeed(): Flow<List<KarmaFeedPost>> {
        requireUserId()
        return db.collection("karmaFeed")
            .snapshots()
            .map { snapshot ->
                val list = snapshot.documents.mapNotNull { it.toKarmaFeedPost() }
                if (list.isEmpty()) DEFAULT_OFFICIAL_FEED else list
            }
    }

    fun observeVideos(uid: String, isKarmaAdmin: Boolean): Flow<List<KarmaVideo>> {
        require(uid.isNotBlank()) { "uid must not be blank" }
        return if (isKarmaAdmin) {
            db.collection("karmaVideos")
                .snapshots()
                .map { snap -> snap.documents.mapNotNull { it.toKarmaVideo() } }
        } else {
            val approvedFlow = db.collection("karmaVideos")
                .whereEqualTo("status", "approved")
                .snapshots()
                .map { snap -> snap.documents.mapNotNull { it.toKarmaVideo() } }
            val ownFlow = db.collection("karmaVideos")
                .whereEqualTo("uploadedByUid", uid)
                .snapshots()
                .map { snap -> snap.documents.mapNotNull { it.toKarmaVideo() } }
            combine(approvedFlow, ownFlow) { approved, own ->
                (approved + own).associateBy { it.id }.values.toList()
            }
        }
    }

    fun observeSubmissions(
        uid: String,
        isKarmaAdmin: Boolean,
        isDirectoryPaid: Boolean
    ): Flow<List<KarmaSubmission>> {
        require(uid.isNotBlank()) { "uid must not be blank" }
        return when {
            isKarmaAdmin -> {
                db.collection("karmaSubmissions")
                    .snapshots()
                    .map { snap -> snap.documents.mapNotNull { it.toKarmaSubmission() } }
            }
            isDirectoryPaid -> {
                val ownFlow = db.collection("karmaSubmissions")
                    .whereEqualTo("submittedByUid", uid)
                    .snapshots()
                    .map { snap -> snap.documents.mapNotNull { it.toKarmaSubmission() } }
                val directoryFlow = db.collection("karmaSubmissions")
                    .whereEqualTo("formType", "matrimonial")
                    .whereEqualTo("status", "approved")
                    .snapshots()
                    .map { snap -> snap.documents.mapNotNull { it.toKarmaSubmission() } }
                combine(ownFlow, directoryFlow) { own, dir ->
                    (own + dir).associateBy { it.id }.values.toList()
                }
            }
            else -> {
                db.collection("karmaSubmissions")
                    .whereEqualTo("submittedByUid", uid)
                    .snapshots()
                    .map { snap -> snap.documents.mapNotNull { it.toKarmaSubmission() } }
            }
        }
    }

    fun observePayments(uid: String, isKarmaAdmin: Boolean): Flow<List<KarmaPayment>> {
        require(uid.isNotBlank()) { "uid must not be blank" }
        val query = if (isKarmaAdmin) {
            db.collection("karmaPayments")
        } else {
            db.collection("karmaPayments").whereEqualTo("uid", uid)
        }
        return query.snapshots()
            .map { snap -> snap.documents.mapNotNull { it.toKarmaPayment() } }
    }

    fun observeRoleAssignments(canManageStaff: Boolean): Flow<List<AdminRoleAssignment>> {
        if (!canManageStaff) return flowOf(emptyList())
        requireUserId()
        return db.collection("roleAssignments")
            .snapshots()
            .map { snap -> snap.documents.mapNotNull { it.toRoleAssignment() } }
    }

    fun observeStaffAttendance(
        uid: String,
        isAnyAdmin: Boolean,
        isStaff: Boolean
    ): Flow<List<StaffAttendanceRecord>> {
        require(uid.isNotBlank()) { "uid must not be blank" }
        return when {
            isAnyAdmin -> {
                db.collection("staffAttendance")
                    .snapshots()
                    .map { snap -> snap.documents.mapNotNull { it.toStaffAttendanceRecord() } }
            }
            isStaff -> {
                db.collection("staffAttendance")
                    .whereEqualTo("uid", uid)
                    .snapshots()
                    .map { snap -> snap.documents.mapNotNull { it.toStaffAttendanceRecord() } }
            }
            else -> flowOf(emptyList())
        }
    }

    // =========================================================================
    // Write Mutations (Fail-fast Auth, Validated, Structured Error Handling)
    // =========================================================================

    suspend fun updateUserLanguage(language: Language): Result<Unit> {
        val uid = runCatching { requireUserId() }.getOrElse { return Result.failure(it) }
        val path = "users/$uid"
        return try {
            saveLanguageLocally(language)
            db.collection("users").document(uid)
                .update(mapOf("language" to language.toFirestoreString()))
                .await()
            Result.success(Unit)
        } catch (e: CancellationException) {
            throw e
        } catch (e: Exception) {
            FirestoreErrorHandler.handleFirestoreError(e, OperationType.UPDATE, path)
            Result.failure(e)
        }
    }

    suspend fun createFeedPost(
        titleHi: String,
        titleEn: String,
        bodyHi: String,
        bodyEn: String,
        tag: FeedTag,
        location: String?,
        pinned: Boolean,
        imageUrl: String?,
        authorName: String
    ): Result<Unit> {
        val path = "karmaFeed"
        return try {
            requireUserId()
            val cleanTitleHi = titleHi.trim().take(200)
            val cleanBodyHi = bodyHi.trim().take(5000)
            require(cleanTitleHi.isNotEmpty()) { "Hindi title is required." }
            require(cleanBodyHi.isNotEmpty()) { "Hindi body is required." }

            val payload = mapOf<String, Any?>(
                "titleHi" to cleanTitleHi,
                "titleEn" to titleEn.trim().ifEmpty { cleanTitleHi }.take(200),
                "bodyHi" to cleanBodyHi,
                "bodyEn" to bodyEn.trim().ifEmpty { cleanBodyHi }.take(5000),
                "imageUrl" to imageUrl?.trim()?.takeIf { it.isNotEmpty() },
                "tag" to tag.toFirestoreString(),
                "location" to location?.trim()?.takeIf { it.isNotEmpty() }?.take(200),
                "pinned" to pinned,
                "authorName" to authorName.trim().ifEmpty { "Admin" }.take(100),
                "createdAt" to FieldValue.serverTimestamp()
            ).filterValues { it != null }

            db.collection("karmaFeed").add(payload).await()
            Result.success(Unit)
        } catch (e: CancellationException) {
            throw e
        } catch (e: Exception) {
            FirestoreErrorHandler.handleFirestoreError(e, OperationType.CREATE, path)
            Result.failure(e)
        }
    }

    suspend fun submitVideo(
        title: String,
        description: String,
        videoUrl: String,
        sourceType: VideoSourceType,
        withEventFrame: Boolean,
        user: UserProfile,
        isKarmaAdmin: Boolean
    ): Result<Unit> {
        val path = "karmaVideos"
        return try {
            val uid = requireUserId()
            val cleanTitle = title.trim().take(200)
            val cleanUrl = videoUrl.trim()
            require(cleanTitle.isNotEmpty()) { "Video title is required." }
            require(
                cleanUrl.length in 8..2000 &&
                    (cleanUrl.startsWith("https://") || cleanUrl.startsWith("http://"))
            ) { "Please enter a valid http:// or https:// video URL." }

            val status = if (isKarmaAdmin) ModerationStatus.APPROVED else ModerationStatus.PENDING
            val uploaderRole = if (isKarmaAdmin) UserRole.ADMIN else UserRole.USER

            val payload = mapOf<String, Any>(
                "title" to cleanTitle,
                "description" to description.trim().take(2000),
                "videoUrl" to cleanUrl,
                "sourceType" to sourceType.toFirestoreString(),
                "withEventFrame" to withEventFrame,
                "uploadedByUid" to uid,
                "uploadedByName" to user.displayName.trim().ifEmpty { "Member" }.take(100),
                "uploaderRole" to uploaderRole.toFirestoreString(),
                "status" to status.toFirestoreString(),
                "createdAt" to FieldValue.serverTimestamp()
            )
            db.collection("karmaVideos").add(payload).await()
            Result.success(Unit)
        } catch (e: CancellationException) {
            throw e
        } catch (e: Exception) {
            FirestoreErrorHandler.handleFirestoreError(e, OperationType.CREATE, path)
            Result.failure(e)
        }
    }

    suspend fun moderateVideo(id: String, status: ModerationStatus): Result<Unit> {
        val path = "karmaVideos/$id"
        return try {
            requireUserId()
            db.collection("karmaVideos").document(id)
                .update(mapOf("status" to status.toFirestoreString()))
                .await()
            Result.success(Unit)
        } catch (e: CancellationException) {
            throw e
        } catch (e: Exception) {
            FirestoreErrorHandler.handleFirestoreError(e, OperationType.UPDATE, path)
            Result.failure(e)
        }
    }

    suspend fun submitForm(
        formType: SubmissionType,
        user: UserProfile,
        matrimonial: MatrimonialDetails? = null,
        studentAward: StudentAwardDetails? = null,
        samajGaurav: SamajGauravDetails? = null,
        enquiry: GeneralEnquiryDetails? = null
    ): Result<String> {
        val path = "karmaSubmissions"
        return try {
            val uid = requireUserId()
            val email = Firebase.auth.currentUser?.email?.trim()?.lowercase(Locale.ROOT)
                ?: user.email.trim().lowercase(Locale.ROOT)
            val prefix = when (formType) {
                SubmissionType.MATRIMONIAL -> "JSP-MAT"
                SubmissionType.MERITORIOUS_STUDENT -> "JSP-EDU"
                SubmissionType.SAMAJ_GAURAV -> "JSP-GRV"
                SubmissionType.ENQUIRY -> "JSP-ENQ"
            }
            val refCode = "$prefix-${Random.nextInt(1000, 9999)}"

            val payload = mutableMapOf<String, Any>(
                "refCode" to refCode,
                "formType" to formType.toFirestoreString(),
                "submittedByUid" to uid,
                "submittedByEmail" to email,
                "submittedByName" to user.displayName.trim().ifEmpty { "Member" }.take(100),
                "status" to "pending",
                "createdAt" to FieldValue.serverTimestamp()
            )

            when (formType) {
                SubmissionType.MATRIMONIAL -> {
                    val m = requireNotNull(matrimonial) { "Matrimonial details required" }
                    payload["matrimonial"] = mapOf<String, Any?>(
                        "submittedByRelation" to m.submittedByRelation.toFirestoreString(),
                        "gender" to m.gender.toFirestoreString(),
                        "candidateName" to m.candidateName.trim().take(120),
                        "dobOrAge" to m.dobOrAge.trim().take(80),
                        "height" to m.height.trim().take(40),
                        "education" to m.education.trim().take(200),
                        "occupation" to m.occupation.trim().take(200),
                        "gotraOrKul" to m.gotraOrKul.trim().take(120),
                        "fatherName" to m.fatherName.trim().take(120),
                        "motherName" to m.motherName.trim().take(120),
                        "cityState" to m.cityState.trim().take(150),
                        "contactPhone" to m.contactPhone.trim().take(30),
                        "about" to m.about?.trim()?.takeIf { it.isNotEmpty() }?.take(2000),
                        "photoUrl" to m.photoUrl?.trim()?.takeIf { it.isNotEmpty() }
                    ).filterValues { it != null }
                }
                SubmissionType.MERITORIOUS_STUDENT -> {
                    val s = requireNotNull(studentAward) { "Student details required" }
                    payload["studentAward"] = mapOf<String, Any?>(
                        "studentName" to s.studentName.trim().take(120),
                        "className" to s.className.toFirestoreString(),
                        "percentage" to s.percentage.coerceIn(0.0, 100.0),
                        "schoolName" to s.schoolName.trim().take(200),
                        "district" to s.district.trim().take(120),
                        "parentName" to s.parentName.trim().take(120),
                        "contactPhone" to s.contactPhone.trim().take(30),
                        "marksheetUrl" to s.marksheetUrl?.trim()?.takeIf { it.isNotEmpty() }
                    ).filterValues { it != null }
                }
                SubmissionType.SAMAJ_GAURAV -> {
                    val g = requireNotNull(samajGaurav) { "Samaj Gaurav details required" }
                    payload["samajGaurav"] = mapOf<String, Any>(
                        "nomineeName" to g.nomineeName.trim().take(120),
                        "field" to g.field.trim().take(150),
                        "district" to g.district.trim().take(120),
                        "achievements" to g.achievements.trim().take(3000),
                        "contactPhone" to g.contactPhone.trim().take(30)
                    )
                }
                SubmissionType.ENQUIRY -> {
                    val e = requireNotNull(enquiry) { "Enquiry details required" }
                    payload["enquiry"] = mapOf<String, Any>(
                        "fullName" to e.fullName.trim().take(120),
                        "phone" to e.phone.trim().take(30),
                        "city" to e.city.trim().take(120),
                        "interest" to e.interest.trim().take(200),
                        "message" to e.message.trim().take(3000)
                    )
                }
            }

            db.collection("karmaSubmissions").add(payload).await()
            Result.success(refCode)
        } catch (e: CancellationException) {
            throw e
        } catch (e: Exception) {
            FirestoreErrorHandler.handleFirestoreError(e, OperationType.CREATE, path)
            Result.failure(e)
        }
    }

    suspend fun moderateSubmission(
        id: String,
        status: ModerationStatus,
        adminNote: String? = null
    ): Result<Unit> {
        val path = "karmaSubmissions/$id"
        return try {
            requireUserId()
            val updates = mutableMapOf<String, Any>(
                "status" to status.toFirestoreString()
            )
            adminNote?.trim()?.takeIf { it.isNotEmpty() }?.let {
                updates["adminNote"] = it.take(1000)
            }
            db.collection("karmaSubmissions").document(id).update(updates).await()
            Result.success(Unit)
        } catch (e: CancellationException) {
            throw e
        } catch (e: Exception) {
            FirestoreErrorHandler.handleFirestoreError(e, OperationType.UPDATE, path)
            Result.failure(e)
        }
    }

    suspend fun submitPayment(
        user: UserProfile,
        amount: Int,
        utrNumber: String,
        screenshotUrl: String
    ): Result<Unit> {
        val path = "karmaPayments"
        return try {
            val uid = requireUserId()
            val email = Firebase.auth.currentUser?.email?.trim()?.lowercase(Locale.ROOT)
                ?: user.email.trim().lowercase(Locale.ROOT)
            val cleanUtr = utrNumber.trim().take(100)
            require(cleanUtr.isNotEmpty()) { "UTR number is required." }
            require(amount in 1..1_000_000) { "Amount must be between 1 and 1,000,000." }
            require(screenshotUrl.isNotBlank()) { "Payment screenshot is required." }

            val payload = mapOf<String, Any>(
                "uid" to uid,
                "userEmail" to email,
                "userName" to user.displayName.trim().ifEmpty { "Member" }.take(100),
                "amount" to amount,
                "utrNumber" to cleanUtr,
                "screenshotUrl" to screenshotUrl,
                "status" to "pending",
                "createdAt" to FieldValue.serverTimestamp()
            )
            db.collection("karmaPayments").add(payload).await()
            Result.success(Unit)
        } catch (e: CancellationException) {
            throw e
        } catch (e: Exception) {
            FirestoreErrorHandler.handleFirestoreError(e, OperationType.CREATE, path)
            Result.failure(e)
        }
    }

    suspend fun verifyPayment(
        paymentId: String,
        payerUid: String,
        status: ModerationStatus,
        adminNote: String? = null
    ): Result<Unit> {
        val path = "karmaPayments/$paymentId"
        return try {
            requireUserId()
            val batch = db.batch()
            val payRef = db.collection("karmaPayments").document(paymentId)
            val payUpdates = mutableMapOf<String, Any>(
                "status" to status.toFirestoreString(),
                "reviewedAt" to FieldValue.serverTimestamp()
            )
            adminNote?.trim()?.takeIf { it.isNotEmpty() }?.let {
                payUpdates["adminNote"] = it.take(1000)
            }
            batch.update(payRef, payUpdates)

            if (status == ModerationStatus.APPROVED && payerUid.isNotBlank()) {
                val userRef = db.collection("users").document(payerUid)
                batch.update(userRef, mapOf("karmaDirectoryPaid" to true))
            }
            batch.commit().await()
            Result.success(Unit)
        } catch (e: CancellationException) {
            throw e
        } catch (e: Exception) {
            FirestoreErrorHandler.handleFirestoreError(e, OperationType.UPDATE, path)
            Result.failure(e)
        }
    }

    suspend fun updateConfig(
        current: AppKarmaConfig,
        upiId: String,
        directoryFeeInr: Int,
        qrImageUrl: String?
    ): Result<Unit> {
        val path = "appConfig/karma"
        return try {
            requireUserId()
            val cleanUpi = upiId.trim().take(120)
            require(cleanUpi.isNotEmpty()) { "UPI ID is required." }
            val resolvedQr = qrImageUrl ?: current.qrImageUrl

            val payload = mapOf<String, Any?>(
                "upiId" to cleanUpi,
                "upiName" to current.upiName.take(150),
                "qrImageUrl" to resolvedQr?.takeIf { it.isNotBlank() },
                "directoryFeeInr" to directoryFeeInr.coerceIn(1, 1_000_000),
                "eventDateIso" to current.eventDateIso.take(40),
                "venueHi" to current.venueHi.take(300),
                "venueEn" to current.venueEn.take(300),
                "helplineNumbers" to current.helplineNumbers.take(10),
                "updatedAt" to FieldValue.serverTimestamp()
            ).filterValues { it != null }

            db.collection("appConfig").document("karma")
                .set(payload, SetOptions.merge())
                .await()
            Result.success(Unit)
        } catch (e: CancellationException) {
            throw e
        } catch (e: Exception) {
            FirestoreErrorHandler.handleFirestoreError(e, OperationType.WRITE, path)
            Result.failure(e)
        }
    }

    suspend fun saveRoleAssignment(
        email: String,
        role: UserRole,
        assignedSegments: List<String>,
        segmentRoles: Map<String, String> = emptyMap(),
        staffPermissions: List<String> = emptyList()
    ): Result<Unit> {
        val normalized = email.trim().lowercase(Locale.ROOT)
        val path = "roleAssignments/$normalized"
        return try {
            requireUserId()
            require(normalized.contains("@") && normalized.length <= 254) { "Invalid email address." }

            val cleanSegments = assignedSegments
                .map { it.trim() }
                .filter { it.isNotEmpty() }
                .distinct()
                .take(20)
            val cleanSegmentRoles = segmentRoles
                .entries
                .take(20)
                .associate { (k, v) -> k.trim().take(60) to v.trim().take(120) }
                .filter { (k, v) -> k.isNotEmpty() && v.isNotEmpty() }
            val cleanPermissions = staffPermissions
                .map { it.trim() }
                .filter { it.isNotEmpty() }
                .distinct()
                .take(20)

            val payload = mapOf<String, Any>(
                "email" to normalized,
                "role" to role.toFirestoreString(),
                "assignedSegments" to cleanSegments,
                "segmentRoles" to cleanSegmentRoles,
                "staffPermissions" to cleanPermissions,
                "updatedAt" to FieldValue.serverTimestamp()
            )
            db.collection("roleAssignments").document(normalized).set(payload).await()

            // Also sync existing user profile if they have already signed in
            runCatching {
                val matchingUsers = db.collection("users")
                    .whereEqualTo("email", normalized)
                    .get()
                    .await()
                for (doc in matchingUsers.documents) {
                    doc.reference.update(
                        mapOf(
                            "role" to role.toFirestoreString(),
                            "assignedSegments" to cleanSegments,
                            "segmentRoles" to cleanSegmentRoles,
                            "staffPermissions" to cleanPermissions
                        )
                    ).await()
                }
            }
            Result.success(Unit)
        } catch (e: CancellationException) {
            throw e
        } catch (e: Exception) {
            FirestoreErrorHandler.handleFirestoreError(e, OperationType.WRITE, path)
            Result.failure(e)
        }
    }

    suspend fun deleteRoleAssignment(email: String): Result<Unit> {
        val normalized = email.trim().lowercase(Locale.ROOT)
        val path = "roleAssignments/$normalized"
        return try {
            requireUserId()
            db.collection("roleAssignments").document(normalized).delete().await()

            if (!isMasterAdminEmail(normalized)) {
                runCatching {
                    val matchingUsers = db.collection("users")
                        .whereEqualTo("email", normalized)
                        .get()
                        .await()
                    for (doc in matchingUsers.documents) {
                        doc.reference.update(
                            mapOf(
                                "role" to "user",
                                "assignedSegments" to emptyList<String>(),
                                "segmentRoles" to emptyMap<String, String>(),
                                "staffPermissions" to emptyList<String>()
                            )
                        ).await()
                    }
                }
            }
            Result.success(Unit)
        } catch (e: CancellationException) {
            throw e
        } catch (e: Exception) {
            FirestoreErrorHandler.handleFirestoreError(e, OperationType.DELETE, path)
            Result.failure(e)
        }
    }

    suspend fun submitStaffAttendance(
        user: UserProfile,
        segmentId: String,
        segmentName: String,
        roleInSegment: String,
        attendanceType: AttendanceType,
        latitude: Double,
        longitude: Double,
        accuracyMeters: Double,
        locationAddress: String,
        photoDataUri: String,
        notes: String?
    ): Result<Unit> {
        val path = "staffAttendance"
        return try {
            val uid = requireUserId()
            val email = Firebase.auth.currentUser?.email?.trim()?.lowercase(Locale.ROOT)
                ?: user.email.trim().lowercase(Locale.ROOT)
            require(segmentId.isNotBlank()) { "Please select an assigned segment." }
            require(photoDataUri.isNotBlank()) { "Real-time attendance photo is required." }
            require(latitude in -90.0..90.0 && longitude in -180.0..180.0) { "Valid GPS coordinates are required." }

            val payload = mapOf<String, Any?>(
                "uid" to uid,
                "staffEmail" to email,
                "staffName" to user.displayName.trim().ifEmpty { "Staff Member" }.take(100),
                "segmentId" to segmentId.trim().take(60),
                "segmentName" to segmentName.trim().ifEmpty { segmentId }.take(150),
                "roleInSegment" to roleInSegment.trim().ifEmpty { "Staff" }.take(120),
                "attendanceType" to attendanceType.toFirestoreString(),
                "latitude" to latitude,
                "longitude" to longitude,
                "accuracyMeters" to accuracyMeters.coerceIn(0.0, 50_000.0),
                "locationAddress" to locationAddress.trim().take(300),
                "photoUrl" to photoDataUri,
                "notes" to notes?.trim()?.takeIf { it.isNotEmpty() }?.take(500),
                "createdAt" to FieldValue.serverTimestamp()
            ).filterValues { it != null }

            db.collection("staffAttendance").add(payload).await()
            Result.success(Unit)
        } catch (e: CancellationException) {
            throw e
        } catch (e: Exception) {
            FirestoreErrorHandler.handleFirestoreError(e, OperationType.CREATE, path)
            Result.failure(e)
        }
    }

    suspend fun completeUserOnboarding(
        displayName: String,
        phone: String,
        state: String,
        district: String,
        city: String,
        fullAddress: String,
        interestedSegment: String
    ): Result<Unit> {
        val uid = Firebase.auth.currentUser?.uid
            ?: return Result.failure(IllegalStateException("User not authenticated."))
        val path = "users/$uid"
        return try {
            val payload = mapOf<String, Any>(
                "displayName" to displayName.trim().take(100),
                "phone" to phone.trim().take(20),
                "state" to state.trim().take(100),
                "district" to district.trim().take(100),
                "city" to city.trim().take(120),
                "fullAddress" to fullAddress.trim().take(500),
                "interestedSegment" to interestedSegment.trim().take(80),
                "onboardingCompleted" to true
            )
            db.collection("users").document(uid).update(payload).await()
            Result.success(Unit)
        } catch (e: CancellationException) {
            throw e
        } catch (e: Exception) {
            FirestoreErrorHandler.handleFirestoreError(e, OperationType.WRITE, path)
            Result.failure(e)
        }
    }

    // =========================================================================
    // Safe Snapshot Deserializers (ESTIMATE timestamps, Number coercion, safe enums)
    // =========================================================================

    private fun DocumentSnapshot.toUserProfile(): UserProfile? {
        if (!exists()) return null
        val email = getString("email") ?: return null
        val displayName = getString("displayName") ?: email.substringBefore("@")
        val segments = (get("assignedSegments") as? List<*>)
            ?.mapNotNull { it as? String }
            ?: emptyList()
        val rawSegmentRoles = get("segmentRoles") as? Map<*, *>
        val segmentRoles = rawSegmentRoles
            ?.mapNotNull { (k, v) ->
                val key = k as? String ?: return@mapNotNull null
                val value = v as? String ?: return@mapNotNull null
                key to value
            }
            ?.toMap()
            ?: emptyMap()
        val staffPermissions = (get("staffPermissions") as? List<*>)
            ?.mapNotNull { it as? String }
            ?: emptyList()
        val createdTs = getTimestamp("createdAt", DocumentSnapshot.ServerTimestampBehavior.ESTIMATE)
        return UserProfile(
            uid = getString("uid") ?: id,
            email = email,
            displayName = displayName,
            photoUrl = getString("photoURL"),
            role = parseUserRole(getString("role")),
            assignedSegments = segments,
            segmentRoles = segmentRoles,
            staffPermissions = staffPermissions,
            karmaDirectoryPaid = getBoolean("karmaDirectoryPaid") ?: false,
            language = if (getString("language") == "en") Language.EN else Language.HI,
            createdAt = timestampToIso(createdTs),
            phone = getString("phone"),
            state = getString("state"),
            district = getString("district"),
            city = getString("city"),
            fullAddress = getString("fullAddress"),
            interestedSegment = getString("interestedSegment"),
            onboardingCompleted = getBoolean("onboardingCompleted") ?: false
        )
    }

    private fun DocumentSnapshot.toAppKarmaConfig(): AppKarmaConfig? {
        if (!exists()) return null
        val upiId = getString("upiId") ?: return null
        val upiName = getString("upiName") ?: DEFAULT_CONFIG.upiName
        val fee = (get("directoryFeeInr") as? Number)?.toInt() ?: DEFAULT_CONFIG.directoryFeeInr
        val helplines = (get("helplineNumbers") as? List<*>)
            ?.mapNotNull { it as? String }
            ?.takeIf { it.isNotEmpty() }
            ?: DEFAULT_CONFIG.helplineNumbers
        return AppKarmaConfig(
            upiId = upiId,
            upiName = upiName,
            qrImageUrl = getString("qrImageUrl"),
            directoryFeeInr = fee,
            eventDateIso = getString("eventDateIso") ?: DEFAULT_CONFIG.eventDateIso,
            venueHi = getString("venueHi") ?: DEFAULT_CONFIG.venueHi,
            venueEn = getString("venueEn") ?: DEFAULT_CONFIG.venueEn,
            helplineNumbers = helplines
        )
    }

    private fun DocumentSnapshot.toKarmaFeedPost(): KarmaFeedPost? {
        if (!exists()) return null
        val titleHi = getString("titleHi") ?: return null
        val bodyHi = getString("bodyHi") ?: return null
        val createdTs = getTimestamp("createdAt", DocumentSnapshot.ServerTimestampBehavior.ESTIMATE)
        return KarmaFeedPost(
            id = id,
            titleHi = titleHi,
            titleEn = getString("titleEn") ?: titleHi,
            bodyHi = bodyHi,
            bodyEn = getString("bodyEn") ?: bodyHi,
            imageUrl = getString("imageUrl"),
            drawableKey = getString("drawableKey"),
            tag = parseFeedTag(getString("tag")),
            location = getString("location"),
            pinned = getBoolean("pinned") ?: false,
            authorName = getString("authorName") ?: "Admin",
            createdAt = timestampToIso(createdTs)
        )
    }

    private fun DocumentSnapshot.toKarmaVideo(): KarmaVideo? {
        if (!exists()) return null
        val title = getString("title") ?: return null
        val videoUrl = getString("videoUrl") ?: return null
        val createdTs = getTimestamp("createdAt", DocumentSnapshot.ServerTimestampBehavior.ESTIMATE)
        return KarmaVideo(
            id = id,
            title = title,
            description = getString("description") ?: "",
            videoUrl = videoUrl,
            sourceType = if (getString("sourceType") == "upload") VideoSourceType.UPLOAD else VideoSourceType.YOUTUBE,
            withEventFrame = getBoolean("withEventFrame") ?: true,
            uploadedByUid = getString("uploadedByUid") ?: "",
            uploadedByName = getString("uploadedByName") ?: "",
            uploaderRole = parseUserRole(getString("uploaderRole")),
            status = parseStatus(getString("status")),
            createdAt = timestampToIso(createdTs)
        )
    }

    @Suppress("UNCHECKED_CAST")
    private fun DocumentSnapshot.toKarmaSubmission(): KarmaSubmission? {
        if (!exists()) return null
        val refCode = getString("refCode") ?: return null
        val formType = parseSubmissionType(getString("formType"))
        val createdTs = getTimestamp("createdAt", DocumentSnapshot.ServerTimestampBehavior.ESTIMATE)

        val matrimonialMap = get("matrimonial") as? Map<String, Any?>
        val studentMap = get("studentAward") as? Map<String, Any?>
        val gauravMap = get("samajGaurav") as? Map<String, Any?>
        val enquiryMap = get("enquiry") as? Map<String, Any?>

        val matrimonial = matrimonialMap?.let { m ->
            MatrimonialDetails(
                submittedByRelation = parseRelation(m["submittedByRelation"] as? String),
                gender = if (m["gender"] == "bride") MatrimonialGender.BRIDE else MatrimonialGender.GROOM,
                candidateName = (m["candidateName"] as? String).orEmpty(),
                dobOrAge = (m["dobOrAge"] as? String).orEmpty(),
                height = (m["height"] as? String).orEmpty(),
                education = (m["education"] as? String).orEmpty(),
                occupation = (m["occupation"] as? String).orEmpty(),
                gotraOrKul = (m["gotraOrKul"] as? String).orEmpty(),
                fatherName = (m["fatherName"] as? String).orEmpty(),
                motherName = (m["motherName"] as? String).orEmpty(),
                cityState = (m["cityState"] as? String).orEmpty(),
                contactPhone = (m["contactPhone"] as? String).orEmpty(),
                about = m["about"] as? String,
                photoUrl = m["photoUrl"] as? String
            )
        }

        val studentAward = studentMap?.let { s ->
            StudentAwardDetails(
                studentName = (s["studentName"] as? String).orEmpty(),
                className = if (s["className"] == "10th") StudentClass.TENTH else StudentClass.TWELFTH,
                percentage = (s["percentage"] as? Number)?.toDouble() ?: 0.0,
                schoolName = (s["schoolName"] as? String).orEmpty(),
                district = (s["district"] as? String).orEmpty(),
                parentName = (s["parentName"] as? String).orEmpty(),
                contactPhone = (s["contactPhone"] as? String).orEmpty(),
                marksheetUrl = s["marksheetUrl"] as? String
            )
        }

        val samajGaurav = gauravMap?.let { g ->
            SamajGauravDetails(
                nomineeName = (g["nomineeName"] as? String).orEmpty(),
                field = (g["field"] as? String).orEmpty(),
                district = (g["district"] as? String).orEmpty(),
                achievements = (g["achievements"] as? String).orEmpty(),
                contactPhone = (g["contactPhone"] as? String).orEmpty()
            )
        }

        val enquiry = enquiryMap?.let { e ->
            GeneralEnquiryDetails(
                fullName = (e["fullName"] as? String).orEmpty(),
                phone = (e["phone"] as? String).orEmpty(),
                city = (e["city"] as? String).orEmpty(),
                interest = (e["interest"] as? String).orEmpty(),
                message = (e["message"] as? String).orEmpty()
            )
        }

        return KarmaSubmission(
            id = id,
            refCode = refCode,
            formType = formType,
            submittedByUid = getString("submittedByUid") ?: "",
            submittedByEmail = getString("submittedByEmail") ?: "",
            submittedByName = getString("submittedByName") ?: "",
            status = parseStatus(getString("status")),
            adminNote = getString("adminNote"),
            createdAt = timestampToIso(createdTs),
            matrimonial = matrimonial,
            studentAward = studentAward,
            samajGaurav = samajGaurav,
            enquiry = enquiry
        )
    }

    private fun DocumentSnapshot.toKarmaPayment(): KarmaPayment? {
        if (!exists()) return null
        val uid = getString("uid") ?: return null
        val createdTs = getTimestamp("createdAt", DocumentSnapshot.ServerTimestampBehavior.ESTIMATE)
        val reviewedTs = getTimestamp("reviewedAt", DocumentSnapshot.ServerTimestampBehavior.ESTIMATE)
        return KarmaPayment(
            id = id,
            uid = uid,
            userEmail = getString("userEmail") ?: "",
            userName = getString("userName") ?: "",
            amount = (get("amount") as? Number)?.toInt() ?: 0,
            utrNumber = getString("utrNumber") ?: "",
            screenshotUrl = getString("screenshotUrl") ?: "",
            status = parseStatus(getString("status")),
            adminNote = getString("adminNote"),
            createdAt = timestampToIso(createdTs),
            reviewedAt = reviewedTs?.let { timestampToIso(it) }
        )
    }

    private fun DocumentSnapshot.toRoleAssignment(): AdminRoleAssignment? {
        if (!exists()) return null
        val email = getString("email") ?: id
        val segments = (get("assignedSegments") as? List<*>)
            ?.mapNotNull { it as? String }
            ?: emptyList()
        val rawSegmentRoles = get("segmentRoles") as? Map<*, *>
        val segmentRoles = rawSegmentRoles
            ?.mapNotNull { (k, v) ->
                val key = k as? String ?: return@mapNotNull null
                val value = v as? String ?: return@mapNotNull null
                key to value
            }
            ?.toMap()
            ?: emptyMap()
        val staffPermissions = (get("staffPermissions") as? List<*>)
            ?.mapNotNull { it as? String }
            ?: emptyList()
        val updatedTs = getTimestamp("updatedAt", DocumentSnapshot.ServerTimestampBehavior.ESTIMATE)
        return AdminRoleAssignment(
            email = email,
            role = parseUserRole(getString("role")),
            assignedSegments = segments,
            segmentRoles = segmentRoles,
            staffPermissions = staffPermissions,
            updatedAt = timestampToIso(updatedTs)
        )
    }

    private fun DocumentSnapshot.toStaffAttendanceRecord(): StaffAttendanceRecord? {
        if (!exists()) return null
        val uid = getString("uid") ?: return null
        val createdTs = getTimestamp("createdAt", DocumentSnapshot.ServerTimestampBehavior.ESTIMATE)
        return StaffAttendanceRecord(
            id = id,
            uid = uid,
            staffEmail = getString("staffEmail") ?: "",
            staffName = getString("staffName") ?: "Staff",
            segmentId = getString("segmentId") ?: "",
            segmentName = getString("segmentName") ?: "",
            roleInSegment = getString("roleInSegment") ?: "Staff",
            attendanceType = parseAttendanceType(getString("attendanceType")),
            latitude = (get("latitude") as? Number)?.toDouble() ?: 0.0,
            longitude = (get("longitude") as? Number)?.toDouble() ?: 0.0,
            accuracyMeters = (get("accuracyMeters") as? Number)?.toDouble() ?: 0.0,
            locationAddress = getString("locationAddress") ?: "",
            photoUrl = getString("photoUrl") ?: "",
            notes = getString("notes"),
            createdAt = timestampToIso(createdTs)
        )
    }

    // =========================================================================
    // Enum <-> Firestore Wire Mapping Helpers (1:1 parity with firestore.rules)
    // =========================================================================

    private fun UserRole.toFirestoreString(): String = when (this) {
        UserRole.USER -> "user"
        UserRole.STAFF -> "staff"
        UserRole.ADMIN -> "admin"
        UserRole.MASTER_ADMIN -> "master_admin"
    }

    private fun parseUserRole(raw: String?): UserRole = when (raw) {
        "master_admin" -> UserRole.MASTER_ADMIN
        "admin" -> UserRole.ADMIN
        "staff" -> UserRole.STAFF
        else -> UserRole.USER
    }

    private fun AttendanceType.toFirestoreString(): String = when (this) {
        AttendanceType.CHECK_IN -> "check_in"
        AttendanceType.CHECK_OUT -> "check_out"
    }

    private fun parseAttendanceType(raw: String?): AttendanceType = when (raw) {
        "check_out" -> AttendanceType.CHECK_OUT
        else -> AttendanceType.CHECK_IN
    }

    private fun Language.toFirestoreString(): String = if (this == Language.EN) "en" else "hi"

    private fun ModerationStatus.toFirestoreString(): String = when (this) {
        ModerationStatus.PENDING -> "pending"
        ModerationStatus.APPROVED -> "approved"
        ModerationStatus.REJECTED -> "rejected"
    }

    private fun parseStatus(raw: String?): ModerationStatus = when (raw) {
        "approved" -> ModerationStatus.APPROVED
        "rejected" -> ModerationStatus.REJECTED
        else -> ModerationStatus.PENDING
    }

    private fun FeedTag.toFirestoreString(): String = when (this) {
        FeedTag.EVENT -> "event"
        FeedTag.MEETING -> "meeting"
        FeedTag.ANNOUNCEMENT -> "announcement"
        FeedTag.DISCUSSION -> "discussion"
    }

    private fun parseFeedTag(raw: String?): FeedTag = when (raw) {
        "meeting" -> FeedTag.MEETING
        "announcement" -> FeedTag.ANNOUNCEMENT
        "discussion" -> FeedTag.DISCUSSION
        else -> FeedTag.EVENT
    }

    private fun VideoSourceType.toFirestoreString(): String =
        if (this == VideoSourceType.UPLOAD) "upload" else "youtube"

    private fun SubmissionType.toFirestoreString(): String = when (this) {
        SubmissionType.MATRIMONIAL -> "matrimonial"
        SubmissionType.MERITORIOUS_STUDENT -> "meritorious_student"
        SubmissionType.SAMAJ_GAURAV -> "samaj_gaurav"
        SubmissionType.ENQUIRY -> "enquiry"
    }

    private fun parseSubmissionType(raw: String?): SubmissionType = when (raw) {
        "meritorious_student" -> SubmissionType.MERITORIOUS_STUDENT
        "samaj_gaurav" -> SubmissionType.SAMAJ_GAURAV
        "enquiry" -> SubmissionType.ENQUIRY
        else -> SubmissionType.MATRIMONIAL
    }

    private fun SubmitterRelation.toFirestoreString(): String = when (this) {
        SubmitterRelation.SELF -> "self"
        SubmitterRelation.FATHER -> "father"
        SubmitterRelation.MOTHER -> "mother"
        SubmitterRelation.RELATIVE -> "relative"
    }

    private fun parseRelation(raw: String?): SubmitterRelation = when (raw) {
        "self" -> SubmitterRelation.SELF
        "mother" -> SubmitterRelation.MOTHER
        "relative" -> SubmitterRelation.RELATIVE
        else -> SubmitterRelation.FATHER
    }

    private fun MatrimonialGender.toFirestoreString(): String =
        if (this == MatrimonialGender.BRIDE) "bride" else "groom"

    private fun StudentClass.toFirestoreString(): String =
        if (this == StudentClass.TENTH) "10th" else "12th"
}
