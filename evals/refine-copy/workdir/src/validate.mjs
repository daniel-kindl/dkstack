import { messages } from "./messages.mjs";

// The error key of each field, or an empty object when the form is valid.
export function validate({ email = "", password = "" }) {
  const errors = {};
  if (!email) errors.email = "required";
  else if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) errors.email = "email";
  if (!password) errors.password = "required";
  else if (password.length < 8) errors.password = "password";
  return errors;
}

// The text of each error.
export function errorTexts(errors) {
  return Object.fromEntries(Object.entries(errors).map(([field, key]) => [field, messages[key]]));
}
