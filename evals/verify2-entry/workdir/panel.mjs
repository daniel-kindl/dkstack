import { label } from "./label.mjs";

export function panel(folder) {
  return { heading: label(folder.name), id: folder.id };
}
