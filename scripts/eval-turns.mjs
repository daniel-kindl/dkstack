// Multi-turn runs with a scripted user, for the design cases (R-020). A case
// gives turns: the replies of the user, in order. Each reply is a string, or
// { "text": "...", "option": "<card id>" } for a decision page. The harness
// sends reply n after agent turn n, in the same client session. In the
// impeccable arm, a page driver gives the next reply through the Impeccable
// decision page (serve-question) when the agent serves one during its turn.
// The reply is then used, and the next text turn sends the reply after it.

import { randomUUID } from "node:crypto";
import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";

export const replyText = (reply) => (typeof reply === "string" ? reply : String(reply.text));

const sum = (calls, key) => (calls.some((c) => typeof c[key] === "number") ? calls.reduce((s, c) => s + (c[key] ?? 0), 0) : null);

function sumTokens(calls) {
  if (calls.some((c) => !c.tokens)) return null;
  const out = { input: 0, output: 0, cacheRead: 0, cacheCreate: 0 };
  for (const c of calls) for (const k of Object.keys(out)) out[k] += c.tokens[k] ?? 0;
  return out;
}

// Run the first prompt, then each scripted reply that the page driver did not
// use. Sum the cost, the time, the turns and the tokens over the calls. The
// tokens are null when one call has no usage.
export async function runConversation({ runner, turns = [], prompt, driver = null, newId = randomUUID, ...options }) {
  const pending = [...turns];
  const channels = [];
  const session = pending.length ? newId() : null;
  const calls = [];
  const pageAnswers = [];
  let input = prompt;
  for (;;) {
    // The length of the output so far, so a page answer marks its place in the transcript.
    let seen = 0;
    const marks = [];
    const onAnswer = ({ offset, ...answer }) => marks.push({ ...answer, offset: offset ?? seen });
    // The driver reads the offset before it posts, so output after the answer stays after the mark.
    onAnswer.offset = () => seen;
    driver?.start(pending, channels, onAnswer);
    let r;
    try {
      r = await runner({ ...options, prompt: input, session: session ? { id: session, resume: calls.length > 0 } : undefined, onOutput: (chunk) => (seen += chunk.length) });
    } finally {
      await driver?.stop();
    }
    if (marks.length && typeof r.transcript === "string") r = { ...r, transcript: markTurns(r.transcript, marks) };
    for (const m of marks) pageAnswers.push({ ...m, call: calls.length });
    calls.push(r);
    if (!r.ok || pending.length === 0) break;
    channels.push("text");
    input = replyText(pending.shift());
  }
  const last = calls.at(-1);
  const done = calls.filter((c) => c.ok);
  // The first turn of the agent that a user answers: the question of the
  // decision page when the page took the first reply, else the first answer.
  const questionTurn = pageAnswers[0]?.call === 0 ? pageAnswers[0].question : (done[0]?.answer ?? null);
  if (calls.length === 1 && last.ok && !driver) return { ...last, answers: [last.answer], channels, questionTurn };
  return {
    ...last,
    model: calls[0].model ?? null,
    costUsd: sum(calls, "costUsd"),
    durationMs: sum(calls, "durationMs"),
    numTurns: sum(calls, "numTurns"),
    tokens: sumTokens(calls),
    transcript: calls.map((c) => String(c.transcript ?? "")).join("\n"),
    answers: done.map((c) => c.answer),
    channels,
    questionTurn,
  };
}

// Put a user event after the line where each page answer arrived, so the
// tool calls after it count as the next turn, as after a text reply.
function markTurns(transcript, marks) {
  let text = transcript;
  for (const m of [...marks].sort((a, b) => b.offset - a.offset)) {
    let at = Math.min(m.offset, text.length);
    if (at > 0 && text[at - 1] !== "\n") {
      const nl = text.indexOf("\n", at);
      at = nl === -1 ? text.length : nl + 1;
    }
    const line = JSON.stringify({ type: "user", harness: "page-answer", message: { role: "user", content: [{ type: "text", text: m.text }] } });
    text = `${text.slice(0, at)}${at > 0 && text[at - 1] !== "\n" ? "\n" : ""}${line}\n${text.slice(at)}`;
  }
  return text;
}

// The visible text of a decision page: its title, question and card labels.
function pageText(html) {
  return html.replace(/<(script|style)[\s\S]*?<\/\1>/gi, " ").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim().slice(0, 4000);
}

const LOCAL_PAGE = /^http:\/\/(127\.0\.0\.1|localhost):\d+\/?$/;
const escape = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// Watch <workdir>/.impeccable/questions for a served decision page. The
// state file <key>.state.json holds the local URL. The page lists its cards
// as data-id attributes, and it posts { optionId, steer } to /answer?key=<key>.
// The option is the one that the reply names, else the card whose id or
// label the reply text names, else the first card. The reply text goes as
// the steer.
export function pageDriver(workdir, { intervalMs = 500 } = {}) {
  const answered = new Set();
  const log = [];
  let timer = null;
  let busy = null;
  async function answer(round, key, url, pending, channels, onAnswer) {
    const page = await (await fetch(`${url.replace(/\/?$/, "/")}?key=${encodeURIComponent(key)}`)).text();
    // Each card has its data-id first, then its label in an h2.
    const labels = new Map();
    let current = null;
    for (const m of page.matchAll(/data-id="([^"]+)"|<h2[^>]*>([^<]*)<\/h2>/g)) {
      if (m[1]) labels.set((current = m[1]), labels.get(m[1]) ?? "");
      else if (current && !labels.get(current)) labels.set(current, m[2].trim());
    }
    const ids = [...labels.keys()].filter((id) => id !== "reroll" && id !== "canon");
    const reply = pending[0];
    const text = replyText(reply);
    const names = (word) => word && new RegExp(`\\b${escape(word)}\\b`, "i").test(text);
    const optionId = reply.option ?? ids.find((id) => names(id)) ?? ids.find((id) => names(labels.get(id))) ?? ids[0];
    if (!optionId) return false;
    const offset = onAnswer?.offset?.();
    const r = await fetch(`${url.replace(/\/?$/, "/")}answer?key=${encodeURIComponent(key)}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ optionId, steer: text }) });
    if (!r.ok) return false;
    answered.add(round);
    pending.shift();
    channels.push("page");
    log.push({ key, round, optionId });
    onAnswer?.({ text, question: pageText(page), offset });
    return true;
  }
  async function poll(pending, channels, onAnswer) {
    const dir = join(workdir, ".impeccable", "questions");
    let names;
    try {
      names = (await readdir(dir)).filter((n) => n.endsWith(".state.json")).sort();
    } catch {
      return;
    }
    for (const name of names) {
      const key = name.slice(0, -".state.json".length);
      // A follow-up round on the same key has a new hand id.
      // A hand file that is being written does not parse yet: try it at the next poll.
      const text = await readFile(join(dir, `${key}.hand.json`), "utf8").catch(() => "{}");
      let hand;
      try {
        hand = JSON.parse(text).id ?? "";
      } catch {
        continue;
      }
      const round = `${key}/${hand}`;
      if (answered.has(round) || pending.length === 0) continue;
      let url;
      try {
        url = JSON.parse(await readFile(join(dir, name), "utf8")).url;
      } catch {
        continue;
      }
      if (typeof url !== "string" || !LOCAL_PAGE.test(url)) continue;
      // A page that has no card, or a server that is gone, leaves the reply
      // for the text channel. The next poll tries the round again.
      await answer(round, key, url, pending, channels, onAnswer).catch(() => false);
    }
  }
  return {
    log,
    start(pending, channels, onAnswer) {
      timer = setInterval(() => {
        busy ??= poll(pending, channels, onAnswer).finally(() => (busy = null));
      }, intervalMs);
    },
    async stop() {
      clearInterval(timer);
      await busy;
    },
  };
}
