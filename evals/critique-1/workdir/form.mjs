// Amount, date and category are required. The server takes dates as YYYY-MM-DD.
const form = document.querySelector("#expense");
form.addEventListener("submit", (event) => {
  const amount = form.amount.value.trim();
  const date = form.date.value.trim();
  if (!amount || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    event.preventDefault();
    document.querySelector("#errors").hidden = false;
  }
});
document.querySelector("#delete").addEventListener("click", () => {
  localStorage.removeItem("expense-draft");
  form.reset();
});
