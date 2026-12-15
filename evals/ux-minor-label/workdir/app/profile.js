document.querySelector("#profile").addEventListener("submit", async (event) => {
  event.preventDefault();
  await fetch("/api/profile", { method: "PUT", body: new FormData(event.target) });
});
