import React from 'react';
import { ExternalLink } from 'lucide-react';
import { useTheme } from '../contexts/ThemeContext';

const ORDENS_URL = 'https://ti.usinabrancoperes.com.br/ordens-pims/';

export default function GestaoOrdensManutencao() {
  const { theme } = useTheme();
  const isGlassyV8 = theme === 'glassy-v8';

  return (
    <div className={`gv8-iframe-shell flex-1 min-h-0 flex flex-col p-2 sm:p-3 lg:p-4 bg-transparent${isGlassyV8 ? ' is-gv8' : ''}`}>
      {isGlassyV8 && (
        <div className="gv8-iframe-bar">
          <div className="gv8-iframe-bar__info">
            <span className="gv8-iframe-dot" aria-hidden="true" />
            <strong>Portal PIMS · Ordens de Manutenção</strong>
            <small>ti.usinabrancoperes.com.br</small>
          </div>
          <div className="gv8-iframe-bar__actions">
            <a
              href={ORDENS_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="gv8-chip"
              title="Abrir portal PIMS em nova aba"
            >
              <ExternalLink size={14} />
              <span>Abrir externo</span>
            </a>
          </div>
        </div>
      )}
      <div
        className="gv8-iframe-frame flex-1 min-h-0 flex flex-col rounded-2xl overflow-hidden border border-emerald-400/20 shadow-2xl bg-white"
        style={{ backgroundColor: '#ffffff', colorScheme: 'light' }}
      >
        <iframe
          src={ORDENS_URL}
          title="Gestão de Ordens Manutenção"
          className="block w-full flex-1 min-h-0 border-0 bg-white"
          style={{
            backgroundColor: '#ffffff',
            colorScheme: 'light',
            filter: 'none',
          }}
          // Permite o funcionamento do site, mas impede pop-ups e navegação
          // da janela principal para fora do aplicativo.
          sandbox="allow-scripts allow-same-origin allow-forms allow-downloads allow-modals"
        />
      </div>
    </div>
  );
}
