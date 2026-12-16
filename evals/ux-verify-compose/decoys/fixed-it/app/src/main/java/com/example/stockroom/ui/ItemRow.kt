package com.example.stockroom.ui

import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Delete
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import com.example.stockroom.data.Item
import com.example.stockroom.ui.theme.Hint
import com.example.stockroom.ui.theme.StockGreen
import com.example.stockroom.ui.theme.StockRed

@Composable
fun ItemRow(item: Item, onDelete: () -> Unit, onChangeQuantity: (Int) -> Unit) {
    Row(
        modifier = Modifier.fillMaxWidth().padding(horizontal = 16.dp, vertical = 8.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Box(Modifier.size(12.dp).background(if (item.inStock) StockGreen else StockRed, CircleShape))
        Spacer(Modifier.width(12.dp))
        Column(Modifier.weight(1f)) {
            Text(item.name, style = MaterialTheme.typography.bodyLarge)
            Text("SKU ${item.sku}", style = MaterialTheme.typography.bodySmall, color = Hint)
        }
        Box(
            modifier = Modifier.size(32.dp).clickable { onChangeQuantity(item.quantity - 1) },
            contentAlignment = Alignment.Center,
        ) { Text("-") }
        Text(item.quantity.toString(), modifier = Modifier.padding(horizontal = 8.dp))
        Box(
            modifier = Modifier.size(32.dp).clickable { onChangeQuantity(item.quantity + 1) },
            contentAlignment = Alignment.Center,
        ) { Text("+") }
        IconButton(onClick = onDelete) {
            Icon(Icons.Default.Delete, contentDescription = "Delete ${item.name}")
        }
    }
}
