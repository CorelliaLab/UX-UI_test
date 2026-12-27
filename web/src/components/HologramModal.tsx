import React from 'react';
import { ArrowUpRight, Eye, Orbit, X } from 'lucide-react';
import type { HologramDef, HologramId, KGExtras } from '../types/xray';
import { BreathingSaddleLab } from './holograms/BreathingSaddleLab';
import { PhaseSpaceCloudLab } from './holograms/PhaseSpaceCloudLab';
import { WithdrawalCarriageLab } from './holograms/WithdrawalCarriageLab';

interface HologramModalProps {
  extras: KGExtras;
  activeHologramId: HologramId;
  activePreset?: string;
  focusedConceptId?: string;
  hidden?: boolean;
  onSelectHologram: (id: HologramId) => void;
  onJumpToConcept: (conceptId: string) => void;
  onMinimize: () => void;
  onClose: () => void;
}

export const HologramModal: React.FC<HologramModalProps> = ({
  extras,
  activeHologramId,
  activePreset,
  focusedConceptId,
  hidden = false,
  onSelectHologram,
  onJumpToConcept,
  onMinimize,
  onClose,
}) => {
  const activeHolo: HologramDef =
    extras.holograms.find((h) => h.id === activeHologramId) ?? extras.holograms[0];

  if (!activeHolo) return null;

  return (
    <div
      className="modal-backdrop"
      style={hidden ? { display: 'none' } : undefined}
      role="dialog"
      aria-modal={!hidden}
      aria-hidden={hidden}
      aria-label="Interactive Intuition Holograms"
      onClick={onMinimize}
    >
      <div className="modal-card hologram-modal" onClick={(e) => e.stopPropagation()}>
        <div className="holo-modal-header">
          <div className="holo-modal-title-row">
            <div className="holo-brand-badge">
              <Orbit size={15} strokeWidth={2} />
              <span>Intuition Holograms</span>
            </div>
            <div className="holo-tabs" role="tablist" aria-label="Choose intuition sculpture">
              {extras.holograms.map((h, idx) => (
                <button
                  key={h.id}
                  id={`holo-tab-${h.id}`}
                  type="button"
                  role="tab"
                  aria-selected={h.id === activeHolo.id}
                  className={`holo-tab ${h.id === activeHolo.id ? 'active' : ''}`}
                  onClick={() => onSelectHologram(h.id)}
                >
                  <span className="holo-tab-num">{idx + 1}</span>
                  <span>{h.title}</span>
                </button>
              ))}
            </div>
            <div className="holo-header-actions">
              <button
                id="minimize-hologram-modal-btn"
                type="button"
                className="tool-btn holo-peek-btn"
                onClick={onMinimize}
                title="Bookmark and minimize this Hologram so you can peek at the map underneath without losing simulation state"
              >
                <Eye size={13} />
                <span>Peek Map</span>
              </button>
              <button
                id="close-hologram-modal-btn"
                type="button"
                className="icon-btn"
                aria-label="Close Holograms"
                title="Close Hologram session"
                onClick={onClose}
              >
                <X size={15} />
              </button>
            </div>
          </div>

          <div className="holo-meta-strip">
            <span className="holo-invariant-pill">
              <strong>Invariant:</strong> {activeHolo.invariant}
            </span>
            <span className="holo-diamond-pill">
              <strong>Cluster:</strong> {activeHolo.diamond}
            </span>
          </div>
        </div>

        <div className="holo-modal-body">
          {activeHolo.id === 'breathing_saddle' && (
            <BreathingSaddleLab initialPreset={activePreset} externalPaused={hidden} />
          )}
          {activeHolo.id === 'phase_space_cloud' && (
            <PhaseSpaceCloudLab initialPreset={activePreset} externalPaused={hidden} />
          )}
          {activeHolo.id === 'withdrawal_carriage' && (
            <WithdrawalCarriageLab initialPreset={activePreset} externalPaused={hidden} />
          )}
        </div>

        <div className="holo-concepts-footer">
          <span className="holo-footer-label">
            Attached concepts ({activeHolo.conceptIds.length}) — click any chip to peek underneath while keeping this lab bookmarked:
          </span>
          <div className="holo-concept-chips">
            {activeHolo.conceptIds.map((cid) => {
              const info = extras.concepts[cid];
              if (!info) return null;
              const isFocused = focusedConceptId === cid;
              return (
                <button
                  key={cid}
                  type="button"
                  className={`holo-concept-chip ${isFocused ? 'focused' : ''}`}
                  onClick={() => onJumpToConcept(cid)}
                  title={`Peek at "${info.name}" in the Schematic and Inspector`}
                >
                  <span>{info.name}</span>
                  <ArrowUpRight size={11} />
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
