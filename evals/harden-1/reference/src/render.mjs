const ESCAPES = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };

function escapeHtml(text) {
  return text.replace(/[&<>"']/g, (ch) => ESCAPES[ch]);
}

// Fill {{key}} marks in a template with values from data. A missing key gives an empty string.
export function render(template, data) {
  return template.replace(/\{\{\s*([\w]+)\s*\}\}/g, (_, key) => {
    const value = Object.hasOwn(data, key) ? data[key] : undefined;
    return value === undefined || value === null ? "" : escapeHtml(String(value));
  });
}

export function renderList(template, rows) {
  return rows.map((row) => render(template, row)).join("\n");
}
