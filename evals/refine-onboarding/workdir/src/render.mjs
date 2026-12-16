// The project list of the home screen.
export function renderProjects(projects) {
  if (projects.length === 0) {
    return `<p>No projects</p>`;
  }
  return `<ul class="projects">${projects.map((p) => `<li class="project"><a href="/projects/${p.id}">${p.name}</a></li>`).join("")}</ul>`;
}
