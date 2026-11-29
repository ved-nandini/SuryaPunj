package org.jayatusuryapunj.suryapunj.ui.components

import android.Manifest
import android.annotation.SuppressLint
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.location.Geocoder
import android.location.Location
import android.location.LocationManager
import android.net.Uri
import android.os.Build
import android.os.CancellationSignal
import android.util.Base64
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.PickVisualMediaRequest
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowForward
import androidx.compose.material.icons.automirrored.filled.Login
import androidx.compose.material.icons.automirrored.filled.Logout
import androidx.compose.material.icons.filled.Badge
import androidx.compose.material.icons.filled.CameraAlt
import androidx.compose.material.icons.filled.CheckCircle
import androidx.compose.material.icons.filled.GpsFixed
import androidx.compose.material.icons.filled.History
import androidx.compose.material.icons.filled.LocationOn
import androidx.compose.material.icons.filled.Map
import androidx.compose.material.icons.filled.PhotoLibrary
import androidx.compose.material.icons.filled.Refresh
import androidx.compose.material.icons.filled.VerifiedUser
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.FilterChip
import androidx.compose.material3.FilterChipDefaults
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.core.content.ContextCompat
import coil.compose.AsyncImage
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.coroutines.suspendCancellableCoroutine
import kotlinx.coroutines.withContext
import kotlinx.coroutines.withTimeoutOrNull
import org.jayatusuryapunj.suryapunj.R
import org.jayatusuryapunj.suryapunj.data.OrganizationsData
import org.jayatusuryapunj.suryapunj.model.AttendanceType
import org.jayatusuryapunj.suryapunj.model.Language
import org.jayatusuryapunj.suryapunj.model.StaffAttendanceRecord
import org.jayatusuryapunj.suryapunj.model.StaffPermission
import org.jayatusuryapunj.suryapunj.ui.theme.AcademicBlue
import org.jayatusuryapunj.suryapunj.ui.theme.AcademicNavy
import org.jayatusuryapunj.suryapunj.ui.theme.PlaySchoolMagenta
import org.jayatusuryapunj.suryapunj.ui.theme.Saffron50
import org.jayatusuryapunj.suryapunj.ui.theme.Saffron100
import org.jayatusuryapunj.suryapunj.ui.theme.Saffron200
import org.jayatusuryapunj.suryapunj.ui.theme.Saffron700
import org.jayatusuryapunj.suryapunj.ui.theme.Saffron900
import org.jayatusuryapunj.suryapunj.ui.theme.Slate100
import org.jayatusuryapunj.suryapunj.ui.theme.Slate200
import org.jayatusuryapunj.suryapunj.ui.theme.Slate500
import org.jayatusuryapunj.suryapunj.ui.theme.Slate600
import org.jayatusuryapunj.suryapunj.ui.theme.Slate700
import org.jayatusuryapunj.suryapunj.ui.theme.Slate900
import org.jayatusuryapunj.suryapunj.ui.theme.StatusApprovedBg
import org.jayatusuryapunj.suryapunj.ui.theme.StatusApprovedText
import org.jayatusuryapunj.suryapunj.ui.theme.StatusPendingBg
import org.jayatusuryapunj.suryapunj.ui.theme.StatusPendingText
import org.jayatusuryapunj.suryapunj.viewmodel.AppUiState
import java.util.Locale
import kotlin.coroutines.resume

data class CapturedGpsLocation(
    val latitude: Double,
    val longitude: Double,
    val accuracyMeters: Double,
    val addressText: String
)

/**
 * Fetches real-time GPS location from the Android device's LocationManager and reverse-geocodes it.
 */
@SuppressLint("MissingPermission")
suspend fun fetchRealTimeGpsLocation(context: Context, lang: Language): Result<CapturedGpsLocation> =
    withContext(Dispatchers.IO) {
        try {
            val hasFine = ContextCompat.checkSelfPermission(
                context,
                Manifest.permission.ACCESS_FINE_LOCATION
            ) == PackageManager.PERMISSION_GRANTED
            val hasCoarse = ContextCompat.checkSelfPermission(
                context,
                Manifest.permission.ACCESS_COARSE_LOCATION
            ) == PackageManager.PERMISSION_GRANTED

            if (!hasFine && !hasCoarse) {
                return@withContext Result.failure(
                    SecurityException(
                        if (lang == Language.HI) "कृपया GPS लोकेशन की अनुमति दें।"
                        else "Please grant GPS location permission."
                    )
                )
            }

            val locationManager = context.getSystemService(Context.LOCATION_SERVICE) as? LocationManager
                ?: return@withContext Result.failure(IllegalStateException("Location service unavailable."))

            val providers = listOf(
                LocationManager.GPS_PROVIDER,
                LocationManager.NETWORK_PROVIDER,
                LocationManager.PASSIVE_PROVIDER
            ).filter { runCatching { locationManager.isProviderEnabled(it) }.getOrDefault(false) }

            var location: Location? = null

            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
                for (provider in providers) {
                    val fresh = withTimeoutOrNull(3500L) {
                        suspendCancellableCoroutine<Location?> { cont ->
                            val signal = CancellationSignal()
                            cont.invokeOnCancellation { signal.cancel() }
                            runCatching {
                                locationManager.getCurrentLocation(
                                    provider,
                                    signal,
                                    ContextCompat.getMainExecutor(context)
                                ) { loc ->
                                    if (cont.isActive) cont.resume(loc)
                                }
                            }.onFailure {
                                if (cont.isActive) cont.resume(null)
                            }
                        }
                    }
                    if (fresh != null) {
                        location = fresh
                        break
                    }
                }
            }

            if (location == null) {
                val candidates = listOf(
                    LocationManager.GPS_PROVIDER,
                    LocationManager.NETWORK_PROVIDER,
                    LocationManager.PASSIVE_PROVIDER
                ).mapNotNull { provider ->
                    runCatching { locationManager.getLastKnownLocation(provider) }.getOrNull()
                }
                location = candidates.maxByOrNull { it.time }
            }

            if (location == null) {
                return@withContext Result.failure(
                    IllegalStateException(
                        if (lang == Language.HI) {
                            "डिवाइस पर GPS सिग्नल उपलब्ध नहीं है। कृपया लोकेशन/GPS चालू करें और पुनः प्रयास करें।"
                        } else {
                            "No GPS signal available on device. Please enable Location/GPS and try again."
                        }
                    )
                )
            }

            val lat = location.latitude
            val lng = location.longitude
            val acc = location.accuracy.toDouble().coerceAtLeast(1.0)

            val address = runCatching {
                @Suppress("DEPRECATION")
                val geocoder = Geocoder(context, if (lang == Language.HI) Locale("hi", "IN") else Locale.ENGLISH)
                @Suppress("DEPRECATION")
                val results = geocoder.getFromLocation(lat, lng, 1)
                val first = results?.firstOrNull()
                if (first != null) {
                    buildList {
                        first.subLocality?.takeIf { it.isNotBlank() }?.let { add(it) }
                        first.locality?.takeIf { it.isNotBlank() }?.let { add(it) }
                        first.adminArea?.takeIf { it.isNotBlank() }?.let { add(it) }
                    }.joinToString(", ").ifBlank {
                        first.getAddressLine(0).orEmpty()
                    }
                } else {
                    ""
                }
            }.getOrDefault("").ifBlank {
                String.format(Locale.US, "GPS %.5f, %.5f", lat, lng)
            }

            Result.success(
                CapturedGpsLocation(
                    latitude = lat,
                    longitude = lng,
                    accuracyMeters = acc,
                    addressText = address
                )
            )
        } catch (e: Exception) {
            Result.failure(e)
        }
    }

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun StaffRoleAndAttendanceSection(
    uiState: AppUiState,
    preselectedSegmentId: String? = null,
    onOpenSegment: ((String) -> Unit)? = null,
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
    onClearAttendanceNotice: () -> Unit = {}
) {
    val context = LocalContext.current
    val scope = rememberCoroutineScope()
    val hi = uiState.lang == Language.HI
    val assignedSegments = remember(uiState.user, uiState.isMasterAdmin, preselectedSegmentId) {
        val base = uiState.effectiveAssignedSegments
        if (preselectedSegmentId != null && !base.contains(preselectedSegmentId)) {
            listOf(preselectedSegmentId) + base
        } else {
            base.ifEmpty { listOf("sea", "mothers-lap", "karma") }
        }
    }

    var selectedSegmentId by remember(preselectedSegmentId, assignedSegments) {
        mutableStateOf(preselectedSegmentId ?: assignedSegments.firstOrNull() ?: "sea")
    }
    var attendanceType by remember { mutableStateOf(AttendanceType.CHECK_IN) }
    var shiftNote by remember { mutableStateOf("") }
    var capturedBitmap by remember { mutableStateOf<Bitmap?>(null) }
    var fallbackPhotoUri by remember { mutableStateOf<Uri?>(null) }
    var gpsLocation by remember { mutableStateOf<CapturedGpsLocation?>(null) }
    var gpsLoading by remember { mutableStateOf(false) }
    var localError by remember { mutableStateOf<String?>(null) }

    val cameraLauncher = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.TakePicturePreview()
    ) { bitmap ->
        if (bitmap != null) {
            capturedBitmap = bitmap
            fallbackPhotoUri = null
            localError = null
        }
    }

    val cameraPermissionLauncher = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.RequestPermission()
    ) { granted ->
        if (granted) {
            cameraLauncher.launch(null)
        } else {
            localError = if (hi) {
                "अटेंडेंस के लिए कैमरा अनुमति आवश्यक है।"
            } else {
                "Camera permission is required to capture attendance photo."
            }
        }
    }

    val fallbackPhotoPicker = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.PickVisualMedia()
    ) { uri ->
        if (uri != null) {
            fallbackPhotoUri = uri
            capturedBitmap = null
            localError = null
        }
    }

    val locationPermissionsLauncher = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.RequestMultiplePermissions()
    ) { grants ->
        val granted = grants[Manifest.permission.ACCESS_FINE_LOCATION] == true ||
            grants[Manifest.permission.ACCESS_COARSE_LOCATION] == true
        if (granted) {
            gpsLoading = true
            localError = null
            scope.launch {
                val res = fetchRealTimeGpsLocation(context, uiState.lang)
                gpsLoading = false
                res.fold(
                    onSuccess = { loc -> gpsLocation = loc },
                    onFailure = { err -> localError = err.message }
                )
            }
        } else {
            localError = if (hi) {
                "रियल-टाइम GPS अटेंडेंस के लिए लोकेशन अनुमति आवश्यक है।"
            } else {
                "Location permission is required for real-time GPS attendance."
            }
        }
    }

    fun triggerGpsCapture() {
        val hasFine = ContextCompat.checkSelfPermission(
            context,
            Manifest.permission.ACCESS_FINE_LOCATION
        ) == PackageManager.PERMISSION_GRANTED
        val hasCoarse = ContextCompat.checkSelfPermission(
            context,
            Manifest.permission.ACCESS_COARSE_LOCATION
        ) == PackageManager.PERMISSION_GRANTED

        if (hasFine || hasCoarse) {
            gpsLoading = true
            localError = null
            scope.launch {
                val res = fetchRealTimeGpsLocation(context, uiState.lang)
                gpsLoading = false
                res.fold(
                    onSuccess = { loc -> gpsLocation = loc },
                    onFailure = { err -> localError = err.message }
                )
            }
        } else {
            locationPermissionsLauncher.launch(
                arrayOf(
                    Manifest.permission.ACCESS_FINE_LOCATION,
                    Manifest.permission.ACCESS_COARSE_LOCATION
                )
            )
        }
    }

    fun triggerCameraCapture() {
        val hasCamera = ContextCompat.checkSelfPermission(
            context,
            Manifest.permission.CAMERA
        ) == PackageManager.PERMISSION_GRANTED
        if (hasCamera) {
            cameraLauncher.launch(null)
        } else {
            cameraPermissionLauncher.launch(Manifest.permission.CAMERA)
        }
    }

    LaunchedEffect(uiState.attendanceSuccessMessage) {
        if (uiState.attendanceSuccessMessage != null) {
            capturedBitmap = null
            fallbackPhotoUri = null
            shiftNote = ""
        }
    }

    Column(
        verticalArrangement = Arrangement.spacedBy(14.dp)
    ) {
        // 1. Staff Profile & Multi-Segment Assignments Overview Card
        Card(
            shape = RoundedCornerShape(24.dp),
            colors = CardDefaults.cardColors(containerColor = Color.White),
            border = BorderStroke(1.5.dp, Saffron200),
            modifier = Modifier
                .fillMaxWidth()
                .testTag("staff_profile_roles_card")
        ) {
            Column(modifier = Modifier.padding(16.dp)) {
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(10.dp)
                ) {
                    Surface(
                        shape = CircleShape,
                        color = Saffron100,
                        modifier = Modifier.size(40.dp)
                    ) {
                        Box(contentAlignment = Alignment.Center) {
                            Icon(
                                imageVector = Icons.Default.Badge,
                                contentDescription = null,
                                tint = Saffron700,
                                modifier = Modifier.size(22.dp)
                            )
                        }
                    }
                    Column(modifier = Modifier.weight(1f)) {
                        Text(
                            text = if (hi) "स्टाफ प्रोफाइल, प्रकल्प एवं अधिकार" else "Staff Profile, Assigned Segments & Access",
                            style = MaterialTheme.typography.titleMedium,
                            fontWeight = FontWeight.ExtraBold,
                            color = Slate900
                        )
                        Text(
                            text = if (hi) {
                                "आपको असाइन किए गए प्रकल्प (Single/Multiple) और आपकी भूमिका"
                            } else {
                                "Your assigned segments (single/multiple) and role permissions"
                            },
                            style = MaterialTheme.typography.labelSmall,
                            color = Slate500
                        )
                    }
                }

                Spacer(modifier = Modifier.height(12.dp))

                // Assigned Segments with Per-Segment Role and Quick Open
                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    assignedSegments.forEach { segId ->
                        val segName = OrganizationsData.segmentDisplayName(segId, uiState.lang)
                        val roleTitle = uiState.roleInSegment(segId)
                        val accentColor = when (segId) {
                            "mothers-lap" -> PlaySchoolMagenta
                            "sea" -> AcademicNavy
                            else -> Saffron700
                        }

                        Surface(
                            shape = RoundedCornerShape(16.dp),
                            color = accentColor.copy(alpha = 0.07f),
                            border = BorderStroke(1.dp, accentColor.copy(alpha = 0.25f)),
                            modifier = Modifier
                                .fillMaxWidth()
                                .then(
                                    if (onOpenSegment != null) {
                                        Modifier.clickable { onOpenSegment(segId) }
                                    } else {
                                        Modifier
                                    }
                                )
                                .testTag("staff_assigned_segment_$segId")
                        ) {
                            Row(
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.SpaceBetween,
                                modifier = Modifier.padding(horizontal = 14.dp, vertical = 10.dp)
                            ) {
                                Column(modifier = Modifier.weight(1f)) {
                                    Text(
                                        text = segName,
                                        style = MaterialTheme.typography.bodyMedium,
                                        fontWeight = FontWeight.ExtraBold,
                                        color = Slate900
                                    )
                                    Text(
                                        text = (if (hi) "भूमिका: " else "Role: ") + roleTitle,
                                        style = MaterialTheme.typography.labelMedium,
                                        fontWeight = FontWeight.Bold,
                                        color = accentColor
                                    )
                                }
                                if (onOpenSegment != null) {
                                    Surface(
                                        shape = RoundedCornerShape(50),
                                        color = accentColor
                                    ) {
                                        Row(
                                            verticalAlignment = Alignment.CenterVertically,
                                            modifier = Modifier.padding(horizontal = 10.dp, vertical = 6.dp)
                                        ) {
                                            Text(
                                                text = if (hi) "प्रकल्प खोलें" else "Open",
                                                style = MaterialTheme.typography.labelSmall,
                                                fontWeight = FontWeight.Bold,
                                                color = Color.White
                                            )
                                            Spacer(modifier = Modifier.width(4.dp))
                                            Icon(
                                                imageVector = Icons.AutoMirrored.Filled.ArrowForward,
                                                contentDescription = null,
                                                tint = Color.White,
                                                modifier = Modifier.size(14.dp)
                                            )
                                        }
                                    }
                                }
                            }
                        }
                    }
                }

                Spacer(modifier = Modifier.height(12.dp))

                Text(
                    text = if (hi) "अधिकृत ऐप एक्सेस (Permissions):" else "Granted App Permissions:",
                    style = MaterialTheme.typography.labelMedium,
                    fontWeight = FontWeight.Bold,
                    color = Slate700
                )
                Spacer(modifier = Modifier.height(6.dp))

                FlowRow(
                    horizontalArrangement = Arrangement.spacedBy(6.dp),
                    verticalArrangement = Arrangement.spacedBy(6.dp)
                ) {
                    StaffPermission.entries.forEach { perm ->
                        val granted = uiState.hasStaffPermission(perm)
                        if (granted) {
                            Surface(
                                shape = RoundedCornerShape(50),
                                color = StatusApprovedBg,
                                border = BorderStroke(1.dp, StatusApprovedText.copy(alpha = 0.25f))
                            ) {
                                Row(
                                    verticalAlignment = Alignment.CenterVertically,
                                    modifier = Modifier.padding(horizontal = 10.dp, vertical = 5.dp)
                                ) {
                                    Icon(
                                        imageVector = Icons.Default.VerifiedUser,
                                        contentDescription = null,
                                        tint = StatusApprovedText,
                                        modifier = Modifier.size(13.dp)
                                    )
                                    Spacer(modifier = Modifier.width(4.dp))
                                    Text(
                                        text = if (hi) perm.labelHi else perm.labelEn,
                                        style = MaterialTheme.typography.labelSmall,
                                        fontWeight = FontWeight.Bold,
                                        color = StatusApprovedText
                                    )
                                }
                            }
                        }
                    }
                }
            }
        }

        // 2. Common Real-Time GPS & Live Camera Photo Attendance Card
        Card(
            shape = RoundedCornerShape(24.dp),
            colors = CardDefaults.cardColors(containerColor = Color.White),
            border = BorderStroke(1.5.dp, Saffron200),
            modifier = Modifier
                .fillMaxWidth()
                .testTag("staff_common_attendance_card")
        ) {
            Column(modifier = Modifier.padding(16.dp)) {
                Box(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clip(RoundedCornerShape(18.dp))
                        .background(
                            Brush.linearGradient(
                                listOf(Saffron900, Saffron700, AcademicBlue)
                            )
                        )
                        .padding(14.dp)
                ) {
                    Column {
                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(8.dp)
                        ) {
                            Icon(
                                imageVector = Icons.Default.GpsFixed,
                                contentDescription = stringResource(R.string.cd_gps_location),
                                tint = Color.White,
                                modifier = Modifier.size(20.dp)
                            )
                            Text(
                                text = if (hi) {
                                    "स्टाफ कॉमन अटेंडेंस (GPS + लाइव फोटो)"
                                } else {
                                    "Staff Common Attendance (GPS + Live Photo)"
                                },
                                style = MaterialTheme.typography.titleMedium,
                                fontWeight = FontWeight.ExtraBold,
                                color = Color.White
                            )
                        }
                        Spacer(modifier = Modifier.height(4.dp))
                        Text(
                            text = if (hi) {
                                "रियल-टाइम कैमरा फोटो और लाइव GPS लोकेशन कैप्चर होने पर आपकी उपस्थिति सीधे मास्टर एडमिन व एडमिन डेटाबेस में दर्ज होगी।"
                            } else {
                                "Captures your real-time camera photo and live GPS coordinates and logs attendance directly to the Master Admin & Admin database."
                            },
                            style = MaterialTheme.typography.bodySmall,
                            color = Saffron100
                        )
                    }
                }

                Spacer(modifier = Modifier.height(14.dp))

                // Success Banner
                if (!uiState.attendanceSuccessMessage.isNullOrBlank()) {
                    Surface(
                        shape = RoundedCornerShape(14.dp),
                        color = StatusApprovedBg,
                        border = BorderStroke(1.dp, StatusApprovedText.copy(alpha = 0.3f)),
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(bottom = 12.dp)
                    ) {
                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            modifier = Modifier.padding(12.dp)
                        ) {
                            Icon(
                                imageVector = Icons.Default.CheckCircle,
                                contentDescription = null,
                                tint = StatusApprovedText,
                                modifier = Modifier.size(20.dp)
                            )
                            Spacer(modifier = Modifier.width(8.dp))
                            Text(
                                text = uiState.attendanceSuccessMessage,
                                style = MaterialTheme.typography.bodySmall,
                                fontWeight = FontWeight.Bold,
                                color = StatusApprovedText,
                                modifier = Modifier.weight(1f)
                            )
                            Text(
                                text = "✕",
                                fontWeight = FontWeight.Bold,
                                color = StatusApprovedText,
                                modifier = Modifier
                                    .clickable { onClearAttendanceNotice() }
                                    .padding(4.dp)
                            )
                        }
                    }
                }

                // Error Banner
                val activeError = localError ?: uiState.errorMessage
                if (!activeError.isNullOrBlank()) {
                    Surface(
                        shape = RoundedCornerShape(14.dp),
                        color = Color(0xFFFEF2F2),
                        border = BorderStroke(1.dp, Color(0xFFFECACA)),
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(bottom = 12.dp)
                    ) {
                        Text(
                            text = activeError,
                            style = MaterialTheme.typography.bodySmall,
                            fontWeight = FontWeight.SemiBold,
                            color = Color(0xFFB91C1C),
                            modifier = Modifier.padding(12.dp)
                        )
                    }
                }

                // Step 1: Select Assigned Segment
                Text(
                    text = if (hi) "1. अपना प्रकल्प चुनें (Select Segment)" else "1. Select Assigned Segment",
                    style = MaterialTheme.typography.labelLarge,
                    fontWeight = FontWeight.Bold,
                    color = Slate900
                )
                Spacer(modifier = Modifier.height(6.dp))
                Row(
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                    modifier = Modifier
                        .fillMaxWidth()
                        .horizontalScroll(rememberScrollState())
                ) {
                    assignedSegments.forEach { segId ->
                        val selected = selectedSegmentId == segId
                        FilterChip(
                            selected = selected,
                            onClick = { selectedSegmentId = segId },
                            label = {
                                Text(
                                    text = OrganizationsData.segmentDisplayName(segId, uiState.lang),
                                    fontWeight = if (selected) FontWeight.ExtraBold else FontWeight.SemiBold
                                )
                            },
                            colors = FilterChipDefaults.filterChipColors(
                                selectedContainerColor = Saffron700,
                                selectedLabelColor = Color.White
                            ),
                            modifier = Modifier.testTag("attendance_segment_chip_$segId")
                        )
                    }
                }
                Text(
                    text = (if (hi) "चयनित प्रकल्प में आपकी भूमिका: " else "Your Role in Selected Segment: ") +
                        uiState.roleInSegment(selectedSegmentId),
                    style = MaterialTheme.typography.labelSmall,
                    fontWeight = FontWeight.Bold,
                    color = Saffron700,
                    modifier = Modifier.padding(top = 4.dp)
                )

                Spacer(modifier = Modifier.height(12.dp))

                // Step 2: Check-In / Check-Out Toggle
                Text(
                    text = if (hi) "2. उपस्थिति प्रकार (Check-In / Check-Out)" else "2. Attendance Type",
                    style = MaterialTheme.typography.labelLarge,
                    fontWeight = FontWeight.Bold,
                    color = Slate900
                )
                Spacer(modifier = Modifier.height(6.dp))
                Row(
                    horizontalArrangement = Arrangement.spacedBy(10.dp),
                    modifier = Modifier.fillMaxWidth()
                ) {
                    AttendanceType.entries.forEach { type ->
                        val selected = attendanceType == type
                        val icon = if (type == AttendanceType.CHECK_IN) {
                            Icons.AutoMirrored.Filled.Login
                        } else {
                            Icons.AutoMirrored.Filled.Logout
                        }
                        Surface(
                            shape = RoundedCornerShape(14.dp),
                            color = if (selected) Saffron700 else Saffron50,
                            border = BorderStroke(1.dp, if (selected) Saffron700 else Saffron200),
                            modifier = Modifier
                                .weight(1f)
                                .clickable { attendanceType = type }
                                .testTag("attendance_type_${type.wireKey}")
                        ) {
                            Row(
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.Center,
                                modifier = Modifier.padding(vertical = 12.dp, horizontal = 10.dp)
                            ) {
                                Icon(
                                    imageVector = icon,
                                    contentDescription = null,
                                    tint = if (selected) Color.White else Saffron700,
                                    modifier = Modifier.size(18.dp)
                                )
                                Spacer(modifier = Modifier.width(6.dp))
                                Text(
                                    text = if (hi) type.labelHi else type.labelEn,
                                    style = MaterialTheme.typography.labelLarge,
                                    fontWeight = FontWeight.Bold,
                                    color = if (selected) Color.White else Saffron900
                                )
                            }
                        }
                    }
                }

                Spacer(modifier = Modifier.height(14.dp))

                // Step 3: Real-Time Camera Photo Capture
                Text(
                    text = if (hi) "3. रियल-टाइम फोटो कैप्चर करें (Live Photo)" else "3. Capture Real-Time Photo",
                    style = MaterialTheme.typography.labelLarge,
                    fontWeight = FontWeight.Bold,
                    color = Slate900
                )
                Spacer(modifier = Modifier.height(8.dp))

                if (capturedBitmap != null || fallbackPhotoUri != null) {
                    Box(
                        modifier = Modifier
                            .fillMaxWidth()
                            .height(190.dp)
                            .clip(RoundedCornerShape(16.dp))
                            .background(Slate100)
                    ) {
                        if (capturedBitmap != null) {
                            Image(
                                bitmap = capturedBitmap!!.asImageBitmap(),
                                contentDescription = stringResource(R.string.cd_attendance_photo),
                                contentScale = ContentScale.Crop,
                                modifier = Modifier.fillMaxSize()
                            )
                        } else if (fallbackPhotoUri != null) {
                            AsyncImage(
                                model = fallbackPhotoUri,
                                contentDescription = stringResource(R.string.cd_attendance_photo),
                                contentScale = ContentScale.Crop,
                                modifier = Modifier.fillMaxSize()
                            )
                        }
                        Surface(
                            shape = RoundedCornerShape(50),
                            color = StatusApprovedBg,
                            modifier = Modifier
                                .align(Alignment.TopStart)
                                .padding(10.dp)
                        ) {
                            Row(
                                verticalAlignment = Alignment.CenterVertically,
                                modifier = Modifier.padding(horizontal = 10.dp, vertical = 5.dp)
                            ) {
                                Icon(
                                    imageVector = Icons.Default.CheckCircle,
                                    contentDescription = null,
                                    tint = StatusApprovedText,
                                    modifier = Modifier.size(14.dp)
                                )
                                Spacer(modifier = Modifier.width(4.dp))
                                Text(
                                    text = if (hi) "फोटो कैप्चर हो गई" else "Photo Ready",
                                    style = MaterialTheme.typography.labelSmall,
                                    fontWeight = FontWeight.Bold,
                                    color = StatusApprovedText
                                )
                            }
                        }
                    }
                    Spacer(modifier = Modifier.height(8.dp))
                }

                Row(
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Button(
                        onClick = { triggerCameraCapture() },
                        shape = RoundedCornerShape(14.dp),
                        colors = ButtonDefaults.buttonColors(
                            containerColor = Saffron700,
                            contentColor = Color.White
                        ),
                        modifier = Modifier
                            .weight(1f)
                            .height(48.dp)
                            .testTag("capture_attendance_camera_button")
                    ) {
                        Icon(
                            imageVector = Icons.Default.CameraAlt,
                            contentDescription = stringResource(R.string.cd_attendance_photo),
                            modifier = Modifier.size(18.dp)
                        )
                        Spacer(modifier = Modifier.width(6.dp))
                        Text(
                            text = if (capturedBitmap != null) {
                                if (hi) "दोबारा कैमरा फोटो लें" else "Retake Camera Photo"
                            } else {
                                if (hi) "लाइव कैमरा फोटो लें" else "Take Live Camera Photo"
                            },
                            fontWeight = FontWeight.Bold,
                            fontSize = 13.sp
                        )
                    }

                    OutlinedButton(
                        onClick = {
                            fallbackPhotoPicker.launch(
                                PickVisualMediaRequest(ActivityResultContracts.PickVisualMedia.ImageOnly)
                            )
                        },
                        shape = RoundedCornerShape(14.dp),
                        border = BorderStroke(1.dp, Saffron200),
                        modifier = Modifier
                            .height(48.dp)
                            .testTag("pick_attendance_photo_fallback")
                    ) {
                        Icon(
                            imageVector = Icons.Default.PhotoLibrary,
                            contentDescription = stringResource(R.string.cd_attendance_photo),
                            tint = Saffron700,
                            modifier = Modifier.size(18.dp)
                        )
                    }
                }

                Spacer(modifier = Modifier.height(14.dp))

                // Step 4: Real-Time GPS Location Capture
                Text(
                    text = if (hi) "4. रियल-टाइम GPS लोकेशन कैप्चर करें" else "4. Capture Real-Time GPS Location",
                    style = MaterialTheme.typography.labelLarge,
                    fontWeight = FontWeight.Bold,
                    color = Slate900
                )
                Spacer(modifier = Modifier.height(8.dp))

                Surface(
                    shape = RoundedCornerShape(16.dp),
                    color = if (gpsLocation != null) StatusApprovedBg else Saffron50,
                    border = BorderStroke(
                        1.dp,
                        if (gpsLocation != null) StatusApprovedText.copy(alpha = 0.3f) else Saffron200
                    ),
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Column(modifier = Modifier.padding(12.dp)) {
                        if (gpsLocation != null) {
                            val loc = gpsLocation!!
                            Row(
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.spacedBy(8.dp)
                            ) {
                                Icon(
                                    imageVector = Icons.Default.LocationOn,
                                    contentDescription = stringResource(R.string.cd_gps_location),
                                    tint = StatusApprovedText,
                                    modifier = Modifier.size(20.dp)
                                )
                                Column(modifier = Modifier.weight(1f)) {
                                    Text(
                                        text = loc.addressText,
                                        style = MaterialTheme.typography.bodyMedium,
                                        fontWeight = FontWeight.ExtraBold,
                                        color = Slate900
                                    )
                                    Text(
                                        text = String.format(
                                            Locale.US,
                                            "Lat: %.5f, Lng: %.5f (±%.0fm)",
                                            loc.latitude,
                                            loc.longitude,
                                            loc.accuracyMeters
                                        ),
                                        style = MaterialTheme.typography.labelSmall,
                                        color = StatusApprovedText,
                                        fontWeight = FontWeight.Bold
                                    )
                                }
                            }
                        } else {
                            Text(
                                text = if (hi) {
                                    "अभी GPS लोकेशन कैप्चर नहीं हुई है। नीचे दिए गए बटन को दबाकर अपनी वर्तमान लोकेशन दर्ज करें।"
                                } else {
                                    "GPS location not captured yet. Tap the button below to fetch your live coordinates."
                                },
                                style = MaterialTheme.typography.bodySmall,
                                color = Slate600
                            )
                        }

                        Spacer(modifier = Modifier.height(10.dp))

                        OutlinedButton(
                            onClick = { triggerGpsCapture() },
                            enabled = !gpsLoading,
                            shape = RoundedCornerShape(12.dp),
                            border = BorderStroke(1.dp, Saffron700),
                            modifier = Modifier
                                .fillMaxWidth()
                                .height(48.dp)
                                .testTag("capture_gps_location_button")
                        ) {
                            if (gpsLoading) {
                                CircularProgressIndicator(
                                    modifier = Modifier.size(18.dp),
                                    strokeWidth = 2.dp,
                                    color = Saffron700
                                )
                                Spacer(modifier = Modifier.width(8.dp))
                                Text(
                                    text = if (hi) "लाइव GPS प्राप्त हो रहा है..." else "Fetching Live GPS...",
                                    fontWeight = FontWeight.Bold,
                                    color = Saffron700
                                )
                            } else {
                                Icon(
                                    imageVector = if (gpsLocation == null) Icons.Default.GpsFixed else Icons.Default.Refresh,
                                    contentDescription = stringResource(R.string.cd_gps_location),
                                    tint = Saffron700,
                                    modifier = Modifier.size(18.dp)
                                )
                                Spacer(modifier = Modifier.width(8.dp))
                                Text(
                                    text = if (gpsLocation == null) {
                                        if (hi) "रियल-टाइम GPS लोकेशन कैप्चर करें" else "Capture Real-Time GPS Location"
                                    } else {
                                        if (hi) "GPS लोकेशन रिफ्रेश करें" else "Refresh GPS Location"
                                    },
                                    fontWeight = FontWeight.Bold,
                                    color = Saffron700
                                )
                            }
                        }
                    }
                }

                Spacer(modifier = Modifier.height(12.dp))

                // Optional Shift / Duty Note
                OutlinedTextField(
                    value = shiftNote,
                    onValueChange = { shiftNote = it },
                    label = {
                        Text(
                            if (hi) "शिफ्ट / कार्य विवरण (वैकल्पिक)"
                            else "Shift / Duty Note (Optional)"
                        )
                    },
                    singleLine = true,
                    shape = RoundedCornerShape(14.dp),
                    modifier = Modifier
                        .fillMaxWidth()
                        .testTag("attendance_note_input")
                )

                Spacer(modifier = Modifier.height(14.dp))

                val canSubmit = !uiState.busy &&
                    (capturedBitmap != null || fallbackPhotoUri != null) &&
                    gpsLocation != null

                Button(
                    onClick = {
                        val loc = gpsLocation ?: return@Button
                        onSubmitAttendance(
                            selectedSegmentId,
                            attendanceType,
                            loc.latitude,
                            loc.longitude,
                            loc.accuracyMeters,
                            loc.addressText,
                            capturedBitmap,
                            fallbackPhotoUri,
                            shiftNote
                        )
                    },
                    enabled = canSubmit,
                    shape = RoundedCornerShape(16.dp),
                    colors = ButtonDefaults.buttonColors(
                        containerColor = AcademicNavy,
                        contentColor = Color.White
                    ),
                    modifier = Modifier
                        .fillMaxWidth()
                        .height(54.dp)
                        .testTag("submit_staff_attendance_button")
                ) {
                    if (uiState.busy) {
                        CircularProgressIndicator(
                            modifier = Modifier.size(20.dp),
                            strokeWidth = 2.dp,
                            color = Color.White
                        )
                        Spacer(modifier = Modifier.width(10.dp))
                    } else {
                        Icon(
                            imageVector = Icons.Default.CheckCircle,
                            contentDescription = null,
                            modifier = Modifier.size(20.dp)
                        )
                        Spacer(modifier = Modifier.width(8.dp))
                    }
                    Text(
                        text = if (hi) {
                            "GPS व फोटो के साथ उपस्थिति दर्ज करें"
                        } else {
                            "Mark GPS & Photo Attendance Now"
                        },
                        style = MaterialTheme.typography.titleSmall,
                        fontWeight = FontWeight.ExtraBold
                    )
                }
            }
        }

        // 3. Staff Member's Own Recent Attendance Logs
        Card(
            shape = RoundedCornerShape(24.dp),
            colors = CardDefaults.cardColors(containerColor = Color.White),
            border = BorderStroke(1.dp, Saffron100),
            modifier = Modifier
                .fillMaxWidth()
                .testTag("staff_own_attendance_history_card")
        ) {
            Column(modifier = Modifier.padding(16.dp)) {
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    Icon(
                        imageVector = Icons.Default.History,
                        contentDescription = null,
                        tint = Saffron700,
                        modifier = Modifier.size(20.dp)
                    )
                    Text(
                        text = if (hi) {
                            "मेरी उपस्थिति का विवरण (${uiState.userAttendanceRecords.size})"
                        } else {
                            "My Attendance History (${uiState.userAttendanceRecords.size})"
                        },
                        style = MaterialTheme.typography.titleMedium,
                        fontWeight = FontWeight.ExtraBold,
                        color = Slate900
                    )
                }

                Spacer(modifier = Modifier.height(10.dp))

                if (uiState.userAttendanceRecords.isEmpty()) {
                    Text(
                        text = if (hi) {
                            "अभी तक आपकी कोई GPS अटेंडेंस दर्ज नहीं है।"
                        } else {
                            "No GPS attendance records logged yet."
                        },
                        style = MaterialTheme.typography.bodySmall,
                        color = Slate500
                    )
                } else {
                    Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                        uiState.userAttendanceRecords.take(10).forEach { record ->
                            StaffAttendanceRecordCard(
                                record = record,
                                lang = uiState.lang,
                                showStaffIdentity = false
                            )
                        }
                    }
                }
            }
        }
    }
}

@Composable
fun StaffAttendanceRecordCard(
    record: StaffAttendanceRecord,
    lang: Language,
    showStaffIdentity: Boolean = true
) {
    val context = LocalContext.current
    val hi = lang == Language.HI
    val isCheckIn = record.attendanceType == AttendanceType.CHECK_IN

    val decodedBitmap = remember(record.photoUrl) {
        runCatching {
            if (record.photoUrl.startsWith("data:image")) {
                val base64Part = record.photoUrl.substringAfter("base64,", "")
                if (base64Part.isNotEmpty()) {
                    val bytes = Base64.decode(base64Part, Base64.DEFAULT)
                    BitmapFactory.decodeByteArray(bytes, 0, bytes.size)
                } else null
            } else null
        }.getOrNull()
    }

    Surface(
        shape = RoundedCornerShape(18.dp),
        color = Saffron50.copy(alpha = 0.55f),
        border = BorderStroke(1.dp, Saffron200),
        modifier = Modifier
            .fillMaxWidth()
            .testTag("attendance_record_${record.id}")
    ) {
        Column(modifier = Modifier.padding(12.dp)) {
            Row(
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                // Captured Photo Thumbnail
                Box(
                    modifier = Modifier
                        .size(68.dp)
                        .clip(RoundedCornerShape(14.dp))
                        .background(Slate200)
                ) {
                    if (decodedBitmap != null) {
                        Image(
                            bitmap = decodedBitmap.asImageBitmap(),
                            contentDescription = stringResource(R.string.cd_attendance_photo),
                            contentScale = ContentScale.Crop,
                            modifier = Modifier.fillMaxSize()
                        )
                    } else if (record.photoUrl.isNotBlank()) {
                        AsyncImage(
                            model = record.photoUrl,
                            contentDescription = stringResource(R.string.cd_attendance_photo),
                            contentScale = ContentScale.Crop,
                            modifier = Modifier.fillMaxSize()
                        )
                    }
                }

                Column(modifier = Modifier.weight(1f)) {
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.SpaceBetween,
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        Surface(
                            shape = RoundedCornerShape(50),
                            color = if (isCheckIn) StatusApprovedBg else StatusPendingBg
                        ) {
                            Text(
                                text = if (hi) record.attendanceType.labelHi else record.attendanceType.labelEn,
                                style = MaterialTheme.typography.labelSmall,
                                fontWeight = FontWeight.ExtraBold,
                                color = if (isCheckIn) StatusApprovedText else StatusPendingText,
                                modifier = Modifier.padding(horizontal = 8.dp, vertical = 3.dp)
                            )
                        }
                        Text(
                            text = record.createdAt.take(16).replace("T", " "),
                            style = MaterialTheme.typography.labelSmall,
                            color = Slate500
                        )
                    }

                    Spacer(modifier = Modifier.height(4.dp))

                    if (showStaffIdentity) {
                        Text(
                            text = "${record.staffName} (${record.staffEmail})",
                            style = MaterialTheme.typography.bodyMedium,
                            fontWeight = FontWeight.ExtraBold,
                            color = Slate900,
                            maxLines = 1,
                            overflow = TextOverflow.Ellipsis
                        )
                    }

                    Text(
                        text = record.segmentName.ifBlank {
                            OrganizationsData.segmentDisplayName(record.segmentId, lang)
                        },
                        style = MaterialTheme.typography.bodySmall,
                        fontWeight = FontWeight.Bold,
                        color = Saffron900
                    )
                    Text(
                        text = (if (hi) "भूमिका: " else "Role: ") + record.roleInSegment,
                        style = MaterialTheme.typography.labelSmall,
                        color = Slate600
                    )
                }
            }

            HorizontalDivider(
                color = Saffron200.copy(alpha = 0.6f),
                modifier = Modifier.padding(vertical = 8.dp)
            )

            Row(
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.SpaceBetween,
                modifier = Modifier.fillMaxWidth()
            ) {
                Column(modifier = Modifier.weight(1f)) {
                    Text(
                        text = "📍 ${record.locationAddress}",
                        style = MaterialTheme.typography.labelMedium,
                        fontWeight = FontWeight.SemiBold,
                        color = Slate700
                    )
                    Text(
                        text = String.format(
                            Locale.US,
                            "GPS: %.5f, %.5f (±%.0fm)",
                            record.latitude,
                            record.longitude,
                            record.accuracyMeters
                        ),
                        style = MaterialTheme.typography.labelSmall,
                        color = Slate500
                    )
                    if (!record.notes.isNullOrBlank()) {
                        Text(
                            text = (if (hi) "नोट: " else "Note: ") + record.notes,
                            style = MaterialTheme.typography.labelSmall,
                            fontWeight = FontWeight.Medium,
                            color = Saffron900,
                            modifier = Modifier.padding(top = 2.dp)
                        )
                    }
                }

                OutlinedButton(
                    onClick = {
                        val uri = Uri.parse(
                            String.format(
                                Locale.US,
                                "geo:%.5f,%.5f?q=%.5f,%.5f(%s)",
                                record.latitude,
                                record.longitude,
                                record.latitude,
                                record.longitude,
                                Uri.encode(record.staffName)
                            )
                        )
                        runCatching {
                            context.startActivity(Intent(Intent.ACTION_VIEW, uri))
                        }
                    },
                    shape = RoundedCornerShape(10.dp),
                    border = BorderStroke(1.dp, Saffron200),
                    modifier = Modifier.height(36.dp)
                ) {
                    Icon(
                        imageVector = Icons.Default.Map,
                        contentDescription = stringResource(R.string.cd_gps_location),
                        tint = Saffron700,
                        modifier = Modifier.size(15.dp)
                    )
                    Spacer(modifier = Modifier.width(4.dp))
                    Text(
                        text = if (hi) "मैप" else "Map",
                        style = MaterialTheme.typography.labelSmall,
                        fontWeight = FontWeight.Bold,
                        color = Saffron700
                    )
                }
            }
        }
    }
}
