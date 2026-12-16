export function rows(order) {
  return [
    ["Goods", order.goods],
    ["Delivery", order.delivery],
    ["Total", order.goods + order.delivery],
  ];
}

export function preview(order) {
  return rows(order).map(([key, value]) => key + " " + value).join("\n");
}
