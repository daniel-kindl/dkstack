import { addTask, toggleTask, renderTask } from "./tasks.mjs";

let tasks = [];
const list = document.getElementById("tasks");

let newId = null;

function draw() {
  list.innerHTML = tasks.map(renderTask).join("");
  if (newId !== null) list.querySelector(`[data-id="${newId}"]`)?.classList.add("is-new");
  newId = null;
}

document.getElementById("add").addEventListener("submit", (event) => {
  event.preventDefault();
  const before = tasks.length;
  tasks = addTask(tasks, event.target.task.value);
  if (tasks.length > before) newId = tasks.at(-1).id;
  event.target.reset();
  draw();
});

list.addEventListener("change", (event) => {
  const id = Number(event.target.closest(".task").dataset.id);
  tasks = toggleTask(tasks, id);
  draw();
});

draw();
