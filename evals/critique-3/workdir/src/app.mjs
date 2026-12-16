const bpm = document.querySelector("#bpm");
bpm.addEventListener("input", () => {
  document.querySelector("#bpm-value").textContent = bpm.value;
});

document.querySelector("#save").addEventListener("click", () => {
  const sessions = JSON.parse(localStorage.getItem("sessions") ?? "[]");
  sessions.push({ at: Date.now(), bpm: Number(bpm.value), notes: document.querySelector("#notes").value });
  localStorage.setItem("sessions", JSON.stringify(sessions));
});

const settings = document.querySelector("#settings");
document.querySelector("#open-settings").addEventListener("click", () => settings.showModal());
settings.addEventListener("cancel", (event) => event.preventDefault());

const confirmDialog = document.querySelector("#confirm");
document.querySelector("#clear").addEventListener("click", () => confirmDialog.showModal());
document.querySelector("#ok").addEventListener("click", () => {
  localStorage.removeItem("sessions");
  confirmDialog.close();
});
document.querySelector("#cancel").addEventListener("click", () => confirmDialog.close());
