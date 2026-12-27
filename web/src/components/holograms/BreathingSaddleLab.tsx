import React, { useEffect, useRef, useState } from 'react';
import { Play, Pause, RotateCcw } from 'lucide-react';
import { ATLAS_PALETTE } from '../../engine/theme';

interface BreathingSaddleLabProps {
  initialPreset?: string;
  externalPaused?: boolean;
}

type DutyMode = 'sine' | 'pulse50' | 'pulse25';

interface PresetConfig {
  id: string;
  label: string;
  tdc: number;
  tac: number;
  omega: number;
  duty: DutyMode;
  showPseudo: boolean;
  caption: string;
}

const PRESETS: PresetConfig[] = [
  {
    id: 'static_earnshaw',
    label: 'Try Static Trap (Earnshaw)',
    tdc: -180,
    tac: 0,
    omega: 3.4,
    duty: 'sine',
    showPseudo: false,
    caption:
      'Laplace enforces Tr(T) = 0: pulling x into a valley (T_xx = -180 E) forces the transverse axis into a hill (T_rr = +90 E). The marble always escapes.',
  },
  {
    id: 'paul_trapped',
    label: 'Paul Trap (Stable Bowl)',
    tdc: 0,
    tac: 348,
    omega: 3.3,
    duty: 'sine',
    showPseudo: true,
    caption:
      'Oscillating the saddle faster than the marble rolls off creates out-of-phase micromotion that time-averages into a 3D bowl (q < 0.908, RMS ≈ 156 E).',
  },
  {
    id: 'parseval_pulsed',
    label: '50% Pulsed Quiet-Coast',
    tdc: 0,
    tac: 348,
    omega: 3.0,
    duty: 'pulse50',
    showPseudo: true,
    caption:
      'Parking at static zero-tide half the cycle buys 50.9% quiet time (< 1 E) while staying trapped — still bounded by Parseval RMS stiffness.',
  },
  {
    id: 'mathieu_spill',
    label: 'Mathieu Spill (q > 0.908)',
    tdc: 0,
    tac: 348,
    omega: 1.82,
    duty: 'pulse25',
    showPseudo: false,
    caption:
      'Pushing duty to 25% or slowing drive frequency Ω drives Mathieu parameter q past 0.908 into parametric resonance — exponential spill.',
  },
  {
    id: 'dc_bias_spill',
    label: 'Naive Midpoint DC Bias',
    tdc: -48,
    tac: 160,
    omega: 2.9,
    duty: 'sine',
    showPseudo: false,
    caption:
      'Proxima P8A.3 failure mode: starting at R = 28.5 cm > √2 d_flank leaves -48.15 E DC radial defocusing (a ≠ 0), ejecting the marble before AC capture takes hold.',
  },
];

function waveformAt(phase: number, duty: DutyMode): number {
  if (duty === 'sine') return Math.cos(phase);
  const u = ((phase / (2 * Math.PI)) % 1 + 1) % 1;
  if (duty === 'pulse50') {
    if (u < 0.25) return Math.sin((u / 0.25) * Math.PI);
    if (u < 0.5) return 0;
    if (u < 0.75) return -Math.sin(((u - 0.5) / 0.25) * Math.PI);
    return 0;
  }
  // pulse25: sharper bursts with 75% quiet time (higher peak-to-RMS / lower effective frequency)
  if (u < 0.125) return 1.15 * Math.sin((u / 0.125) * Math.PI);
  if (u < 0.5) return 0;
  if (u < 0.625) return -1.15 * Math.sin(((u - 0.5) / 0.125) * Math.PI);
  return 0;
}

export const BreathingSaddleLab: React.FC<BreathingSaddleLabProps> = ({
  initialPreset,
  externalPaused = false,
}) => {
  const defaultPreset = PRESETS.find((p) => p.id === initialPreset) ?? PRESETS[1];
  const [activePresetId, setActivePresetId] = useState<string | null>(defaultPreset.id);
  const [tdc, setTdc] = useState(defaultPreset.tdc);
  const [tac, setTac] = useState(defaultPreset.tac);
  const [omega, setOmega] = useState(defaultPreset.omega);
  const [duty, setDuty] = useState<DutyMode>(defaultPreset.duty);
  const [showPseudo, setShowPseudo] = useState(defaultPreset.showPseudo);
  const [paused, setPaused] = useState(false);
  const [activeCaption, setActiveCaption] = useState(defaultPreset.caption);
  const [status, setStatus] = useState<'TRAPPED' | 'SPILLED'>('TRAPPED');

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const paramsRef = useRef({ tdc, tac, omega, duty, showPseudo, paused: paused || externalPaused });
  paramsRef.current = { tdc, tac, omega, duty, showPseudo, paused: paused || externalPaused };

  const simStateRef = useRef({
    t: 0,
    x: 0.42,
    r: 0.36,
    vx: 0,
    vr: 0,
    spilled: false,
    trail: [] as { x: number; r: number }[],
  });

  const resetMarble = (x0 = 0.42, r0 = 0.36) => {
    simStateRef.current = {
      t: 0,
      x: x0,
      r: r0,
      vx: 0,
      vr: 0,
      spilled: false,
      trail: [{ x: x0, r: r0 }],
    };
    setStatus('TRAPPED');
  };

  useEffect(() => {
    if (!initialPreset) return;
    const match = PRESETS.find((p) => p.id === initialPreset);
    if (match) {
      setActivePresetId(match.id);
      setTdc(match.tdc);
      setTac(match.tac);
      setOmega(match.omega);
      setDuty(match.duty);
      setShowPseudo(match.showPseudo);
      setActiveCaption(match.caption);
      resetMarble();
    }
  }, [initialPreset]);

  // Dimensionless Mathieu q calibrated so tac=348, omega=3.3 -> q≈0.48 (stable) and omega<=1.9 -> q>0.91 (spills!)
  const normTac = (tac / 348) * 3.1;
  const dutyScale = duty === 'sine' ? 1.0 : duty === 'pulse50' ? 1.15 : 1.48;
  const mathieuQ = omega > 0.01 ? (2 * normTac * dutyScale) / (omega * omega) : 99;
  const rmsFactor = duty === 'sine' ? 0.448 : duty === 'pulse50' ? 0.416 : 0.303;
  const rmsE = Math.sqrt(tdc * tdc + Math.pow(tac * rmsFactor, 2));
  const quietPct =
    tac < 1 && Math.abs(tdc) < 1
      ? 100
      : duty === 'pulse50' && Math.abs(tdc) < 1
        ? 50.9
        : duty === 'pulse25' && Math.abs(tdc) < 1
          ? 75.0
          : 0.4;

  useEffect(() => {
    let raf = 0;

    const projectIso = (x: number, y: number, z: number, cx: number, cy: number, scale: number) => {
      const sx = cx + (x - y) * 0.88 * scale;
      const sy = cy + (x + y) * 0.44 * scale - z * scale * 0.72;
      return { sx, sy };
    };

    const draw = () => {
      const canvas = canvasRef.current;
      if (canvas) {
        const dpr = Math.min(2, window.devicePixelRatio || 1);
        const cssW = canvas.clientWidth || 640;
        const cssH = canvas.clientHeight || 360;
        if (canvas.width !== Math.round(cssW * dpr) || canvas.height !== Math.round(cssH * dpr)) {
          canvas.width = Math.round(cssW * dpr);
          canvas.height = Math.round(cssH * dpr);
        }

        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.save();
          ctx.scale(dpr, dpr);
          ctx.clearRect(0, 0, cssW, cssH);

          const p = paramsRef.current;
          const st = simStateRef.current;
          const kDC = (p.tdc / 348) * 3.1;
          const kAC = (p.tac / 348) * 3.1;

          // Symplectic Velocity-Verlet integration (12 sub-steps per frame)
          if (!p.paused && !st.spilled) {
            const subSteps = 12;
            const dt = 0.055 / subSteps;
            for (let s = 0; s < subSteps; s++) {
              const txx0 = kDC + kAC * waveformAt(p.omega * st.t, p.duty);
              const trr0 = -0.5 * txx0;
              const ax0 = txx0 * st.x;
              const ar0 = trr0 * st.r;

              st.x += st.vx * dt + 0.5 * ax0 * dt * dt;
              st.r += st.vr * dt + 0.5 * ar0 * dt * dt;
              st.t += dt;

              const txx1 = kDC + kAC * waveformAt(p.omega * st.t, p.duty);
              const trr1 = -0.5 * txx1;
              const ax1 = txx1 * st.x;
              const ar1 = trr1 * st.r;

              st.vx += 0.5 * (ax0 + ax1) * dt;
              st.vr += 0.5 * (ar0 + ar1) * dt;

              if (Math.hypot(st.x, st.r) > 1.28) {
                st.spilled = true;
                setStatus('SPILLED');
                break;
              }
            }
            st.trail.push({ x: st.x, r: st.r });
            if (st.trail.length > 260) st.trail.shift();
          }

          // Current instantaneous saddle tide (Eötvös)
          const wNow = waveformAt(p.omega * st.t, p.duty);
          const txxNowE = p.tdc + p.tac * wNow;
          const trrNowE = -0.5 * txxNowE;
          const zGain = (txxNowE / 348) * 0.62;

          const cx = cssW * 0.5;
          const cy = cssH * 0.54;
          const scale = Math.min(cssW * 0.24, cssH * 0.42);

          // Draw subtle ground reference ellipse (bore radius = 1.0 -> 50 mm)
          ctx.beginPath();
          for (let i = 0; i <= 60; i++) {
            const ang = (i / 60) * Math.PI * 2;
            const pt = projectIso(Math.cos(ang), Math.sin(ang), -0.48, cx, cy, scale);
            if (i === 0) ctx.moveTo(pt.sx, pt.sy);
            else ctx.lineTo(pt.sx, pt.sy);
          }
          ctx.strokeStyle = 'rgba(14, 88, 98, 0.16)';
          ctx.setLineDash([4, 4]);
          ctx.lineWidth = 1.2;
          ctx.stroke();
          ctx.setLineDash([]);

          // Draw 3D Potential Saddle Surface U(x, r) = -1/2 T_xx x^2 - 1/2 T_rr r^2
          // Remember: focusing axis curves UP like a bowl (+z), defocusing axis curves DOWN like a cliff (-z)!
          const gridN = 14;
          const surfZ = (gx: number, gy: number) => -0.5 * zGain * (gx * gx - 0.5 * gy * gy);

          for (let i = 0; i <= gridN; i++) {
            const u = -1 + (2 * i) / gridN;
            ctx.beginPath();
            for (let j = 0; j <= gridN; j++) {
              const v = -1 + (2 * j) / gridN;
              const pt = projectIso(u, v, surfZ(u, v), cx, cy, scale);
              if (j === 0) ctx.moveTo(pt.sx, pt.sy);
              else ctx.lineTo(pt.sx, pt.sy);
            }
            ctx.strokeStyle = i === gridN / 2 ? 'rgba(14, 88, 98, 0.52)' : 'rgba(14, 88, 98, 0.18)';
            ctx.lineWidth = i === gridN / 2 ? 1.8 : 1;
            ctx.stroke();

            ctx.beginPath();
            for (let j = 0; j <= gridN; j++) {
              const v = -1 + (2 * j) / gridN;
              const pt = projectIso(v, u, surfZ(v, u), cx, cy, scale);
              if (j === 0) ctx.moveTo(pt.sx, pt.sy);
              else ctx.lineTo(pt.sx, pt.sy);
            }
            ctx.strokeStyle = i === gridN / 2 ? 'rgba(184, 97, 20, 0.52)' : 'rgba(14, 88, 98, 0.16)';
            ctx.lineWidth = i === gridN / 2 ? 1.8 : 1;
            ctx.stroke();
          }

          // Optional Time-Averaged Ponderomotive Pseudopotential Bowl overlay
          if (p.showPseudo && p.tac > 20) {
            const pseudoDepth = Math.min(0.65, ((kAC * kAC) / Math.max(1.5, 4 * p.omega * p.omega)) * 1.15);
            for (const rad of [0.35, 0.7, 1.0]) {
              ctx.beginPath();
              for (let i = 0; i <= 48; i++) {
                const ang = (i / 48) * Math.PI * 2;
                const gx = rad * Math.cos(ang);
                const gy = rad * Math.sin(ang);
                const gz = pseudoDepth * (gx * gx + 0.5 * gy * gy) - 0.18;
                const pt = projectIso(gx, gy, gz, cx, cy, scale);
                if (i === 0) ctx.moveTo(pt.sx, pt.sy);
                else ctx.lineTo(pt.sx, pt.sy);
              }
              ctx.strokeStyle = 'rgba(63, 56, 184, 0.36)';
              ctx.setLineDash([4, 3]);
              ctx.lineWidth = 1.3;
              ctx.stroke();
            }
            ctx.setLineDash([]);
          }

          // Helper for crisp collision-free pill labels on canvas
          const drawCanvasTag = (text: string, x: number, y: number, color: string) => {
            ctx.font = '600 10.5px "IBM Plex Mono", monospace';
            const tw = ctx.measureText(text).width;
            const px = Math.max(10, Math.min(cssW - tw - 22, x - tw / 2 - 7));
            const py = Math.max(66, Math.min(cssH - 36, y - 11));
            ctx.fillStyle = 'rgba(255, 255, 255, 0.94)';
            ctx.strokeStyle = ATLAS_PALETTE.borderSubtle;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.roundRect(px, py, tw + 14, 20, 5);
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = color;
            ctx.fillText(text, px + 7, py + 13.5);
          };

          // Axis labels positioned cleanly outside saddle rim
          const axLabel = projectIso(1.26, -0.18, surfZ(1, 0) - 0.16, cx, cy, scale);
          const radLabel = projectIso(-0.18, 1.26, surfZ(0, 1) - 0.16, cx, cy, scale);
          drawCanvasTag(
            `Axial x · ${txxNowE >= 0 ? 'HILL +' : 'VALLEY '}${txxNowE.toFixed(0)} E`,
            axLabel.sx,
            axLabel.sy + 14,
            ATLAS_PALETTE.atlas,
          );
          drawCanvasTag(
            `Radial r · ${trrNowE >= 0 ? 'HILL +' : 'VALLEY '}${trrNowE.toFixed(0)} E`,
            radLabel.sx,
            radLabel.sy + 14,
            ATLAS_PALETTE.dominator,
          );

          // Draw marble trajectory trail
          if (st.trail.length > 1) {
            ctx.beginPath();
            st.trail.forEach((pt3, idx) => {
              const p2 = projectIso(pt3.x, pt3.r, surfZ(pt3.x, pt3.r) + 0.04, cx, cy, scale);
              if (idx === 0) ctx.moveTo(p2.sx, p2.sy);
              else ctx.lineTo(p2.sx, p2.sy);
            });
            ctx.strokeStyle = st.spilled ? 'rgba(153, 35, 35, 0.72)' : 'rgba(63, 56, 184, 0.72)';
            ctx.lineWidth = 2;
            ctx.stroke();
          }

          // Draw test particle marble
          const mz = surfZ(st.x, st.r) + 0.06;
          const mPt = projectIso(st.x, st.r, mz, cx, cy, scale);
          const shadowPt = projectIso(st.x, st.r, -0.48, cx, cy, scale);
          ctx.beginPath();
          ctx.ellipse(shadowPt.sx, shadowPt.sy, 7, 3.5, 0, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(20, 25, 30, 0.16)';
          ctx.fill();

          ctx.beginPath();
          ctx.arc(mPt.sx, mPt.sy, 8.2, 0, Math.PI * 2);
          ctx.fillStyle = st.spilled ? ATLAS_PALETTE.crimsonAccent : ATLAS_PALETTE.critical;
          ctx.fill();
          ctx.strokeStyle = ATLAS_PALETTE.bgSurface;
          ctx.lineWidth = 2;
          ctx.stroke();

          // Live Laplace Invariant Badge top-left of canvas (measured dynamically so text never overflows)
          const invHead = 'LAPLACE LOCK: Tr(T) = T_xx + 2·T_rr = 0.0 E';
          const invSub = `T_xx=${txxNowE.toFixed(0).padStart(4)} E   T_rr=${trrNowE.toFixed(0).padStart(4)} E`;
          ctx.font = '700 10.5px "IBM Plex Mono", monospace';
          const headW = ctx.measureText(invHead).width;
          ctx.font = '500 10.5px "IBM Plex Mono", monospace';
          const subW = ctx.measureText(invSub).width;
          const badgeW = Math.ceil(Math.max(headW, subW)) + 20;

          ctx.fillStyle = ATLAS_PALETTE.bgSurface;
          ctx.strokeStyle = ATLAS_PALETTE.borderDefault;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.roundRect(12, 12, badgeW, 46, 7);
          ctx.fill();
          ctx.stroke();
          ctx.font = '700 10.5px "IBM Plex Mono", monospace';
          ctx.fillStyle = ATLAS_PALETTE.atlas;
          ctx.fillText(invHead, 21, 30);
          ctx.font = '500 10.5px "IBM Plex Mono", monospace';
          ctx.fillStyle = ATLAS_PALETTE.inkSecondary;
          ctx.fillText(invSub, 21, 47);

          // Interactive hint bottom-right
          ctx.font = '500 10.5px "IBM Plex Sans", sans-serif';
          ctx.fillStyle = ATLAS_PALETTE.inkMuted;
          ctx.fillText('Click anywhere on saddle to drop marble', cssW - 218, cssH - 12);

          ctx.restore();
        }
      }
      raf = window.requestAnimationFrame(draw);
    };

    raf = window.requestAnimationFrame(draw);
    return () => window.cancelAnimationFrame(raf);
  }, []);

  const handleCanvasClick: React.MouseEventHandler<HTMLCanvasElement> = (e) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;
    const cx = rect.width * 0.5;
    const cy = rect.height * 0.54;
    const scale = Math.min(rect.width * 0.24, rect.height * 0.42);
    const u = (mx - cx) / (0.88 * scale);
    const v = (my - cy) / (0.44 * scale);
    const x0 = Math.max(-0.85, Math.min(0.85, 0.5 * (u + v)));
    const r0 = Math.max(-0.85, Math.min(0.85, 0.5 * (v - u)));
    resetMarble(x0, r0);
  };

  const applyPreset = (p: PresetConfig) => {
    setActivePresetId(p.id);
    setTdc(p.tdc);
    setTac(p.tac);
    setOmega(p.omega);
    setDuty(p.duty);
    setShowPseudo(p.showPseudo);
    setActiveCaption(p.caption);
    resetMarble();
  };

  return (
    <div className="holo-lab">
      <div className="holo-presets" role="group" aria-label="Physics regime presets">
        {PRESETS.map((p) => {
          const isActive = activePresetId === p.id;
          return (
            <button
              key={p.id}
              type="button"
              aria-pressed={isActive}
              className={`holo-preset-btn ${isActive ? 'active' : ''}`}
              onClick={() => applyPreset(p)}
            >
              {p.label}
            </button>
          );
        })}
      </div>

      <div className="holo-stage">
        <div className="holo-canvas-wrap">
          <canvas
            ref={canvasRef}
            className="holo-canvas"
            onClick={handleCanvasClick}
            title="Click anywhere on the potential saddle to drop the marble"
          />
          <p className="holo-caption">{activeCaption}</p>
        </div>

        <div className="holo-controls">
          <div className="holo-readouts">
            <div className={`holo-metric ${status === 'SPILLED' ? 'bad' : 'good'}`}>
              <span>Trap State</span>
              <strong>{status}</strong>
            </div>
            <div className={`holo-metric ${mathieuQ > 0.908 ? 'bad' : 'neutral'}`}>
              <span>Mathieu q</span>
              <strong>{tac < 1 ? '0.00 (DC)' : `${mathieuQ.toFixed(2)} ${mathieuQ > 0.908 ? '> 0.91' : '< 0.91'}`}</strong>
            </div>
            <div className="holo-metric neutral">
              <span>RMS Tide</span>
              <strong>{rmsE.toFixed(0)} E</strong>
            </div>
            <div className="holo-metric neutral">
              <span>Quiet (&lt;1 E)</span>
              <strong>{quietPct.toFixed(1)}%</strong>
            </div>
          </div>

          <label className="holo-slider">
            <div className="holo-slider-head">
              <span>Static DC Saddle Tilt (T_DC)</span>
              <code>{tdc} E (T_rr = {(-0.5 * tdc).toFixed(0)} E)</code>
            </div>
            <input
              type="range"
              min={-250}
              max={250}
              step={2}
              value={tdc}
              onChange={(e) => {
                setActivePresetId(null);
                setTdc(Number(e.target.value));
                setActiveCaption('Static DC bias tilts one axis into a valley and the other into a cliff (Earnshaw).');
              }}
            />
          </label>

          <label className="holo-slider">
            <div className="holo-slider-head">
              <span>AC Oscillation Amplitude (T_AC)</span>
              <code>{tac} E</code>
            </div>
            <input
              type="range"
              min={0}
              max={420}
              step={4}
              value={tac}
              onChange={(e) => {
                setActivePresetId(null);
                setTac(Number(e.target.value));
              }}
            />
          </label>

          <label className="holo-slider">
            <div className="holo-slider-head">
              <span>Drive Frequency (Ω)</span>
              <code>{omega.toFixed(2)} rad/u</code>
            </div>
            <input
              type="range"
              min={1.2}
              max={5.2}
              step={0.05}
              value={omega}
              onChange={(e) => {
                setActivePresetId(null);
                setOmega(Number(e.target.value));
              }}
            />
          </label>

          <div className="holo-row">
            <span className="holo-row-label">Duty Cycle</span>
            <div className="segmented segmented-compact">
              {(['sine', 'pulse50', 'pulse25'] as DutyMode[]).map((d) => (
                <button
                  key={d}
                  type="button"
                  className={`seg-btn ${duty === d ? 'active' : ''}`}
                  onClick={() => {
                    setActivePresetId(null);
                    setDuty(d);
                  }}
                >
                  {d === 'sine' ? '100% Sine' : d === 'pulse50' ? '50% Quiet' : '25% Spill'}
                </button>
              ))}
            </div>
          </div>

          <label className="holo-checkbox">
            <input
              type="checkbox"
              checked={showPseudo}
              onChange={(e) => setShowPseudo(e.target.checked)}
            />
            <span>Overlay time-averaged Pseudopotential Bowl (U_eff)</span>
          </label>

          <div className="holo-btn-row">
            <button type="button" className="tool-btn" onClick={() => setPaused((v) => !v)}>
              {paused ? <Play size={12.5} /> : <Pause size={12.5} />}
              <span>{paused ? 'Resume' : 'Pause'}</span>
            </button>
            <button type="button" className="tool-btn primary" onClick={() => resetMarble()}>
              <RotateCcw size={12.5} />
              <span>Drop Marble</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
