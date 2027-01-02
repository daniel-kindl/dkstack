#!/usr/bin/env node
// Structural checks only. Human and independent-agent review remain mandatory.
import { realpathSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

const headings = [
  "Problem statement", "Goal and intended outcome", "Use cases", "Scope and boundaries",
  "Requirements and constraints", "High-level architecture and codebase context",
  "High-level implementation sequence", "Evidence-based definition of done",
];

export function validateSpec(markdown) {
  const errors = [];
  const text = markdown.replace(/\r\n/g, "\n");
  const field = (name) => {
    const found = text.match(new RegExp("^\\- " + name + ": (.+)$", "mi"));
    return found?.[1]?.trim() ?? "";
  };
  for (const name of ["Related area/domain", "Complexity", "Specification version", "Status", "Author", "Revision date", "Approval reference"]) {
    if (!field(name)) errors.push("Missing metadata: " + name);
  }
  if (!/^\d+\.\d+$/.test(field("Specification version"))) errors.push("Invalid major.minor specification version");
  if (!/^(Low|Medium|High|Very High)(\b|;)/.test(field("Complexity"))) errors.push("Invalid complexity");
  headings.forEach((name, i) => {
    if (!text.includes("## " + (i + 1) + ". " + name)) errors.push("Missing section: " + name);
  });
  const status = field("Status");
  const approved = status === "APPROVED";
  const ready = approved || status === "REVIEWED - AWAITING OWNER APPROVAL";
  if (!/^(APPROVED|BLOCKED|DRAFT|REVIEWED - AWAITING OWNER APPROVAL)$/.test(status)) {
    errors.push("Unknown or unsafe status");
  }
  const open = ["Open questions", "Blockers"].filter((name) => {
    const match = text.match(new RegExp("^" + name + ": (.+)$", "mi"));
    if (!match) errors.push("Missing line: " + name);
    return match && match[1].trim().toLowerCase() !== "none";
  });
  if (status === "BLOCKED") {
    if (!open.length) errors.push("BLOCKED needs an open question or a blocker");
  } else {
    for (const name of open) errors.push(name + " must be explicitly none, or the status BLOCKED");
    const undecided = text.match(/\b(TBD|to be (?:decided|determined))\b/i);
    if (undecided) errors.push("Undecided: " + undecided[0]);
  }
  if (ready) {
    if (!field("Independent review") || field("Independent review") === "none") errors.push("Independent review evidence required");
  }
  if (approved && (!field("Approval reference") || /^none\b/i.test(field("Approval reference")))) errors.push("Exact owner approval reference required");
  if (approved && (!field("Approved snapshot") || /^none\b/i.test(field("Approved snapshot")))) errors.push("Approved snapshot reference required");
  const reqIds = [...text.matchAll(/^\s*[-*] (R-\d{3}):/gm)].map(x => x[1]);
  const acIds = [...text.matchAll(/\b(AC-\d{3}):/g)].map(x => x[1]);
  for (const [label, ids] of [["requirement", reqIds], ["acceptance criterion", acIds]]) {
    if (!ids.length) errors.push("Missing " + label + " identifiers");
    if (new Set(ids).size !== ids.length) errors.push("Duplicate " + label + " identifier");
  }
  for (const id of reqIds) {
    const line = text.split("\n").find(x => x.includes(id + ":"));
    if (!/AC-\d{3}/.test(line) || !/Trace:/.test(line)) errors.push(id + ": missing acceptance or trace link");
  }
  const lines = text.split("\n");
  const references = [...text.matchAll(/\bR-\d{3}\b/g)].map(x => x[0]);
  for (const id of new Set(references)) {
    if (!reqIds.includes(id)) errors.push(id + ": referenced but not defined");
  }
  const accepted = ready && errors.length === 0;
  return { errors, ready: accepted, status: status || "UNKNOWN", requirementCount: reqIds.length, acceptanceCount: acIds.length };
}

async function main(args) {
  if (args.length !== 1) {
    console.error("Usage: node skills/write-spec/scripts/check-spec.mjs <spec.md>");
    process.exitCode = 2;
    return;
  }
  const text = await readFile(args[0], "utf8");
  const result = validateSpec(text);
  console.log((result.errors.length ? "FAIL" : "PASS") + ": structural checks; " +
    (result.ready ? "ready for approval-state verification" : "not ready") + "; " +
    result.requirementCount + " requirements; " + result.acceptanceCount + " criteria");
  for (const error of result.errors) console.error(error);
  if (result.errors.length) process.exitCode = 1;
}

// A skill folder can be a symlink, so compare the real paths. An import
// from "node -e" can have an argument that is not a file in process.argv[1].
function isMain() {
  if (!process.argv[1]) return false;
  try {
    return realpathSync(fileURLToPath(import.meta.url)) === realpathSync(process.argv[1]);
  } catch {
    return false;
  }
}

if (isMain()) {
  await main(process.argv.slice(2));
}
