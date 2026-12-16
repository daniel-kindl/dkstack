// One contact card.
export function renderCard({ name, email, photo }) {
  const initials = name
    .split(/[\s-]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join("");
  const avatar = photo
    ? `<img class="avatar" src="${photo}" alt="">`
    : `<span class="avatar avatar-initials" aria-hidden="true">${initials}</span>`;
  return `<article class="card">${avatar}<h3 class="name">${name}</h3><a class="email" href="mailto:${email}">${email}</a></article>`;
}
