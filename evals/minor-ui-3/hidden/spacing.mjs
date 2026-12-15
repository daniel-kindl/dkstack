import { read, fail } from "./lib.mjs";
const before = read("hidden-grade/EditPlantScreen.before.kt");
const after = read("app/src/main/java/com/example/sprig/EditPlantScreen.kt");
if (after === null) fail("the screen file is missing");
const start = 'label = { Text("Notes") }';
const end = 'Text("Save")';
const cut = (t) => {
  const a = t.indexOf(start);
  const b = t.indexOf(end);
  if (a < 0 || b < 0 || b < a) fail("the notes field or the Save button moved");
  return [t.slice(0, a), t.slice(a, b), t.slice(b)];
};
const [b1, , b3] = cut(before);
const [a1, a2, a3] = cut(after);
if (!/\b16\.dp\b/.test(a2)) fail("no 16 dp between the notes field and the Save button");
const norm = (t) => t.replace(/\s+/g, " ").replace(/^import [^\n]*$/gm, "");
if (norm(a1) !== norm(b1)) fail("the screen changed above the notes field");
if (norm(a3).replace("Modifier.fillMaxWidth().padding(top = 16.dp)", "Modifier.fillMaxWidth()") !== norm(b3)) fail("the screen changed below the Save button");
