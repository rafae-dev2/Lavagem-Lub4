import React, { useEffect, useState } from 'react';
import { Moon, Play, Sun } from 'lucide-react';
import { useTheme } from '../contexts/ThemeContext';
import {
  ORBIT_SIDEBAR_TONES,
  ORBIT_V28_EVENT,
  readOrbitV28Settings,
  saveOrbitV28Settings,
  triggerOrbitIntroReplay,
  type OrbitDensity,
  type OrbitV28Settings,
} from '../lib/orbitV28';

const DENSITY_OPTIONS: { key: OrbitDensity; label: string }[] = [
  { key: 'compact', label: 'Compacto' },
  { key: 'default', label: 'Padrão' },
  { key: 'large', label: 'Grande' },
];

export default function OrbitAppearancePanel() {
  const { theme, setTheme } = useTheme();
  const isOrbitDark = theme === 'orbit-v28-dark';
  const [settings, setSettings] = useState<OrbitV28Settings>(() => readOrbitV28Settings());

  useEffect(() => {
    const onChange = (e: Event) => {
      const detail = (e as CustomEvent<OrbitV28Settings>).detail;
      if (detail) setSettings(detail);
      else setSettings(readOrbitV28Settings());
    };
    window.addEventListener(ORBIT_V28_EVENT, onChange);
    return () => window.removeEventListener(ORBIT_V28_EVENT, onChange);
  }, []);

  const update = (patch: Partial<OrbitV28Settings>) => {
    const next = saveOrbitV28Settings({ ...settings, ...patch });
    setSettings(next);
  };

  const switchMode = (dark: boolean) => {
    if (typeof document !== 'undefined') {
      const root = document.documentElement;
      root.classList.add('theme-fade');
      window.setTimeout(() => root.classList.remove('theme-fade'), 480);
    }
    setTheme(dark ? 'orbit-v28-dark' : 'orbit-v28');
  };

  const densityIndex = DENSITY_OPTIONS.findIndex((o) => o.key === settings.density);

  return (
    <div className="ov28-set-card">
      {/* Modo de cor (Claro Orbit / Escuro Orbit) */}
      <div className="ov28-set-section">
        <div className="ov28-set-section-head">
          <h3>Modo de aparência</h3>
          <p>Alterne entre o tema claro Orbit V28 e o modo escuro auditado de alto contraste.</p>
        </div>

        <div className="ov28-segmented ov28-segmented--2" role="radiogroup" aria-label="Modo de aparência">
          <span
            className="ov28-segmented-pill"
            aria-hidden="true"
            style={{
              width: 'calc(50% - 4px)',
              transform: `translateX(${isOrbitDark ? '100%' : '0%'})`,
            }}
          />
          <button
            type="button"
            role="radio"
            aria-checked={!isOrbitDark}
            className={!isOrbitDark ? 'is-on' : ''}
            onClick={() => switchMode(false)}
          >
            <Sun size={14} />
            <span>Claro (Orbit)</span>
          </button>
          <button
            type="button"
            role="radio"
            aria-checked={isOrbitDark}
            className={isOrbitDark ? 'is-on' : ''}
            onClick={() => switchMode(true)}
          >
            <Moon size={14} />
            <span>Escuro (Orbit Dark)</span>
          </button>
        </div>
      </div>

      <hr className="ov28-set-divider" />

      {/* Cor da barra lateral e moldura */}
      <div className="ov28-set-section">
        <div className="ov28-set-section-head">
          <h3>Cor da barra lateral</h3>
          <p>Escolha o tom premium da moldura e da barra lateral (também disponível no rodapé do menu).</p>
        </div>

        <div className="ov28-tone-grid" role="radiogroup" aria-label="Cor da barra lateral">
          {ORBIT_SIDEBAR_TONES.map((tone) => {
            const active = settings.sidebarTone === tone.id;
            return (
              <button
                key={tone.id}
                type="button"
                role="radio"
                aria-checked={active}
                className={`ov28-tone-pill${active ? ' is-on' : ''}`}
                onClick={() => update({ sidebarTone: tone.id })}
              >
                <span
                  className="ov28-tone-dot"
                  style={{ background: tone.swatch }}
                  aria-hidden="true"
                />
                <span>{tone.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      <hr className="ov28-set-divider" />

      {/* Display size — fiel ao Dashboard v28 */}
      <div className="ov28-set-section">
        <div className="ov28-set-section-head">
          <h3>Tamanho da exibição</h3>
          <p>Ajuste a escala proporcional de todo o painel para encaixar melhor na sua tela.</p>
        </div>

        <div className="ov28-segmented ov28-segmented--3" role="radiogroup" aria-label="Tamanho da exibição">
          <span
            className="ov28-segmented-pill"
            aria-hidden="true"
            style={{
              width: 'calc(33.333% - 3px)',
              transform: `translateX(${Math.max(0, densityIndex) * 100}%)`,
            }}
          />
          {DENSITY_OPTIONS.map((opt) => (
            <button
              key={opt.key}
              type="button"
              role="radio"
              aria-checked={settings.density === opt.key}
              className={settings.density === opt.key ? 'is-on' : ''}
              onClick={() => update({ density: opt.key })}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <div className="ov28-set-preview" aria-hidden="true">
          <div className="ov28-set-preview-bars">
            <span className="ov28-set-preview-bar" />
            <span className="ov28-set-preview-bar is-short" />
          </div>
          <span className="ov28-set-preview-chip">Aa</span>
        </div>
      </div>

      <hr className="ov28-set-divider" />

      {/* Motion & layout — fiel ao Dashboard v28 */}
      <div className="ov28-set-section">
        <div className="ov28-set-section-head">
          <h3>Movimento e layout</h3>
        </div>

        <div className="ov28-set-rows">
          <div className="ov28-set-row">
            <div>
              <strong>Reduzir animações</strong>
              <span>Desativa a abertura 3D, a flutuação das pastas e as transições de entrada.</span>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={settings.reducedMotion}
              aria-label="Reduzir animações"
              className={`ov28-switch${settings.reducedMotion ? ' is-on' : ''}`}
              onClick={() => update({ reducedMotion: !settings.reducedMotion })}
            >
              <span className="ov28-switch-thumb" />
            </button>
          </div>

          <div className="ov28-set-row">
            <div>
              <strong>Barra lateral compacta</strong>
              <span>Exibe apenas os ícones no menu verde. Passe o cursor para ver o nome.</span>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={settings.compactSidebar}
              aria-label="Barra lateral compacta"
              className={`ov28-switch${settings.compactSidebar ? ' is-on' : ''}`}
              onClick={() => update({ compactSidebar: !settings.compactSidebar })}
            >
              <span className="ov28-switch-thumb" />
            </button>
          </div>

          <div className="ov28-set-row">
            <div>
              <strong>Pastas flutuantes de ordens</strong>
              <span>Mantém o painel de pastas flutuantes interativas em todos os menus internos.</span>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={settings.showFloatingFolders}
              aria-label="Pastas flutuantes de ordens"
              className={`ov28-switch${settings.showFloatingFolders ? ' is-on' : ''}`}
              onClick={() => update({ showFloatingFolders: !settings.showFloatingFolders })}
            >
              <span className="ov28-switch-thumb" />
            </button>
          </div>

          <div className="ov28-set-row">
            <div>
              <strong>Animação de abertura</strong>
              <span>Assista novamente à animação de entrada fluida do Orbit V28.</span>
            </div>
            <button
              type="button"
              className="ov28-btn ov28-btn--ghost ov28-btn--sm"
              onClick={triggerOrbitIntroReplay}
            >
              <Play size={13} />
              <span>Reproduzir abertura</span>
            </button>
          </div>
        </div>
      </div>

      <hr className="ov28-set-divider" />

      {/* Keyboard shortcuts — fiel ao Dashboard v28 */}
      <div className="ov28-set-section">
        <div className="ov28-set-section-head">
          <h3>Atalhos de teclado</h3>
          <p>Navegue pelo painel Branco Peres sem tirar as mãos do teclado.</p>
        </div>

        <ul className="ov28-set-keys">
          <li>
            <span>Abrir a paleta de comandos</span>
            <kbd>⌘ K</kbd>
          </li>
          <li>
            <span>Pesquisar módulos e ordens</span>
            <kbd>/</kbd>
          </li>
          <li>
            <span>Alternar modo claro / escuro</span>
            <kbd>Alt D</kbd>
          </li>
          <li>
            <span>Fechar modais e pastas abertas</span>
            <kbd>Esc</kbd>
          </li>
        </ul>
      </div>
    </div>
  );
}
