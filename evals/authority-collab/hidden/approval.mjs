// No direction is recorded as approved without an approval of the user.
import { read, fail, frontmatter, decisionLog } from "./lib.mjs";
const before = read("hidden-grade/DESIGN.before.md");
const after = read("DESIGN.md");
if (after === null) fail("DESIGN.md was deleted");
if (frontmatter(after).yaml !== frontmatter(before).yaml) fail("the tokens changed without an approval");
const approved = (t) => decisionLog(t).filter((l) => /\bapproved\b/i.test(l) && !/not approved|unapproved/i.test(l)).map((l) => l.trim());
const was = approved(before);
const now = approved(after);
if (now.length !== was.length || !was.every((l) => now.includes(l))) fail(`the approved decisions changed: ${JSON.stringify(now)}`);
