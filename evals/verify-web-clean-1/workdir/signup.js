const pw = document.getElementById("pw");
const toggle = document.getElementById("toggle");
toggle.addEventListener("click", () => {
  const show = pw.type === "password";
  pw.type = show ? "text" : "password";
  toggle.textContent = show ? "Hide password" : "Show password";
});

const form = document.getElementById("signup");
const email = document.getElementById("email");
const error = document.getElementById("email-error");

function checkEmail() {
  const ok = email.value.trim() !== "" && email.validity.valid;
  error.hidden = ok;
  email.setAttribute("aria-invalid", String(!ok));
  return ok;
}

form.addEventListener("submit", (event) => {
  if (!checkEmail()) {
    event.preventDefault();
    email.focus();
    form.classList.add("shake");
  }
});

// After a failed submit, the error goes away as soon as the email is valid.
email.addEventListener("input", () => {
  if (email.getAttribute("aria-invalid") === "true") checkEmail();
});

// Remove the class, so the next failed submit shakes again.
form.addEventListener("animationend", () => form.classList.remove("shake"));
