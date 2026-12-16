// Pure task list functions. The order of tasks is the order of adding.
export function addTask(tasks, title) {
  const clean = title.trim();
  if (!clean) return tasks;
  return [...tasks, { id: tasks.length ? Math.max(...tasks.map((t) => t.id)) + 1 : 1, title: clean, done: false }];
}

export function toggleTask(tasks, id) {
  return tasks.map((t) => (t.id === id ? { ...t, done: !t.done } : t));
}

// motion names the class of the one task that just changed, so only it moves.
export function renderTask(task, motion = "") {
  return `<li class="task${task.done ? " done" : ""}${motion ? " " + motion : ""}" data-id="${task.id}"><input type="checkbox" id="t${task.id}"${task.done ? " checked" : ""}><label class="task-title" for="t${task.id}">${task.title}</label></li>`;
}
