/**
 * Scrolls through the run. Each panel is wiped over the last one, then holds still for a while.
 * The page is a plain stack of panels until this script pins it. It stays a stack when the visitor
 * asks for less motion, or when a panel does not fit in the window.
 */

/** The part of the way between two panels where nothing moves. */
const HOLD = 0.28;

const clamp = (value: number): number => Math.min(1, Math.max(0, value));

function start(run: HTMLElement, stage: HTMLElement, header: HTMLElement): void {
  const panels = [...stage.querySelectorAll<HTMLElement>('[data-panel]')];
  const last = panels.length - 1;
  const lessMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const isPinned = (): boolean => run.hasAttribute('data-pinned');
  const distance = (): number => run.offsetHeight - stage.offsetHeight;

  const fits = (panel: HTMLElement): boolean => {
    const limit =
      panel.getBoundingClientRect().bottom - parseFloat(getComputedStyle(panel).paddingBottom);
    const session = panel.querySelector('[data-session]')?.getBoundingClientRect();
    return [...panel.querySelectorAll('h1, h2, [data-command], [data-log]')].every((element) => {
      const box = element.getBoundingClientRect();
      const above = session !== undefined && box.right > session.left && box.top < session.top;
      return box.bottom <= (above ? session.top : limit) + 0.5;
    });
  };

  const draw = (): void => {
    const pinned = isPinned();
    const height = stage.offsetHeight;
    const position = pinned ? clamp(-run.getBoundingClientRect().top / distance()) * last : 0;
    const headerMiddle = header.offsetTop + header.offsetHeight / 2;
    let current = panels[0];
    for (const [index, panel] of panels.entries()) {
      if (index === 0) continue;
      const shown = clamp((position - (index - 1) - HOLD / 2) / (1 - HOLD));
      panel.style.clipPath = pinned ? `inset(${String((1 - shown) * 100)}% 0 0 0)` : '';
      if (pinned && (1 - shown) * height < headerMiddle) current = panel;
    }
    if (current === undefined) return;
    header.style.color = getComputedStyle(current).color;
    header.toggleAttribute('data-dark', current.matches('.start, .merge'));
  };

  const pin = (): void => {
    run.toggleAttribute('data-pinned', !lessMotion.matches);
    if (isPinned() && !panels.every(fits)) run.removeAttribute('data-pinned');
    draw();
  };

  let waiting = false;
  window.addEventListener(
    'scroll',
    () => {
      if (waiting) return;
      waiting = true;
      requestAnimationFrame(() => {
        waiting = false;
        draw();
      });
    },
    { passive: true },
  );

  // A panel covers the controls of the panels before it. Show the panel of a control with focus.
  stage.addEventListener('focusin', ({ target }) => {
    if (!isPinned() || !(target instanceof HTMLElement) || !target.matches(':focus-visible'))
      return;
    const index = panels.findIndex((panel) => panel.contains(target));
    if (index >= 0) window.scrollTo(0, run.offsetTop + (distance() * index) / last);
  });

  window.addEventListener('resize', pin);
  lessMotion.addEventListener('change', pin);
  void document.fonts.ready.then(pin);
  pin();
}

const run = document.querySelector<HTMLElement>('[data-run]');
const stage = document.querySelector<HTMLElement>('[data-stage]');
const header = document.querySelector<HTMLElement>('[data-top]');
if (run !== null && stage !== null && header !== null) start(run, stage, header);
