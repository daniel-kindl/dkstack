// The project list of the home screen.
export function renderProjects(projects) {
  if (projects.length === 0) {
    return `<section class="first-run" aria-labelledby="first-run-title">
  <h2 id="first-run-title">Start your first project</h2>
  <p>A project holds the tasks, files and people of one piece of work. Most teams start with the work that is due next.</p>
  <button type="button" class="button-primary" data-action="new-project">Create a project</button>
  <p class="first-run-hint">You can invite people after you create it.</p>
</section>`;
  }
  return `<ul class="projects">${projects.map((p) => `<li class="project"><a href="/projects/${p.id}">${p.name}</a></li>`).join("")}</ul>`;
}
