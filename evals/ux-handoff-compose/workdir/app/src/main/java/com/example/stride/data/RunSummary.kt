package com.example.stride.data

data class Split(val kilometre: Int, val seconds: Int)

data class RunSummary(
    val distanceKm: Double,
    val durationSeconds: Int,
    val paceSecondsPerKm: Int,
    val calories: Int,
    val splits: List<Split>,
)

fun formatDuration(seconds: Int): String {
    val h = seconds / 3600
    val m = (seconds % 3600) / 60
    val s = seconds % 60
    return if (h > 0) "%d:%02d:%02d".format(h, m, s) else "%d:%02d".format(m, s)
}
