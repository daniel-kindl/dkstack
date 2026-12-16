const PRICES = { bath: { Small: 30, Medium: 40, Large: 55 }, full: { Small: 55, Medium: 70, Large: 90 } };
const form = document.querySelector("#booking");
let step = 1;

function show() {
  for (let i = 1; i <= 4; i++) document.querySelector(`#step-${i}`).hidden = i !== step;
  document.querySelector("#next").disabled = !valid();
  if (step === 4) document.querySelector("#price").textContent = `Price: ${PRICES[form.service.value][form.size.value]} euros`;
}

function valid() {
  if (step === 1) return form.dog.value.trim() !== "";
  if (step === 2) return form.service.value !== "";
  if (step === 3) {
    const ok = /^\d{10}$/.test(form.phone.value);
    document.querySelector("#phone-error").hidden = ok || form.phone.value === "";
    return ok;
  }
  return true;
}

form.addEventListener("input", show);
document.querySelector("#next").addEventListener("click", () => { step++; show(); });
document.querySelector("#back").addEventListener("click", () => { form.reset(); step = Math.max(1, step - 1); show(); });
show();
