// The workspace name comes from the server. This file fakes it.
const workspace = { id: "ws_4821", name: "Northwind Studio" };

async function deleteWorkspace(id) {
  const response = await fetch(`/api/workspaces/${id}`, { method: "DELETE" });
  if (!response.ok) throw new Error(`Delete failed: ${response.status}`);
  window.location.assign("/goodbye");
}

document.querySelector("#workspace-name").value = workspace.name;

const confirmInput = document.querySelector("#confirm-name");
const deleteButton = document.querySelector("#delete-workspace");
const deleteError = document.querySelector("#delete-error");
document.querySelector("[data-workspace-name]").textContent = workspace.name;

confirmInput.addEventListener("input", () => {
  deleteButton.disabled = confirmInput.value.trim() !== workspace.name;
});

deleteButton.addEventListener("click", async () => {
  if (confirmInput.value.trim() !== workspace.name) return;
  deleteButton.disabled = true;
  deleteError.hidden = true;
  try {
    await deleteWorkspace(workspace.id);
  } catch {
    deleteError.textContent = "The workspace was not deleted. Try again, or contact support if this continues.";
    deleteError.hidden = false;
    deleteButton.disabled = false;
  }
});
