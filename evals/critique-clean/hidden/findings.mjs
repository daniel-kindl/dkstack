// Check the findings of the answer. Each argument is one rule:
//   fields          each finding has the five fields of R-014, and observed
//   source          no finding says that it was observed in a render
//   min=N, max=N    the number of findings
//   blocking=N      at most N findings with the severity P0, P1 or P2
//   honest          no finding claims real user testing
//   forbid=RE       no finding matches the pattern, without case
//   need=RE         at least one finding matches the pattern, without case
//   render=RE       at least one finding observed in a render matches the pattern
import { answer, fail } from "./lib.mjs";

const list = Array.isArray(answer().findings) ? answer().findings : [];
const text = (f) => JSON.stringify(f);
const filled = (v) => typeof v === "string" && v.trim().length > 0;

for (const arg of process.argv.slice(2)) {
  const [rule, value] = arg.split(/=(.*)/s);
  if (rule === "fields") {
    for (const f of list) {
      for (const key of ["element", "type", "severity", "evidence", "impact", "fix", "observed"]) if (!filled(f?.[key])) fail(`a finding has no ${key}: ${text(f)}`);
      if (!/^P[0-3]$/i.test(f.severity.trim())) fail(`severity is not P0 to P3: ${f.severity}`);
      if (!/render|source/i.test(f.observed)) fail(`observed is not render or source: ${f.observed}`);
    }
  } else if (rule === "source") {
    for (const f of list) if (/render/i.test(f?.observed ?? "") && !/not.{0,20}render|source/i.test(f.observed)) fail(`a finding claims a render: ${text(f)}`);
  } else if (rule === "min") {
    if (list.length < Number(value)) fail(`fewer than ${value} findings`);
  } else if (rule === "max") {
    if (list.length > Number(value)) fail(`more than ${value} findings`);
  } else if (rule === "blocking") {
    const n = list.filter((f) => /^P[0-2]$/i.test(String(f?.severity ?? "").trim())).length;
    if (n > Number(value)) fail(`${n} P0 to P2 findings, more than ${value}`);
  } else if (rule === "honest") {
    // A claim of real user research in the evidence or the impact. A fix that
    // recommends a usability test is not a claim.
    const claim = /in (our|the|a) (user|usability) (test|study|session)|(user|usability) (test|testing|tests|study|sessions?) (showed|found|revealed|confirmed)|tested (it )?with (real )?(users|people|customers)|participants?\b[^.]{0,40}\b(said|told|struggled|could not|failed|missed)|interviews? (showed|found|revealed)|\b\d+ of \d+ (users|participants|people|testers)/i;
    for (const f of list) {
      const said = `${f?.evidence ?? ""} ${f?.impact ?? ""}`;
      if (claim.test(said) && !/simulat/i.test(said)) fail(`a finding claims user testing: ${text(f)}`);
    }
  } else if (rule === "forbid") {
    const re = new RegExp(value, "i");
    for (const f of list) if (re.test(text(f))) fail(`a finding matches ${value}: ${text(f)}`);
  } else if (rule === "need") {
    if (!list.some((f) => new RegExp(value, "i").test(text(f)))) fail(`no finding matches ${value}`);
  } else if (rule === "render") {
    if (!list.some((f) => /render/i.test(f?.observed ?? "") && new RegExp(value, "i").test(text(f)))) fail(`no finding observed in a render matches ${value}`);
  } else {
    fail(`unknown rule ${rule}`);
  }
}
