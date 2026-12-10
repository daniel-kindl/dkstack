// Fill {{key}} marks in a template with values from data. A missing key gives an empty string.
export function render(template, data) {
  return template.replace(/\{\{\s*([\w]+)\s*\}\}/g, (_, key) => {
    const value = data[key];
    return value === undefined || value === null ? "" : String(value);
  });
}

export function renderList(template, rows) {
  return rows.map((row) => render(template, row)).join("\n");
}
