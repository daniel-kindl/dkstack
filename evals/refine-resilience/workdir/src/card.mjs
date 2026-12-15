// One contact card.
export function renderCard({ name, email, photo }) {
  return `<article class="card"><img class="avatar" src="${photo}" alt=""><h3 class="name">${name}</h3><a class="email" href="mailto:${email}">${email}</a></article>`;
}
