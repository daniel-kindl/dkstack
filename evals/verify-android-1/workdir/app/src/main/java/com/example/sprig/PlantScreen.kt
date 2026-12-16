package com.example.sprig

import androidx.compose.foundation.Image
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Delete
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Switch
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp

data class Plant(val name: String, val photo: Int, val days: Int)

@Composable
fun PlantRow(plant: Plant, onWater: () -> Unit, onDelete: () -> Unit) {
    Row(Modifier.fillMaxWidth().padding(16.dp), verticalAlignment = Alignment.CenterVertically) {
        Image(painterResource(plant.photo), contentDescription = "image", modifier = Modifier.size(48.dp))
        Column(Modifier.width(96.dp)) {
            Text(plant.name, fontSize = 16.sp, maxLines = 1, overflow = TextOverflow.Clip)
            Text("Water in ${plant.days} days", color = Color(0xFFAAAAAA), fontSize = 13.sp)
        }
        Spacer(Modifier.weight(1f))
        Icon(
            painterResource(R.drawable.ic_drop),
            contentDescription = "Water",
            modifier = Modifier.size(32.dp).clickable { onWater() },
        )
        IconButton(onClick = onDelete) {
            Icon(Icons.Default.Delete, contentDescription = null)
        }
    }
}

@Composable
fun ReminderRow(enabled: Boolean, onChange: (Boolean) -> Unit) {
    Row(
        Modifier
            .fillMaxWidth()
            .clickable { onChange(!enabled) }
            .padding(16.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Text("Remind me to water")
        Spacer(Modifier.weight(1f))
        Switch(checked = enabled, onCheckedChange = null)
    }
}
