/** Stable anonymous id for guest analytics + flag rollout (no PII). */
export function anonId(): string {
  try {
    let id = localStorage.getItem('vybe.anon');
    if (!id) {
      id = crypto.randomUUID();
      localStorage.setItem('vybe.anon', id);
    }
    return id;
  } catch {
    return 'anon-unavailable';
  }
}
