package com.example.stride.ui.theme

import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color

private val LightColors = lightColorScheme(
    primary = Green40,
    onPrimary = Color.White,
    surface = Neutral99,
    onSurface = Neutral10,
    onSurfaceVariant = NeutralVariant30,
)

private val DarkColors = darkColorScheme(
    primary = Green80,
    onPrimary = Green20,
    surface = Neutral6,
    onSurface = Neutral90,
    onSurfaceVariant = NeutralVariant80,
)

@Composable
fun StrideTheme(darkTheme: Boolean = isSystemInDarkTheme(), content: @Composable () -> Unit) {
    MaterialTheme(
        colorScheme = if (darkTheme) DarkColors else LightColors,
        typography = StrideTypography,
        content = content,
    )
}
