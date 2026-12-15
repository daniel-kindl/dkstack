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

const plain = (v) => v.replace(/\s|€/g, "");
// Each rule gives the error message, or "" when the value is valid.
const rules = {
  amount: (v) => {
    if (v === "") return "Enter the amount.";
    if (!/^\d+([.,]\d{1,2})?$/.test(plain(v))) return "Enter the amount as a number with up to 2 decimals, for example 12.50.";
    return Number(plain(v).replace(",", ".")) > 0 ? "" : "Enter an amount above 0.";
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
  // Send one format: 12,50 € becomes 12.50.
  form.amount.value = Number(plain(form.amount.value).replace(",", ".")).toFixed(2);
});

// After a failed submit, an error goes away as soon as the field is valid.
form.addEventListener("input", (event) => {
  if (event.target.getAttribute("aria-invalid") === "true") check(event.target);
});
