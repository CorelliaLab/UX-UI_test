import React from 'react';
import {
  Code2,
  GitBranch,
  Orbit,
  ScanEye,
  Share2,
  Table2,
  Workflow,
} from 'lucide-react';
import type { ViewMode, XRayDocument } from '../types/xray';

export type HologramSessionMode = 'closed' | 'open' | 'minimized';

interface TopBarProps {
  doc: XRayDocument | null;
  viewMode: ViewMode;
  hologramMode: HologramSessionMode;
  xmlModalOpen: boolean;
  tethersEnabled: boolean;
  highlightDominators: boolean;
  hologramCount: number;
  onChangeViewMode: (mode: ViewMode) => void;
  onToggleTethers: () => void;
  onToggleDominators: () => void;
  onOpenXmlModal: () => void;
  onOpenHolograms: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  doc,
  viewMode,
  hologramMode,
  xmlModalOpen,
  tethersEnabled,
  highlightDominators,
  hologramCount,
  onChangeViewMode,
  onToggleTethers,
  onToggleDominators,
  onOpenXmlModal,
  onOpenHolograms,
}) => {
  const isSchematicActive = viewMode === 'schematic' && hologramMode !== 'open' && !xmlModalOpen;
  const isListActive = viewMode === 'list' && hologramMode !== 'open' && !xmlModalOpen;
  const isHologramActive = hologramMode === 'open';
  const isHologramMinimized = hologramMode === 'minimized';
  const overlaysDimmed = viewMode === 'list';

  return (
    <header className="topbar">
      <div className="topbar-left">
        <div className="brand">
          <div className="brand-mark" aria-hidden="true">
            <ScanEye size={15} strokeWidth={2.2} />
          </div>
          <h1 className="brand-title">X-Ray</h1>
        </div>

        {doc && (
          <span className="topbar-stat" title="Knowledge map structural summary">
            <span>{doc.meta.stats.files} concepts</span>
            <span className="stat-sep" aria-hidden="true">/</span>
            <span>{doc.meta.stats.edges} links</span>
          </span>
        )}
      </div>

      {/* Primary View Switcher (Schematic | Catalog) + Standalone Action Buttons (Holograms, Export XML) */}
      <div className="topbar-center">
        <div className="primary-views-bar" role="tablist" aria-label="Workspace view">
          <button
            id="mode-schematic"
            type="button"
            role="tab"
            aria-selected={isSchematicActive}
            className={`view-tab ${isSchematicActive ? 'active' : ''}`}
            onClick={() => onChangeViewMode('schematic')}
            title="ELK Layered educational schematic flowing left-to-right from Foundations to Horizon"
          >
            <Workflow size={14} strokeWidth={1.85} />
            <span>Schematic</span>
          </button>

          <button
            id="mode-list"
            type="button"
            role="tab"
            aria-selected={isListActive}
            className={`view-tab ${isListActive ? 'active' : ''}`}
            onClick={() => onChangeViewMode('list')}
            title="Sortable concept catalog and structural metrics table"
          >
            <Table2 size={14} strokeWidth={1.85} />
            <span>Catalog</span>
          </button>
        </div>

        <div className="topbar-actions">
          <button
            id="open-holograms-btn"
            type="button"
            className={`major-action-btn major-action-hologram ${isHologramActive ? 'active' : ''} ${isHologramMinimized ? 'minimized' : ''}`}
            onClick={onOpenHolograms}
            title={
              isHologramMinimized
                ? 'Resume your paused Intuition Hologram right where you left off'
                : 'Open interactive Intuition Holograms collapsing this knowledge map into 3 physical sculptures'
            }
          >
            <Orbit size={14} strokeWidth={1.9} />
            <span>Holograms</span>
            <span className="view-tab-count">{hologramCount}</span>
            {isHologramMinimized && <span className="view-tab-dot" aria-label="Hologram paused" />}
          </button>

          <button
            id="open-xml-btn"
            type="button"
            className={`major-action-btn major-action-xml ${xmlModalOpen ? 'active' : ''}`}
            onClick={onOpenXmlModal}
            title="Inspect and export the canonical X-Ray IR v1 XML / JSON Sitemap"
          >
            <Code2 size={14} strokeWidth={1.85} />
            <span>Export XML</span>
          </button>
        </div>
      </div>

      {/* Secondary Map Overlay Toggles */}
      <div className={`topbar-right overlays-cluster ${overlaysDimmed ? 'dimmed' : ''}`}>
        <span className="overlays-label">Overlays</span>

        <button
          id="toggle-tethers-btn"
          type="button"
          aria-pressed={tethersEnabled}
          className={`overlay-toggle ${tethersEnabled ? 'active-signal' : ''}`}
          onClick={onToggleTethers}
          title="Toggle Altium-style numbered leader arrows linking Sitemap concepts to Schematic nodes (Hotkey: T)"
        >
          <Share2 size={12.5} strokeWidth={1.9} />
          <span>Tethers</span>
          <kbd className="kbd">T</kbd>
        </button>

        <button
          id="toggle-dominators-btn"
          type="button"
          aria-pressed={highlightDominators}
          className={`overlay-toggle ${highlightDominators ? 'active-dominator' : ''}`}
          onClick={onToggleDominators}
          title="Highlight mandatory Dominator Spine choke-points (Hotkey: D)"
        >
          <GitBranch size={12.5} strokeWidth={1.9} />
          <span>Spine</span>
          <kbd className="kbd">D</kbd>
        </button>
      </div>
    </header>
  );
};
