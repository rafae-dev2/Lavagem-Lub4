export type OrbitDensity = 'compact' | 'default' | 'large';

export type OrbitSidebarTone =
  | 'emerald'
  | 'forest'
  | 'olive'
  | 'teal'
  | 'cyan'
  | 'navy'
  | 'indigo'
  | 'violet'
  | 'burgundy'
  | 'crimson'
  | 'bronze'
  | 'slate';

export interface OrbitSidebarToneOption {
  id: OrbitSidebarTone;
  label: string;
  swatch: string;
}

export const ORBIT_SIDEBAR_TONES: OrbitSidebarToneOption[] = [
  { id: 'emerald', label: 'Esmeralda Robusto', swatch: '#1f6b43' },
  { id: 'forest', label: 'Floresta Profunda', swatch: '#154d33' },
  { id: 'olive', label: 'Oliva Safra', swatch: '#3d5c2a' },
  { id: 'teal', label: 'Oceano Teal', swatch: '#1c5f73' },
  { id: 'cyan', label: 'Petróleo Turquesa', swatch: '#146675' },
  { id: 'navy', label: 'Azul Marinho', swatch: '#1a3d6e' },
  { id: 'indigo', label: 'Índigo Executivo', swatch: '#2c4687' },
  { id: 'violet', label: 'Ametista Noite', swatch: '#4e2e7a' },
  { id: 'burgundy', label: 'Vinho Borgonha', swatch: '#6e233a' },
  { id: 'crimson', label: 'Rubi Corporativo', swatch: '#7d252b' },
  { id: 'bronze', label: 'Cobre Terracota', swatch: '#7c4d25' },
  { id: 'slate', label: 'Ardósia Grafite', swatch: '#2d3a4b' },
];

const VALID_SIDEBAR_TONES = new Set<string>(ORBIT_SIDEBAR_TONES.map((t) => t.id));

export interface OrbitV28Settings {
  density: OrbitDensity;
  reducedMotion: boolean;
  compactSidebar: boolean;
  showFloatingFolders: boolean;
  sidebarTone: OrbitSidebarTone;
}

export const ORBIT_V28_STORAGE_KEY = 'bp-orbit-v28-settings';
export const ORBIT_V28_EVENT = 'bp-orbit-v28-settings-change';
export const ORBIT_V28_REPLAY_INTRO_EVENT = 'bp-orbit-v28-replay-intro';

export const ORBIT_V28_DEFAULTS: OrbitV28Settings = {
  density: 'default',
  reducedMotion: false,
  compactSidebar: false,
  showFloatingFolders: true,
  sidebarTone: 'emerald',
};

export function sanitizeOrbitV28Settings(raw: Partial<OrbitV28Settings> | null | undefined): OrbitV28Settings {
  const density: OrbitDensity =
    raw?.density === 'compact' || raw?.density === 'large' ? raw.density : 'default';
  const sidebarTone: OrbitSidebarTone =
    typeof raw?.sidebarTone === 'string' && VALID_SIDEBAR_TONES.has(raw.sidebarTone)
      ? (raw.sidebarTone as OrbitSidebarTone)
      : 'emerald';
  return {
    density,
    reducedMotion: Boolean(raw?.reducedMotion),
    compactSidebar: Boolean(raw?.compactSidebar),
    showFloatingFolders: raw?.showFloatingFolders !== false,
    sidebarTone,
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
    delete root.dataset.orbitSidebar;
    return;
  }
  root.dataset.orbitDensity = settings.density;
  root.dataset.orbitSidebar = settings.sidebarTone;
  if (settings.reducedMotion) root.dataset.orbitMotion = 'reduced';
  else delete root.dataset.orbitMotion;
}

export function triggerOrbitIntroReplay(): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent(ORBIT_V28_REPLAY_INTRO_EVENT));
}
