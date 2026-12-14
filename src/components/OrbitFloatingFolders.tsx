import React, { useMemo, useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import {
  ChevronDown,
  ChevronUp,
  ExternalLink,
  FileText,
  FolderOpen,
  Lock,
  Share2,
  X,
} from 'lucide-react';
import type { DashboardStats, PageType, Programacao } from '../types';

export interface OrbitOrderFolder {
  id: string;
  scope: string;
  access: 'Compartilhado' | 'Operacional';
  title: string;
  subtitle: string;
  tone: 'white' | 'cream';
  badgeLabel: string;
  badgeVariant: 'pending' | 'review' | 'closed' | 'late';
  items: Programacao[];
  totalCount: number;
  ratio: number;
  footerLeft: string;
  footerRight: string;
}

interface OrbitFloatingFoldersProps {
  currentPage: PageType;
  pageLabel: string;
  schedules: Programacao[];
  dashboardStats?: DashboardStats;
  lastSync: string | null;
  enabled: boolean;
  onNavigate: (page: PageType) => void;
}

function statusMeta(situacao: string): { label: string; variant: 'pending' | 'review' | 'closed' | 'late' } {
  const s = String(situacao || '').toUpperCase();
  if (s === 'ATRASADO') return { label: 'Atrasado', variant: 'late' };
  if (s === 'ANDAMENTO') return { label: 'Em andamento', variant: 'review' };
  if (s === 'ENCERRADO') return { label: 'Encerrado', variant: 'closed' };
  return { label: 'Programado', variant: 'pending' };
}

function formatShortDate(iso?: string | null): string {
  if (!iso) return '—';
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso);
  if (m) return `${m[3]}/${m[2]}/${m[1]}`;
  return iso.slice(0, 10);
}

const DEFAULT_MINIMIZED_PAGES: ReadonlySet<PageType> = new Set([
  'programacoes',
  'dashboard',
  'importar',
  'exportar',
  'calendario',
]);

export default function OrbitFloatingFolders({
  currentPage,
  pageLabel,
  schedules,
  dashboardStats,
  lastSync,
  enabled,
  onNavigate,
}: OrbitFloatingFoldersProps) {
  const [expanded, setExpanded] = useState(false);
  const [minimized, setMinimized] = useState<boolean>(() =>
    DEFAULT_MINIMIZED_PAGES.has(currentPage),
  );
  const [liftedId, setLiftedId] = useState<string>('programadas');
  const [openFolderId, setOpenFolderId] = useState<string | null>(null);

  useEffect(() => {
    setMinimized(DEFAULT_MINIMIZED_PAGES.has(currentPage));
    setExpanded(false);
  }, [currentPage]);

  // Nunca exibir no módulo externo Gestão de Ordens (iframe PIMS)
  const isExternalModule = currentPage === 'gestao-ordens-manutencao';

  const folders = useMemo<OrbitOrderFolder[]>(() => {
    const atrasadas = schedules.filter((s) => s.situacao === 'ATRASADO');
    const programadas = schedules.filter((s) => s.situacao === 'PROGRAMADO' || s.situacao === 'PENDENTE');
    const andamento = schedules.filter((s) => s.situacao === 'ANDAMENTO');
    const encerradas = schedules.filter((s) => s.situacao === 'ENCERRADO');

    const total = Math.max(
      1,
      dashboardStats?.total ?? schedules.length,
    );

    const lateCount = dashboardStats?.atrasado ?? atrasadas.length;
    const progCount = dashboardStats?.programado ?? programadas.length;
    const runCount = dashboardStats?.andamento ?? andamento.length;
    const doneCount = dashboardStats?.encerrado ?? encerradas.length;

    const latestDate = (list: Programacao[]) => {
      const first = list.find((i) => i.dataProgramada || i.dataRealizada);
      return first ? formatShortDate(first.dataProgramada || first.dataRealizada) : (lastSync || 'Atual');
    };

    const base: OrbitOrderFolder[] = [
      {
        id: 'atrasadas',
        scope: 'Prioridade',
        access: 'Operacional',
        title: 'Ordens Atrasadas',
        subtitle: atrasadas.length
          ? `${new Set(atrasadas.map((i) => i.frota)).size} frotas aguardando ação`
          : 'Nenhuma ordem vencida',
        tone: 'cream',
        badgeLabel: lateCount > 0 ? 'Atenção' : 'Em dia',
        badgeVariant: lateCount > 0 ? 'late' : 'review',
        items: atrasadas,
        totalCount: lateCount,
        ratio: Math.min(100, Math.round((lateCount / total) * 100)),
        footerLeft: `${lateCount} de ${total}`,
        footerRight: latestDate(atrasadas),
      },
      {
        id: 'programadas',
        scope: 'Fila ativa',
        access: 'Compartilhado',
        title: 'Ordens Programadas',
        subtitle: programadas.length
          ? `${new Set(programadas.map((i) => i.frota)).size} frotas agendadas`
          : 'Fila programada vazia',
        tone: 'white',
        badgeLabel: 'Programado',
        badgeVariant: 'pending',
        items: programadas,
        totalCount: progCount,
        ratio: Math.min(100, Math.round((progCount / total) * 100)),
        footerLeft: `${progCount} ordens`,
        footerRight: latestDate(programadas),
      },
      {
        id: 'andamento',
        scope: 'Execução',
        access: 'Compartilhado',
        title: 'Em Andamento',
        subtitle: andamento.length
          ? `${new Set(andamento.map((i) => i.frota)).size} em execução no pátio`
          : 'Sem execuções ativas',
        tone: 'white',
        badgeLabel: 'Em revisão',
        badgeVariant: 'review',
        items: andamento,
        totalCount: runCount,
        ratio: Math.min(100, Math.round((runCount / total) * 100)),
        footerLeft: `${runCount} ativas`,
        footerRight: latestDate(andamento),
      },
      {
        id: 'encerradas',
        scope: 'Concluídas',
        access: 'Compartilhado',
        title: 'Ordens Encerradas',
        subtitle: `Taxa de conclusão ${Math.round((doneCount / total) * 100)}%`,
        tone: 'cream',
        badgeLabel: 'Encerrado',
        badgeVariant: 'closed',
        items: encerradas,
        totalCount: doneCount,
        ratio: Math.min(100, Math.round((doneCount / total) * 100)),
        footerLeft: `${doneCount} concluídas`,
        footerRight: latestDate(encerradas),
      },
    ];

    // Pastas extras por tipo de serviço quando expandido
    const byType = new Map<string, Programacao[]>();
    for (const s of schedules) {
      const key = (s.tipo || 'Lavagem / Lubrificação').trim();
      const arr = byType.get(key);
      if (arr) arr.push(s);
      else byType.set(key, [s]);
    }
    const extra: OrbitOrderFolder[] = [...byType.entries()]
      .sort((a, b) => b[1].length - a[1].length)
      .slice(0, 4)
      .map(([type, items], idx) => {
        const closed = items.filter((i) => i.situacao === 'ENCERRADO').length;
        const late = items.filter((i) => i.situacao === 'ATRASADO').length;
        return {
          id: `tipo-${idx}`,
          scope: 'Categoria',
          access: idx % 2 === 0 ? 'Compartilhado' : 'Operacional',
          title: type,
          subtitle: `${new Set(items.map((i) => i.frota)).size} equipamentos no escopo`,
          tone: idx % 2 === 0 ? 'white' : 'cream',
          badgeLabel: late > 0 ? `${late} atrasadas` : 'Regular',
          badgeVariant: late > 0 ? 'late' : 'review',
          items,
          totalCount: items.length,
          ratio: Math.min(100, Math.round(((closed || items.length) / Math.max(1, items.length)) * 100)),
          footerLeft: `${items.length} ordens`,
          footerRight: latestDate(items),
        };
      });

    return [...base, ...extra];
  }, [schedules, dashboardStats, lastSync]);

  const openFolder = useMemo(
    () => folders.find((f) => f.id === openFolderId) ?? null,
    [folders, openFolderId],
  );

  // Pasta espiando no canto inferior (peeking folder como no Orbit v28)
  const peekFolder = useMemo(() => {
    const late = folders.find((f) => f.id === 'atrasadas' && f.totalCount > 0);
    return late ?? folders.find((f) => f.id === 'programadas') ?? folders[0] ?? null;
  }, [folders]);

  useEffect(() => {
    if (!openFolderId) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpenFolderId(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [openFolderId]);

  if (isExternalModule || !enabled) return null;

  const featuredFolders = folders.slice(0, 4);
  const gridFolders = expanded ? folders : featuredFolders;
  const activeOrdersTotal = folders.slice(0, 3).reduce((acc, f) => acc + f.totalCount, 0);

  return (
    <>
      <section
        className={`ov28-shelf${minimized ? ' is-minimized' : ''}`}
        aria-label={`Pastas flutuantes de ordens — ${pageLabel}`}
      >
        <div className="ov28-shelf__head">
          <div className="ov28-shelf__title">
            <span className="ov28-shelf__icon" aria-hidden="true">
              <FolderOpen size={16} />
            </span>
            <div>
              <h2>Pastas de Ordens</h2>
              <p>
                <b>{activeOrdersTotal}</b> ativas em <span>{pageLabel}</span>
                {minimized
                  ? ' · ocultado — clique em Expandir pastas para abrir'
                  : ' · clique em uma pasta para abrir as ordens'}
              </p>
            </div>
          </div>

          <div className="ov28-shelf__actions">
            {!minimized && (
              <button
                type="button"
                className="ov28-btn ov28-btn--ghost ov28-btn--sm"
                onClick={() => setExpanded((v) => !v)}
              >
                {expanded ? 'Ver destaque' : `Todas as pastas (${folders.length})`}
              </button>
            )}
            <button
              type="button"
              className="ov28-btn ov28-btn--ghost ov28-btn--sm"
              onClick={() => setMinimized((v) => !v)}
              aria-expanded={!minimized}
            >
              {minimized ? (
                <>
                  <ChevronDown size={14} />
                  <span>Expandir pastas</span>
                </>
              ) : (
                <>
                  <ChevronUp size={14} />
                  <span>Recolher</span>
                </>
              )}
            </button>
          </div>
        </div>

        {!minimized && (
          <div className={`ov28-lf-grid${expanded ? ' is-expanded' : ''}`}>
            {gridFolders.map((folder, idx) => {
              const isLifted = !expanded && folder.id === liftedId;
              return (
                <div
                  key={folder.id}
                  className={`ov28-folder-slot${isLifted ? ' has-lifted' : ''}`}
                  style={{ '--d': idx } as React.CSSProperties}
                >
                  {isLifted && <div className="ov28-slot-outline" aria-hidden="true" />}
                  <button
                    type="button"
                    className={`ov28-file${folder.tone === 'cream' ? ' ov28-file--cream' : ''}${isLifted ? ' is-lifted' : ''}`}
                    onClick={() => {
                      setLiftedId(folder.id);
                      setOpenFolderId(folder.id);
                    }}
                    aria-label={`Abrir pasta ${folder.title} com ${folder.totalCount} ordens`}
                  >
                    <span className="ov28-file-tab" aria-hidden="true" />
                    <div className="ov28-file-body">
                      <div className="ov28-file-meta">
                        <span>{folder.scope}</span>
                        <span className="ov28-file-access">
                          {folder.access === 'Compartilhado' ? <Share2 size={11} /> : <Lock size={11} />}
                          {folder.access}
                        </span>
                      </div>
                      <h4>{folder.title}</h4>
                      <div className="ov28-file-lender">{folder.subtitle}</div>
                      <span className={`ov28-badge ov28-badge--${folder.badgeVariant}`}>
                        {folder.badgeLabel}
                      </span>
                      <div className="ov28-file-foot">
                        <span className="ov28-bar" aria-hidden="true">
                          <i style={{ width: `${Math.max(8, folder.ratio)}%` }} />
                        </span>
                        <span className="ov28-file-count">{folder.footerLeft}</span>
                      </div>
                    </div>
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Pasta flutuante espiando no canto inferior (assinatura Orbit v28 .peek) */}
      {peekFolder && !openFolder && !minimized && (
        <button
          type="button"
          className="ov28-peek"
          onClick={() => setOpenFolderId(peekFolder.id)}
          aria-label={`Abrir pasta rápida: ${peekFolder.title}`}
          title={`Abrir pasta ${peekFolder.title}`}
        >
          <span className="ov28-file-tab" aria-hidden="true" />
          <span className="ov28-file-body">
            <span className="ov28-file-meta">
              <span>{peekFolder.scope}</span>
              <span className="ov28-file-access">
                <Lock size={10} />
                Rápido
              </span>
            </span>
            <strong>{peekFolder.title}</strong>
            <small>{peekFolder.footerLeft}</small>
            <span className={`ov28-badge ov28-badge--${peekFolder.badgeVariant}`}>
              {peekFolder.badgeLabel}
            </span>
          </span>
        </button>
      )}

      {/* Modal Orbit v28 ao abrir uma pasta */}
      {openFolder &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="ov28-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="ov28-modal-title"
            onClick={(e) => {
              if (e.target === e.currentTarget) setOpenFolderId(null);
            }}
          >
            <div className="ov28-modal-card">
              <div className="ov28-fd-head">
                <div>
                  <div className="ov28-fd-scope">
                    {openFolder.access === 'Compartilhado' ? <Share2 size={12} /> : <Lock size={12} />}
                    <span>
                      {openFolder.scope} · {openFolder.access}
                    </span>
                  </div>
                  <h3 id="ov28-modal-title">{openFolder.title}</h3>
                  <p>{openFolder.subtitle}</p>
                </div>
                <button
                  type="button"
                  className="ov28-modal-close"
                  onClick={() => setOpenFolderId(null)}
                  aria-label="Fechar pasta"
                >
                  <X size={18} />
                </button>
              </div>

              <div className="ov28-fd-stats">
                <div className="ov28-fd-stat">
                  <span>Situação</span>
                  <span className={`ov28-badge ov28-badge--${openFolder.badgeVariant}`}>
                    {openFolder.badgeLabel}
                  </span>
                </div>
                <div className="ov28-fd-stat">
                  <span>Ordens</span>
                  <strong>{openFolder.footerLeft}</strong>
                </div>
                <div className="ov28-fd-stat">
                  <span>Atualização</span>
                  <strong>{openFolder.footerRight}</strong>
                </div>
              </div>

              <div className="ov28-fd-progress">
                <span className="ov28-bar ov28-bar--lg" aria-hidden="true">
                  <i style={{ width: `${Math.max(6, openFolder.ratio)}%` }} />
                </span>
                <strong>{openFolder.ratio}%</strong>
              </div>

              <ul className="ov28-fd-docs">
                {openFolder.items.length === 0 ? (
                  <li className="ov28-fd-empty" style={{ '--i': 0 } as React.CSSProperties}>
                    Nenhuma ordem listada nesta pasta no recorte atual.
                  </li>
                ) : (
                  openFolder.items.slice(0, 12).map((item, idx) => {
                    const st = statusMeta(item.situacao);
                    return (
                      <li key={item.id || `${item.frota}-${idx}`} style={{ '--i': idx } as React.CSSProperties}>
                        <span className="ov28-fd-doc-icon" aria-hidden="true">
                          <FileText size={14} />
                        </span>
                        <div className="ov28-fd-doc-copy">
                          <strong>
                            <span className="ov28-fd-fleet">Frota {item.frota}</span>
                            <span className="ov28-fd-service">{item.tipo || 'Serviço'}</span>
                          </strong>
                          <small>
                            {formatShortDate(item.dataProgramada)}
                            {item.horario ? ` às ${item.horario}` : ''}
                            {item.local ? ` · ${item.local}` : ''}
                          </small>
                        </div>
                        <span className={`ov28-badge ov28-badge--${st.variant}`}>{st.label}</span>
                      </li>
                    );
                  })
                )}
              </ul>

              <div className="ov28-fd-actions">
                {currentPage !== 'programacoes' && (
                  <button
                    type="button"
                    className="ov28-btn ov28-btn--ghost"
                    onClick={() => {
                      setOpenFolderId(null);
                      onNavigate('programacoes');
                    }}
                  >
                    <ExternalLink size={14} />
                    <span>Abrir Programações</span>
                  </button>
                )}
                <button
                  type="button"
                  className="ov28-btn ov28-btn--teal"
                  onClick={() => setOpenFolderId(null)}
                >
                  Fechar pasta
                </button>
              </div>
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}
