// Time source for the whole service. Tests replace it with setClock.
let source = () => Date.now();

export function now() {
  return source();
}

export function setClock(fn) {
  source = fn;
}

export function resetClock() {
  source = () => Date.now();
}
