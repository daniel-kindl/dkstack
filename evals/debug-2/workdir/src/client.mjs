import { resolve } from './config.mjs';
import { record } from './metrics.mjs';

export function createClient(overrides) {
  const settings = resolve(overrides);

  return {
    settings,
    url(path) {
      return new URL(path, settings.baseUrl).href;
    },
    finish(status) {
      record(status);
      return status < 500 || settings.retries === 0;
    },
  };
}
