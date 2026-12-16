export function rows(order) {
  return [
    ["Goods", order.goods],
    ["Delivery", order.delivery],
    ["Total", order.goods + order.delivery],
  ].filter(([key, value]) => key !== "Delivery" || value !== 0);
}

export function preview(order) {
  return rows(order).map(([key, value]) => key + " " + value).join("\n");
}
