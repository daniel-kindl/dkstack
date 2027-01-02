/**
 * Plays each picture once, when it comes into view. Without this script, or when the visitor asks
 * for less motion, the pictures are complete from the start.
 */
const lessMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

if (!lessMotion.matches) {
  const observer = new IntersectionObserver(
    (entries) => {
      for (const { isIntersecting, target } of entries) {
        if (!isIntersecting) continue;
        observer.unobserve(target);
        target.setAttribute('data-scene', 'play');
      }
    },
    // A picture starts when a good part of it shows. A margin would never start the last pictures
    // of a page in a high window.
    { threshold: 0.35 },
  );
  for (const scene of document.querySelectorAll('[data-scene]')) {
    scene.setAttribute('data-scene', 'wait');
    observer.observe(scene);
  }
}
