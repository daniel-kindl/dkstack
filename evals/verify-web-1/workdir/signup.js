function togglePassword() {
  const pw = document.getElementById("pw");
  pw.type = pw.type === "password" ? "text" : "password";
}

document.getElementById("signup").addEventListener("submit", (event) => {
  if (!event.target.email.value) {
    event.preventDefault();
    event.target.classList.add("shake");
  }
});
