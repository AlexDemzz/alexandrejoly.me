import {
  BufferGeometry,
  CanvasTexture,
  DoubleSide,
  Float32BufferAttribute,
  Mesh,
  MeshStandardMaterial,
  SRGBColorSpace,
} from "three";

import { PLATEN, SHEET } from "./typewriter-frame";
import type { Cell, Sheet } from "./typewriter-rig";

const PX_PER_MM = 5;
const PX_PER_M = PX_PER_MM * 1000;
const CANVAS_W = Math.round(SHEET.width * PX_PER_M);
const CANVAS_H = Math.round(SHEET.height * PX_PER_M);

const WRAP = 0.0003;
const LEAVE = (34 * Math.PI) / 180;
const FRONT_LEAN = (30 * Math.PI) / 180;
const EASE_RUN = 0.03;
const BELOW = 0.012;
const UNDER = 0.09;
const BACK_START = (112 * Math.PI) / 180;
const BACK_LEAN = (28 * Math.PI) / 180;
const BACK_BOW = 0.006;
const STEP = 0.001;
const BACK_STEP = 0.004;
const COLUMNS = 24;

const PAPER = "rgb(244 240 230)";
const INK = [26, 26, 31] as const;
const COVER = "rgb(249 248 243)";
const FIBRES = 2400;
const FONT_FAMILY = "LiteralTypewriterType";

const AXIS_DEPTH = -PLATEN.axis[2];
const AXIS_HEIGHT = PLATEN.axis[1];

const smoothstep = (t: number) => t * t * (3 - 2 * t);

const frontPath = (front: number) => {
  const radius = PLATEN.radius + WRAP;
  const leaveAt = (LEAVE - PLATEN.printAngle) * radius;
  const tail = front - SHEET.height;
  const points: { depth: number; height: number; s: number }[] = [];
  let depth = 0;
  let height = 0;
  for (let s = -BELOW; s < front + STEP / 2; s += STEP) {
    const at = Math.min(s, front);
    if (at <= leaveAt) {
      const phi = PLATEN.printAngle + at / radius;
      depth = AXIS_DEPTH - radius * Math.cos(phi);
      height = AXIS_HEIGHT + radius * Math.sin(phi);
    } else {
      const run = at - leaveAt;
      const lean =
        LEAVE + (FRONT_LEAN - LEAVE) * smoothstep(Math.min(run / EASE_RUN, 1));
      depth += Math.sin(lean) * STEP;
      height += Math.cos(lean) * STEP;
    }
    if (at >= tail) {
      points.push({ depth, height, s: at });
    }
  }
  return points;
};

const backPath = (front: number) => {
  const radius = PLATEN.radius + WRAP;
  const depth0 = AXIS_DEPTH - radius * Math.cos(BACK_START);
  const height0 = AXIS_HEIGHT + radius * Math.sin(BACK_START);
  const lead = front + UNDER;
  const from = Math.max(0, -lead);
  const length = SHEET.height - Math.max(lead, 0);
  const points: { depth: number; height: number; top: number }[] = [];
  if (length <= 0) {
    return points;
  }
  const count = Math.max(1, Math.ceil(length / BACK_STEP));
  for (let index = 0; index <= count; index += 1) {
    const along = (length * index) / count;
    const d = from + along;
    const bow = BACK_BOW * Math.sin((Math.PI * along) / length);
    points.push({
      depth: depth0 + Math.sin(BACK_LEAN) * d - bow * Math.cos(BACK_LEAN),
      height: height0 + Math.cos(BACK_LEAN) * d + bow * Math.sin(BACK_LEAN),
      top: lead + d,
    });
  }
  return points;
};

const strip = (
  rows: { depth: number; height: number; top: number }[],
  positions: number[],
  uvs: number[],
  indices: number[]
) => {
  const first = positions.length / 3;
  for (const row of rows) {
    for (let column = 0; column <= COLUMNS; column += 1) {
      const u = column / COLUMNS;
      positions.push((u - 0.5) * SHEET.width, row.height, -row.depth);
      uvs.push(u, 1 - row.top / SHEET.height);
    }
  }
  const stride = COLUMNS + 1;
  for (let row = 0; row < rows.length - 1; row += 1) {
    for (let column = 0; column < COLUMNS; column += 1) {
      const a = first + row * stride + column;
      indices.push(a, a + 1, a + stride + 1, a, a + stride + 1, a + stride);
    }
  }
};

const sheetGeometry = (front: number) => {
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  strip(
    frontPath(front).map(({ depth, height, s }) => ({
      depth,
      height,
      top: front - s,
    })),
    positions,
    uvs,
    indices
  );
  strip(backPath(front), positions, uvs, indices);
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
  geometry.setAttribute("uv", new Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
};

const random = (seed: number) => {
  let state = seed >>> 0 || 1;
  return () => {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    return (state >>> 0) / 4_294_967_296;
  };
};

export interface Paper {
  dispose: () => void;
  draw: (sheet: Sheet) => void;
  mesh: Mesh<BufferGeometry, MeshStandardMaterial>;
  print: (line: number, cell: number, glyph: Cell) => void;
  setFront: (front: number) => void;
}

export const createPaper = (): Paper => {
  const canvas = document.createElement("canvas");
  canvas.width = CANVAS_W;
  canvas.height = CANVAS_H;
  const context = canvas.getContext("2d");
  if (!context) {
    throw new Error("The sheet's canvas could not be created.");
  }
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 8;
  const material = new MeshStandardMaterial({
    map: texture,
    name: "Paper",
    roughness: 0.62,
    side: DoubleSide,
    transparent: true,
  });
  let front: number = SHEET.topMargin;
  const mesh = new Mesh(sheetGeometry(front), material);
  mesh.name = "Sheet";
  mesh.castShadow = true;
  mesh.receiveShadow = true;

  context.font = `100px ${FONT_FAMILY}`;
  const advance = context.measureText("M").width / 100;
  const pitch = SHEET.pitch * PX_PER_M;
  const size = pitch / (advance || 0.6);
  const widest = pitch * 1.1;

  const blank = () => {
    context.fillStyle = PAPER;
    context.fillRect(0, 0, CANVAS_W, CANVAS_H);
    const next = random(11);
    for (let index = 0; index < FIBRES; index += 1) {
      const shade = 0.035 * next();
      context.fillStyle = `rgb(120 110 90 / ${shade})`;
      context.fillRect(next() * CANVAS_W, next() * CANVAS_H, 1 + next() * 3, 1);
    }
  };

  const at = (line: number, cell: number) => ({
    x: (SHEET.margin + (cell + 0.5) * SHEET.pitch) * PX_PER_M,
    y: (SHEET.topMargin + line * SHEET.line) * PX_PER_M,
  });

  const setType = () => {
    context.font = `${size}px ${FONT_FAMILY}`;
    context.textAlign = "center";
    context.textBaseline = "middle";
  };

  const ink = (line: number, cell: number, char: string) => {
    const { x, y } = at(line, cell);
    const next = random(line * 131 + cell * 7 + (char.codePointAt(0) ?? 0));
    context.save();
    setType();
    context.filter = "blur(0.35px)";
    const tone = 0.78 + 0.18 * next();
    context.fillStyle = `rgb(${INK[0]} ${INK[1]} ${INK[2]} / ${tone})`;
    context.fillText(
      char,
      x + (next() - 0.5) * 0.8,
      y + (next() - 0.5) * 0.9,
      widest
    );
    context.restore();
  };

  const cover = (line: number, cell: number, char: string) => {
    const { x, y } = at(line, cell);
    context.save();
    setType();
    context.filter = "blur(0.5px)";
    context.fillStyle = COVER;
    context.strokeStyle = COVER;
    context.lineWidth = 2.4;
    context.strokeText(char, x, y, widest);
    context.fillText(char, x, y, widest);
    context.restore();
  };

  const glyph = (line: number, cell: number, { char, covered }: Cell) => {
    ink(line, cell, char);
    if (covered) {
      cover(line, cell, char);
    }
  };

  const draw = (sheet: Sheet) => {
    blank();
    for (const [line, cells] of sheet.lines.entries()) {
      for (const [cell, each] of cells.entries()) {
        for (const struck of each) {
          glyph(line, cell, struck);
        }
      }
    }
    texture.needsUpdate = true;
  };

  blank();
  texture.needsUpdate = true;

  return {
    dispose: () => {
      mesh.geometry.dispose();
      material.dispose();
      texture.dispose();
    },
    draw,
    mesh,
    print: (line, cell, struck) => {
      if (struck.covered) {
        cover(line, cell, struck.char);
      } else {
        ink(line, cell, struck.char);
      }
      texture.needsUpdate = true;
    },
    setFront: (next) => {
      if (Math.abs(next - front) < 1e-6) {
        return;
      }
      front = next;
      mesh.geometry.dispose();
      mesh.geometry = sheetGeometry(front);
    },
  };
};

export const PAPER_FONT_FAMILY = FONT_FAMILY;
