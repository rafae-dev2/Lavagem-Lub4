export type OrbitDensity = 'compact' | 'default' | 'large';

export interface OrbitV28Settings {
  density: OrbitDensity;
  reducedMotion: boolean;
  compactSidebar: boolean;
  showFloatingFolders: boolean;
}

export const ORBIT_V28_STORAGE_KEY = 'bp-orbit-v28-settings';
export const ORBIT_V28_EVENT = 'bp-orbit-v28-settings-change';
export const ORBIT_V28_REPLAY_INTRO_EVENT = 'bp-orbit-v28-replay-intro';

export const ORBIT_V28_DEFAULTS: OrbitV28Settings = {
  density: 'default',
  reducedMotion: false,
  compactSidebar: false,
  showFloatingFolders: true,
};

export function sanitizeOrbitV28Settings(raw: Partial<OrbitV28Settings> | null | undefined): OrbitV28Settings {
  const density: OrbitDensity =
    raw?.density === 'compact' || raw?.density === 'large' ? raw.density : 'default';
  return {
    density,
    reducedMotion: Boolean(raw?.reducedMotion),
    compactSidebar: Boolean(raw?.compactSidebar),
    showFloatingFolders: raw?.showFloatingFolders !== false,
  };
}

export function readOrbitV28Settings(): OrbitV28Settings {
  if (typeof window === 'undefined') return { ...ORBIT_V28_DEFAULTS };
  try {
    const raw = window.localStorage.getItem(ORBIT_V28_STORAGE_KEY);
    if (!raw) return { ...ORBIT_V28_DEFAULTS };
    return sanitizeOrbitV28Settings(JSON.parse(raw));
  } catch {
    return { ...ORBIT_V28_DEFAULTS };
  }
}

export function saveOrbitV28Settings(next: OrbitV28Settings): OrbitV28Settings {
  const clean = sanitizeOrbitV28Settings(next);
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(ORBIT_V28_STORAGE_KEY, JSON.stringify(clean));
    } catch {}
    window.dispatchEvent(new CustomEvent<OrbitV28Settings>(ORBIT_V28_EVENT, { detail: clean }));
  }
  applyOrbitV28Attributes(clean);
  return clean;
}

export function applyOrbitV28Attributes(settings: OrbitV28Settings, active = true): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  if (!root?.dataset) return;
  if (!active) {
    delete root.dataset.orbitDensity;
    delete root.dataset.orbitMotion;
    return;
  }
  root.dataset.orbitDensity = settings.density;
  if (settings.reducedMotion) root.dataset.orbitMotion = 'reduced';
  else delete root.dataset.orbitMotion;
}

export function triggerOrbitIntroReplay(): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent(ORBIT_V28_REPLAY_INTRO_EVENT));
}
