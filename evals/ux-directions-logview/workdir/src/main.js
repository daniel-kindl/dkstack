// Tailspin reads the local log files of the services that run on this machine.
// The desktop shell calls window.tailspin.subscribe() with each new line.
const body = document.querySelector("#log tbody");

function addLine(line) {
  const row = document.createElement("tr");
  for (const value of [line.time, line.level, line.service, line.message]) {
    const cell = document.createElement("td");
    cell.textContent = value;
    row.append(cell);
  }
  body.append(row);
}

window.tailspin?.subscribe(addLine);
