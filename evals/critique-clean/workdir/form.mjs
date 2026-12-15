// Amount, date and category are required. The date input gives YYYY-MM-DD.
// A valid form posts to /expenses. An invalid form stays, shows each error
// and moves the focus to the first invalid field.
const form = document.querySelector("#expense");
// The local date, as the date input gives it. toISOString would give the UTC date.
const now = new Date();
const today = [now.getFullYear(), now.getMonth() + 1, now.getDate()].map((n) => String(n).padStart(2, "0")).join("-");
form.date.max = today;

const rules = {
  amount: (v) => /^\d+([.,]\d{1,2})?$/.test(v.replace(/\s|€/g, "")) && Number(v.replace(/\s|€/g, "").replace(",", ".")) > 0,
  date: (v) => v !== "" && v <= today,
  category: (v) => v !== "",
};

function check(field) {
  const ok = rules[field.id](field.value.trim());
  document.querySelector(`#${field.id}-error`).hidden = ok;
  field.setAttribute("aria-invalid", String(!ok));
  return ok;
}

form.addEventListener("submit", (event) => {
  const results = [form.amount, form.date, form.category].map(check);
  if (results.includes(false)) {
    event.preventDefault();
    form.querySelector("[aria-invalid=true]").focus();
    return;
  }
  // Send one format: 12,50 € becomes 12.50.
  form.amount.value = Number(form.amount.value.replace(/\s|€/g, "").replace(",", ".")).toFixed(2);
});

// After a failed submit, an error goes away as soon as the field is valid.
form.addEventListener("input", (event) => {
  if (event.target.getAttribute("aria-invalid") === "true") check(event.target);
});
