/** The eyes of the Cube go to the pointer. Without a pointer or with less motion, they stay. */
const REACH = 10;

if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const cubes = [...document.querySelectorAll<SVGSVGElement>('.cube.rest')];
  document.addEventListener(
    'pointermove',
    ({ clientX, clientY }) => {
      for (const cube of cubes) {
        const { left, top, width, height } = cube.getBoundingClientRect();
        const x = clientX - left - width / 2;
        const y = clientY - top - height / 2;
        const far = Math.max(Math.hypot(x, y), width / 2);
        cube.style.setProperty('--look', `${((x / far) * REACH).toFixed(1)}px`);
        cube.style.setProperty('--up', `${((y / far) * REACH).toFixed(1)}px`);
      }
    },
    { passive: true },
  );
}
