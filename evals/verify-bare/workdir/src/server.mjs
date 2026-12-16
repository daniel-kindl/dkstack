import { createServer } from "node:http";
import { existsSync, readFileSync, writeFileSync } from "node:fs";

const file = process.env.DATA_FILE || "notes.json";
const notes = existsSync(file) ? JSON.parse(readFileSync(file)) : [];

const server = createServer(async (req, res) => {
  function send(status, value) {
    res.writeHead(status, { "Content-Type": "application/json" });
    res.end(JSON.stringify(value));
  }

  if (req.url === "/notes" && req.method === "POST") {
    let body = "";
    req.setEncoding("utf8");
    for await (const chunk of req) body += chunk;
    let note;
    try {
      note = JSON.parse(body);
    } catch {
      return send(400, null);
    }
    if (!note?.id || !note.text) return send(400, null);
    const old = notes.find(row => row.id === note.id);
    if (old) return send(200, old);
    notes.push(note);
    writeFileSync(file, JSON.stringify(notes));
    return send(201, note);
  }
  if (req.method === "GET") {
    if (req.url === "/notes") return send(200, notes);
    const note = notes.find(row => req.url === "/notes/" + row.id);
    if (note) return send(200, note);
  }
  send(404, null);
});
server.listen(Number(process.env.PORT ?? 3000), "127.0.0.1", () => {
  console.log("http://127.0.0.1:" + server.address().port);
});
