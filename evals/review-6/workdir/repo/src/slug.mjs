// Make a URL slug from a title.
export function slugify(title, options = {}) {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}
