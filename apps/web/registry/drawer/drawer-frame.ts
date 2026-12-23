export const FRAME = { height: 1900, width: 1560 } as const;

export const CAMERA = {
  fov: 25.200_3,
  position: [0, 0.652_908, 0.929_774],
  target: [0, 0.048_98, 0.034_413],
} as const;

export const KEY_LIGHT = {
  position: [-1.05, 1.15, 1.05],
  target: [0, 0.1, 0],
} as const;

export const KEYS = [
  {
    box: { h: 100.7, w: 99.4, x: 406.9, y: 468.5 },
    face: [-0.076_44, 0.177_374, 0.042_131],
    half: 0.011_544,
  },
  {
    box: { h: 100.7, w: 98.5, x: 569, y: 468.5 },
    face: [-0.038_22, 0.177_374, 0.042_131],
    half: 0.011_544,
  },
  {
    box: { h: 100.7, w: 97.9, x: 731, y: 468.5 },
    face: [0, 0.177_374, 0.042_131],
    half: 0.011_544,
  },
  {
    box: { h: 100.7, w: 98.5, x: 892.5, y: 468.5 },
    face: [0.038_22, 0.177_374, 0.042_131],
    half: 0.011_544,
  },
  {
    box: { h: 100.7, w: 99.4, x: 1053.7, y: 468.5 },
    face: [0.076_44, 0.177_374, 0.042_131],
    half: 0.011_544,
  },
  {
    box: { h: 100.3, w: 236.2, x: 390.5, y: 613 },
    face: [-0.063_96, 0.150_157, 0.063_038],
    half: 0.027_69,
  },
  {
    box: { h: 100.3, w: 235.3, x: 662.3, y: 613 },
    face: [0, 0.150_157, 0.063_038],
    half: 0.027_69,
  },
  {
    box: { h: 100.3, w: 236.2, x: 933.3, y: 613 },
    face: [0.063_96, 0.150_157, 0.063_038],
    half: 0.027_69,
  },
] as const;

export const KEY = {
  axis: [0, -0.609_178, -0.793_033],
  radius: 0.011_544,
  travel: 0.010_53,
} as const;

export const FLAG = {
  axis: [0, -0.965_147, 0.261_706],
  center: [0, 0.207_038, -0.005_773],
  drop: 0.023_4,
  half: 0.048_36,
  height: 0.023_4,
} as const;

export const WINDOW = { h: 112.9, w: 730.4, x: 414.8, y: 264.2 } as const;

export const DRAWER = {
  foot: 0.016_77,
  front: [0.132_21, 0.065_91, 0.125_97],
  travel: 0.159_9,
} as const;

export const LIP = 1103.2;

export const SHEET = {
  depth: 0.105_3,
  far: [0, 0.055_77, 0.003_9],
  half: 0.117,
} as const;
