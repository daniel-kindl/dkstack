export function displayName(profile) {
  const first = (profile.first ?? '').trim();
  const last = (profile.last ?? '').trim();
  return [first, last].filter(Boolean).join(' ') || 'Anonymous';
}

export function initials(profile) {
  return displayName(profile)
    .split(' ')
    .map((part) => part[0].toUpperCase())
    .join('');
}

export function toView(id, profile) {
  return {
    id,
    name: displayName(profile),
    initials: initials(profile),
    email: profile.email ?? null,
    plan: profile.plan ?? 'free',
  };
}
