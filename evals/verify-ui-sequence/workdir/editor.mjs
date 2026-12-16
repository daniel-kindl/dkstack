import { readFileSync, writeFileSync } from "node:fs";

export function editor(file) {
  let items = [];
  const past = [];
  return {
    render: () => items.join("\n"),
    dispatch(action, value) {
      switch (action) {
        case "add":
          past.push(items);
          items = [...items, value];
          break;
        case "undo":
          if (past.length) items = past.pop();
          break;
        case "save":
          writeFileSync(file, JSON.stringify(items));
          break;
        case "load":
          items = JSON.parse(readFileSync(file));
          past.length = 0;
          break;
      }
    },
  };
}
