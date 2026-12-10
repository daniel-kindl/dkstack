import { ForbiddenError, GoneError, NotFoundError, ValidationError } from '../errors.mjs';

function view(p) {
  return {
    id: p.id,
    name: p.name,
    owner: p.owner,
    description: p.description,
    tags: p.tags,
    budget: p.budget,
    createdAt: p.createdAt,
  };
}

function statusFor(err) {
  if (err instanceof NotFoundError) return 404;
  if (err instanceof ForbiddenError) return 403;
  if (err instanceof ValidationError) return 400;
  if (err instanceof GoneError) return 410;
  throw err;
}

export function createRoutes({ service }) {
  function dispatch({ method, path, query = {}, headers = {}, body = {} }) {
    const parts = path.split('/').filter(Boolean);
    if (parts[0] !== 'projects') throw new NotFoundError('route');
    const id = parts[1];

    if (parts.length === 1 && method === 'GET') {
      const projects = service.list({ owner: query.owner }).filter((p) => !p.deletedAt).map(view);
      return { status: 200, body: { projects } };
    }
    if (parts.length === 1 && method === 'POST') {
      return { status: 201, body: { project: view(service.create(body)) } };
    }
    if (parts.length === 2 && method === 'GET') {
      return { status: 200, body: { project: view(service.getById(id)) } };
    }
    if (parts.length === 2 && method === 'PATCH') {
      return { status: 200, body: { project: view(service.update(id, body)) } };
    }
    if (parts.length === 2 && method === 'DELETE') {
      service.remove(id);
      return { status: 204, body: null };
    }
    if (parts.length === 3 && parts[2] === 'restore' && method === 'POST') {
      const project = service.restore(id, { role: headers['x-role'] });
      return { status: 200, body: { project: view(project) } };
    }
    throw new NotFoundError('route');
  }

  return {
    handle(req) {
      try {
        return dispatch(req);
      } catch (err) {
        return { status: statusFor(err), body: { error: err.message } };
      }
    },
  };
}
