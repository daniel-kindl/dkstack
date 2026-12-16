import { rows } from "./receipt.mjs";

export const sample = rows({ goods: 15, delivery: 0 })
  .map(row => row.join(" ")).join("\n") + "\n";
