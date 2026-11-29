package org.jayatusuryapunj.suryapunj.ui.components

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.CheckCircle
import androidx.compose.material.icons.filled.Schedule
import androidx.compose.material.icons.filled.Cancel
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.composed
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import org.jayatusuryapunj.suryapunj.R
import org.jayatusuryapunj.suryapunj.model.Language
import org.jayatusuryapunj.suryapunj.model.ModerationStatus
import org.jayatusuryapunj.suryapunj.ui.theme.AmberContainer
import org.jayatusuryapunj.suryapunj.ui.theme.AmberDarkText
import org.jayatusuryapunj.suryapunj.ui.theme.CrimsonLightBg
import org.jayatusuryapunj.suryapunj.ui.theme.DeepSaffron
import org.jayatusuryapunj.suryapunj.ui.theme.DotGridAmber
import org.jayatusuryapunj.suryapunj.ui.theme.EmeraldContainer
import org.jayatusuryapunj.suryapunj.ui.theme.EmeraldText
import org.jayatusuryapunj.suryapunj.ui.theme.PureWhite
import org.jayatusuryapunj.suryapunj.ui.theme.RoyalCrimson
import org.jayatusuryapunj.suryapunj.ui.theme.SlateInk
import org.jayatusuryapunj.suryapunj.ui.theme.WarmCream
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale
import kotlin.math.ceil

fun Modifier.sansthaDotPatternBackground(): Modifier = composed {
    this
        .background(WarmCream)
        .drawBehind {
            val spacing = 20.dp.toPx()
            val radius = 1.dp.toPx()
            var y = spacing / 2f
            while (y < size.height) {
                var x = spacing / 2f
                while (x < size.width) {
                    drawCircle(
                        color = DotGridAmber,
                        radius = radius,
                        center = Offset(x, y)
                    )
                    x += spacing
                }
                y += spacing
            }
        }
}

fun resolveFeedDrawable(drawableKey: String?): Int? = when (drawableKey) {
    "media_sammelan_poster" -> R.drawable.media_sammelan_poster
    "media_sammelan_flyer" -> R.drawable.media_sammelan_flyer
    else -> null
}

fun resolveCoilImageModel(url: String?): Any? {
    if (url.isNullOrBlank()) return null
    val marker = ";base64,"
    val idx = url.indexOf(marker)
    if (url.startsWith("data:image/") && idx > 0) {
        return runCatching {
            android.util.Base64.decode(url.substring(idx + marker.length), android.util.Base64.DEFAULT)
        }.getOrNull()
    }
    return url
}

fun extractYoutubeVideoId(rawUrl: String): String? {
    val trimmed = rawUrl.trim()
    val patterns = listOf(
        Regex("youtu\\.be/([A-Za-z0-9_-]{6,})"),
        Regex("[?&]v=([A-Za-z0-9_-]{6,})"),
        Regex("/embed/([A-Za-z0-9_-]{6,})"),
        Regex("/shorts/([A-Za-z0-9_-]{6,})")
    )
    for (p in patterns) {
        val m = p.find(trimmed)
        if (m != null) return m.groupValues[1]
    }
    return null
}

fun calculateDaysLeft(eventDateIso: String): Int {
    val formats = listOf(
        "yyyy-MM-dd'T'HH:mm:ssXXX",
        "yyyy-MM-dd'T'HH:mm:ss'Z'",
        "yyyy-MM-dd"
    )
    val eventMillis = formats.firstNotNullOfOrNull { pattern ->
        runCatching {
            SimpleDateFormat(pattern, Locale.US).parse(eventDateIso)?.time
        }.getOrNull()
    } ?: return 14
    val diff = eventMillis - System.currentTimeMillis()
    return ceil(diff / (1000.0 * 60.0 * 60.0 * 24.0)).toInt().coerceAtLeast(0)
}

fun formatDisplayDate(iso: String, lang: Language): String {
    val formats = listOf(
        "yyyy-MM-dd'T'HH:mm:ssXXX",
        "yyyy-MM-dd'T'HH:mm:ss'Z'",
        "yyyy-MM-dd'T'HH:mm:ss.SSS'Z'"
    )
    val parsed: Date? = formats.firstNotNullOfOrNull { pattern ->
        runCatching { SimpleDateFormat(pattern, Locale.US).parse(iso) }.getOrNull()
    }
    if (parsed == null) return iso.take(10)
    val locale = if (lang == Language.HI) Locale("hi", "IN") else Locale("en", "IN")
    return SimpleDateFormat("d MMM yyyy", locale).format(parsed)
}

@Composable
fun ModerationStatusPill(
    status: ModerationStatus,
    label: String,
    modifier: Modifier = Modifier
) {
    val bg: Color
    val fg: Color
    val icon = when (status) {
        ModerationStatus.APPROVED -> {
            bg = EmeraldContainer
            fg = EmeraldText
            Icons.Default.CheckCircle
        }
        ModerationStatus.REJECTED -> {
            bg = CrimsonLightBg
            fg = RoyalCrimson
            Icons.Default.Cancel
        }
        ModerationStatus.PENDING -> {
            bg = AmberContainer
            fg = AmberDarkText
            Icons.Default.Schedule
        }
    }
    Row(
        modifier = modifier
            .clip(RoundedCornerShape(50))
            .background(bg)
            .padding(horizontal = 10.dp, vertical = 4.dp),
        verticalAlignment = Alignment.CenterVertically
    ) {
        Icon(
            imageVector = icon,
            contentDescription = null,
            tint = fg,
            modifier = Modifier.size(13.dp)
        )
        Spacer(modifier = Modifier.width(4.dp))
        Text(
            text = label,
            style = MaterialTheme.typography.labelSmall,
            color = fg,
            fontWeight = FontWeight.Bold
        )
    }
}

@Composable
fun DefaultUpiQrGraphic(modifier: Modifier = Modifier) {
    Box(
        modifier = modifier
            .clip(RoundedCornerShape(16.dp))
            .background(PureWhite)
            .border(1.dp, MaterialTheme.colorScheme.outline, RoundedCornerShape(16.dp))
            .padding(12.dp),
        contentAlignment = Alignment.Center
    ) {
        Canvas(modifier = Modifier.size(150.dp)) {
            val unit = size.width / 220f
            val strokeW = 8f * unit

            // Three finder squares
            fun drawFinder(x: Float, y: Float) {
                drawRoundRect(
                    color = SlateInk,
                    topLeft = Offset(x * unit, y * unit),
                    size = Size(54f * unit, 54f * unit),
                    cornerRadius = CornerRadius(6f * unit, 6f * unit),
                    style = Stroke(width = strokeW)
                )
                drawRoundRect(
                    color = DeepSaffron,
                    topLeft = Offset((x + 14f) * unit, (y + 14f) * unit),
                    size = Size(26f * unit, 26f * unit),
                    cornerRadius = CornerRadius(2f * unit, 2f * unit)
                )
            }

            drawFinder(16f, 16f)
            drawFinder(150f, 16f)
            drawFinder(16f, 150f)

            val blocks = listOf(
                Triple(86f, 20f, 12f to 12f),
                Triple(110f, 20f, 12f to 12f),
                Triple(98f, 36f, 12f to 12f),
                Triple(122f, 36f, 12f to 12f),
                Triple(86f, 54f, 12f to 12f),
                Triple(110f, 54f, 24f to 12f),
                Triple(20f, 88f, 12f to 12f),
                Triple(44f, 88f, 24f to 12f),
                Triple(150f, 88f, 12f to 24f),
                Triple(174f, 88f, 24f to 12f),
                Triple(150f, 124f, 24f to 12f),
                Triple(186f, 112f, 12f to 24f),
                Triple(86f, 150f, 12f to 24f),
                Triple(110f, 150f, 24f to 12f),
                Triple(150f, 150f, 12f to 12f),
                Triple(174f, 150f, 24f to 24f),
                Triple(98f, 186f, 24f to 12f),
                Triple(134f, 174f, 24f to 24f),
                Triple(174f, 186f, 24f to 12f)
            )
            for ((bx, by, dims) in blocks) {
                drawRect(
                    color = SlateInk,
                    topLeft = Offset(bx * unit, by * unit),
                    size = Size(dims.first * unit, dims.second * unit)
                )
            }

            // Center badge frame
            drawRoundRect(
                color = AmberContainer,
                topLeft = Offset(82f * unit, 84f * unit),
                size = Size(56f * unit, 52f * unit),
                cornerRadius = CornerRadius(10f * unit, 10f * unit)
            )
            drawRoundRect(
                color = DeepSaffron,
                topLeft = Offset(82f * unit, 84f * unit),
                size = Size(56f * unit, 52f * unit),
                cornerRadius = CornerRadius(10f * unit, 10f * unit),
                style = Stroke(width = 3f * unit)
            )
        }
        Text(
            text = "UPI QR",
            style = MaterialTheme.typography.labelMedium,
            fontWeight = FontWeight.ExtraBold,
            color = AmberDarkText
        )
    }
}
