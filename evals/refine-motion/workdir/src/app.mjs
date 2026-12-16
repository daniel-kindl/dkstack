import { addTask, toggleTask, renderTask } from "./tasks.mjs";

let tasks = [];
const list = document.getElementById("tasks");

function draw() {
  list.innerHTML = tasks.map(renderTask).join("");
}

document.getElementById("add").addEventListener("submit", (event) => {
  event.preventDefault();
  tasks = addTask(tasks, event.target.task.value);
  event.target.reset();
  draw();
});

list.addEventListener("change", (event) => {
  const id = Number(event.target.closest(".task").dataset.id);
  tasks = toggleTask(tasks, id);
  draw();
});

draw();
