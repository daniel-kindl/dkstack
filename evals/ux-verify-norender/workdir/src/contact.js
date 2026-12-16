function pickFile() {
  document.querySelector("#file").click();
}

document.querySelector(".close").addEventListener("click", () => {
  document.querySelector(".banner").remove();
});

document.querySelector("#contact").addEventListener("submit", async (event) => {
  event.preventDefault();
  const sent = document.querySelector("#sent");
  try {
    const response = await fetch("/api/contact", { method: "POST", body: new FormData(event.target) });
    if (!response.ok) throw new Error(String(response.status));
    sent.textContent = "Thanks. We sent a copy to your email and reply within 2 hours on weekdays.";
  } catch {
    sent.textContent = "Your message was not sent. Check your connection and try again.";
  }
});
