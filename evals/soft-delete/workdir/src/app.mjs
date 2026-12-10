import { systemClock } from './clock.mjs';
import { createProjectsRepo } from './repo/projects-repo.mjs';
import { createProjectsService } from './services/projects.mjs';
import { createRoutes } from './http/routes.mjs';
import { exportProjects } from './jobs/export.mjs';
import { createSearchIndex } from './search/index.mjs';
import { projectStats } from './stats.mjs';

export function createApp({ clock = systemClock, projects = [] } = {}) {
  const repo = createProjectsRepo(projects);
  const service = createProjectsService({ repo, clock });
  const routes = createRoutes({ service });
  const searchIndex = createSearchIndex(repo);

  return {
    repo,
    service,
    handle: routes.handle,
    runExport: () => exportProjects(repo),
    search: (q) => searchIndex.search(q),
    stats: () => projectStats(repo),
  };
}
