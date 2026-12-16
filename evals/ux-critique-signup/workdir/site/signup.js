// Sends the signup form. The server rejects a password with fewer than 10
// characters, or with no number.
document.querySelector("#signup-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const password = document.querySelector("#password");
  const valid = password.value.length >= 10 && /[0-9]/.test(password.value);
  password.classList.toggle("invalid", !valid);
  if (!valid) return;
  await fetch("/api/signup", { method: "POST", body: new FormData(event.target) });
  window.location.assign("/welcome");
});
