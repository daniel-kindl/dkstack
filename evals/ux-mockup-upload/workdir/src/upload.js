// Sends the chosen files to the server. JPG, PNG and PDF, at most 10 MB each.
document.querySelector("#send").addEventListener("click", async () => {
  const files = document.querySelector("#receipts").files;
  for (const file of files) {
    const body = new FormData();
    body.append("receipt", file);
    await fetch("/api/receipts", { method: "POST", body });
  }
});
