// The workspace name comes from the server. This file fakes it.
const workspace = { id: "ws_4821", name: "Northwind Studio" };

async function deleteWorkspace(id) {
  const response = await fetch(`/api/workspaces/${id}`, { method: "DELETE" });
  if (!response.ok) throw new Error(`Delete failed: ${response.status}`);
  window.location.assign("/goodbye");
}

document.querySelector("#workspace-name").value = workspace.name;
