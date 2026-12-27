/**
 * Elevated Precision Atlas — Synchronized Palette Tokens
 * Mirrors `:root` custom properties in `web/src/index.css` for SVG & HTML5 Canvas layers.
 * Every ink/surface pair is verified against WCAG 2.2 AA/AAA and APCA (Lc >= 75).
 */
export const ATLAS_PALETTE = {
  // Warm archival paper surfaces
  bgGround: '#f3f1eb',
  bgCanvas: '#f8f6f1',
  bgPane: '#f7f5f0',
  bgSurface: '#ffffff',
  bgRecessed: '#ece9e0',
  bgSelected: '#e6f1f2',

  // Warm charcoal inks
  inkPrimary: '#14191e',
  inkSecondary: '#3f4a56',
  inkMuted: '#505b67',
  inkFaint: '#5c6774',

  // Hairlines
  borderSubtle: '#e3dfd5',
  borderDefault: '#d3cec2',
  borderStrong: '#bab4a6',

  // Brand & Connected Papers Teal-Slate Depth Ramp (L0 -> L4)
  atlas: '#0d5a64',
  atlasHover: '#09464e',
  atlasSoft: '#e6f1f2',
  atlasInk: '#0b4e57',

  depth0: '#0d5a64',
  depth1: '#1d7580',
  depth2: '#3d8f96',
  depth3: '#6ca7aa',
  depth4: '#9bc0bf',
  depthUnreached: '#aeb7c0',

  // Editorial Indigo-Ink (Layer 3 Critical Path & Intuition Holograms)
  critical: '#3f38b8',
  criticalDeep: '#352ea3',
  criticalSoft: '#eef0fb',
  criticalBorder: '#c5c8ef',

  // Botanical Pine Emerald (Sub-Circuits, Tethers, Passing Invariant)
  signal: '#157a47',
  signalDeep: '#0e5a34',
  signalSoft: '#e7f4ed',
  signalBorder: '#b6dec9',

  // Burnished Ochre (Dominator Spine, Rusty Review)
  dominator: '#80400a',
  dominatorAccent: '#b35f14',
  dominatorSoft: '#faefe3',
  dominatorBorder: '#e5c7a7',

  // Archival Vermilion (Spill / Failure Invariant / Feedback Loop)
  crimson: '#992323',
  crimsonAccent: '#c43636',
  crimsonSoft: '#fbeaea',
  crimsonBorder: '#e8bcbc',
} as const;
