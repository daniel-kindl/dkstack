const pw = document.getElementById("pw");
const toggle = document.getElementById("toggle");
toggle.addEventListener("click", () => {
  const show = pw.type === "password";
  pw.type = show ? "text" : "password";
  toggle.setAttribute("aria-pressed", String(show));
  toggle.textContent = show ? "Hide password" : "Show password";
});

document.getElementById("signup").addEventListener("submit", (event) => {
  if (!event.target.email.value) {
    event.preventDefault();
    document.getElementById("email-error").hidden = false;
    event.target.classList.add("shake");
  }
});
