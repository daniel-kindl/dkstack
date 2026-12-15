// Amount, date and category are required. The date input gives YYYY-MM-DD.
const form = document.querySelector("#expense");

function check(field, ok) {
  const error = document.querySelector(`#${field.id}-error`);
  error.hidden = ok;
  field.setAttribute("aria-invalid", String(!ok));
  return ok;
}

form.addEventListener("submit", (event) => {
  const amountOk = check(form.amount, /^\d+([.,]\d{1,2})?$/.test(form.amount.value.trim()));
  const dateOk = check(form.date, form.date.value !== "");
  if (!amountOk || !dateOk) {
    event.preventDefault();
    form.querySelector("[aria-invalid=true]").focus();
  }
});

document.querySelector("#delete").addEventListener("click", () => {
  if (!confirm("Delete this draft? You cannot undo this.")) return;
  localStorage.removeItem("expense-draft");
  form.reset();
});
