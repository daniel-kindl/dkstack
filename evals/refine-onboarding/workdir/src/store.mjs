// Projects live in memory in this prototype of the app.
export function createProject(projects, name) {
  const clean = name.trim();
  if (!clean) throw new Error("a project needs a name");
  return [...projects, { id: projects.length + 1, name: clean }];
}
