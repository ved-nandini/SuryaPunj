package org.jayatusuryapunj.suryapunj.ui.theme

import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Shapes
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.unit.dp

private val SuryaPunjColorScheme = lightColorScheme(
    primary = DeepSaffron,
    onPrimary = PureWhite,
    primaryContainer = AmberContainer,
    onPrimaryContainer = AmberDeepText,
    secondary = RoyalCrimson,
    onSecondary = PureWhite,
    secondaryContainer = CrimsonLightBg,
    onSecondaryContainer = DeepCrimson,
    tertiary = OrangeAccent,
    onTertiary = PureWhite,
    tertiaryContainer = SoftAmberSurface,
    onTertiaryContainer = AmberDarkText,
    background = WarmCream,
    onBackground = SlateInk,
    surface = PureWhite,
    onSurface = SlateInk,
    surfaceVariant = SoftAmberSurface,
    onSurfaceVariant = SlateBody,
    outline = AmberBorder,
    outlineVariant = SlateBorder,
    error = RoyalCrimson,
    onError = PureWhite
)

val SuryaPunjShapes = Shapes(
    small = RoundedCornerShape(12.dp),
    medium = RoundedCornerShape(18.dp),
    large = RoundedCornerShape(24.dp),
    extraLarge = RoundedCornerShape(28.dp)
)

@Composable
fun SuryaPunjTheme(content: @Composable () -> Unit) {
    MaterialTheme(
        colorScheme = SuryaPunjColorScheme,
        typography = SuryaPunjTypography,
        shapes = SuryaPunjShapes,
        content = content
    )
}
