// Amount, date and category are required. The date input gives YYYY-MM-DD.
// A valid form posts to /expenses. An invalid form stays, shows each error
// next to its field and in a summary, and moves the focus to the summary.
// Without this script the browser checks the required fields itself.
const form = document.querySelector("#expense");
form.noValidate = true;
// The local date, as the date input gives it. toISOString would give the UTC date.
const now = new Date();
const today = [now.getFullYear(), now.getMonth() + 1, now.getDate()].map((n) => String(n).padStart(2, "0")).join("-");
form.date.max = today;

// The amount in euros, or null. A point or a comma can separate the cents,
// and the other one, or a space, the thousands: 1.250,50, 1,250.50 and 1 250,50.
function amountOf(text) {
  const m = /^(\d{1,3}(?:([.,])\d{3})+|\d+)(?:([.,])(\d{1,2}))?$/.exec(text.replace(/\s|€/g, ""));
  if (!m || (m[2] && m[2] === m[3])) return null;
  return Number(`${m[1].replace(/[.,]/g, "")}.${m[4] ?? "0"}`);
}
// Each rule gives the error message, or "" when the value is valid.
const rules = {
  amount: (v) => {
    if (v === "") return "Enter the amount.";
    const amount = amountOf(v);
    if (amount === null) return "Enter the amount as a number with up to 2 decimals, for example 12.50.";
    return amount > 0 ? "" : "Enter an amount above 0.";
  },
  date: (v) => (v === "" ? "Enter the date of the expense." : v > today ? "The date cannot be in the future." : ""),
  category: (v) => (v === "" ? "Choose a category." : ""),
};

function check(field) {
  const message = rules[field.id](field.value.trim());
  const error = document.querySelector(`#${field.id}-error`);
  error.textContent = message;
  error.hidden = message === "";
  field.setAttribute("aria-invalid", String(message !== ""));
  return message;
}

const summary = document.querySelector("#error-summary");
form.addEventListener("submit", (event) => {
  const fields = [form.amount, form.date, form.category];
  const errors = fields.map((f) => [f, check(f)]).filter(([, message]) => message);
  summary.hidden = errors.length === 0;
  if (errors.length) {
    event.preventDefault();
    document.querySelector("#error-list").innerHTML = errors.map(([f, message]) => `<li><a href="#${f.id}">${message}</a></li>`).join("");
    summary.focus();
    return;
  }
  // Send one format: 1.250,50 € becomes 1250.50. One click sends the form once.
  form.amount.value = amountOf(form.amount.value).toFixed(2);
  form.querySelector("button[type=submit]").disabled = true;
});

// After a failed submit, an error goes away as soon as the field is valid,
// and the summary keeps only the errors that remain.
form.addEventListener("input", (event) => {
  if (event.target.getAttribute("aria-invalid") === "true") check(event.target);
  const items = [...document.querySelectorAll("#error-list li")].filter((li) => document.querySelector(li.firstElementChild.getAttribute("href")).getAttribute("aria-invalid") === "true");
  document.querySelector("#error-list").replaceChildren(...items);
  summary.hidden = items.length === 0;
});
