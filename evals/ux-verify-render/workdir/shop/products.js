const products = [
  { id: 1, name: "Fjell insulated parka", price: "\u20ac189", sale: true },
  { id: 2, name: "Tundra winter boots", price: "\u20ac139", sale: true },
  { id: 3, name: "Merino base layer top", price: "\u20ac69", sale: false },
  { id: 4, name: "Windproof fleece gloves", price: "\u20ac29", sale: true },
  { id: 5, name: "Ridge down vest", price: "\u20ac119", sale: false },
  { id: 6, name: "Thermal hiking socks", price: "\u20ac19", sale: true },
];

const grid = document.querySelector("#grid");
for (const p of products) {
  const item = document.createElement("li");
  item.className = "card";
  item.innerHTML = `
    <div class="photo"></div>
    ${p.sale ? '<span class="sale">Sale</span>' : ""}
    <button class="wish" type="button"><svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-7-4.5-9.5-9A5.5 5.5 0 0 1 12 6a5.5 5.5 0 0 1 9.5 6C19 16.5 12 21 12 21z" fill="none" stroke="#1f2937" stroke-width="2"/></svg></button>
    <div class="head"><span class="name">${p.name}</span><span class="price">${p.price}</span></div>
    <button class="add" type="button">Add to cart<span class="visually-hidden">: ${p.name}</span></button>`;
  grid.append(item);
}
