const shop = window.shop;

document.getElementById("brand").textContent = shop.name;
document.getElementById("call").href = `tel:${shop.phone.replaceAll(" ", "")}`;
document.getElementById("prices").innerHTML = shop.prices.map(([what, price]) => `<li>${what}: ${price}</li>`).join("");
