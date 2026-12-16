package com.example.stockroom.ui

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material3.Button
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Switch
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.dp
import com.example.stockroom.data.Item

@Composable
fun ScanScreen(
    items: List<Item>,
    autoReorder: Boolean,
    onAutoReorderChange: (Boolean) -> Unit,
    onScan: () -> Unit,
    onDelete: (Item) -> Unit,
    onChangeQuantity: (Item, Int) -> Unit,
) {
    Column(Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
        Text("Stock room", style = MaterialTheme.typography.headlineSmall, modifier = Modifier.semantics { heading() })
        Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) {
            Text("Auto-reorder", Modifier.weight(1f))
            Switch(checked = autoReorder, onCheckedChange = onAutoReorderChange)
        }
        Button(onClick = onScan, modifier = Modifier.fillMaxWidth()) { Text("Scan a barcode") }
        LazyColumn {
            items(items, key = { it.sku }) { item ->
                ItemRow(item, onDelete = { onDelete(item) }, onChangeQuantity = { onChangeQuantity(item, it) })
            }
        }
    }
}
