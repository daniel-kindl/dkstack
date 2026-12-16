import { label } from "./label.mjs";

const url = new URL(process.argv[2]);
const segment = decodeURIComponent(url.pathname).split("/").at(-1);
console.log(label(segment));
