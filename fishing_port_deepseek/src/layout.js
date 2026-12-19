// Shared plan of the square diorama base.  Units are metres in model space.
export const LAYOUT = {
  base: { minX: -12, maxX: 12, minZ: -12, maxZ: 12, topY: 1.4, waterY: 0, bottomY: -1.86, plinthY: -2.02 },
  southEdge: 4.2,
  westEdge: -3.6,
  hill: { x0: 7.0, z1: -4.35 },
  stairs: { x0: 1.8, x1: 3.36, z0: 2.68, z1: 4.2, top: 1.4 },
  platform: { x0: 4.08, x1: 5.94, z0: 2.78, z1: 4.2, y: 0.8 },
  slipway: { x0: 9.3, x1: 11.1, z0: 2.72, z1: 4.3, yTop: 1.4, yLow: 0.16 },
  breakwater: { x0: -4.05, x1: 0.42, z: -8.15, halfW: 0.92, topY: 1.46, headX: 1.15, headZ: -8.15, headR: 1.34 },
  lighthouse: { x: 1.15, z: -8.15, baseY: 1.46, height: 2.9 },
  skiff: { x: 9.72, z: 6.58, ry: -0.32 },
  catHome: { x: 9.76, z: 6.62, y: 1.43 },
  gullBollard: { x: 0.85, z: 4.68 },
  sign: { x: 6.25, z: 10.3 },
  vending: { x: -4.75, z: 7.65 },
  dryingRack: { x: -1.62, z: 6.75 },
};

// Direction *towards* the sun (used by the sky shader and the key light).
export const SUN_DIR = [0.42, 0.62, 0.66];

// Floating fleet.  Local +X is the bow; `ry` turns it into the mooring heading.
export const BOATS = {
  A: { x: -2.42, z: 1.35, ry: Math.PI / 2, length: 2.35, beam: 0.86, freeboard: 0.5, draft: 0.3, name: '第八 日和丸', short: '日和丸', cabin: false },
  B: { x: 0.02, z: 2.2, ry: 0, length: 3.0, beam: 0.98, freeboard: 0.56, draft: 0.36, name: '第五 潮風丸', short: '潮風丸', cabin: true },
  C: { x: -2.55, z: -2.2, ry: Math.PI / 2, length: 3.55, beam: 1.08, freeboard: 0.6, draft: 0.4, name: '遊漁船 しおさい', short: 'しおさい', cabin: true },
  D: { x: 5.45, z: 2.02, ry: 0, length: 3.45, beam: 1.06, freeboard: 0.58, draft: 0.39, name: '第七 海凪丸', short: '海凪丸', cabin: true },
};
