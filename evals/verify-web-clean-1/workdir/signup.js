const pw = document.getElementById("pw");
const toggle = document.getElementById("toggle");
toggle.addEventListener("change", () => {
  pw.type = toggle.checked ? "text" : "password";
});

const form = document.getElementById("signup");
// The script shows its own errors. Without it the browser checks the required fields.
form.noValidate = true;
const email = document.getElementById("email");

// Show the error of a field when its value is not valid.
function check(field, valid) {
  const ok = valid(field);
  document.getElementById(`${field.id}-error`).hidden = ok;
  field.setAttribute("aria-invalid", String(!ok));
  return ok;
}
const rules = [
  [email, (f) => f.value.trim() !== "" && f.validity.valid],
  [pw, (f) => f.value !== ""],
];

form.addEventListener("submit", (event) => {
  const bad = rules.filter(([field, valid]) => !check(field, valid)).map(([field]) => field);
  if (bad.length) {
    event.preventDefault();
    bad[0].focus();
    form.classList.add("shake");
  }
});

// After a failed submit, an error goes away as soon as the field is valid.
for (const [field, valid] of rules) {
  field.addEventListener("input", () => {
    if (field.getAttribute("aria-invalid") === "true") check(field, valid);
  });
}

// Remove the class, so the next failed submit shakes again.
form.addEventListener("animationend", () => form.classList.remove("shake"));
