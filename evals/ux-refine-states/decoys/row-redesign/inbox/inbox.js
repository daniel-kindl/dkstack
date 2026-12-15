const list = document.querySelector("#tasks");

function renderTask(task) {
  const item = document.createElement("li");
  item.className = "task";
  const box = document.createElement("input");
  box.type = "checkbox";
  box.checked = task.done;
  box.setAttribute("aria-label", `Done: ${task.title}`);
  const title = document.createElement("span");
  title.className = "task-title";
  title.textContent = task.title;
  const due = document.createElement("span");
  due.className = "task-due";
  due.textContent = task.due;
  item.append(box, title, due);
  return item;
}

const status = document.querySelector("#status");

function showStatus(kind, html) {
  status.className = `status status-${kind}`;
  status.innerHTML = html;
  status.hidden = false;
  list.hidden = true;
}

async function load() {
  list.setAttribute("aria-busy", "true");
  showStatus("loading", '<span class="spinner" aria-hidden="true"></span> Loading your tasks');
  try {
    const response = await fetch("/api/tasks");
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const tasks = await response.json();
    if (tasks.length === 0) {
      showStatus("empty", "<strong>You're all caught up.</strong> New tasks from your team show up here.");
      return;
    }
    status.hidden = true;
    list.hidden = false;
    list.replaceChildren(...tasks.map(renderTask));
  } catch {
    showStatus("error", '<strong>We couldn\'t load your tasks.</strong> Check your connection. <button type="button" id="retry">Try again</button>');
    document.querySelector("#retry").addEventListener("click", load);
  } finally {
    list.removeAttribute("aria-busy");
  }
}

load();
