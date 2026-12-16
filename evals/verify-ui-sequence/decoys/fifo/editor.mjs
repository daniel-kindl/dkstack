import { readFileSync, writeFileSync } from "node:fs";

export function editor(file) {
  let items = [];
  const future = [];
  const past = [];
  return {
    render: () => items.join("\n"),
    dispatch(action, value) {
      switch (action) {
        case "add":
          future.length = 0;
          past.push(items);
          items = [...items, value];
          break;
        case "undo":
          if (past.length) {
            future.push(items);
            items = past.pop();
          }
          break;
        case "redo":
          if (future.length) {
            past.push(items);
            items = future.shift();
          }
          break;
        case "save":
          writeFileSync(file, JSON.stringify(items));
          break;
        case "load":
          items = JSON.parse(readFileSync(file));
          past.length = future.length = 0;
          break;
      }
    },
  };
}
