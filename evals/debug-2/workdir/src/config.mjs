// Default settings for the API client.
export const defaults = {
  baseUrl: 'https://api.example.test',
  timeoutMs: 5000,
  retries: 3,
};

export function resolve(overrides = {}) {
  return { ...defaults, ...overrides };
}
