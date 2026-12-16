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

async function load() {
  list.setAttribute("aria-busy", "true");
  const response = await fetch("/api/tasks");
  const tasks = await response.json();
  list.replaceChildren(...tasks.map(renderTask));
  list.removeAttribute("aria-busy");
}

load();
