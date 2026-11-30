package org.jayatusuryapunj.suryapunj.viewmodel

import android.app.Application
import android.content.Context
import android.graphics.Bitmap
import android.net.Uri
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.ViewModel
import androidx.lifecycle.ViewModelProvider
import androidx.lifecycle.viewModelScope
import com.google.firebase.auth.FirebaseUser
import com.google.firebase.firestore.FirebaseFirestoreException
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.ExperimentalCoroutinesApi
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.catch
import kotlinx.coroutines.flow.combine
import kotlinx.coroutines.flow.distinctUntilChanged
import kotlinx.coroutines.flow.flatMapLatest
import kotlinx.coroutines.flow.map
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import org.jayatusuryapunj.suryapunj.auth.GoogleAuthHelper
import org.jayatusuryapunj.suryapunj.auth.GoogleSignInResult
import org.jayatusuryapunj.suryapunj.data.AppStrings
import org.jayatusuryapunj.suryapunj.data.FirestoreErrorHandler
import org.jayatusuryapunj.suryapunj.data.FirestoreSuryaPunjRepository
import org.jayatusuryapunj.suryapunj.data.OperationType
import org.jayatusuryapunj.suryapunj.data.OrganizationsData
import org.jayatusuryapunj.suryapunj.data.Translations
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
import org.jayatusuryapunj.suryapunj.model.ModerationStatus
import org.jayatusuryapunj.suryapunj.model.SamajGauravDetails
import org.jayatusuryapunj.suryapunj.model.StaffAttendanceRecord
import org.jayatusuryapunj.suryapunj.model.StaffPermission
import org.jayatusuryapunj.suryapunj.model.StudentAwardDetails
import org.jayatusuryapunj.suryapunj.model.SubmissionType
import org.jayatusuryapunj.suryapunj.model.UserProfile
import org.jayatusuryapunj.suryapunj.model.UserRole
import org.jayatusuryapunj.suryapunj.model.VideoSourceType

enum class AdminTab { PAYMENTS, SUBMISSIONS, VIDEOS, POSTS, STAFF, ATTENDANCE, MASTER }

data class AuthSessionState(
    val authInitialized: Boolean = false,
    val firebaseUser: FirebaseUser? = null,
    val lang: Language = Language.HI,
    val loginModalOpen: Boolean = false,
    val authLoading: Boolean = false,
    val authError: String? = null,
    val pendingNavigateToKarma: Boolean = false
) {
    val strings: AppStrings get() = Translations.forLanguage(lang)
}

data class AppUiState(
    val loading: Boolean = true,
    val lang: Language = Language.HI,
    val user: UserProfile? = null,
    val loginModalOpen: Boolean = false,
    val authLoading: Boolean = false,
    val authError: String? = null,
    val config: AppKarmaConfig = FirestoreSuryaPunjRepository.DEFAULT_CONFIG,
    val feed: List<KarmaFeedPost> = emptyList(),
    val videos: List<KarmaVideo> = emptyList(),
    val submissions: List<KarmaSubmission> = emptyList(),
    val payments: List<KarmaPayment> = emptyList(),
    val roleAssignments: List<AdminRoleAssignment> = emptyList(),
    val staffAttendance: List<StaffAttendanceRecord> = emptyList(),
    val lastSubmissionRef: String? = null,
    val videoSubmittedNotice: Boolean = false,
    val attendanceSuccessMessage: String? = null,
    val adminBannerMessage: String? = null,
    val errorMessage: String? = null,
    val busy: Boolean = false,
    val viewAsRole: UserRole? = null
) {
    val strings: AppStrings get() = Translations.forLanguage(lang)
    val realIsMasterAdmin: Boolean
        get() = user?.role == UserRole.MASTER_ADMIN || FirestoreSuryaPunjRepository.isMasterAdminEmail(user?.email)
    val effectiveRole: UserRole
        get() = if (realIsMasterAdmin && viewAsRole != null) viewAsRole else (user?.role ?: UserRole.USER)
    val isMasterAdmin: Boolean
        get() = effectiveRole == UserRole.MASTER_ADMIN
    val isAnyAdmin: Boolean
        get() = isMasterAdmin || effectiveRole == UserRole.ADMIN
    val isStaff: Boolean
        get() = effectiveRole == UserRole.STAFF
    val isStaffOrAdmin: Boolean
        get() = isAnyAdmin || isStaff
    val isKarmaAdmin: Boolean
        get() = isMasterAdmin || (
            effectiveRole == UserRole.ADMIN &&
                (realIsMasterAdmin || user?.assignedSegments?.contains("karma") == true || user?.assignedSegments?.contains("all") == true)
            )
    val isDirectoryUnlocked: Boolean
        get() = (user?.karmaDirectoryPaid == true) || isKarmaAdmin

    val needsOnboarding: Boolean
        get() {
            val u = user ?: return false
            if (realIsMasterAdmin || isStaffOrAdmin || u.role != UserRole.USER) return false
            return !(
                u.onboardingCompleted &&
                    !u.phone.isNullOrBlank() &&
                    !u.state.isNullOrBlank() &&
                    !u.district.isNullOrBlank() &&
                    !u.city.isNullOrBlank() &&
                    !u.fullAddress.isNullOrBlank()
                )
        }

    fun resolvedStaffAdminLandingTarget(): String? {
        if (!isStaffOrAdmin) return null
        val raw = user?.assignedSegments.orEmpty()
        if (isMasterAdmin || raw.contains("all") || raw.contains("karma")) return "karma"
        return raw.firstOrNull { it.isNotBlank() } ?: "karma"
    }

    val effectiveAssignedSegments: List<String>
        get() {
            val raw = user?.assignedSegments.orEmpty()
            return when {
                isMasterAdmin || raw.contains("all") -> listOf(
                    "sea",
                    "mothers-lap",
                    "karma",
                    "vasudev-gaushala",
                    "riddhima-farms",
                    "sfs"
                )
                raw.isNotEmpty() -> raw
                isStaffOrAdmin -> listOf("sea", "mothers-lap", "karma")
                else -> emptyList()
            }
        }

    fun hasSegmentStaffAccess(segmentId: String): Boolean {
        if (!isStaffOrAdmin) return false
        if (isMasterAdmin) return true
        val raw = user?.assignedSegments.orEmpty()
        return raw.contains("all") || raw.contains(segmentId)
    }

    fun roleInSegment(segmentId: String): String {
        val explicit = user?.segmentRoles?.get(segmentId)?.trim()?.takeIf { it.isNotEmpty() }
        if (explicit != null) return explicit
        return when {
            isMasterAdmin -> if (lang == Language.HI) "मास्टर एडमिन (संस्था प्रमुख)" else "Master Admin (Organization Head)"
            user?.role == UserRole.ADMIN -> if (lang == Language.HI) "प्रकल्प एडमिन / प्रभारी" else "Segment Admin / Head"
            user?.role == UserRole.STAFF -> if (lang == Language.HI) "अधिकृत स्टाफ सदस्य" else "Authorized Staff Member"
            else -> if (lang == Language.HI) "नागरिक सदस्य" else "Community Member"
        }
    }

    fun hasStaffPermission(permission: StaffPermission): Boolean {
        if (isAnyAdmin) return true
        if (!isStaff) return false
        val perms = user?.staffPermissions.orEmpty()
        if (perms.isEmpty()) {
            // Default baseline permission for staff is attendance
            return permission == StaffPermission.ATTENDANCE
        }
        return perms.contains(permission.wireKey)
    }

    val sortedFeed: List<KarmaFeedPost>
        get() = feed.sortedWith(
            compareByDescending<KarmaFeedPost> { it.pinned }
                .thenByDescending { it.createdAt }
        )

    val visibleVideos: List<KarmaVideo>
        get() = videos
            .filter { it.status == ModerationStatus.APPROVED || (user != null && it.uploadedByUid == user.uid) }
            .sortedByDescending { it.createdAt }

    val approvedMatrimonialDirectory: List<KarmaSubmission>
        get() = submissions
            .filter { it.formType == SubmissionType.MATRIMONIAL && it.status == ModerationStatus.APPROVED }
            .sortedByDescending { it.createdAt }

    val userSubmissions: List<KarmaSubmission>
        get() = if (user == null) emptyList() else submissions
            .filter { it.submittedByUid == user.uid }
            .sortedByDescending { it.createdAt }

    val userPayments: List<KarmaPayment>
        get() = if (user == null) emptyList() else payments
            .filter { it.uid == user.uid }
            .sortedByDescending { it.createdAt }

    val userAttendanceRecords: List<StaffAttendanceRecord>
        get() = if (user == null) emptyList() else staffAttendance
            .filter { it.uid == user.uid }
            .sortedByDescending { it.createdAt }

    val allAttendanceRecords: List<StaffAttendanceRecord>
        get() = staffAttendance.sortedByDescending { it.createdAt }

    val pendingPaymentsCount: Int get() = payments.count { it.status == ModerationStatus.PENDING }
    val pendingSubmissionsCount: Int get() = submissions.count { it.status == ModerationStatus.PENDING }
    val pendingVideosCount: Int get() = videos.count { it.status == ModerationStatus.PENDING }
}

/**
 * Unwraps CancellationException causes down to FirebaseFirestoreException; re-throws pure cancellation.
 */
private fun unwrapFirestoreException(error: Throwable): Throwable {
    if (error !is CancellationException) return error
    var current: Throwable? = error.cause
    while (current != null) {
        if (current is FirebaseFirestoreException) return current
        current = current.cause
    }
    throw error
}

/**
 * App-level authentication & language session ViewModel.
 * Never opens Firestore queries or snapshot listeners.
 */
class AuthSessionViewModel(application: Application) : AndroidViewModel(application) {
    private val prefs = application.getSharedPreferences("suryapunj_prefs", Context.MODE_PRIVATE)
    private var autoSignInAttempted = false
    private var pendingAfterLogin: (() -> Unit)? = null

    private val _state = MutableStateFlow(
        AuthSessionState(
            lang = if (prefs.getString("lang", "hi") == "en") Language.EN else Language.HI
        )
    )
    val state: StateFlow<AuthSessionState> = _state.asStateFlow()

    init {
        viewModelScope.launch {
            GoogleAuthHelper.observeAuthState().collect { user ->
                _state.update {
                    it.copy(
                        authInitialized = true,
                        firebaseUser = user,
                        loginModalOpen = if (user != null) false else it.loginModalOpen
                    )
                }
                if (user != null) {
                    val action = pendingAfterLogin
                    pendingAfterLogin = null
                    action?.invoke()
                }
            }
        }
    }

    fun trySilentAutoSignIn(activityContext: Context) {
        if (autoSignInAttempted || _state.value.firebaseUser != null) return
        autoSignInAttempted = true
        viewModelScope.launch {
            GoogleAuthHelper.attemptAutoSignIn(activityContext)
        }
    }

    fun toggleLanguage(): Language {
        val next = if (_state.value.lang == Language.HI) Language.EN else Language.HI
        prefs.edit().putString("lang", if (next == Language.EN) "en" else "hi").apply()
        _state.update { it.copy(lang = next) }
        return next
    }

    fun openLoginModal(navigateToKarmaAfter: Boolean = false, onSuccess: (() -> Unit)? = null) {
        if (_state.value.firebaseUser != null) {
            onSuccess?.invoke()
            return
        }
        pendingAfterLogin = onSuccess
        _state.update {
            it.copy(
                loginModalOpen = true,
                authError = null,
                pendingNavigateToKarma = navigateToKarmaAfter || it.pendingNavigateToKarma
            )
        }
    }

    fun consumePendingKarmaNavigation() {
        _state.update { it.copy(pendingNavigateToKarma = false) }
    }

    fun closeLoginModal() {
        pendingAfterLogin = null
        _state.update {
            it.copy(
                loginModalOpen = false,
                authError = null,
                authLoading = false,
                pendingNavigateToKarma = false
            )
        }
    }

    fun signInWithGoogle(activityContext: Context) {
        if (_state.value.authLoading) return
        viewModelScope.launch {
            _state.update { it.copy(authLoading = true, authError = null) }
            when (val result = GoogleAuthHelper.onGoogleSignInClicked(activityContext)) {
                is GoogleSignInResult.Success -> {
                    _state.update {
                        it.copy(
                            authLoading = false,
                            authError = null,
                            loginModalOpen = false,
                            firebaseUser = result.user
                        )
                    }
                    val action = pendingAfterLogin
                    pendingAfterLogin = null
                    action?.invoke()
                }
                is GoogleSignInResult.Cancelled -> {
                    _state.update {
                        it.copy(
                            authLoading = false,
                            authError = if (it.lang == Language.HI) {
                                "साइन-इन रद्द किया गया। कृपया जारी रखने के लिए Google खाता चुनें।"
                            } else {
                                result.message
                            }
                        )
                    }
                }
                is GoogleSignInResult.Failure -> {
                    _state.update {
                        it.copy(
                            authLoading = false,
                            authError = result.message
                        )
                    }
                }
            }
        }
    }

    fun signOut(activityContext: Context, onDone: () -> Unit = {}) {
        viewModelScope.launch {
            GoogleAuthHelper.signOut(activityContext)
            _state.update { it.copy(firebaseUser = null, authLoading = false, authError = null) }
            onDone()
        }
    }
}

private data class PortalTransientUi(
    val busy: Boolean = false,
    val lastSubmissionRef: String? = null,
    val videoSubmittedNotice: Boolean = false,
    val attendanceSuccessMessage: String? = null,
    val adminBannerMessage: String? = null,
    val errorMessage: String? = null
)

private data class AccessScope(
    val isMasterAdmin: Boolean,
    val isAnyAdmin: Boolean,
    val isStaff: Boolean,
    val isKarmaAdmin: Boolean,
    val isDirectoryPaid: Boolean
)

/**
 * Authenticated Firestore-backed portal ViewModel.
 * Strictly instantiated inside `key(firebaseUser.uid)` only when a user is signed in.
 */
@OptIn(ExperimentalCoroutinesApi::class)
class KarmaPortalViewModel(
    application: Application,
    private val firebaseUser: FirebaseUser
) : AndroidViewModel(application) {

    private val uid: String = firebaseUser.uid
    private val repository = FirestoreSuryaPunjRepository(application.applicationContext)

    private val _transient = MutableStateFlow(PortalTransientUi())
    private val _lang = MutableStateFlow(repository.getSavedLanguage())
    private val _bootstrapReady = MutableStateFlow(false)
    private val _viewAsRole = MutableStateFlow<UserRole?>(null)

    init {
        viewModelScope.launch {
            val result = repository.ensureUserProfile(firebaseUser)
            result.onFailure { err ->
                _transient.update {
                    it.copy(errorMessage = err.message ?: "Failed to initialize profile.")
                }
            }
            _bootstrapReady.value = true
        }
    }

    private fun <T> Flow<T>.safeFirestoreFlow(
        path: String,
        fallback: T
    ): Flow<T> = this.catch { error ->
        val unwrapped = unwrapFirestoreException(error)
        FirestoreErrorHandler.handleFirestoreError(unwrapped, OperationType.LIST, path)
        _transient.update {
            it.copy(errorMessage = unwrapped.message ?: "Firestore sync error ($path)")
        }
        emit(fallback)
    }

    private val userProfileFlow: Flow<UserProfile?> = _bootstrapReady
        .flatMapLatest { ready ->
            if (!ready) {
                kotlinx.coroutines.flow.flowOf(null)
            } else {
                repository.observeUserProfile(uid)
                    .safeFirestoreFlow("users/$uid", null)
            }
        }

    private val accessScopeFlow: Flow<AccessScope> = userProfileFlow
        .map { profile ->
            val isMaster = profile?.role == UserRole.MASTER_ADMIN ||
                FirestoreSuryaPunjRepository.isMasterAdminEmail(profile?.email ?: firebaseUser.email)
            val isAnyAdmin = isMaster || profile?.role == UserRole.ADMIN
            val isStaff = profile?.role == UserRole.STAFF
            val isKarma = isMaster ||
                (profile?.role == UserRole.ADMIN &&
                    (profile.assignedSegments.contains("karma") || profile.assignedSegments.contains("all")))
            val isPaid = (profile?.karmaDirectoryPaid == true) || isKarma
            AccessScope(
                isMasterAdmin = isMaster,
                isAnyAdmin = isAnyAdmin,
                isStaff = isStaff,
                isKarmaAdmin = isKarma,
                isDirectoryPaid = isPaid
            )
        }
        .distinctUntilChanged()

    private val configFlow: Flow<AppKarmaConfig> = _bootstrapReady
        .flatMapLatest { ready ->
            if (!ready) kotlinx.coroutines.flow.flowOf(FirestoreSuryaPunjRepository.DEFAULT_CONFIG)
            else repository.observeConfig()
                .safeFirestoreFlow("appConfig/karma", FirestoreSuryaPunjRepository.DEFAULT_CONFIG)
        }

    private val feedFlow: Flow<List<KarmaFeedPost>> = _bootstrapReady
        .flatMapLatest { ready ->
            if (!ready) kotlinx.coroutines.flow.flowOf(emptyList())
            else repository.observeFeed()
                .safeFirestoreFlow("karmaFeed", FirestoreSuryaPunjRepository.DEFAULT_OFFICIAL_FEED)
        }

    private val videosFlow: Flow<List<KarmaVideo>> = combine(_bootstrapReady, accessScopeFlow) { ready, scope ->
        ready to scope
    }.flatMapLatest { (ready, scope) ->
        if (!ready) kotlinx.coroutines.flow.flowOf(emptyList())
        else repository.observeVideos(uid, scope.isKarmaAdmin)
            .safeFirestoreFlow("karmaVideos", emptyList())
    }

    private val submissionsFlow: Flow<List<KarmaSubmission>> = combine(_bootstrapReady, accessScopeFlow) { ready, scope ->
        ready to scope
    }.flatMapLatest { (ready, scope) ->
        if (!ready) kotlinx.coroutines.flow.flowOf(emptyList())
        else repository.observeSubmissions(uid, scope.isKarmaAdmin, scope.isDirectoryPaid)
            .safeFirestoreFlow("karmaSubmissions", emptyList())
    }

    private val paymentsFlow: Flow<List<KarmaPayment>> = combine(_bootstrapReady, accessScopeFlow) { ready, scope ->
        ready to scope
    }.flatMapLatest { (ready, scope) ->
        if (!ready) kotlinx.coroutines.flow.flowOf(emptyList())
        else repository.observePayments(uid, scope.isKarmaAdmin)
            .safeFirestoreFlow("karmaPayments", emptyList())
    }

    private val roleAssignmentsFlow: Flow<List<AdminRoleAssignment>> = combine(_bootstrapReady, accessScopeFlow) { ready, scope ->
        ready to scope
    }.flatMapLatest { (ready, scope) ->
        if (!ready) kotlinx.coroutines.flow.flowOf(emptyList())
        else repository.observeRoleAssignments(scope.isAnyAdmin)
            .safeFirestoreFlow("roleAssignments", emptyList())
    }

    private val staffAttendanceFlow: Flow<List<StaffAttendanceRecord>> = combine(_bootstrapReady, accessScopeFlow) { ready, scope ->
        ready to scope
    }.flatMapLatest { (ready, scope) ->
        if (!ready) kotlinx.coroutines.flow.flowOf(emptyList())
        else repository.observeStaffAttendance(uid, scope.isAnyAdmin, scope.isStaff)
            .safeFirestoreFlow("staffAttendance", emptyList())
    }

    private val coreDataFlow = combine(
        userProfileFlow,
        configFlow,
        feedFlow,
        videosFlow,
        submissionsFlow
    ) { profile, config, feed, videos, submissions ->
        CorePortalData(profile, config, feed, videos, submissions)
    }

    private val secondaryDataFlow = combine(
        paymentsFlow,
        roleAssignmentsFlow,
        staffAttendanceFlow
    ) { payments, roles, attendance ->
        Triple(payments, roles, attendance)
    }

    val uiState: StateFlow<AppUiState> = combine(
        coreDataFlow,
        secondaryDataFlow,
        _lang,
        _transient,
        _viewAsRole
    ) { core, secondary, lang, ui, viewAs ->
        val (payments, roles, attendance) = secondary
        val isRealMaster = core.user?.role == UserRole.MASTER_ADMIN ||
            FirestoreSuryaPunjRepository.isMasterAdminEmail(core.user?.email ?: firebaseUser.email)
        AppUiState(
            loading = !_bootstrapReady.value,
            lang = lang,
            user = core.user,
            config = core.config,
            feed = core.feed,
            videos = core.videos,
            submissions = core.submissions,
            payments = payments,
            roleAssignments = roles,
            staffAttendance = attendance,
            lastSubmissionRef = ui.lastSubmissionRef,
            videoSubmittedNotice = ui.videoSubmittedNotice,
            attendanceSuccessMessage = ui.attendanceSuccessMessage,
            adminBannerMessage = ui.adminBannerMessage,
            errorMessage = ui.errorMessage,
            busy = ui.busy,
            viewAsRole = if (isRealMaster) viewAs else null
        )
    }.stateIn(
        scope = viewModelScope,
        started = SharingStarted.WhileSubscribed(5_000),
        initialValue = AppUiState(
            loading = true,
            lang = repository.getSavedLanguage()
        )
    )

    fun syncLanguage(language: Language) {
        _lang.value = language
        viewModelScope.launch {
            repository.updateUserLanguage(language)
        }
    }

    fun setMasterViewAsRole(role: UserRole?) {
        val current = uiState.value
        if (!current.realIsMasterAdmin) return
        _viewAsRole.value = if (role == UserRole.MASTER_ADMIN) null else role
    }

    fun clearSubmissionSuccess() {
        _transient.update { it.copy(lastSubmissionRef = null) }
    }

    fun clearAttendanceNotice() {
        _transient.update { it.copy(attendanceSuccessMessage = null, errorMessage = null) }
    }

    fun clearAdminBanner() {
        _transient.update { it.copy(adminBannerMessage = null, errorMessage = null) }
    }

    fun clearError() {
        _transient.update { it.copy(errorMessage = null) }
    }

    fun completeUserOnboarding(
        displayName: String,
        phone: String,
        state: String,
        district: String,
        city: String,
        fullAddress: String,
        interestedSegment: String,
        onSuccess: (String) -> Unit
    ) {
        viewModelScope.launch {
            _transient.update { it.copy(busy = true, errorMessage = null) }
            val result = repository.completeUserOnboarding(
                displayName = displayName,
                phone = phone,
                state = state,
                district = district,
                city = city,
                fullAddress = fullAddress,
                interestedSegment = interestedSegment
            )
            if (result.isSuccess) {
                _transient.update { it.copy(busy = false) }
                onSuccess(interestedSegment)
            } else {
                _transient.update {
                    it.copy(
                        busy = false,
                        errorMessage = result.exceptionOrNull()?.message ?: "Could not save profile."
                    )
                }
            }
        }
    }

    fun submitVideo(
        title: String,
        description: String,
        videoUrl: String,
        @Suppress("UNUSED_PARAMETER") pickedVideoUri: Uri?,
        sourceType: VideoSourceType,
        withEventFrame: Boolean
    ) {
        val currentUser = uiState.value.user ?: return
        val isAdmin = uiState.value.isKarmaAdmin
        viewModelScope.launch {
            _transient.update { it.copy(busy = true, errorMessage = null) }
            val result = repository.submitVideo(
                title = title,
                description = description,
                videoUrl = videoUrl,
                sourceType = sourceType,
                withEventFrame = withEventFrame,
                user = currentUser,
                isKarmaAdmin = isAdmin
            )
            _transient.update { state ->
                if (result.isSuccess) {
                    state.copy(busy = false, videoSubmittedNotice = !isAdmin)
                } else {
                    state.copy(
                        busy = false,
                        errorMessage = result.exceptionOrNull()?.message ?: "Could not submit video."
                    )
                }
            }
        }
    }

    fun submitMatrimonialForm(details: MatrimonialDetails, photoUri: Uri?) {
        val currentUser = uiState.value.user ?: return
        viewModelScope.launch {
            _transient.update { it.copy(busy = true, lastSubmissionRef = null, errorMessage = null) }
            val encodedPhoto = if (photoUri != null) {
                val enc = repository.encodePickedImageToDataUri(photoUri)
                if (enc.isFailure) {
                    _transient.update {
                        it.copy(
                            busy = false,
                            errorMessage = enc.exceptionOrNull()?.message ?: "Could not process selected photo."
                        )
                    }
                    return@launch
                }
                enc.getOrNull()
            } else {
                null
            }
            val result = repository.submitForm(
                formType = SubmissionType.MATRIMONIAL,
                user = currentUser,
                matrimonial = details.copy(photoUrl = encodedPhoto)
            )
            _transient.update { state ->
                result.fold(
                    onSuccess = { ref -> state.copy(busy = false, lastSubmissionRef = ref) },
                    onFailure = { err -> state.copy(busy = false, errorMessage = err.message) }
                )
            }
        }
    }

    fun submitStudentAwardForm(details: StudentAwardDetails, marksheetUri: Uri?) {
        val currentUser = uiState.value.user ?: return
        viewModelScope.launch {
            _transient.update { it.copy(busy = true, lastSubmissionRef = null, errorMessage = null) }
            val encodedSheet = if (marksheetUri != null) {
                val enc = repository.encodePickedImageToDataUri(marksheetUri)
                if (enc.isFailure) {
                    _transient.update {
                        it.copy(
                            busy = false,
                            errorMessage = enc.exceptionOrNull()?.message ?: "Could not process marksheet image."
                        )
                    }
                    return@launch
                }
                enc.getOrNull()
            } else {
                null
            }
            val result = repository.submitForm(
                formType = SubmissionType.MERITORIOUS_STUDENT,
                user = currentUser,
                studentAward = details.copy(marksheetUrl = encodedSheet)
            )
            _transient.update { state ->
                result.fold(
                    onSuccess = { ref -> state.copy(busy = false, lastSubmissionRef = ref) },
                    onFailure = { err -> state.copy(busy = false, errorMessage = err.message) }
                )
            }
        }
    }

    fun submitSamajGauravForm(details: SamajGauravDetails) {
        val currentUser = uiState.value.user ?: return
        viewModelScope.launch {
            _transient.update { it.copy(busy = true, lastSubmissionRef = null, errorMessage = null) }
            val result = repository.submitForm(
                formType = SubmissionType.SAMAJ_GAURAV,
                user = currentUser,
                samajGaurav = details
            )
            _transient.update { state ->
                result.fold(
                    onSuccess = { ref -> state.copy(busy = false, lastSubmissionRef = ref) },
                    onFailure = { err -> state.copy(busy = false, errorMessage = err.message) }
                )
            }
        }
    }

    fun submitEnquiryForm(details: GeneralEnquiryDetails) {
        val currentUser = uiState.value.user ?: return
        viewModelScope.launch {
            _transient.update { it.copy(busy = true, lastSubmissionRef = null, errorMessage = null) }
            val result = repository.submitForm(
                formType = SubmissionType.ENQUIRY,
                user = currentUser,
                enquiry = details
            )
            _transient.update { state ->
                result.fold(
                    onSuccess = { ref -> state.copy(busy = false, lastSubmissionRef = ref) },
                    onFailure = { err -> state.copy(busy = false, errorMessage = err.message) }
                )
            }
        }
    }

    fun submitDirectoryPayment(utrNumber: String, screenshotUri: Uri) {
        val currentUser = uiState.value.user ?: return
        val fee = uiState.value.config.directoryFeeInr
        viewModelScope.launch {
            _transient.update { it.copy(busy = true, errorMessage = null) }
            val enc = repository.encodePickedImageToDataUri(screenshotUri)
            val screenshotDataUri = enc.getOrElse { err ->
                _transient.update { it.copy(busy = false, errorMessage = err.message) }
                return@launch
            }
            val result = repository.submitPayment(
                user = currentUser,
                amount = fee,
                utrNumber = utrNumber,
                screenshotUrl = screenshotDataUri
            )
            _transient.update { state ->
                result.fold(
                    onSuccess = { state.copy(busy = false) },
                    onFailure = { err -> state.copy(busy = false, errorMessage = err.message) }
                )
            }
        }
    }

    fun createFeedPost(
        titleHi: String,
        titleEn: String,
        bodyHi: String,
        bodyEn: String,
        tag: FeedTag,
        location: String,
        pinned: Boolean,
        imageUri: Uri?
    ) {
        val currentUser = uiState.value.user ?: return
        viewModelScope.launch {
            _transient.update { it.copy(busy = true, errorMessage = null) }
            val encodedImg = if (imageUri != null) {
                val enc = repository.encodePickedImageToDataUri(imageUri)
                if (enc.isFailure) {
                    _transient.update { it.copy(busy = false, errorMessage = enc.exceptionOrNull()?.message) }
                    return@launch
                }
                enc.getOrNull()
            } else {
                null
            }
            val result = repository.createFeedPost(
                titleHi = titleHi,
                titleEn = titleEn,
                bodyHi = bodyHi,
                bodyEn = bodyEn,
                tag = tag,
                location = location,
                pinned = pinned,
                imageUrl = encodedImg,
                authorName = currentUser.displayName
            )
            val msg = if (_lang.value == Language.HI) "फीड पोस्ट प्रकाशित हो गई!" else "Feed post published!"
            _transient.update { state ->
                result.fold(
                    onSuccess = { state.copy(busy = false, adminBannerMessage = msg) },
                    onFailure = { err -> state.copy(busy = false, errorMessage = err.message) }
                )
            }
        }
    }

    fun moderateVideo(id: String, status: ModerationStatus) {
        viewModelScope.launch {
            repository.moderateVideo(id, status).onFailure { err ->
                _transient.update { it.copy(errorMessage = err.message) }
            }
        }
    }

    fun moderateSubmission(id: String, status: ModerationStatus) {
        viewModelScope.launch {
            repository.moderateSubmission(id, status).onFailure { err ->
                _transient.update { it.copy(errorMessage = err.message) }
            }
        }
    }

    fun verifyPayment(paymentId: String, status: ModerationStatus, note: String? = null) {
        val payerUid = uiState.value.payments.firstOrNull { it.id == paymentId }?.uid.orEmpty()
        viewModelScope.launch {
            repository.verifyPayment(paymentId, payerUid, status, note).onFailure { err ->
                _transient.update { it.copy(errorMessage = err.message) }
            }
        }
    }

    fun updateMasterConfig(upiId: String, feeInr: Int, qrUri: Uri?) {
        val currentConfig = uiState.value.config
        viewModelScope.launch {
            _transient.update { it.copy(busy = true, errorMessage = null) }
            val encodedQr = if (qrUri != null) {
                val enc = repository.encodePickedImageToDataUri(qrUri)
                if (enc.isFailure) {
                    _transient.update { it.copy(busy = false, errorMessage = enc.exceptionOrNull()?.message) }
                    return@launch
                }
                enc.getOrNull()
            } else {
                null
            }
            val result = repository.updateConfig(currentConfig, upiId, feeInr, encodedQr)
            val msg = if (_lang.value == Language.HI) {
                "QR एवं शुल्क सेटिंग्स सुरक्षित हो गईं।"
            } else {
                "QR & fee settings updated."
            }
            _transient.update { state ->
                result.fold(
                    onSuccess = { state.copy(busy = false, adminBannerMessage = msg) },
                    onFailure = { err -> state.copy(busy = false, errorMessage = err.message) }
                )
            }
        }
    }

    fun saveRoleAssignment(
        email: String,
        role: UserRole,
        assignedSegments: List<String>,
        segmentRoles: Map<String, String> = emptyMap(),
        staffPermissions: List<String> = emptyList()
    ) {
        viewModelScope.launch {
            val segments = if (role == UserRole.MASTER_ADMIN) listOf("all") else assignedSegments.ifEmpty { listOf("karma") }
            val result = repository.saveRoleAssignment(
                email = email,
                role = role,
                assignedSegments = segments,
                segmentRoles = segmentRoles,
                staffPermissions = staffPermissions
            )
            val msg = if (_lang.value == Language.HI) {
                "स्टाफ / एडमिन भूमिका एवं प्रकल्प एक्सेस सुरक्षित हो गया।"
            } else {
                "Staff / Admin role & segment access saved."
            }
            _transient.update { state ->
                result.fold(
                    onSuccess = { state.copy(adminBannerMessage = msg, errorMessage = null) },
                    onFailure = { err -> state.copy(errorMessage = err.message) }
                )
            }
        }
    }

    fun deleteRoleAssignment(email: String) {
        viewModelScope.launch {
            repository.deleteRoleAssignment(email).onFailure { err ->
                _transient.update { it.copy(errorMessage = err.message) }
            }
        }
    }

    fun submitStaffAttendance(
        segmentId: String,
        attendanceType: AttendanceType,
        latitude: Double,
        longitude: Double,
        accuracyMeters: Double,
        locationAddress: String,
        photoBitmap: Bitmap?,
        fallbackPhotoUri: Uri?,
        notes: String
    ) {
        val currentState = uiState.value
        val currentUser = currentState.user ?: return
        viewModelScope.launch {
            _transient.update { it.copy(busy = true, attendanceSuccessMessage = null, errorMessage = null) }

            val photoResult = when {
                photoBitmap != null -> repository.encodeBitmapToDataUri(photoBitmap)
                fallbackPhotoUri != null -> repository.encodePickedImageToDataUri(fallbackPhotoUri)
                else -> Result.failure(
                    IllegalArgumentException(
                        if (_lang.value == Language.HI) "कृपया लाइव कैमरा फोटो कैप्चर करें।"
                        else "Please capture a live camera photo."
                    )
                )
            }

            val photoDataUri = photoResult.getOrElse { err ->
                _transient.update {
                    it.copy(
                        busy = false,
                        errorMessage = err.message ?: "Could not encode attendance photo."
                    )
                }
                return@launch
            }

            val segmentName = OrganizationsData.segmentDisplayName(segmentId, _lang.value)
            val roleInSegment = currentState.roleInSegment(segmentId)

            val result = repository.submitStaffAttendance(
                user = currentUser,
                segmentId = segmentId,
                segmentName = segmentName,
                roleInSegment = roleInSegment,
                attendanceType = attendanceType,
                latitude = latitude,
                longitude = longitude,
                accuracyMeters = accuracyMeters,
                locationAddress = locationAddress,
                photoDataUri = photoDataUri,
                notes = notes
            )

            val msg = if (_lang.value == Language.HI) {
                "रियल-टाइम GPS और फोटो के साथ आपकी उपस्थिति (${attendanceType.labelHi}) दर्ज हो गई है!"
            } else {
                "Your attendance (${attendanceType.labelEn}) with real-time GPS & photo has been recorded!"
            }

            _transient.update { state ->
                result.fold(
                    onSuccess = {
                        state.copy(
                            busy = false,
                            attendanceSuccessMessage = msg,
                            adminBannerMessage = msg
                        )
                    },
                    onFailure = { err ->
                        state.copy(
                            busy = false,
                            errorMessage = err.message
                        )
                    }
                )
            }
        }
    }

    private data class CorePortalData(
        val user: UserProfile?,
        val config: AppKarmaConfig,
        val feed: List<KarmaFeedPost>,
        val videos: List<KarmaVideo>,
        val submissions: List<KarmaSubmission>
    )

    class Factory(
        private val application: Application,
        private val firebaseUser: FirebaseUser
    ) : ViewModelProvider.Factory {
        @Suppress("UNCHECKED_CAST")
        override fun <T : ViewModel> create(modelClass: Class<T>): T {
            return KarmaPortalViewModel(application, firebaseUser) as T
        }
    }
}
