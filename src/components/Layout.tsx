import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { PageType } from "../types";
import {
  LayoutDashboard,
  BarChart3,
  Calendar,
  List,
  Upload,
  Download,
  Settings,
  Menu,
  X,
  RefreshCw,
  ChevronRight,
  Palette,
  Wrench,
  Monitor,
  Building2,
  ShieldCheck,
  Droplets,
  Eye,
  EyeOff,
  Truck,
  Wheat,
  Tractor,
  Wifi,
  WifiOff,
  Database,
  ChevronUp,
  Smartphone,
  Monitor as DesktopIcon,
  MoreHorizontal,
  ClipboardList,
  Search,
  Star,
  PanelRight,
  SlidersHorizontal,
  Moon as BeaconMoonIcon,
  Sun as BeaconSunIcon,
  ChevronLeft as OrbitChevronLeft,
} from "lucide-react";
import { DashboardStats, Programacao } from "../types";
import { useTheme, THEMES } from "../contexts/ThemeContext";
import NotificationPanel from "./NotificationPanel";
import AmbientBrandWatermark from "./AmbientBrandWatermark";
import SyncFreshnessIndicator from "./SyncFreshnessIndicator";
import PWAInstallButton from "./PWAInstallButton";
import OrbitFloatingFolders from "./OrbitFloatingFolders";
import QuickCommandPalette, {
  type PaletteActionEntry,
  type PaletteModuleEntry,
} from "./QuickCommandPalette";
import {
  GlassyV8Grabber,
  GlassyV8RightRail,
  GlassyV8Toasts,
  type GlassyV8ToastItem,
} from "./GlassyV8Widgets";
import { GlassyV8SpatialSheet } from "./GlassyV8SpatialSheet";
import {
  GLASSY_V8_DEFAULTS,
  GLASSY_V8_EVENT,
  buildGlassyV8Telemetry,
  readGlassyV8Settings,
  saveGlassyV8Settings,
  type GlassyV8SpatialSettings,
} from "../lib/glassyV8Spatial";
import {
  ORBIT_SIDEBAR_TONES,
  ORBIT_V28_EVENT,
  ORBIT_V28_REPLAY_INTRO_EVENT,
  applyOrbitV28Attributes,
  readOrbitV28Settings,
  saveOrbitV28Settings,
  type OrbitSidebarTone,
  type OrbitV28Settings,
} from "../lib/orbitV28";
import { AppAlert } from "../hooks/useNotifications";
import { useNetworkStatus } from "../hooks/useNetworkStatus";
import {
  resolveOfflinePresentation,
  shouldRenderOfflineBanner,
} from "../lib/offlineStatus";
import {
  CALDA_PRIMARY_DOCK_ITEMS,
  type CaldaDockItemId,
  readStoredCaldaMobileMode,
  resolveCaldaActiveDockId,
  resolveCaldaShellPresentation,
  saveStoredCaldaMobileMode,
} from "../lib/caldaAppMode";
import {
  readFavoritePages,
  readRecentPages,
  recordRecentPage,
  toggleFavoritePage,
} from "../lib/quickCommandPalette";
import "../styles/shell-theme.css";
import "../styles/sidebar-motion.css";
import "../styles/command-palette.css";

interface LayoutProps {
  children: React.ReactNode;
  currentPage: PageType;
  onNavigate: (page: PageType) => void;
  onRefresh: () => void;
  syncing: boolean;
  lastSync: string | null;
  lastSyncAt?: number | null;
  refreshIntervalMs?: number;
  alertCount: number;
  fromCache?: boolean;
  alerts: AppAlert[];
  unreadCount: number;
  browserPermission: NotificationPermission;
  onRequestPermission: () => void;
  onMarkAsRead: (id: string) => void;
  onMarkAllAsRead: () => void;
  onClearAll: () => void;
  hideEncerradas?: boolean;
  onToggleEncerradas?: () => void;
  schedules?: Programacao[];
  dashboardStats?: DashboardStats;
}

const navItems: {
  id: PageType;
  label: string;
  icon: React.ComponentType<any>;
  section: string;
}[] = [
  { id: "central-gerencial", label: "Central Gerencial", icon: BarChart3, section: "Inteligência Gerencial" },
  {
    id: "gestao-ordens-manutencao",
    label: "Gestão de Ordens Manutenção",
    icon: Wrench,
    section: "Operação & Manutenção",
  },
  {
    id: "controle-apoio",
    label: "Controle de Equipamentos — Apoio",
    icon: Wrench,
    section: "Operação & Manutenção",
  },
  {
    id: "programacoes",
    label: "Lavagem / Lubrificação",
    icon: List,
    section: "Rotina de Frotas",
  },
  {
    id: "calendario",
    label: "Calendário",
    icon: Calendar,
    section: "Rotina de Frotas",
  },
  {
    id: "reformas-apoio",
    label: "Reformas — Equipamentos Apoio",
    icon: Building2,
    section: "Controle de Reformas",
  },
  { id: "reformas-rodomuda", label: "Reforma — Carretas Rodomuda", icon: Truck, section: "Controle de Reformas" },
  { id: "reformas-canavieiras", label: "Reforma — Carretas Canavieiras", icon: Truck, section: "Controle de Reformas" },
  { id: "reformas-colhedoras", label: "Reforma — Colhedoras", icon: Wheat, section: "Controle de Reformas" },
  { id: "reformas-trator-transbordo", label: "Reforma — Trator Transbordo", icon: Tractor, section: "Controle de Reformas" },
  { id: "reformas-trator-reboque", label: "Reforma — Trator Reboque", icon: Tractor, section: "Controle de Reformas" },
  {
    id: "preventivas-canavieiras",
    label: "Preventivas — Carretas Canavieiras",
    icon: ShieldCheck,
    section: "Carretas Canavieiras",
  },
  {
    id: "lubrificacao-canavieiras",
    label: "Lubrificação — Carretas Canavieiras",
    icon: Droplets,
    section: "Carretas Canavieiras",
  },
  {
    id: "modo-tv",
    label: "Modo TV — Emergências",
    icon: Monitor,
    section: "Monitoramento",
  },
  {
    id: "modo-tv-externas",
    label: "Modo TV — Ordens Externas",
    icon: Building2,
    section: "Monitoramento",
  },
  {
    id: "configuracoes",
    label: "Configurações",
    icon: Settings,
    section: "Sistema",
  },
];

// Rótulos completos (inclui as sub-abas de Lavagem que saíram da barra lateral)
// usados apenas para o título do cabeçalho.
const PAGE_LABELS: Partial<Record<PageType, string>> = {
  "central-gerencial": "Central Gerencial — Inteligência de Manutenção",
  "gestao-ordens-manutencao": "Gestão de Ordens Manutenção",
  "controle-apoio": "Controle de Equipamentos — Apoio",
  "modo-tv": "Modo TV — Emergências",
  "modo-tv-externas": "Modo TV — Ordens Externas",
  dashboard: "Dashboard",
  programacoes: "Lavagem / Lubrificação",
  calendario: "Calendário",
  importar: "Importar",
  exportar: "Exportar",
  configuracoes: "Configurações",
  "preventivas-canavieiras": "Preventivas — Carretas Canavieiras",
  "lubrificacao-canavieiras": "Lubrificação — Carretas Canavieiras",
  "reformas-apoio": "Reformas — Equipamentos Apoio",
  "reformas-rodomuda": "Controle de Reforma Carretas Rodomuda",
  "reformas-canavieiras": "Controle de Reforma Carretas Canavieiras",
  "reformas-colhedoras": "Controle de Reforma Colhedora",
  "reformas-trator-transbordo": "Controle Reforma Trator Transbordo",
  "reformas-trator-reboque": "Controle Reforma Trator Reboque",

};

function Layout({
  children,
  currentPage,
  onNavigate,
  onRefresh,
  syncing,
  lastSync,
  lastSyncAt = null,
  refreshIntervalMs = 120_000,
  alertCount,
  fromCache,
  alerts,
  unreadCount,
  browserPermission,
  onRequestPermission,
  onMarkAsRead,
  onMarkAllAsRead,
  onClearAll,
  hideEncerradas = true,
  onToggleEncerradas,
  schedules = [],
  dashboardStats,
}: LayoutProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [showThemePicker, setShowThemePicker] = useState(false);
  const [caldaMoreOpen, setCaldaMoreOpen] = useState(false);
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);
  const [gv8SpatialSheetOpen, setGv8SpatialSheetOpen] = useState(false);
  const [gv8Spatial, setGv8Spatial] = useState<GlassyV8SpatialSettings>(() =>
    readGlassyV8Settings(),
  );
  const [gv8Booting, setGv8Booting] = useState(true);
  const [gv8Bending, setGv8Bending] = useState(false);
  const [gv8Toasts, setGv8Toasts] = useState<GlassyV8ToastItem[]>([]);
  const [gv8FlatLayout, setGv8FlatLayout] = useState<boolean>(() =>
    typeof window !== "undefined" ? window.matchMedia("(max-width: 1120px)").matches : false,
  );
  const [gv8NavInd, setGv8NavInd] = useState<{ top: number; height: number; ready: boolean }>({
    top: 0,
    height: 46,
    ready: false,
  });
  const validNavPageIds = useMemo(() => navItems.map((item) => item.id), []);
  const [favoritePages, setFavoritePages] = useState<PageType[]>(() =>
    readFavoritePages(navItems.map((item) => item.id)),
  );
  const [recentPages, setRecentPages] = useState<PageType[]>(() =>
    readRecentPages(navItems.map((item) => item.id)),
  );
  const [isMobileViewport, setIsMobileViewport] = useState<boolean>(() =>
    typeof window !== "undefined" ? window.matchMedia("(max-width: 768px)").matches : false,
  );
  const [caldaDesktopMobileMode, setCaldaDesktopMobileMode] = useState<boolean>(() =>
    readStoredCaldaMobileMode(),
  );
  const [navPopup, setNavPopup] = useState<{ section: string; top: number; left: number } | null>(null);
  const [offlineBannerCollapsed, setOfflineBannerCollapsed] = useState(false);
  const [v32Now, setV32Now] = useState<Date>(() => new Date());
  const sidebarRef = useRef<HTMLElement | null>(null);
  const sidebarPanelRef = useRef<HTMLDivElement | null>(null);
  const navRef = useRef<HTMLElement | null>(null);
  const gv8SpaceRef = useRef<HTMLDivElement | null>(null);
  const popupTriggerRef = useRef<HTMLButtonElement | null>(null);
  const popupCloseTimerRef = useRef<number | null>(null);
  const gv8ToastIdRef = useRef(0);
  const { theme, setTheme, toggleTheme, themeInfo } = useTheme();
  const isOrbitV28 = theme === "orbit-v28" || theme === "orbit-v28-dark";
  const isOrbitDark = theme === "orbit-v28-dark";
  const isBeacon = theme === "beacon" || theme === "beacon-dark";
  const isBeaconDark = theme === "beacon-dark";
  const isGlassyV8 = theme === "glassy-v8";
  const isDashboardV32 = theme === "dashboard-v32";
  const isCalda = theme === "calda";
  const [orbitSettings, setOrbitSettings] = useState<OrbitV28Settings>(() =>
    readOrbitV28Settings(),
  );
  const [orbitBooting, setOrbitBooting] = useState(true);

  useEffect(() => {
    applyOrbitV28Attributes(orbitSettings, isOrbitV28);
  }, [orbitSettings, isOrbitV28]);

  useEffect(() => {
    if (!isOrbitV28 || typeof window === "undefined") return;
    const bootTimer = window.setTimeout(() => setOrbitBooting(false), 1150);
    const onSettings = (e: Event) => {
      const detail = (e as CustomEvent<OrbitV28Settings>).detail;
      setOrbitSettings(detail ?? readOrbitV28Settings());
    };
    const onReplay = () => {
      setOrbitBooting(false);
      window.requestAnimationFrame(() => {
        setOrbitBooting(true);
        window.setTimeout(() => setOrbitBooting(false), 1150);
      });
    };
    const onShortcut = (e: KeyboardEvent) => {
      if (e.altKey && (e.key === "d" || e.key === "D")) {
        e.preventDefault();
        toggleTheme();
      }
    };
    window.addEventListener(ORBIT_V28_EVENT, onSettings);
    window.addEventListener(ORBIT_V28_REPLAY_INTRO_EVENT, onReplay);
    window.addEventListener("keydown", onShortcut);
    return () => {
      window.clearTimeout(bootTimer);
      window.removeEventListener(ORBIT_V28_EVENT, onSettings);
      window.removeEventListener(ORBIT_V28_REPLAY_INTRO_EVENT, onReplay);
      window.removeEventListener("keydown", onShortcut);
    };
  }, [isOrbitV28, toggleTheme]);

  const toggleOrbitSidebarCompact = useCallback(() => {
    setOrbitSettings((prev) =>
      saveOrbitV28Settings({ ...prev, compactSidebar: !prev.compactSidebar }),
    );
  }, []);

  const selectOrbitSidebarTone = useCallback((sidebarTone: OrbitSidebarTone) => {
    setOrbitSettings((prev) => saveOrbitV28Settings({ ...prev, sidebarTone }));
  }, []);
  const bcDockRef = useRef<HTMLElement | null>(null);
  const bcMagRafRef = useRef<number | null>(null);

  const handleBeaconDockMove = useCallback((e: React.MouseEvent<HTMLElement>) => {
    const nav = bcDockRef.current;
    if (!nav) return;
    const clientX = e.clientX;
    if (bcMagRafRef.current !== null) return;
    bcMagRafRef.current = window.requestAnimationFrame(() => {
      bcMagRafRef.current = null;
      const buttons = nav.querySelectorAll<HTMLButtonElement>(".bc-dock__btn");
      buttons.forEach((btn) => {
        const rect = btn.getBoundingClientRect();
        const center = rect.left + rect.width / 2;
        const dist = Math.abs(clientX - center);
        const radius = 128;
        const mag = dist < radius ? 1 + 0.34 * Math.cos((dist / radius) * (Math.PI / 2)) : 1;
        btn.style.setProperty("--mag", mag.toFixed(3));
      });
    });
  }, []);

  const handleBeaconDockLeave = useCallback(() => {
    if (bcMagRafRef.current !== null) {
      window.cancelAnimationFrame(bcMagRafRef.current);
      bcMagRafRef.current = null;
    }
    const nav = bcDockRef.current;
    if (!nav) return;
    nav.querySelectorAll<HTMLButtonElement>(".bc-dock__btn").forEach((btn) => {
      btn.style.setProperty("--mag", "1");
    });
  }, []);
  const caldaPresentation = resolveCaldaShellPresentation({
    isCalda,
    isMobileViewport,
    desktopMobileMode: caldaDesktopMobileMode,
  });
  const caldaActiveDockId = resolveCaldaActiveDockId(currentPage);

  const pushGv8Toast = useCallback((title: string, subtitle: string) => {
    if (typeof window === "undefined") return;
    const id = ++gv8ToastIdRef.current;
    setGv8Toasts((prev) => [...prev.slice(-2), { id, title, subtitle }]);
    window.setTimeout(() => {
      setGv8Toasts((prev) => prev.filter((item) => item.id !== id));
    }, 3200);
  }, []);

  const updateGv8Spatial = useCallback((next: GlassyV8SpatialSettings) => {
    setGv8Spatial(saveGlassyV8Settings(next));
  }, []);

  const resetGv8Spatial = useCallback(() => {
    const clean = saveGlassyV8Settings({ ...GLASSY_V8_DEFAULTS });
    setGv8Spatial(clean);
    if (gv8SpaceRef.current) {
      gv8SpaceRef.current.style.perspectiveOrigin = "50% 42%";
    }
    pushGv8Toast("Centralizado", "Janelas alinhadas no padrão original V8");
  }, [pushGv8Toast]);

  const recenterGv8 = useCallback(() => {
    const next = saveGlassyV8Settings({
      ...gv8Spatial,
      curvature: GLASSY_V8_DEFAULTS.curvature,
      depth: GLASSY_V8_DEFAULTS.depth,
    });
    setGv8Spatial(next);
    if (gv8SpaceRef.current) {
      gv8SpaceRef.current.style.perspectiveOrigin = "50% 42%";
    }
    pushGv8Toast("Centralizado", "As janelas voltaram à sua frente");
  }, [gv8Spatial, pushGv8Toast]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const mq = window.matchMedia("(max-width: 768px)");
    const mqFlat = window.matchMedia("(max-width: 1120px)");
    const sync = () => {
      setIsMobileViewport(mq.matches);
      setGv8FlatLayout(mqFlat.matches);
    };
    sync();
    mq.addEventListener?.("change", sync);
    mqFlat.addEventListener?.("change", sync);
    return () => {
      mq.removeEventListener?.("change", sync);
      mqFlat.removeEventListener?.("change", sync);
    };
  }, []);

  // Keep Glassy V8 spatial settings synced across Layout and Configurações page
  useEffect(() => {
    if (typeof window === "undefined") return;
    const onSpatialChange = (event: Event) => {
      const detail = (event as CustomEvent<GlassyV8SpatialSettings>).detail;
      if (detail) setGv8Spatial(detail);
    };
    window.addEventListener(GLASSY_V8_EVENT, onSpatialChange);
    return () => window.removeEventListener(GLASSY_V8_EVENT, onSpatialChange);
  }, []);

  // Glassy V8 initial boot choreography (950ms crisp entrance, then instant 0ms base for menu switches)
  useEffect(() => {
    if (!isGlassyV8 || typeof window === "undefined") {
      setGv8Booting(false);
      setGv8SpatialSheetOpen(false);
      return;
    }
    setGv8Booting(true);
    const timer = window.setTimeout(() => setGv8Booting(false), 950);
    return () => window.clearTimeout(timer);
  }, [isGlassyV8]);

  // Glassy V8 spring-sliding navigation indicator (.gv8-nav-ind)
  useEffect(() => {
    if (!isGlassyV8 || typeof window === "undefined") return;
    const navEl = navRef.current;
    if (!navEl) return;

    let cancelled = false;
    const measure = () => {
      if (cancelled) return;
      const activeBtn = navEl.querySelector<HTMLButtonElement>(".shell-nav-item.is-active");
      if (!activeBtn) return;
      setGv8NavInd({
        top: activeBtn.offsetTop,
        height: activeBtn.offsetHeight || 40,
        ready: true,
      });
    };

    measure();
    const raf = window.requestAnimationFrame(measure);
    const settleTimer = window.setTimeout(measure, 120);
    if (typeof document !== "undefined" && "fonts" in document && document.fonts?.ready) {
      document.fonts.ready.then(measure).catch(() => {});
    }
    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver !== "undefined") {
      ro = new ResizeObserver(measure);
      ro.observe(navEl);
    }
    window.addEventListener("resize", measure);
    return () => {
      cancelled = true;
      window.cancelAnimationFrame(raf);
      window.clearTimeout(settleTimer);
      ro?.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [isGlassyV8, currentPage, gv8FlatLayout, sidebarOpen]);

  // Glassy V8 optional pointer head-tracking (zero pointermove overhead when disabled)
  useEffect(() => {
    if (!isGlassyV8 || typeof window === "undefined") return;
    const spaceEl = gv8SpaceRef.current;
    if (!gv8Spatial.headTracking || gv8FlatLayout || gv8Bending) {
      if (spaceEl) {
        spaceEl.style.perspectiveOrigin = "50% 42%";
      }
      return;
    }

    let rafId = 0;
    let lastTs = 0;
    let lastX = -999;
    let lastY = -999;

    const onPointerMove = (event: PointerEvent) => {
      if (event.pointerType === "touch") return;
      const now = performance.now();
      if (now - lastTs < 32) return;
      const clientX = event.clientX;
      const clientY = event.clientY;
      if (Math.abs(clientX - lastX) < 8 && Math.abs(clientY - lastY) < 8) return;
      lastTs = now;
      lastX = clientX;
      lastY = clientY;

      if (rafId) return;
      rafId = window.requestAnimationFrame(() => {
        rafId = 0;
        const space = gv8SpaceRef.current;
        if (!space) return;
        const nx = clientX / Math.max(1, window.innerWidth) - 0.5;
        const ny = clientY / Math.max(1, window.innerHeight) - 0.5;
        const ox = (50 - nx * 14).toFixed(1);
        const oy = (42 - ny * 12).toFixed(1);
        space.style.perspectiveOrigin = `${ox}% ${oy}%`;
      });
    };

    window.addEventListener("pointermove", onPointerMove, { passive: true });
    return () => {
      window.removeEventListener("pointermove", onPointerMove);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [isGlassyV8, gv8Spatial.headTracking, gv8FlatLayout, gv8Bending]);

  const gv8Telemetry = useMemo(
    () => (isGlassyV8 ? buildGlassyV8Telemetry(schedules, dashboardStats) : null),
    [isGlassyV8, schedules, dashboardStats],
  );

  const gv8IsFullWidthPage =
    currentPage === "modo-tv" ||
    currentPage === "modo-tv-externas" ||
    currentPage === "gestao-ordens-manutencao";
  const gv8ShowRightRail = isGlassyV8 && gv8Spatial.showRightRail && !gv8IsFullWidthPage;
  const gv8SheetOpen =
    isGlassyV8 && (commandPaletteOpen || showThemePicker || gv8SpatialSheetOpen);

  const toggleCaldaDesktopMobileMode = useCallback(() => {
    setCaldaDesktopMobileMode((prev) => {
      const next = !prev;
      saveStoredCaldaMobileMode(next);
      return next;
    });
    setCaldaMoreOpen(false);
  }, []);

  useEffect(() => {
    if (!isCalda) setCaldaMoreOpen(false);
  }, [isCalda]);

  useEffect(() => {
    if (!isDashboardV32 || typeof window === "undefined") return;
    setV32Now(new Date());
    const id = window.setInterval(() => setV32Now(new Date()), 1000);
    return () => window.clearInterval(id);
  }, [isDashboardV32]);
  const { isOnline, wasOffline, offlineSince } = useNetworkStatus(syncing);
  const offlinePresentation = resolveOfflinePresentation({
    online: isOnline,
    wasOffline,
    syncing,
    fromCache,
    lastSync,
    offlineSince,
  });
  const showOfflineBanner = shouldRenderOfflineBanner({
    phase: offlinePresentation.phase,
    bannerCollapsed: offlineBannerCollapsed,
  });
  const currentSection = navItems.find(item => item.id === currentPage)?.section || (["dashboard", "importar", "exportar"].includes(currentPage) ? "Rotina de Frotas" : "");

  useEffect(() => {
    if (!isOnline) {
      setOfflineBannerCollapsed(false);
    }
  }, [isOnline]);

  const supportsDesktopSidebarMotion = () =>
    typeof window !== "undefined" &&
    window.matchMedia("(min-width: 1024px) and (min-height: 541px) and (pointer: fine)").matches;

  const clearPopupCloseTimer = useCallback(() => {
    if (popupCloseTimerRef.current !== null) {
      window.clearTimeout(popupCloseTimerRef.current);
      popupCloseTimerRef.current = null;
    }
  }, []);

  const closeNavPopup = useCallback((blurTrigger = false) => {
    clearPopupCloseTimer();
    if (blurTrigger) popupTriggerRef.current?.blur();
    popupTriggerRef.current = null;
    setNavPopup(null);
  }, [clearPopupCloseTimer]);

  const scheduleNavPopupClose = useCallback(() => {
    clearPopupCloseTimer();
    if (typeof window === "undefined") return;
    popupCloseTimerRef.current = window.setTimeout(() => {
      popupTriggerRef.current = null;
      setNavPopup(null);
      popupCloseTimerRef.current = null;
    }, 150);
  }, [clearPopupCloseTimer]);

  useEffect(() => {
    if (typeof document === "undefined") return;
    const rootStyle = document.documentElement.style;
    if (!isGlassyV8) {
      rootStyle.removeProperty("--gv8-curve");
      rootStyle.removeProperty("--gv8-depth");
      rootStyle.removeProperty("--gv8-frost");
      rootStyle.removeProperty("--gv8-tint");
      return;
    }
    rootStyle.setProperty("--gv8-curve", `${gv8Spatial.curvature}deg`);
    rootStyle.setProperty("--gv8-depth", `${gv8Spatial.depth}px`);
    rootStyle.setProperty("--gv8-frost", `${gv8Spatial.frost}px`);
    rootStyle.setProperty("--gv8-tint", String((gv8Spatial.tint / 100).toFixed(2)));
  }, [isGlassyV8, gv8Spatial]);

  const openNavPopup = useCallback((section: string, trigger: HTMLButtonElement) => {
    if (isGlassyV8 || !supportsDesktopSidebarMotion()) return;
    clearPopupCloseTimer();
    const panel = sidebarPanelRef.current;
    if (!panel) return;
    const panelRect = panel.getBoundingClientRect();
    const triggerRect = trigger.getBoundingClientRect();
    const estimatedHeight = Math.min(520, Math.max(180, window.innerHeight * 0.7));
    const maxTop = Math.max(12, window.innerHeight - estimatedHeight - 12);
    popupTriggerRef.current = trigger;
    setNavPopup({
      section,
      left: Math.max(panelRect.right, panelRect.left + 256) + 8,
      top: Math.max(12, Math.min(triggerRect.top - 8, maxTop)),
    });
  }, [clearPopupCloseTimer, isGlassyV8]);

  const navigateFromSidebar = useCallback((page: PageType) => {
    onNavigate(page);
    setSidebarOpen(false);
    setCaldaMoreOpen(false);
    setCommandPaletteOpen(false);
    closeNavPopup();
  }, [closeNavPopup, onNavigate]);

  const handleToggleFavorite = useCallback((page: PageType) => {
    setFavoritePages((prev) => toggleFavoritePage(prev, page));
  }, []);

  useEffect(() => {
    if (!validNavPageIds.includes(currentPage)) return;
    setRecentPages((prev) => recordRecentPage(prev, currentPage));
  }, [currentPage, validNavPageIds]);

  useEffect(() => {
    const handleGlobalShortcut = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setShowThemePicker(false);
        setCaldaMoreOpen(false);
        setCommandPaletteOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", handleGlobalShortcut);
    return () => window.removeEventListener("keydown", handleGlobalShortcut);
  }, []);

  const paletteModules = useMemo<PaletteModuleEntry[]>(
    () =>
      navItems.map((item) => ({
        id: item.id,
        label: item.label,
        section: item.section,
        icon: item.icon,
        keywords:
          item.id === "programacoes"
            ? ["lavagem", "lubrificacao", "oleo", "troca", "frota"]
            : item.id === "controle-apoio"
              ? ["apoio", "ordens", "painel", "equipamentos", "oficina"]
              : item.id === "central-gerencial"
                ? ["bi", "dashboard", "indicadores", "kpi", "relatorio"]
                : item.id === "modo-tv" || item.id === "modo-tv-externas"
                  ? ["tv", "painel", "monitor", "emergencia", "externa"]
                  : item.id === "configuracoes"
                    ? ["tema", "imagens", "fotos", "pwa", "sistema"]
                    : undefined,
      })),
    [],
  );

  const paletteActions = useMemo<PaletteActionEntry[]>(() => {
    const list: PaletteActionEntry[] = [
      {
        id: "sync-now",
        label: syncing ? "Sincronizando dados..." : "Sincronizar dados agora",
        description: "Atualiza ordens, reformas e programações da integração",
        keywords: ["atualizar", "refresh", "supabase", "sync"],
        icon: RefreshCw,
        onSelect: () => {
          if (!offlinePresentation.syncButtonDisabled) onRefresh();
        },
      },
      {
        id: "open-theme-picker",
        label: "Trocar tema visual",
        description: `Tema ativo: ${themeInfo.label}`,
        keywords: ["aparencia", "calda", "vitrea", "verdan", "escuro", "claro"],
        icon: Palette,
        onSelect: () => setShowThemePicker(true),
      },
    ];
    if (caldaPresentation.showDesktopMobileToggle) {
      list.unshift({
        id: "toggle-mobile-mode",
        label: caldaDesktopMobileMode ? "Voltar ao Modo Desktop" : "Ativar Modo Celular (App)",
        description: "Alterna entre tela cheia e visualização app com barra inferior",
        keywords: ["celular", "mobile", "app", "dock", "calda"],
        icon: caldaDesktopMobileMode ? DesktopIcon : Smartphone,
        onSelect: toggleCaldaDesktopMobileMode,
      });
    }
    if (onToggleEncerradas) {
      list.push({
        id: "toggle-closed",
        label: hideEncerradas ? "Mostrar ordens encerradas" : "Ocultar encerradas antigas",
        description: "Alterna a visibilidade das ordens anteriores ao corte das 07:10",
        keywords: ["encerradas", "historico", "filtro", "corte"],
        icon: hideEncerradas ? Eye : EyeOff,
        onSelect: onToggleEncerradas,
      });
    }
    return list;
  }, [
    syncing,
    offlinePresentation.syncButtonDisabled,
    onRefresh,
    themeInfo.label,
    caldaPresentation.showDesktopMobileToggle,
    caldaDesktopMobileMode,
    toggleCaldaDesktopMobileMode,
    onToggleEncerradas,
    hideEncerradas,
  ]);

  const handleCaldaDockClick = useCallback((itemId: CaldaDockItemId) => {
    if (itemId === "more") {
      setCaldaMoreOpen((prev) => !prev);
      return;
    }
    const target = CALDA_PRIMARY_DOCK_ITEMS.find((item) => item.id === itemId);
    if (target?.page) {
      navigateFromSidebar(target.page);
    }
  }, [navigateFromSidebar]);

  useEffect(() => {
    if (!sidebarOpen && !showThemePicker && !navPopup && !caldaMoreOpen) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setSidebarOpen(false);
        setShowThemePicker(false);
        setCaldaMoreOpen(false);
        closeNavPopup(Boolean(navPopup));
      }
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [closeNavPopup, navPopup, sidebarOpen, showThemePicker, caldaMoreOpen]);

  useEffect(() => {
    if (!navPopup) return;
    const closeFromScrollOrResize = () => closeNavPopup();
    const nav = navRef.current;
    nav?.addEventListener("scroll", closeFromScrollOrResize, { passive: true });
    window.addEventListener("scroll", closeFromScrollOrResize, { passive: true });
    window.addEventListener("resize", closeFromScrollOrResize);
    return () => {
      nav?.removeEventListener("scroll", closeFromScrollOrResize);
      window.removeEventListener("scroll", closeFromScrollOrResize);
      window.removeEventListener("resize", closeFromScrollOrResize);
    };
  }, [closeNavPopup, navPopup]);

  useEffect(() => () => clearPopupCloseTimer(), [clearPopupCloseTimer]);

  useEffect(() => {
    const sidebar = sidebarRef.current;
    if (!sidebar || typeof window === "undefined") return;
    if (isGlassyV8) {
      sidebar.removeAttribute("inert");
      return;
    }
    const drawerQuery = isOrbitV28
      ? "(max-width: 1023px), (max-height: 540px)"
      : "(max-width: 1023px), (pointer: coarse)";
    const drawerMode = window.matchMedia(drawerQuery);
    let lastIsLandscape = window.innerWidth > window.innerHeight;

    const syncSidebarViewport = () => {
      if (drawerMode.matches && !sidebarOpen) sidebar.setAttribute("inert", "");
      else sidebar.removeAttribute("inert");
      if (!drawerMode.matches && sidebarOpen) {
        setSidebarOpen(false);
      }
    };

    const handleOrientationOrResize = () => {
      const nowIsLandscape = window.innerWidth > window.innerHeight;
      if (nowIsLandscape !== lastIsLandscape) {
        lastIsLandscape = nowIsLandscape;
        setSidebarOpen(false);
        closeNavPopup();
      }
      syncSidebarViewport();
    };

    const handleOrientationEvent = () => {
      lastIsLandscape = window.innerWidth > window.innerHeight;
      setSidebarOpen(false);
      closeNavPopup();
      syncSidebarViewport();
    };

    syncSidebarViewport();
    drawerMode.addEventListener?.("change", syncSidebarViewport);
    window.addEventListener("resize", handleOrientationOrResize, { passive: true });
    window.addEventListener("orientationchange", handleOrientationEvent);
    return () => {
      drawerMode.removeEventListener?.("change", syncSidebarViewport);
      window.removeEventListener("resize", handleOrientationOrResize);
      window.removeEventListener("orientationchange", handleOrientationEvent);
    };
  }, [sidebarOpen, isGlassyV8, isOrbitV28, closeNavPopup]);

  const caldaDockIcon = (id: CaldaDockItemId, size = 18) => {
    switch (id) {
      case "central-gerencial": return <BarChart3 size={size} aria-hidden="true" />;
      case "gestao-ordens-manutencao": return <ClipboardList size={size} aria-hidden="true" />;
      case "controle-apoio": return <Wrench size={size} aria-hidden="true" />;
      case "programacoes": return <List size={size} aria-hidden="true" />;
      default: return <MoreHorizontal size={size} aria-hidden="true" />;
    }
  };

  const handleGv8SyncClick = useCallback(() => {
    if (offlinePresentation.syncButtonDisabled) return;
    onRefresh();
    pushGv8Toast("Sincronizando usina", "Atualizando ordens, lavagens e reformas");
  }, [offlinePresentation.syncButtonDisabled, onRefresh, pushGv8Toast]);

  const gv8PageTitle = useMemo(() => {
    const shortLabels: Partial<Record<PageType, string>> = {
      "central-gerencial": "Central Gerencial",
      "gestao-ordens-manutencao": "Ordens de Manutenção",
      "controle-apoio": "Equipamentos — Apoio",
      "modo-tv": "Modo TV — Emergências",
      "modo-tv-externas": "Modo TV — Externas",
      dashboard: "Dashboard Lavagem",
      programacoes: "Lavagem & Lubrificação",
      calendario: "Calendário",
      importar: "Importar Dados",
      exportar: "Exportar Relatórios",
      configuracoes: "Configurações",
      "preventivas-canavieiras": "Preventivas Canavieiras",
      "lubrificacao-canavieiras": "Lubrificação Canavieiras",
      "reformas-apoio": "Reformas — Apoio",
      "reformas-rodomuda": "Reforma — Rodomuda",
      "reformas-canavieiras": "Reforma — Canavieiras",
      "reformas-colhedoras": "Reforma — Colhedoras",
      "reformas-trator-transbordo": "Trator Transbordo",
      "reformas-trator-reboque": "Trator Reboque",
    };
    return shortLabels[currentPage] ?? PAGE_LABELS[currentPage] ?? "Branco Peres";
  }, [currentPage]);
  const gv8TitleWords = useMemo(() => gv8PageTitle.split(/\s+/).filter(Boolean), [gv8PageTitle]);
  const gv8SyncStatusLabel = useMemo(() => {
    if (syncing) return "Sincronizando";
    if (offlinePresentation.isOffline) return "Offline";
    if (lastSync) {
      const timeMatch = /\d{2}:\d{2}/.exec(lastSync);
      if (timeMatch) return timeMatch[0];
      if (/cache/i.test(lastSync)) return "Cache local";
      return lastSync.length > 14 ? `${lastSync.slice(0, 14)}…` : lastSync;
    }
    return "Agora mesmo";
  }, [syncing, offlinePresentation.isOffline, lastSync]);

  const orbitGoalPct = useMemo(() => {
    const total = dashboardStats?.total ?? schedules.length;
    const done = dashboardStats?.encerrado ?? schedules.filter((s) => s.situacao === "ENCERRADO").length;
    if (!total) return 0;
    return Math.min(100, Math.round((done / total) * 100));
  }, [dashboardStats, schedules]);

  const sidebarNode = (
    <aside
      ref={sidebarRef}
      className={`shell-sidebar ${sidebarOpen ? "is-open" : ""}${isGlassyV8 ? " gv8-win gv8-side" : ""}${isOrbitV28 ? " ov28-side" : ""}`}
      aria-label="Navegação lateral"
    >
      {isOrbitV28 && (
        <button
          type="button"
          className="ov28-side-toggle"
          onMouseEnter={() => closeNavPopup()}
          onClick={(event) => {
            event.stopPropagation();
            closeNavPopup();
            toggleOrbitSidebarCompact();
          }}
          aria-label={orbitSettings.compactSidebar ? "Expandir barra lateral" : "Recolher barra lateral"}
          title={orbitSettings.compactSidebar ? "Expandir barra lateral" : "Recolher barra lateral"}
        >
          <OrbitChevronLeft size={15} />
        </button>
      )}
      <div
        ref={sidebarPanelRef}
        className={`shell-sidebar__panel ${navPopup ? "has-popout" : ""}`}
        onMouseLeave={scheduleNavPopupClose}
      >
        <AmbientBrandWatermark variant="sidebar" />

        {/* Logo — circular company emblem */}
        <div className={`shell-sidebar__brand${isGlassyV8 ? " gv8-ws" : ""}`}>
          <img src="/logo.png" alt="BRANCO PERES" className="shell-sidebar__logo" />
          <div className="shell-sidebar__brand-copy shell-nav-label">
            <div className="shell-sidebar__brand-name">BRANCO PERES</div>
            <div className="shell-sidebar__brand-subtitle">
              {isOrbitV28 ? "Painel de Frota · Orbit" : isGlassyV8 ? "Gestão · Usina" : "Controle de Manutenção"}
            </div>
          </div>
          <button
            type="button"
            className="shell-sidebar__close shell-sidebar-close"
            aria-label="Fechar menu"
            onClick={() => setSidebarOpen(false)}
          >
            <X size={18} />
          </button>
        </div>

        {/* Navigation */}
        <nav
          ref={navRef}
          className={`shell-sidebar__nav${isGlassyV8 ? " gv8-nav" : ""}`}
          aria-label="Navegação principal"
          onScroll={() => closeNavPopup()}
        >
          {isGlassyV8 && !gv8FlatLayout && (
            <div
              className="gv8-nav-ind"
              aria-hidden="true"
              style={{
                transform: `translateY(${gv8NavInd.top}px)`,
                height: `${gv8NavInd.height}px`,
                opacity: gv8NavInd.ready ? 1 : 0,
              }}
            />
          )}
          {navItems.map((item, index) => {
            const Icon = item.icon;
            const active =
              currentPage === item.id ||
              ((isGlassyV8 || isOrbitV28) &&
                item.id === "programacoes" &&
                ["dashboard", "importar", "exportar"].includes(currentPage));
            return (
              <React.Fragment key={item.id}>
                {(index === 0 || navItems[index - 1].section !== item.section) && (
                  <h2
                    className={`shell-nav-section ${currentSection === item.section ? "is-current-section" : ""}`}
                    data-nav-section={item.section}
                    aria-label={item.section}
                  >
                    <span className="shell-nav-section__marker" aria-hidden="true" />
                    <span className="shell-nav-section__label shell-nav-label">{item.section}</span>
                  </h2>
                )}
                <button
                  type="button"
                  onClick={() => navigateFromSidebar(item.id)}
                  onMouseEnter={(event) => openNavPopup(item.section, event.currentTarget)}
                  onMouseLeave={scheduleNavPopupClose}
                  onFocus={(event) => openNavPopup(item.section, event.currentTarget)}
                  aria-label={item.label}
                  aria-current={active ? "page" : undefined}
                  title={item.label}
                  style={isGlassyV8 || isOrbitV28 ? ({ "--i": index } as React.CSSProperties) : undefined}
                  className={`shell-nav-item ${active ? "is-active" : ""}${isGlassyV8 ? " gv8-nav-item" : ""}`}
                >
                  <span className="shell-nav-item__icon" aria-hidden="true"><Icon /></span>
                  <span className="shell-nav-item__label shell-nav-label">{item.label}</span>
                  {active && <ChevronRight size={14} className="shell-nav-item__chevron" aria-hidden="true" />}
                  {item.id === "programacoes" && alertCount > 0 && !active && (
                    <span className={`shell-nav-item__badge shell-nav-label${isGlassyV8 ? " gv8-badge" : ""}`} aria-hidden="true">
                      {alertCount > 9 ? "9+" : alertCount}
                    </span>
                  )}
                </button>
              </React.Fragment>
            );
          })}
        </nav>

        {/* Sync status */}
        <div className="shell-sidebar__footer">
          {isOrbitV28 && (
            <>
              <div className="ov28-goal shell-nav-label" aria-label="Meta operacional">
                <div className="ov28-goal-top">
                  <span>Meta operacional</span>
                  <strong>{orbitGoalPct}%</strong>
                </div>
                <div className="ov28-goal-bar" aria-hidden="true">
                  <i style={{ width: `${Math.max(6, orbitGoalPct)}%` }} />
                </div>
                <small>
                  {dashboardStats?.encerrado ?? 0} de {dashboardStats?.total ?? schedules.length} ordens concluídas
                </small>
              </div>
              <div className="ov28-side-colors" role="radiogroup" aria-label="Cor da barra lateral">
                <span className="ov28-side-colors__label shell-nav-label">Cor do menu</span>
                <div className="ov28-side-colors__dots">
                  {ORBIT_SIDEBAR_TONES.map((tone) => {
                    const active = orbitSettings.sidebarTone === tone.id;
                    return (
                      <button
                        key={tone.id}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        aria-label={`Cor do menu: ${tone.label}`}
                        title={tone.label}
                        className={`ov28-side-swatch${active ? " is-active" : ""}`}
                        style={{ backgroundColor: tone.swatch }}
                        onClick={() => selectOrbitSidebarTone(tone.id)}
                      />
                    );
                  })}
                </div>
              </div>
              <div className="ov28-profile-vertical" aria-hidden="true">
                BRANCO PERES
              </div>
            </>
          )}
          {isGlassyV8 && (
            <button
              type="button"
              className="gv8-side-spatial-btn"
              onClick={() => setGv8SpatialSheetOpen(true)}
            >
              <SlidersHorizontal size={16} aria-hidden="true" />
              <span>Espaço V8 · {gv8Spatial.curvature}°</span>
            </button>
          )}
          {isDashboardV32 && (
            <div className="v32-console-clock shell-nav-label" aria-hidden="true">
              <div className="v32-console-clock__time tabular-nums">
                <span>{String(v32Now.getHours()).padStart(2, "0")}:{String(v32Now.getMinutes()).padStart(2, "0")}</span>
                <small>{String(v32Now.getSeconds()).padStart(2, "0")}</small>
              </div>
              <div className="v32-console-clock__meta">
                <span>
                  {v32Now.toLocaleDateString("pt-BR", { weekday: "short", day: "2-digit", month: "short" }).replace(/\./g, "").toUpperCase()}
                </span>
                <span className="v32-console-clock__online">
                  {offlinePresentation.isOffline ? "OFFLINE" : syncing ? "SYNC" : "ONLINE"}
                </span>
              </div>
            </div>
          )}
          <div
            className={`shell-sidebar__status-line is-${offlinePresentation.sidebarStatusTone}`}
            role="status"
            title={offlinePresentation.sidebarTitle}
            aria-label={offlinePresentation.sidebarTitle}
          >
            <span
              className={`shell-sidebar__status-dot is-${offlinePresentation.sidebarStatusTone} ${syncing || offlinePresentation.isOffline ? "animate-pulse" : ""}`}
              style={{
                backgroundColor:
                  offlinePresentation.sidebarStatusTone === "offline"
                    ? "#f59e0b"
                    : offlinePresentation.sidebarStatusTone === "reconnecting"
                      ? "#4ade80"
                      : offlinePresentation.sidebarStatusTone === "syncing"
                        ? "#fbbf24"
                        : offlinePresentation.sidebarStatusTone === "cache"
                          ? "#60a5fa"
                          : "var(--sidebar-logo-ring)",
                boxShadow:
                  offlinePresentation.sidebarStatusTone === "offline"
                    ? "0 0 8px rgba(245, 158, 11, 0.72)"
                    : offlinePresentation.sidebarStatusTone === "reconnecting"
                      ? "0 0 8px rgba(74, 222, 128, 0.65)"
                      : syncing
                        ? "none"
                        : "0 0 8px var(--sidebar-logo-ring)",
              }}
              aria-hidden="true"
            />
            <span className="shell-sidebar__status-label shell-nav-label">
              {offlinePresentation.sidebarStatusLabel}
            </span>
          </div>
          {offlinePresentation.sidebarStatusDetail && (
            <div className="shell-sidebar__status-detail shell-nav-label">
              {offlinePresentation.sidebarStatusDetail}
            </div>
          )}
          <SyncFreshnessIndicator
            variant="sidebar"
            lastSync={lastSync}
            lastSyncAt={lastSyncAt}
            syncing={syncing}
            online={isOnline}
            fromCache={fromCache}
            refreshIntervalMs={refreshIntervalMs}
          />
          <PWAInstallButton variant="compact" className="w-full shell-nav-label mt-1" />
          <div className="shell-sidebar__version shell-nav-label">v10.29 — Gestão de Manutenção</div>
        </div>
      </div>
    </aside>
  );

  const mainViewportNode = (
    <div className={`calda-viewport-frame flex-1 flex flex-col min-w-0 overflow-hidden relative${isGlassyV8 ? " gv8-win gv8-main" : ""}${isOrbitV28 ? " ov28-panel" : ""}`}>
      <AmbientBrandWatermark variant="workspace" />

      {/* Top bar — Glass Header */}
      <header
        className={`shell-header relative z-[1] px-4 py-3 flex items-center gap-3${isGlassyV8 ? " gv8-ov-head" : ""}${isOrbitV28 ? " ov28-header" : ""}`}
        style={{
          backgroundColor: "var(--shell-header-bg)",
          borderBottom: "1px solid var(--shell-header-border)",
          color: "var(--shell-header-text)",
        }}
      >
        <button
          type="button"
          className="shell-header__icon-button shell-menu-toggle p-1.5 rounded-lg transition-colors"
          aria-label="Abrir menu"
          aria-expanded={sidebarOpen}
          onClick={() => setSidebarOpen(true)}
        >
          <Menu size={20} />
        </button>

        {/* Page title */}
        {isOrbitV28 ? (
          <div className="ov28-page-head flex-1 min-w-0">
            <h1 key={currentPage} className="ov28-page-title">
              {(PAGE_LABELS[currentPage] ?? "Branco Peres").split(" ").map((word, idx, arr) => (
                <React.Fragment key={`${currentPage}-ow-${idx}`}>
                  <span className="ov28-word" style={{ "--i": idx } as React.CSSProperties}>{word}</span>
                  {idx < arr.length - 1 ? " " : ""}
                </React.Fragment>
              ))}
            </h1>
            <p className="ov28-page-sub">
              <b>Branco Peres Agro</b> · {currentSection}
            </p>
          </div>
        ) : isBeacon ? (
          <div className="bc-head flex-1 min-w-0">
            <button
              type="button"
              className="bc-brand"
              onClick={() => navigateFromSidebar("central-gerencial")}
              title="Ir para Central Gerencial"
            >
              <span className="bc-brand__mark">
                <img src="/logo.png" alt="" />
              </span>
              <span className="bc-brand__name">Branco Peres</span>
            </button>
            <div className="bc-head__copy min-w-0">
              <span className="bc-head__badge" aria-hidden="true">BP</span>
              <h1 key={currentPage} className="bc-head__title">
                {(PAGE_LABELS[currentPage] ?? "Branco Peres").split(" ").map((word, idx, arr) => (
                  <React.Fragment key={`${currentPage}-bw-${idx}`}>
                    <span className="bc-word" style={{ "--i": idx } as React.CSSProperties}>{word}</span>
                    {idx < arr.length - 1 ? " " : ""}
                  </React.Fragment>
                ))}
              </h1>
            </div>
          </div>
        ) : isGlassyV8 ? (
          <div className="gv8-head-copy flex-1 min-w-0">
            <h1 key={currentPage} className="gv8-hello">
              {gv8TitleWords.map((word, idx) => (
                <React.Fragment key={`${currentPage}-w-${idx}`}>
                  <span
                    className="gv8-word"
                    style={{ "--i": idx } as React.CSSProperties}
                  >
                    {word}
                  </span>
                  {idx < gv8TitleWords.length - 1 ? " " : ""}
                </React.Fragment>
              ))}
            </h1>
            <p
              key={`${currentPage}-sub`}
              className="gv8-head-sub gv8-rv"
              style={{ "--i": 0 } as React.CSSProperties}
            >
              BRANCO PERES Agro · Usina, Oficina, Lavador &amp; Borracharia
            </p>
          </div>
        ) : isCalda ? (
          <button
            type="button"
            className="calda-brand-mark"
            onClick={() => navigateFromSidebar("central-gerencial")}
            title="Ir para Central Gerencial"
          >
            <span className="calda-brand-mark__tile">
              <img src="/logo.png" alt="BRANCO PERES" />
            </span>
            <span className="calda-brand-mark__copy">
              <span className="calda-brand-mark__title">
                {PAGE_LABELS[currentPage] ?? "Branco Peres"}
              </span>
              <span className="calda-brand-mark__subtitle">BRANCO PERES Agro</span>
            </span>
          </button>
        ) : (
          <div className="flex-1">
            <h1 className="shell-header__title text-base font-bold tracking-tight">
              {PAGE_LABELS[currentPage] ?? ""}
            </h1>
            <p className="shell-header__subtitle text-xs font-medium uppercase tracking-wider">
              BRANCO PERES Agro
            </p>
          </div>
        )}

        {/* Calda Desktop Floating Top Navigation Pill Dock */}
        {caldaPresentation.showDesktopTopDock && (
          <nav className="calda-top-dock" aria-label="Navegação principal Calda">
            {CALDA_PRIMARY_DOCK_ITEMS.map((item) => {
              const isActive = item.id === "more"
                ? caldaMoreOpen || caldaActiveDockId === "more"
                : caldaActiveDockId === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  className={`calda-top-dock__item${isActive ? " is-active" : ""}`}
                  aria-current={isActive && item.id !== "more" ? "page" : undefined}
                  aria-expanded={item.id === "more" ? caldaMoreOpen : undefined}
                  aria-label={item.label}
                  title={item.label}
                  onClick={() => handleCaldaDockClick(item.id)}
                >
                  {caldaDockIcon(item.id, 16)}
                  <span>{item.shortLabel}</span>
                  {item.id === "programacoes" && alertCount > 0 && !isActive && (
                    <span className="calda-top-dock__badge" aria-hidden="true">
                      {alertCount > 9 ? "9+" : alertCount}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        )}

        {isCalda && !caldaPresentation.showDesktopTopDock && <div className="flex-1 min-w-0" />}

        {/* Actions */}
        <div
          className={`flex items-center gap-2 shrink-0${isGlassyV8 ? " gv8-ov-tools gv8-rv" : ""}`}
          style={isGlassyV8 ? ({ "--i": 1 } as React.CSSProperties) : undefined}
        >
          <button
            type="button"
            onClick={() => setCommandPaletteOpen(true)}
            className={isGlassyV8 ? "shell-cmd-trigger gv8-round-btn lg gv8-hl" : "shell-cmd-trigger"}
            aria-label="Busca rápida de módulos e ações"
            title="Busca rápida (Ctrl+K)"
          >
            <Search size={isGlassyV8 ? 18 : 15} aria-hidden="true" />
            {!isGlassyV8 && (
              <>
                <span className="shell-cmd-trigger__label">Buscar</span>
                <span className="shell-cmd-trigger__kbd" aria-hidden="true">⌘K</span>
              </>
            )}
          </button>

          {isGlassyV8 && !gv8FlatLayout && !gv8IsFullWidthPage && (
            <button
              type="button"
              onClick={() =>
                updateGv8Spatial({ ...gv8Spatial, showRightRail: !gv8Spatial.showRightRail })
              }
              className={`gv8-round-btn lg gv8-hl${gv8Spatial.showRightRail ? " is-on" : ""}`}
              aria-pressed={gv8Spatial.showRightRail}
              aria-label={gv8Spatial.showRightRail ? "Ocultar widgets laterais" : "Mostrar widgets laterais"}
              title={gv8Spatial.showRightRail ? "Ocultar painel direito (expandir tela)" : "Mostrar widgets laterais"}
            >
              <PanelRight size={18} aria-hidden="true" />
            </button>
          )}

          {caldaPresentation.showDesktopMobileToggle && !caldaPresentation.isDesktopPhoneFrame && (
            <button
              type="button"
              onClick={toggleCaldaDesktopMobileMode}
              className="calda-device-toggle"
              aria-pressed={caldaDesktopMobileMode}
              aria-label="Ativar modo celular no computador"
              title="Alternar para Modo Celular com barra inferior de operações"
            >
              <Smartphone size={15} aria-hidden="true" />
              <span>Modo Celular</span>
            </button>
          )}
          {offlinePresentation.headerBadgeLabel && (
            offlinePresentation.isOffline ? (
              <button
                type="button"
                onClick={() => setOfflineBannerCollapsed((v) => !v)}
                className="shell-header__offline-pill is-offline"
                aria-expanded={!offlineBannerCollapsed}
                aria-label={
                  offlineBannerCollapsed
                    ? "Mostrar detalhes do modo offline"
                    : "Minimizar detalhes do modo offline"
                }
                title={offlinePresentation.headerBadgeTitle ?? undefined}
              >
                <WifiOff size={14} aria-hidden="true" />
                <span className="hidden sm:inline">{offlinePresentation.headerBadgeLabel}</span>
              </button>
            ) : (
              <span
                role="status"
                className="shell-header__offline-pill is-reconnecting"
                title={offlinePresentation.headerBadgeTitle ?? undefined}
              >
                <Wifi size={14} aria-hidden="true" />
                <span className="hidden sm:inline">{offlinePresentation.headerBadgeLabel}</span>
              </span>
            )
          )}
          {onToggleEncerradas && ["dashboard", "programacoes", "calendario", "exportar"].includes(currentPage) && (
            <button
              type="button"
              className={isGlassyV8 ? "shell-header__closed-button gv8-round-btn lg gv8-hl" : "shell-header__closed-button"}
              onClick={onToggleEncerradas}
              aria-pressed={!hideEncerradas}
              aria-label={hideEncerradas ? "Mostrar encerradas" : "Ocultar encerradas antigas"}
              title={hideEncerradas ? "Mostrar todas as encerradas" : "Ocultar encerradas anteriores ao corte das 07:10"}
            >
              {hideEncerradas ? <Eye size={18} /> : <EyeOff size={18} />}
              {!isGlassyV8 && (
                <span className="hidden md:inline">{hideEncerradas ? "Mostrar encerradas" : "Ocultar encerradas"}</span>
              )}
            </button>
          )}
          {/* Alternador direto Claro/Escuro nos temas Orbit V28 e Beacon */}
          {(isOrbitV28 || isBeacon) && (
            <button
              type="button"
              onClick={toggleTheme}
              className="shell-header__icon-button bc-theme-toggle ov28-theme-toggle"
              aria-label={(isOrbitDark || isBeaconDark) ? "Alternar para modo claro" : "Alternar para modo escuro"}
              title={(isOrbitDark || isBeaconDark) ? "Alternar para modo claro" : "Alternar para modo escuro"}
            >
              {(isOrbitDark || isBeaconDark) ? (
                <BeaconSunIcon size={18} strokeWidth={1.75} />
              ) : (
                <BeaconMoonIcon size={18} strokeWidth={1.75} />
              )}
            </button>
          )}
          {/* Seletor de Temas */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setShowThemePicker((v) => !v)}
              className={
                isGlassyV8
                  ? "shell-header__theme-button gv8-round-btn lg gv8-hl"
                  : "shell-header__theme-button p-2 rounded-xl transition-all duration-200 flex items-center gap-1.5"
              }
              aria-label="Escolher tema"
              aria-expanded={showThemePicker}
              aria-haspopup="menu"
              title="Escolher tema"
            >
              <Palette size={18} />
              {!isGlassyV8 && !isBeacon && !isOrbitV28 && (
                <span className="shell-header__theme-emoji text-xs font-medium hidden sm:inline">
                  {themeInfo.emoji}
                </span>
              )}
            </button>

            {showThemePicker &&
              createPortal(
                <>
                  {/* Backdrop para fechar ao clicar fora (acima de todo o conteúdo) */}
                  <div
                    className="fixed inset-0 z-[9998]"
                    onClick={() => setShowThemePicker(false)}
                  />
                  <div className="shell-theme-picker fixed right-3 sm:right-4 top-16 z-[9999] rounded-2xl shadow-2xl w-80 max-w-[calc(100vw-24px)] overflow-hidden">
                    <div className="shell-theme-picker__heading px-4 py-3">
                      <p className="text-xs font-bold uppercase tracking-wider">
                        Escolher Tema
                      </p>
                    </div>
                    <div className="p-2 space-y-1 max-h-[380px] overflow-y-auto">
                      {THEMES.map((t) => (
                        <button
                          key={t.key}
                          type="button"
                          onClick={() => {
                            setTheme(t.key);
                            setShowThemePicker(false);
                          }}
                          className="shell-theme-option w-full flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all text-left"
                          style={
                            theme === t.key
                              ? {
                                  background: `${t.accentColor}15`,
                                  border: `1px solid ${t.accentColor}40`,
                                }
                              : undefined
                          }
                        >
                          <div
                            className="shell-theme-preview w-8 h-8 rounded-lg flex-shrink-0 overflow-hidden"
                            style={{ background: t.previewBg }}
                          >
                            <div
                              className="w-full h-2"
                              style={{ background: t.previewAccent }}
                            />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="shell-theme-option__label text-sm font-semibold flex items-center gap-1.5">
                              <span>{t.emoji}</span>
                              <span className="truncate">{t.label}</span>
                              {t.key === "orbit-v28" && (
                                <span
                                  className="text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded-md shrink-0"
                                  style={{
                                    background: "rgba(108, 192, 106, 0.18)",
                                    color: "#3f9163",
                                    border: "1px solid rgba(108, 192, 106, 0.42)",
                                  }}
                                >
                                  Padrão
                                </span>
                              )}
                              {t.key === "orbit-v28-dark" && (
                                <span
                                  className="text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded-md shrink-0"
                                  style={{
                                    background: "rgba(94, 201, 126, 0.18)",
                                    color: "#5ec97e",
                                    border: "1px solid rgba(94, 201, 126, 0.42)",
                                  }}
                                >
                                  Dark
                                </span>
                              )}
                              {t.key === "beacon" && (
                                <span
                                  className="text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded-md shrink-0"
                                  style={{
                                    background: "rgba(14, 138, 99, 0.16)",
                                    color: "#0e8a63",
                                    border: "1px solid rgba(14, 138, 99, 0.35)",
                                  }}
                                >
                                  Beacon
                                </span>
                              )}
                              {t.key === "beacon-dark" && (
                                <span
                                  className="text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded-md shrink-0"
                                  style={{
                                    background: "rgba(34, 168, 119, 0.18)",
                                    color: "#22a877",
                                    border: "1px solid rgba(34, 168, 119, 0.38)",
                                  }}
                                >
                                  Dark
                                </span>
                              )}
                              {t.key === "glassy-v8" && (
                                <span
                                  className="text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded-md shrink-0"
                                  style={{
                                    background: "rgba(79, 143, 247, 0.22)",
                                    color: "#4f8ff7",
                                    border: "1px solid rgba(79, 143, 247, 0.4)",
                                  }}
                                >
                                  V8
                                </span>
                              )}
                              {t.key === "verdan" && (
                                <span
                                  className="text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded-md shrink-0"
                                  style={{
                                    background: `${t.accentColor}22`,
                                    color: t.accentColor,
                                    border: `1px solid ${t.accentColor}44`,
                                  }}
                                >
                                  Verdan
                                </span>
                              )}
                              {t.key === "liquid-glass-v18" && (
                                <span
                                  className="text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded-md shrink-0"
                                  style={{
                                    background: `${t.accentColor}28`,
                                    color: t.previewAccent,
                                    border: `1px solid ${t.accentColor}55`,
                                  }}
                                >
                                  V18
                                </span>
                              )}
                              {t.key === "dashboard-v32" && (
                                <span
                                  className="text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded-md shrink-0"
                                  style={{
                                    background: `${t.accentColor}28`,
                                    color: t.previewAccent,
                                    border: `1px solid ${t.accentColor}55`,
                                  }}
                                >
                                  V32
                                </span>
                              )}
                              {t.key === "vitrea" && (
                                <span
                                  className="text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded-md shrink-0"
                                  style={{
                                    background: `${t.accentColor}28`,
                                    color: t.previewAccent,
                                    border: `1px solid ${t.accentColor}55`,
                                  }}
                                >
                                  Vitrea
                                </span>
                              )}
                              {t.key === "calda" && (
                                <span
                                  className="text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded-md shrink-0"
                                  style={{
                                    background: `${t.accentColor}28`,
                                    color: "#7dd3fc",
                                    border: `1px solid ${t.accentColor}55`,
                                  }}
                                >
                                  Calda
                                </span>
                              )}
                              {theme === t.key && (
                                <span
                                  className="ml-auto text-xs shrink-0"
                                  style={{ color: t.accentColor }}
                                >
                                  ✓
                                </span>
                              )}
                            </div>
                            <div className="shell-theme-option__description text-xs truncate">
                              {t.description}
                            </div>
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                </>,
                document.body,
              )}
          </div>

          {/* Painel de notificações */}
          <div className="shell-header__notification">
            <NotificationPanel
              alerts={alerts}
              unreadCount={unreadCount}
              browserPermission={browserPermission}
              onRequestPermission={onRequestPermission}
              onMarkAsRead={onMarkAsRead}
              onMarkAllAsRead={onMarkAllAsRead}
              onClearAll={onClearAll}
            />
          </div>

          {isGlassyV8 ? (
            <>
              {/* Glassy V8 Signature Sync Pill (exact match to Last sync / Just now pill) */}
              <button
                type="button"
                onClick={handleGv8SyncClick}
                disabled={offlinePresentation.syncButtonDisabled}
                title={offlinePresentation.syncButtonTitle}
                className={`gv8-sync gv8-hl${syncing ? " busy" : ""}`}
              >
                <RefreshCw size={16} aria-hidden="true" />
                <span>
                  <small>Última sinc.</small>
                  <b>{gv8SyncStatusLabel}</b>
                </span>
              </button>

              {/* Glassy V8 Top-Right Circular Company Logo Avatar with Green Online Status Dot */}
              <button
                type="button"
                className={`gv8-ov-me${offlinePresentation.isOffline ? " is-offline" : ""}`}
                onClick={() => setGv8SpatialSheetOpen(true)}
                aria-label="Branco Peres — Abrir ajustes espaciais V8"
                title="Branco Peres Agro · Espaço Glassy V8"
              >
                <img src="/logo.png" alt="Branco Peres" />
              </button>
            </>
          ) : (
            <>
              {/* Indicador visual de última atualização + contagem regressiva */}
              <SyncFreshnessIndicator
                variant="header"
                lastSync={lastSync}
                lastSyncAt={lastSyncAt}
                syncing={syncing}
                online={isOnline}
                fromCache={fromCache}
                refreshIntervalMs={refreshIntervalMs}
                onRefresh={onRefresh}
                disabled={offlinePresentation.syncButtonDisabled}
              />

              {/* Botão sincronizar */}
              <button
                type="button"
                onClick={onRefresh}
                disabled={offlinePresentation.syncButtonDisabled}
                title={offlinePresentation.syncButtonTitle}
                className="shell-header__sync-button flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all duration-200 disabled:opacity-50"
              >
                <RefreshCw size={14} className={syncing ? "animate-spin" : ""} />
                <span className="shell-header__sync-label">
                  {syncing ? "Sincronizando..." : "Sincronizar"}
                </span>
              </button>
            </>
          )}
        </div>
      </header>

      {/* Page content */}
      <main
        className={
          currentPage === "gestao-ordens-manutencao"
            ? `relative z-[1] flex-1 min-h-0 flex flex-col overflow-hidden${isGlassyV8 ? " gv8-page-scroll gv8-page-scroll--flush" : ""}`
            : `relative z-[1] flex-1 overflow-y-auto p-3 sm:p-4 lg:p-6${isGlassyV8 ? " gv8-page-scroll" : ""}`
        }
        style={{ backgroundColor: "transparent" }}
      >
        {showOfflineBanner && (
          <section
            role="status"
            aria-live="polite"
            data-testid="layout-offline-banner"
            data-network-phase={offlinePresentation.phase}
            className={`shell-offline-banner is-${offlinePresentation.phase} ${currentPage === "gestao-ordens-manutencao" ? "is-fullscreen-child" : ""}`}
          >
            <div className="shell-offline-banner__icon" aria-hidden="true">
              {offlinePresentation.isOffline ? <WifiOff size={20} /> : <Wifi size={20} />}
            </div>
            <div className="shell-offline-banner__body">
              <div className="shell-offline-banner__heading">
                <strong className="shell-offline-banner__title">
                  {offlinePresentation.bannerTitle}
                </strong>
                <span className="shell-offline-banner__badge">
                  {offlinePresentation.bannerTagLabel}
                </span>
              </div>
              <p className="shell-offline-banner__description">
                {offlinePresentation.bannerDescription}
              </p>
              <div className="shell-offline-banner__meta">
                <span className="shell-offline-banner__meta-item">
                  {offlinePresentation.isOffline ? (
                    <WifiOff size={13} aria-hidden="true" />
                  ) : (
                    <Wifi size={13} aria-hidden="true" />
                  )}
                  <span>{offlinePresentation.bannerConnectionLabel}</span>
                </span>
                <span className="shell-offline-banner__meta-item">
                  <Database size={13} aria-hidden="true" />
                  <span>{offlinePresentation.bannerCacheLabel}</span>
                </span>
                <span className="shell-offline-banner__meta-item is-autosync">
                  <RefreshCw
                    size={13}
                    className={offlinePresentation.phase === "reconnecting" && syncing ? "animate-spin" : ""}
                    aria-hidden="true"
                  />
                  <span>{offlinePresentation.bannerSyncLabel}</span>
                </span>
              </div>
            </div>
            {offlinePresentation.isOffline && (
              <button
                type="button"
                onClick={() => setOfflineBannerCollapsed(true)}
                className="shell-offline-banner__dismiss"
                aria-label="Minimizar aviso de modo offline"
                title="Minimizar para o indicador do cabeçalho"
              >
                <ChevronUp size={15} aria-hidden="true" />
                <span className="hidden sm:inline">Minimizar</span>
              </button>
            )}
          </section>
        )}
        <div
          key={
            isGlassyV8 || isBeacon || isOrbitV28
              ? currentPage
              : ["dashboard", "programacoes", "importar", "exportar"].includes(currentPage)
                ? "lavagem-premium-module"
                : currentPage
          }
          data-gv8-page={isGlassyV8 ? currentPage : undefined}
          data-bc-page={isBeacon ? currentPage : undefined}
          data-ov28-page={isOrbitV28 ? currentPage : undefined}
          className={`shell-page-stage${isGlassyV8 ? " gv8-page" : ""}${isBeacon ? " bc-page" : ""}${isOrbitV28 ? " ov28-page" : ""} ${currentPage === "gestao-ordens-manutencao" ? "flex-1 min-h-0 flex flex-col" : ""}`}
        >
          {isOrbitV28 && currentPage !== "gestao-ordens-manutencao" && (
            <OrbitFloatingFolders
              currentPage={currentPage}
              pageLabel={PAGE_LABELS[currentPage] ?? "Branco Peres"}
              schedules={schedules}
              dashboardStats={dashboardStats}
              lastSync={lastSync}
              enabled={orbitSettings.showFloatingFolders}
              onNavigate={navigateFromSidebar}
            />
          )}
          {children}
        </div>
      </main>

      {/* Beacon floating dock (Dashboard v65) */}
      {isBeacon && (
        <nav
          ref={bcDockRef}
          className="bc-dock"
          aria-label="Páginas"
          onMouseMove={handleBeaconDockMove}
          onMouseLeave={handleBeaconDockLeave}
        >
          <div className="bc-dock__group">
            {navItems.filter((item) => item.id !== "configuracoes").map((item, idx) => {
              const Icon = item.icon;
              const active = currentPage === item.id ||
                (item.id === "programacoes" && ["dashboard", "importar", "exportar"].includes(currentPage));
              return (
                <button
                  key={item.id}
                  type="button"
                  className={`bc-dock__btn${active ? " on" : ""}`}
                  style={{ "--i": idx } as React.CSSProperties}
                  aria-current={active ? "page" : undefined}
                  aria-label={item.label}
                  data-tip={item.label}
                  onClick={() => navigateFromSidebar(item.id)}
                >
                  <Icon size={20} strokeWidth={1.7} />
                  {item.id === "programacoes" && alertCount > 0 && <span className="bc-dock__live" aria-hidden="true" />}
                </button>
              );
            })}
          </div>
          <span className="bc-dock__sep" aria-hidden="true" />
          <button
            type="button"
            className="bc-dock__btn"
            style={{ "--i": navItems.length } as React.CSSProperties}
            aria-label={isBeaconDark ? "Tema claro" : "Tema escuro"}
            data-tip={isBeaconDark ? "Tema claro" : "Tema escuro"}
            onClick={toggleTheme}
          >
            {isBeaconDark ? <BeaconSunIcon size={20} strokeWidth={1.7} /> : <BeaconMoonIcon size={20} strokeWidth={1.7} />}
          </button>
          <button
            type="button"
            className={`bc-dock__btn${currentPage === "configuracoes" ? " on" : ""}`}
            style={{ "--i": navItems.length + 1 } as React.CSSProperties}
            aria-label="Configurações"
            data-tip="Configurações"
            onClick={() => navigateFromSidebar("configuracoes")}
          >
            <Settings size={20} strokeWidth={1.7} />
          </button>
        </nav>
      )}

      {/* Calda Floating Bottom Navigation Bar (Mobile App Mode + Desktop Modo Celular) */}
      {caldaPresentation.showBottomTabBar && (
        <nav className="calda-tabbar" aria-label="Operações do aplicativo">
          {CALDA_PRIMARY_DOCK_ITEMS.map((item) => {
            const isActive = item.id === "more"
              ? caldaMoreOpen || caldaActiveDockId === "more"
              : caldaActiveDockId === item.id;
            return (
              <button
                key={item.id}
                type="button"
                className={`calda-tabbar__item${isActive ? " is-active" : ""}`}
                aria-current={isActive && item.id !== "more" ? "page" : undefined}
                aria-expanded={item.id === "more" ? caldaMoreOpen : undefined}
                aria-label={item.label}
                onClick={() => handleCaldaDockClick(item.id)}
              >
                {caldaDockIcon(item.id, 19)}
                <span className="calda-tabbar__label">{item.shortLabel}</span>
                {item.id === "programacoes" && alertCount > 0 && !isActive && (
                  <span className="calda-tabbar__badge" aria-hidden="true">
                    {alertCount > 9 ? "9+" : alertCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      )}
    </div>
  );

  return (
    <div
      data-gv8-layout={isGlassyV8 ? (gv8FlatLayout ? "flat" : "spatial") : undefined}
      data-gv8-motion={isGlassyV8 && !gv8Spatial.animations ? "off" : undefined}
      className={`app-shell${isOrbitV28 ? " ov28-shell" : ""}${isBeacon ? " bc-shell" : ""} flex h-screen overflow-hidden ${currentPage === "controle-apoio" ? "app-shell--apoio-reference" : ["programacoes", "dashboard", "importar", "exportar"].includes(currentPage) ? "app-shell--lub" : ""}${caldaPresentation.isMobileAppMode ? " app-shell--calda-app-mode" : ""}${caldaPresentation.isDesktopPhoneFrame ? " app-shell--calda-phone-frame" : ""}${isGlassyV8 ? ` gv8-stage${gv8Booting ? " gv8-booting" : ""}${gv8Bending ? " gv8-bending" : ""}${gv8SheetOpen ? " gv8-sheet-open" : ""}` : ""}`}
      style={{
        backgroundColor: isGlassyV8 || isOrbitV28 ? "transparent" : "var(--bg-primary)",
        color: "var(--text-primary)",
      }}
    >
      {/* Glassy V8 Full-bleed Ultra-Realistic Sugar Mill & Workshop Photographic Backdrop */}
      {isGlassyV8 && (
        <div className="gv8-env" aria-hidden="true">
          <div className="gv8-env-photo" />
          <div className="gv8-env-veil" />
        </div>
      )}

      {/* Desktop bar to exit Modo Celular back to full desktop */}
      {caldaPresentation.isDesktopPhoneFrame && (
        <div className="calda-desktop-mode-bar" role="region" aria-label="Controle do modo celular no computador">
          <span className="calda-desktop-mode-bar__label">
            <span className="calda-desktop-mode-bar__dot" aria-hidden="true" />
            <span>Modo Celular · Experiência App</span>
          </span>
          <button
            type="button"
            className="calda-device-toggle is-active"
            onClick={toggleCaldaDesktopMobileMode}
            aria-label="Voltar ao modo desktop"
          >
            <DesktopIcon size={14} aria-hidden="true" />
            <span>Voltar ao Desktop</span>
          </button>
        </div>
      )}
      {/* Overlay mobile */}
      {!isGlassyV8 && sidebarOpen && (
        <div className="shell-sidebar__overlay" aria-hidden="true" onClick={() => setSidebarOpen(false)} />
      )}

      {isGlassyV8 ? (
        <div
          ref={gv8SpaceRef}
          className={`gv8-space${!gv8ShowRightRail ? " no-right" : ""}`}
        >
          {sidebarNode}
          {mainViewportNode}
          {gv8Telemetry && (
            <GlassyV8RightRail
              telemetry={gv8Telemetry}
              spatial={gv8Spatial}
              alertCount={alertCount}
              onNavigate={navigateFromSidebar}
              onOpenSpatialSheet={() => setGv8SpatialSheetOpen(true)}
            />
          )}
          <GlassyV8Grabber
            curvature={gv8Spatial.curvature}
            onRecenter={recenterGv8}
            onCurvatureChange={(nextDeg) =>
              updateGv8Spatial({ ...gv8Spatial, curvature: nextDeg })
            }
            onBendingChange={setGv8Bending}
          />
        </div>
      ) : isOrbitV28 ? (
        <div
          className={`ov28-frame${orbitSettings.compactSidebar ? " is-collapsed" : ""}${orbitBooting ? " is-boot" : ""}`}
        >
          {sidebarNode}
          {mainViewportNode}
        </div>
      ) : (
        <>
          {sidebarNode}
          {mainViewportNode}
        </>
      )}

      {isGlassyV8 && <GlassyV8Toasts toasts={gv8Toasts} />}

      {isGlassyV8 && (
        <GlassyV8SpatialSheet
          open={gv8SpatialSheetOpen}
          onClose={() => setGv8SpatialSheetOpen(false)}
          spatial={gv8Spatial}
          onChange={updateGv8Spatial}
          onReset={resetGv8Spatial}
          onNavigate={navigateFromSidebar}
          onRefresh={handleGv8SyncClick}
        />
      )}

      {navPopup && !isGlassyV8 && typeof document !== "undefined" && createPortal(
        <nav
          className="shell-sidebar__popup"
          aria-label={`Atalhos de ${navPopup.section}`}
          style={{ top: navPopup.top, left: navPopup.left }}
          onMouseEnter={clearPopupCloseTimer}
          onMouseLeave={scheduleNavPopupClose}
        >
          <div className="shell-sidebar__popup-heading">
            <span className="shell-sidebar__popup-eyebrow">Atalhos de</span>
            <strong className="shell-sidebar__popup-title">{navPopup.section}</strong>
          </div>
          {navItems.filter((item) => item.section === navPopup.section).map((item) => {
            const Icon = item.icon;
            const active = currentPage === item.id;
            return (
              <button
                key={item.id}
                type="button"
                className="shell-sidebar__popup-item"
                aria-label={item.label}
                aria-current={active ? "page" : undefined}
                onClick={() => navigateFromSidebar(item.id)}
              >
                <span className="shell-sidebar__popup-item-icon" aria-hidden="true"><Icon size={18} /></span>
                <span className="shell-sidebar__popup-item-label">{item.label}</span>
              </button>
            );
          })}
        </nav>,
        document.body,
      )}

      {/* Calda "Mais operações" frosted bottom sheet */}
      {isCalda && caldaMoreOpen && typeof document !== "undefined" && createPortal(
        <div
          className="calda-more-backdrop"
          role="presentation"
          onClick={() => setCaldaMoreOpen(false)}
        >
          <div
            className="calda-more-sheet"
            role="dialog"
            aria-modal="true"
            aria-label="Todas as operações"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="calda-more-sheet__handle" aria-hidden="true" />
            <div className="calda-more-sheet__header">
              <h2>Operações e módulos</h2>
              <button
                type="button"
                className="calda-more-sheet__close"
                aria-label="Fechar operações"
                onClick={() => setCaldaMoreOpen(false)}
              >
                <X size={16} aria-hidden="true" />
              </button>
            </div>
            <div className="calda-more-sheet__body">
              <button
                type="button"
                className="calda-more-search-btn"
                onClick={() => {
                  setCaldaMoreOpen(false);
                  setCommandPaletteOpen(true);
                }}
              >
                <Search size={16} aria-hidden="true" />
                <span>Buscar módulos, reformas e ações...</span>
              </button>
              {favoritePages.length > 0 && (
                <div>
                  <h3 className="calda-more-section__title">Favoritos fixados</h3>
                  <div className="calda-more-section__grid">
                    {favoritePages
                      .map((id) => navItems.find((item) => item.id === id))
                      .filter((item): item is (typeof navItems)[number] => Boolean(item))
                      .map((item) => {
                        const Icon = item.icon;
                        const active = currentPage === item.id;
                        return (
                          <button
                            key={`fav-${item.id}`}
                            type="button"
                            className={`calda-more-tile${active ? " is-active" : ""}`}
                            aria-current={active ? "page" : undefined}
                            onClick={() => navigateFromSidebar(item.id)}
                          >
                            <Star size={15} fill="currentColor" style={{ color: "#fbbf24" }} aria-hidden="true" />
                            <Icon size={16} aria-hidden="true" />
                            <span>{item.label}</span>
                          </button>
                        );
                      })}
                  </div>
                </div>
              )}
              {Array.from(new Set(navItems.map((i) => i.section))).map((sectionName) => (
                <div key={sectionName}>
                  <h3 className="calda-more-section__title">{sectionName}</h3>
                  <div className="calda-more-section__grid">
                    {navItems
                      .filter((i) => i.section === sectionName)
                      .map((item) => {
                        const Icon = item.icon;
                        const active = currentPage === item.id;
                        return (
                          <button
                            key={item.id}
                            type="button"
                            className={`calda-more-tile${active ? " is-active" : ""}`}
                            aria-current={active ? "page" : undefined}
                            onClick={() => navigateFromSidebar(item.id)}
                          >
                            <Icon size={17} aria-hidden="true" />
                            <span>{item.label}</span>
                          </button>
                        );
                      })}
                  </div>
                </div>
              ))}
              <div className="pt-1">
                <PWAInstallButton variant="compact" className="w-full" />
              </div>
            </div>
          </div>
        </div>,
        document.body,
      )}

      <QuickCommandPalette
        open={commandPaletteOpen}
        onClose={() => setCommandPaletteOpen(false)}
        currentPage={currentPage}
        modules={paletteModules}
        actions={paletteActions}
        favorites={favoritePages}
        recents={recentPages}
        onNavigate={navigateFromSidebar}
        onToggleFavorite={handleToggleFavorite}
      />
    </div>
  );
}

const MemoizedLayout = React.memo(Layout);
MemoizedLayout.displayName = "Layout";

export default MemoizedLayout;
