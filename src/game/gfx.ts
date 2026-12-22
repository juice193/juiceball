import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { fillFig, paintAsphalt, paintFace, sculptBrothers, sculptMascots } from "./sculpt";
import { buildPuppet } from "./puppet";
import { HumanPuppet } from "./humanoid";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import type { CourtDef } from "./content";
import { COURTS } from "./content";
import {
  BOOTH,
  DJ_SPOT,
  fitById,
  RIM,
  TWOS_COURT,
  TWOS_GATE,
  TWOS_PATH,
  TWOS_RIM,
  TWOS_SIDE,
  SKINS,
  type Anim,
  type BallId,
  type EyeId,
  type Face,
  type FitId,
  type HairId,
  type HatId,
  type Loadout,
  type MaskId,
  type MoodId,
  type StanceBook,
  type StanceId,
  type ShotId,
  type DunkId,
  dunkHold,
  type TrimId,
  STANCE_KEYS,
  clamp,
} from "./types";

const GRAD = (() => {
  const c = document.createElement("canvas");
  c.width = 4;
  c.height = 1;
  const g = c.getContext("2d")!;
  g.fillStyle = "#1c1814";
  g.fillRect(0, 0, 1, 1);
  g.fillStyle = "#6e6256";
  g.fillRect(1, 0, 1, 1);
  g.fillStyle = "#f6f1e8";
  g.fillRect(2, 0, 2, 1);
  const t = new THREE.CanvasTexture(c);
  t.magFilter = THREE.NearestFilter;
  t.minFilter = THREE.NearestFilter;
  return t;
})();

const cache = new Map<string, THREE.MeshToonMaterial>();
function mat(hex: string) {
  let m = cache.get(hex);
  if (!m) {
    m = new THREE.MeshToonMaterial({ color: new THREE.Color(hex), gradientMap: GRAD });
    cache.set(hex, m);
  }
  return m;
}

function fresh(hex: string) {
  return new THREE.MeshToonMaterial({ color: new THREE.Color(hex), gradientMap: GRAD });
}

function box(parent: THREE.Object3D, w: number, h: number, d: number, hex: string, x: number, y: number, z: number) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(hex));
  mesh.position.set(x, y, z);
  mesh.castShadow = false;
  mesh.receiveShadow = false;
  parent.add(mesh);
  return mesh;
}

type Pose = {
  hipY: number;
  hipP: number;
  hipR: number;
  hipYaw: number;
  spP: number;
  spR: number;
  spY: number;
  hdP: number;
  hdY: number;
  hdR: number;
  lAP: number;
  lAY: number;
  lAR: number;
  lF: number;
  rAP: number;
  rAY: number;
  rAR: number;
  rF: number;
  lT: number;
  lS: number;
  lTZ: number;
  rT: number;
  rS: number;
  rTZ: number;
  curl: number;
};

const ZERO: Pose = {
  hipY: 0, hipP: 0, hipR: 0, hipYaw: 0, spP: 0.08, spR: 0, spY: 0,
  hdP: 0, hdY: 0, hdR: 0,
  lAP: -0.45, lAY: 0.25, lAR: 0.15, lF: 0.4,
  rAP: -0.7, rAY: -0.15, rAR: -0.1, rF: 0.55,
  lT: 0.2, lS: 0.3, lTZ: 0, rT: 0.2, rS: 0.3, rTZ: 0, curl: 0.15,
};

export function stanceDefault(id: StanceId): Pose {
  const p = { ...ZERO };
  if (id === "clamp") {
    p.hipY = -0.04;
    p.spP = 0.1;
    p.hdP = 0.06;
    p.lAP = -1.05;
    p.lAY = 1.05;
    p.lAR = 0.08;
    p.lF = 0.42;
    p.rAP = -1.05;
    p.rAY = -1.05;
    p.rAR = -0.08;
    p.rF = 0.42;
    p.lT = 0.42;
    p.rT = 0.42;
    p.lS = 0.5;
    p.rS = 0.5;
    p.lTZ = 0.82;
    p.rTZ = -0.82;
    return p;
  }
  if (id === "dribble") {
    p.lT = 0.28;
    p.rT = 0.28;
    p.lS = 0.4;
    p.rS = 0.4;
    p.lAP = -0.35;
    p.lF = 0.35;
    p.rAP = -0.55;
    p.rAY = -0.2;
    p.rF = 0.55;
    return p;
  }
  if (id === "steal") {
    p.spP = 0.65;
    p.rAP = -1.4;
    p.lAP = -0.9;
    p.lT = 0.55;
    p.rT = 0.2;
    p.lS = 0.45;
    p.rS = 0.25;
    return p;
  }
  if (id === "block") {
    p.lAP = -2.7;
    p.rAP = -2.7;
    p.lF = 0.08;
    p.rF = 0.08;
    p.spP = -0.12;
    p.lT = 0.2;
    p.rT = 0.2;
    p.lS = 0.25;
    p.rS = 0.25;
    return p;
  }
  if (id === "taunt") {
    p.lAP = -2.4;
    p.rAP = -2.1;
    p.hdR = -0.12;
    p.lT = 0.12;
    p.rT = 0.12;
    p.lS = 0.2;
    p.rS = 0.2;
    return p;
  }
  p.lT = 0.22;
  p.rT = 0.22;
  p.lS = 0.35;
  p.rS = 0.35;
  p.lAP = -0.4;
  p.rAP = -0.45;
  return p;
}

export const JUICE_STANCES: StanceBook = {
  idle: { hipY: 0.04, hipP: 0, hipR: 0, hipYaw: 0, spP: 0.08, spR: 0, spY: 0, hdP: 0, hdY: 0, hdR: 0, lAP: -0.17, lAY: 0.25, lAR: -0.18, lF: 0.38, rAP: -0.3, rAY: -0.15, rAR: 0.15, rF: 0.55, lT: -0.3664, lS: 0.663, lTZ: -0.14, rT: -0.2896, rS: 0.582, rTZ: 0.1, curl: 0.15 },
  dribble: { hipY: 0.09, hipP: 0, hipR: 0, hipYaw: 0, spP: 0.08, spR: 0, spY: 0, hdP: 0, hdY: 0, hdR: 0, lAP: -0.03, lAY: 0.25, lAR: -0.22, lF: 0.49, rAP: -0.58, rAY: -0.2, rAR: 0.1, rF: 0.55, lT: -0.264, lS: 0.555, lTZ: -0.15, rT: -0.3024, rS: 0.5955, rTZ: 0.15, curl: 0.15 },
  clamp: { hipY: -0.14, hipP: 0, hipR: 0, hipYaw: 0, spP: 0.4, spR: 0, spY: 0, hdP: -0.5, hdY: 0, hdR: 0, lAP: -2.17, lAY: -0.5, lAR: -1.17, lF: 0.76, rAP: -1.05, rAY: -1.06, rAR: 1.68, rF: 0, lT: -1.2, lS: 1.8, lTZ: -0.15, rT: -1.16, rS: 1.5, rTZ: 0.15, curl: 0.15 },
  steal: { hipY: 0, hipP: 0, hipR: 0.03, hipYaw: -0.22, spP: 0.65, spR: 0, spY: 0, hdP: 0, hdY: 0, hdR: 0.03, lAP: -0.9, lAY: 0.25, lAR: 0.15, lF: 0.4, rAP: -1.4, rAY: -0.15, rAR: -0.1, rF: 0.55, lT: -0.328, lS: 0.6225, lTZ: -0.15, rT: -0.4304, rS: 0.7305, rTZ: 0, curl: 0.15 },
  block: { hipY: 0.01, hipP: 0, hipR: 0, hipYaw: 0, spP: -0.12, spR: 0, spY: 0, hdP: -0.18, hdY: 0, hdR: 0, lAP: -2.7, lAY: 0.25, lAR: 0.15, lF: 0.08, rAP: -2.7, rAY: -0.15, rAR: -0.1, rF: 0.08, lT: -0.3792, lS: 0.6765, lTZ: -0.15, rT: -0.4048, rS: 0.7035, rTZ: 0.15, curl: 0.15 },
  taunt: { hipY: 0.07, hipP: 0, hipR: 0, hipYaw: 0, spP: 0.08, spR: 0, spY: 0, hdP: 0, hdY: 0, hdR: -0.12, lAP: -0.02, lAY: 0.25, lAR: -0.21, lF: 0.4, rAP: -1.82, rAY: -0.15, rAR: 0.07, rF: 0, lT: -0.3536, lS: 0.6495, lTZ: 0, rT: -0.4176, rS: 0.717, rTZ: 0, curl: 0.15 },
};

const stanceBook: Partial<Record<StanceId, Pose>> = {};
let stancePreview: { id: StanceId; pose: Pose } | null = null;

function poseFromTune(id: StanceId, tune: StanceBook[StanceId]): Pose {
  const p = stanceDefault(id);
  if (!tune) return p;
  for (const key of STANCE_KEYS) {
    const n = tune[key];
    if (typeof n === "number" && Number.isFinite(n)) p[key] = n;
  }
  return p;
}

export function setStanceBook(raw: StanceBook) {
  const ids: StanceId[] = ["idle", "dribble", "clamp", "steal", "block", "taunt"];
  for (const id of ids) {
    delete stanceBook[id];
    if (raw[id]) stanceBook[id] = poseFromTune(id, raw[id]);
  }
}

export function previewStance(id: StanceId | null, pose?: Pose) {
  stancePreview = id && pose ? { id, pose: { ...pose } } : null;
}

export function stanceNow(id: StanceId): Pose {
  return stanceBook[id] ? { ...stanceBook[id]! } : stanceDefault(id);
}

function useStance(id: StanceId): Pose | null {
  if (stancePreview?.id === id) return { ...stancePreview.pose };
  if (stanceBook[id]) return { ...stanceBook[id]! };
  return null;
}

export function nudgeStance(pose: Pose, grip: string, dx: number, dy: number): Pose {
  const p = { ...pose };
  const v = dy * 0.007;
  const h = dx * 0.006;
  if (grip === "hips" || grip === "crouch") {
    const deep = grip === "crouch" ? 1.25 : 1;
    const bend = dy * 0.005 * deep;
    p.lT = clamp(p.lT - bend, -1.05, 0.5);
    p.rT = clamp(p.rT - bend, -1.05, 0.5);
    p.lS = clamp(0.55 - p.lT, 0.08, 1.7);
    p.rS = clamp(0.55 - p.rT, 0.08, 1.7);
    const flex = Math.max(0, 0.22 - (p.lT + p.rT) * 0.5);
    p.hipY = clamp(0.02 - flex * 0.26, -0.32, 0.08);
    p.spP = clamp(0.08 + flex * 0.12, 0.02, 0.35);
    p.lTZ = clamp(p.lTZ + h * 0.25, -0.05, 0.55);
    p.rTZ = clamp(p.rTZ - h * 0.25, -0.55, 0.05);
  } else if (grip === "lelbow") {
    p.lF = clamp(p.lF + v * 1.4, 0, 2.2);
    p.lAR = clamp(p.lAR + h * 1.3, -1.7, 0.85);
    p.lAP = clamp(p.lAP + v * 0.25, -2.6, 1.2);
  } else if (grip === "relbow") {
    p.rF = clamp(p.rF + v * 1.4, 0, 2.2);
    p.rAR = clamp(p.rAR + h * 1.3, -0.85, 1.7);
    p.rAP = clamp(p.rAP + v * 0.25, -2.6, 1.2);
  } else if (grip === "lhand") {
    p.lAR = clamp(p.lAR + h * 1.8, -1.75, 0.9);
    p.lAY = clamp(p.lAY - h * 0.4, -1.3, 1.6);
    p.lAP = clamp(p.lAP + v, -2.6, 1.2);
  } else if (grip === "rhand") {
    p.rAR = clamp(p.rAR + h * 1.8, -0.9, 1.75);
    p.rAY = clamp(p.rAY - h * 0.4, -1.6, 1.3);
    p.rAP = clamp(p.rAP + v, -2.6, 1.2);
  } else if (grip === "lknee") {
    p.lT = clamp(p.lT - v * 0.85, -1.05, 0.5);
    p.lS = clamp(0.55 - p.lT, 0.08, 1.7);
    p.lTZ = clamp(p.lTZ - h * 0.4, -0.1, 0.7);
    const flex = Math.max(0, 0.22 - p.lT);
    p.hipY = clamp(Math.min(p.hipY, 0.02 - flex * 0.22), -0.32, 0.08);
  } else if (grip === "rknee") {
    p.rT = clamp(p.rT - v * 0.85, -1.05, 0.5);
    p.rS = clamp(0.55 - p.rT, 0.08, 1.7);
    p.rTZ = clamp(p.rTZ - h * 0.4, -0.7, 0.1);
    const flex = Math.max(0, 0.22 - p.rT);
    p.hipY = clamp(Math.min(p.hipY, 0.02 - flex * 0.22), -0.32, 0.08);
  } else if (grip === "lfoot") {
    p.lTZ = clamp(p.lTZ - h * 0.7, -0.1, 0.7);
  } else if (grip === "rfoot") {
    p.rTZ = clamp(p.rTZ - h * 0.7, -0.7, 0.1);
  } else if (grip === "head") {
    p.hdP = clamp(p.hdP + v * 0.7, -0.7, 0.7);
    p.hdY = clamp(p.hdY - h, -0.8, 0.8);
  }
  return p;
}

function clamp01(v: number) {
  return Math.max(0, Math.min(1, v));
}

let jumpshot: ShotId = "set";
let dunkForm: DunkId = "two";

export function setJumpshot(id: ShotId) {
  jumpshot = id;
}

export function setDunk(id: DunkId) {
  dunkForm = id;
}

export function dunkNow() {
  return dunkForm;
}

function shotPose(id: ShotId, t: number): Pose {
  const p = { ...ZERO };
  const u = clamp01(t / 0.72);
  p.lT = 0.4 * (1 - u);
  p.rT = 0.4 * (1 - u);
  p.lS = 0.5 * (1 - u);
  p.rS = 0.5 * (1 - u);
  p.lAP = -0.55 - 1.9 * u;
  p.rAP = -0.65 - 2.05 * u;
  p.lF = 0.62 * (1 - u) + 0.1;
  p.rF = 0.55 * (1 - u) + 0.1;
  p.spP = -0.14 * u;
  p.hdP = -0.16 * u;
  p.hipY = Math.sin(u * Math.PI) * 0.07;
  if (id === "flow") {
    const s = clamp01(t / 0.42);
    p.lAP = -0.35 - 2.35 * s;
    p.rAP = -0.35 - 2.45 * s;
    p.lF = 0.75 * (1 - s);
    p.rF = 0.7 * (1 - s);
    p.lT = 0.75 * (1 - s);
    p.rT = 0.75 * (1 - s);
    p.lS = 0.8 * (1 - s);
    p.rS = 0.8 * (1 - s);
    p.hipY = Math.sin(s * Math.PI) * 0.04;
    p.spP = -0.06 * s;
  } else if (id === "high") {
    p.lAP = -2.95 * u;
    p.rAP = -3 * u;
    p.lF = 0.08;
    p.rF = 0.06;
    p.spP = -0.38 * u;
    p.hdP = -0.42 * u;
    p.hipY = Math.sin(u * Math.PI) * 0.18;
    p.lT = 0.15 * (1 - u);
    p.rT = 0.15 * (1 - u);
  } else if (id === "step") {
    p.hipYaw = 0.5 * u;
    p.lT = 0.95 * (1 - u);
    p.rT = -0.4 * u;
    p.lS = 0.7 * (1 - u);
    p.rS = 0.15;
    p.lAP = -1.15 * u;
    p.rAP = -2.45 * u;
    p.spY = 0.28 * u;
    p.hipR = 0.12 * u;
  } else if (id === "lean") {
    p.spP = 0.58 * u;
    p.hdP = 0.32 * u;
    p.hipR = -0.24 * u;
    p.lAP = -1.55 * u;
    p.rAP = -2.25 * u;
    p.lT = 0.18;
    p.rT = -0.6 * u;
    p.rS = 0.2;
    p.hipY = 0.02;
  } else if (id === "hop") {
    const hop = Math.sin(clamp01(u * 1.15) * Math.PI);
    p.hipY = hop * 0.22;
    p.lT = 0.9 * hop;
    p.rT = 0.9 * hop;
    p.lS = hop;
    p.rS = hop;
    p.lAP = -2.15 * u;
    p.rAP = -2.25 * u;
    p.lF = 0.2;
    p.rF = 0.18;
  } else if (id === "push") {
    p.rAP = -2.75 * u;
    p.rF = 0.12;
    p.rAY = -0.25;
    p.lAP = -1.05 * u;
    p.lF = 0.72;
    p.lAY = 0.45;
    p.spP = -0.06 * u;
    p.lT = 0.2 * (1 - u);
    p.rT = 0.35 * (1 - u);
  } else if (id === "rhythm") {
    const hold = u < 0.48 ? (u / 0.48) * 0.5 : 0.5 + ((u - 0.48) / 0.52) * 0.5;
    p.lAP = -2.35 * hold;
    p.rAP = -2.5 * hold;
    p.lF = u < 0.48 ? 0.85 : 0.12;
    p.rF = u < 0.48 ? 0.8 : 0.1;
    p.hipY = u < 0.48 ? -0.02 : Math.sin((u - 0.48) * Math.PI) * 0.08;
    p.lT = u < 0.48 ? 0.45 : 0.1;
    p.rT = u < 0.48 ? 0.45 : 0.1;
  } else if (id === "sling") {
    const s = clamp01(t / 0.55);
    const whip = s < 0.38 ? 0 : (s - 0.38) / 0.62;
    p.rAP = s < 0.38 ? -0.15 : -2.85 * whip;
    p.lAP = s < 0.38 ? -0.25 : -1.35;
    p.rF = s < 0.38 ? 1.35 : 0.08;
    p.lF = s < 0.38 ? 0.9 : 0.35;
    p.spP = s < 0.38 ? 0.28 : -0.22;
    p.lT = 0.45 * (1 - s);
    p.rT = 0.12;
    p.hdP = s < 0.38 ? 0.1 : -0.3;
  } else if (id === "statue") {
    p.hipY = 0;
    p.lT = 0.12;
    p.rT = 0.12;
    p.lS = 0.18;
    p.rS = 0.18;
    p.lAP = -2.7 * u;
    p.rAP = -2.8 * u;
    p.lF = 0.06;
    p.rF = 0.05;
    p.spP = -0.04;
    p.hdP = -0.12 * u;
  }
  return p;
}

function holdArm(p: Pose, hand: number, pitch: number, fore: number) {
  p.lAP = -0.22;
  p.lAY = 0.16;
  p.lAR = 0.08;
  p.lF = 0.16;
  p.rAP = -0.22;
  p.rAY = -0.1;
  p.rAR = -0.06;
  p.rF = 0.16;
  if (hand < 0) {
    p.lAP = pitch;
    p.lF = fore;
  } else {
    p.rAP = pitch;
    p.rF = fore;
  }
}

function dunkPose(id: DunkId, t: number): Pose {
  const p = { ...ZERO };
  const g = Math.min(1, t / 0.39);
  const down = Math.min(1, Math.max(0, (t - 0.46) / 0.28));
  p.lT = id === "statue" ? 0.1 : 0.12 + g * 0.4;
  p.rT = p.lT;
  p.lS = 0.22;
  p.rS = 0.22;
  p.hdP = -0.06;
  if (id === "two") {
    p.lAP = -0.65 - g * 2.03;
    p.rAP = -0.65 - g * 2.03;
    p.lF = 0.9 * (1 - g) + 0.08;
    p.rF = 0.9 * (1 - g) + 0.08;
    p.lAR = 0.12 + g * 0.22;
    p.rAR = -0.12 - g * 0.22;
    p.spP = 0.06 * (1 - g);
  } else if (id === "hammer") {
    if (g < 0.36) {
      p.rAP = 0.2;
      p.rF = 1.3;
      p.rAR = 0.4;
      p.rAY = -0.2;
    } else {
      const k = (g - 0.36) / 0.64;
      p.rAP = 0.2 - k * 2.88;
      p.rF = 1.3 * (1 - k) + 0.06;
      p.rAR = 0.4 * (1 - k);
    }
    p.lAP = -0.7;
    p.lAR = -1.05;
    p.lF = 0.2;
  } else if (id === "south") {
    if (g < 0.36) {
      p.lAP = 0.2;
      p.lF = 1.3;
      p.lAR = -0.4;
      p.lAY = 0.2;
    } else {
      const k = (g - 0.36) / 0.64;
      p.lAP = 0.2 - k * 2.88;
      p.lF = 1.3 * (1 - k) + 0.06;
      p.lAR = -0.4 * (1 - k);
    }
    p.rAP = -0.7;
    p.rAR = 1.05;
    p.rF = 0.2;
  } else if (id === "hawk") {
    if (g < 0.58) {
      const k = g / 0.58;
      p.rAP = 0.35 + k * 1.05;
      p.rF = 0.28;
      p.rAR = 0.1;
      p.spP = 0.16;
      p.hdP = 0.28;
    } else {
      const k = (g - 0.58) / 0.42;
      p.rAP = 1.4 - k * 4.08;
      p.rF = 0.28 * (1 - k) + 0.06;
      p.hdP = 0.28 * (1 - k) - 0.12 * k;
      p.spP = 0.16 * (1 - k);
    }
    p.lAP = -0.85;
    p.lAR = -0.9;
    p.lF = 0.22;
  } else if (id === "mill") {
    const spin = Math.min(1, g / 0.78);
    p.rAP = -0.15 - spin * 8.8;
    p.rF = 0.06;
    p.rAR = Math.sin(spin * Math.PI) * 1.25;
    p.lAP = -0.45;
    p.lAR = -0.7;
    p.lF = 0.15;
    p.spR = Math.sin(spin * Math.PI) * 0.12;
  } else if (id === "statue") {
    p.lAP = -2.62;
    p.rAP = -2.62;
    p.lF = 0.06;
    p.rF = 0.06;
    p.lAR = 0.24;
    p.rAR = -0.24;
    p.lT = 0.08;
    p.rT = 0.08;
    p.spP = -0.04;
    p.hdP = -0.12;
  } else if (id === "cock") {
    if (g < 0.64) {
      p.rAP = 0.85;
      p.rF = 1.1;
      p.rAY = -0.4;
      p.rAR = 0.2;
      p.hdY = -0.25;
    } else {
      const k = (g - 0.64) / 0.36;
      p.rAP = 0.85 - k * 3.53;
      p.rF = 1.1 * (1 - k) + 0.06;
      p.rAY = -0.4 * (1 - k);
      p.hdY = -0.25 * (1 - k);
    }
    p.lAP = -0.55;
    p.lAR = -0.85;
    p.lF = 0.3;
  } else if (id === "wave") {
    p.rAP = -1.35 - g * 1.33;
    p.rAR = 0.2;
    const pump = g < 0.72 ? Math.sin((g / 0.72) * Math.PI * 2) * 0.75 : 0;
    p.rF = 0.12 + Math.max(0, pump);
    p.lAP = -0.3;
    p.lAY = 1.05;
    p.lAR = -0.4;
    p.lF = 0.15;
  } else if (id === "sweep") {
    if (g < 0.4) {
      const k = g / 0.4;
      p.lAP = -0.55 - k * 0.7;
      p.lAY = 1.15;
      p.lAR = 0.35;
      p.lF = 0.4;
      p.rAP = -0.25;
      p.rF = 0.35;
      p.spY = 0.4;
      p.hdY = 0.3;
    } else {
      const k = (g - 0.4) / 0.6;
      p.rAP = -0.45 - k * 2.23;
      p.rF = 0.45 * (1 - k) + 0.06;
      p.rAR = 0.15 * (1 - k);
      p.lAP = -1.15 * (1 - k) - 0.4 * k;
      p.lAY = 1.15 * (1 - k);
      p.lF = 0.4 * (1 - k) + 0.15;
      p.spY = 0.4 * (1 - k);
      p.hdY = 0.3 * (1 - k);
    }
  } else if (id === "clutch") {
    let pitch = -0.7;
    let bend = 0.45;
    if (g < 0.32) {
      const k = g / 0.32;
      pitch = -0.65 - k * 1.55;
      bend = 0.55 * (1 - k) + 0.12;
    } else if (g < 0.6) {
      const k = (g - 0.32) / 0.28;
      pitch = -2.2 + k * 1.4;
      bend = 0.12 + k * 1.05;
    } else {
      const k = (g - 0.6) / 0.4;
      pitch = -0.8 - k * 1.88;
      bend = 1.17 * (1 - k) + 0.06;
    }
    p.lAP = pitch;
    p.rAP = pitch;
    p.lF = bend;
    p.rF = bend;
    p.lAR = 0.26;
    p.rAR = -0.26;
  } else {
    if (g < 0.46) {
      const rock = Math.sin((g / 0.46) * Math.PI * 2) * 0.28;
      p.lAP = -0.32;
      p.rAP = -0.32;
      p.lF = 1.28;
      p.rF = 1.28;
      p.lAY = 0.4 + rock;
      p.rAY = -0.4 + rock;
      p.spP = 0.18;
      p.hipYaw = rock;
      p.hdP = 0.12;
    } else {
      const k = (g - 0.46) / 0.54;
      p.lAP = -0.32 - k * 2.36;
      p.rAP = -0.32 - k * 2.36;
      p.lF = 1.28 * (1 - k) + 0.06;
      p.rF = 1.28 * (1 - k) + 0.06;
      p.lAR = 0.28 * k;
      p.rAR = -0.28 * k;
      p.spP = 0.18 * (1 - k);
    }
  }
  if (down > 0 && id !== "statue" && id !== "mill") {
    const ease = (v: number, to: number) => v * (1 - down) + to * down;
    p.lAP = ease(p.lAP, -0.7);
    p.rAP = ease(p.rAP, -0.7);
    p.lF = ease(p.lF, 0.35);
    p.rF = ease(p.rF, 0.35);
    p.lAR = ease(p.lAR, 0);
    p.rAR = ease(p.rAR, 0);
  }
  return p;
}

export function dunkHands(id: DunkId, t: number): "l" | "r" | "both" {
  if (id === "hammer" || id === "hawk" || id === "mill" || id === "cock" || id === "wave") return "r";
  if (id === "south") return "l";
  if (id === "sweep") return t < 0.16 ? "l" : "r";
  return "both";
}

const palmA = new THREE.Vector3();
const palmB = new THREE.Vector3();
const palmQ = new THREE.Quaternion();
const palmNudge = new THREE.Vector3();

function palmSpot(arm: THREE.Object3D, out: THREE.Vector3) {
  const palm = arm.getObjectByName("Palm");
  if (!palm) return false;
  palm.updateWorldMatrix(true, false);
  palm.getWorldPosition(out);
  palm.getWorldQuaternion(palmQ);
  palmNudge.set(0, -0.15, 0.03).applyQuaternion(palmQ);
  out.add(palmNudge);
  return true;
}

function ballInHand(rig: Rig, which: "l" | "r" | "both") {
  const human = rig.root.userData.human as HumanPuppet | undefined;
  if (human?.root.visible) {
    rig.root.updateWorldMatrix(true, true);
    return human.palm(which, palmA) ? palmA : null;
  }
  rig.root.updateWorldMatrix(true, true);
  if (which === "both") {
    const a = palmSpot(rig.lArm, palmA);
    const b = palmSpot(rig.rArm, palmB);
    if (!a || !b) return null;
    palmA.add(palmB).multiplyScalar(0.5);
    return palmA;
  }
  const arm = which === "l" ? rig.lArm : rig.rArm;
  return palmSpot(arm, palmA) ? palmA : null;
}

function poseFor(anim: Anim, t: number, hand = 1, dribbling = false, shot: ShotId | null = null, dunk: DunkId | null = null): Pose {
  const p = { ...ZERO };
  const bob = Math.abs(Math.sin(t * 8));
  const stanceAnim: StanceId | null =
    anim === "idle" ? "idle" :
    anim === "dribble" ? "dribble" :
    anim === "clamp" ? "clamp" :
    anim === "steal" ? "steal" :
    anim === "block" || anim === "goaltend" ? "block" :
    anim === "taunt" || anim === "celebrate" ? "taunt" :
    null;
  if (stanceAnim) {
    const custom = useStance(stanceAnim);
    if (custom) return custom;
  }
  if (anim === "hero") {
    p.hipP = 0.12;
    p.hdY = -0.2;
    p.rT = -0.5;
    p.rS = 0.65;
    p.lAP = -0.4;
    p.lAY = 0.5;
    p.rAP = -1.15;
    p.rF = 0.25;
    return p;
  }
  if (anim === "idle" || anim === "dribble" || anim === "catch") {
    const custom = anim === "idle" ? useStance("idle") : null;
    if (custom) return custom;
    p.hipY = bob * 0.03;
    p.lT = 0.22;
    p.rT = 0.22;
    p.lS = 0.35;
    p.rS = 0.35;
    if (dribbling || anim === "dribble") holdArm(p, hand, -0.38 - bob * 0.14, 0.46);
    else {
      p.lAP = -0.4;
      p.rAP = -0.45;
    }
    return p;
  }
  if (anim === "walk" || anim === "run" || anim === "sprint") {
    const planted = dribbling ? useStance("dribble") ?? useStance("idle") : useStance("idle");
    const base = { ...(planted ?? stanceDefault(dribbling ? "dribble" : "idle")) };
    const fast = anim === "sprint" ? 1 : anim === "run" ? 0.7 : 0.38;
    const f = anim === "sprint" ? 8.2 : anim === "run" ? 6.8 : 5.1;
    const s = Math.sin(t * f);
    const swing = 0.2 + fast * 0.26;
    const lift = 0.2 + fast * 0.34;
    base.lT = clamp(base.lT - s * swing, -1.05, 0.05);
    base.rT = clamp(base.rT + s * swing, -1.05, 0.05);
    base.lS = clamp(base.lS + Math.max(0, -s) * lift - Math.max(0, s) * 0.16, 0.12, 1.45);
    base.rS = clamp(base.rS + Math.max(0, s) * lift - Math.max(0, -s) * 0.16, 0.12, 1.45);
    base.hipY = base.hipY + Math.abs(Math.sin(t * f * 2)) * (0.015 + fast * 0.02);
    base.spP = base.spP + fast * 0.08;
    base.hipYaw = (base.hipYaw ?? 0) + s * (0.05 + fast * 0.04);
    const arm = 0.14 + fast * 0.18;
    if (dribbling) {
      const bob = Math.abs(Math.sin(t * f * 2));
      if (hand < 0) {
        base.lAP -= bob * 0.1;
        base.lF += bob * 0.06;
        base.rAP = clamp(base.rAP - s * arm, -1.35, 0.15);
      } else {
        base.rAP -= bob * 0.1;
        base.rF += bob * 0.06;
        base.lAP = clamp(base.lAP + s * arm, -1.35, 0.15);
      }
    } else {
      base.lAP = clamp(base.lAP + s * arm, -1.35, 0.15);
      base.rAP = clamp(base.rAP - s * arm, -1.35, 0.15);
    }
    return base;
  }
  if (anim === "spin") {
    p.hipYaw = Math.sin(t * 9) * 0.45;
    p.spP = 0.32;
    p.lT = 0.4;
    p.rT = -0.2;
    p.lS = 0.35;
    p.rS = 0.2;
    holdArm(p, hand, -1.05, 0.45);
    return p;
  }
  if (anim === "behind") {
    const u = clamp01(t / 0.52);
    const back = Math.sin(u * Math.PI);
    p.spY = back * 0.9;
    p.hipYaw = back * 0.45;
    holdArm(p, hand, -0.4 + back * 2.1, 0.35);
    p.lT = 0.3;
    p.rT = 0.25;
    return p;
  }
  if (anim === "heezy") {
    const u = clamp01(t / 0.78);
    const out = u < 0.42 ? u / 0.42 : Math.max(0, 1 - (u - 0.42) / 0.5);
    holdArm(p, hand, -0.45 - out * 1.7, 0.2);
    p.spP = 0.15 + out * 0.2;
    return p;
  }
  if (anim === "crossover") {
    const s = Math.sin(t * 16);
    p.hipYaw = s * 0.18;
    holdArm(p, s >= 0 ? 1 : -1, -1.05, 0.42);
    p.lT = 0.2;
    p.rT = 0.18;
    return p;
  }
  if (anim === "euro" || anim === "hesitation") {
    const s = Math.sin(t * 14);
    p.hipYaw = s * 0.25;
    holdArm(p, hand, -0.4 - bob * 1.1, 0.3);
    p.lT = 0.25 + Math.max(0, s) * 0.35;
    p.rT = 0.25 + Math.max(0, -s) * 0.35;
    if (anim === "euro") {
      p.lT = t < 0.2 ? 0.85 : -0.15;
      p.rT = t < 0.2 ? -0.15 : 0.9;
    }
    return p;
  }
  if (anim === "jelly") {
    const u = Math.min(1, t / 0.7);
    const ext = u < 0.28 ? u / 0.28 : 1;
    p.rAP = -0.35 - ext * 2.45;
    p.rF = 0.55 * (1 - ext) + 0.08;
    p.rAY = -0.42;
    p.rAR = -0.2;
    p.lAP = -0.7;
    p.lAY = 0.7;
    p.lF = 0.45;
    p.spP = -0.16 * ext;
    p.hdP = -0.2 * ext;
    p.lT = 0.4;
    p.rT = -0.2 * ext;
    p.lS = 0.4;
    p.rS = 0.15;
    return p;
  }
  if (anim === "jumper" || anim === "splash" || anim === "layup" || anim === "fade") {
    if (anim === "jumper" && shot) return shotPose(shot, t);
    const u = Math.min(1, t * 1.8);
    p.hipY = Math.sin(u * Math.PI) * 0.12;
    p.lT = 0.55 * (1 - u);
    p.rT = 0.55 * (1 - u);
    p.lS = 0.7 * (1 - u);
    p.rS = 0.7 * (1 - u);
    p.lAP = -2.5 * u;
    p.rAP = -2.6 * u;
    p.lF = 0.15;
    p.rF = 0.2;
    p.spP = -0.2 * u;
    p.hdP = -0.25 * u;
    if (anim === "layup") {
      p.rAP = -1.5 * u;
      p.lAP = -0.4;
      p.lT = 1.05 * u;
      p.rT = -0.35 * u;
    }
    if (anim === "splash") p.hdY = -0.35;
    if (anim === "fade") {
      p.spP = -0.72;
      p.hdP = -0.55;
      p.lT = 0.15;
      p.rT = -0.7;
      p.rS = 0.2;
      p.hipR = -0.18;
    }
    return p;
  }
  if (anim === "flip") {
    const u = clamp01(t / 0.98);
    const arm = Math.min(1, u / 0.45);
    p.hipP = u < 0.58 ? (u / 0.58) * Math.PI * 2 : 0;
    p.lAP = -0.55 - arm * 1.65;
    p.rAP = -0.55 - arm * 1.65;
    p.lAR = 0.45 * arm;
    p.rAR = -0.45 * arm;
    p.lF = 0.35;
    p.rF = 0.35;
    p.lT = 0.45 * arm;
    p.rT = 0.4 * arm;
    p.lS = 0.3;
    p.rS = 0.28;
    p.spP = -0.05;
    p.hdP = -0.08 * arm;
    return p;
  }
  if (anim === "selfoop") {
    const u = Math.min(1, t / 0.85);
    p.rAP = u < 0.5 ? -2.9 : -2.3;
    p.lAP = u < 0.5 ? -0.5 : -2.5;
    p.rF = 0.1;
    p.lT = 0.45;
    p.rT = u < 0.4 ? 0.85 : -0.25;
    p.spP = -0.2;
    return p;
  }
  if (anim === "dunk" || anim === "poster" || anim === "hawk" || anim === "mill" || anim === "cradle") {
    if (anim === "dunk" && dunk) return dunkPose(dunk, t);
    const u = Math.min(1, t / 0.78);
    const arm = Math.min(1, u / 0.5);
    p.lAP = -0.55 - arm * 1.65;
    p.rAP = -0.55 - arm * 1.65;
    p.lAR = 0.45 * arm;
    p.rAR = -0.45 * arm;
    p.lF = 0.35;
    p.rF = 0.35;
    p.lT = 0.45 * arm;
    p.rT = 0.4 * arm;
    p.lS = 0.3;
    p.rS = 0.28;
    p.spP = -0.05;
    p.hdP = -0.08 * arm;
    if (anim === "mill" && arm < 0.55) {
      p.rAP = -0.4 - arm * 5;
      p.rAR = 0.2;
    }
    if (anim === "hawk") {
      const cock = arm < 0.42 ? 1 - arm / 0.42 : 0;
      p.rAP = -2.5 + cock * 3.3;
      p.rF = 0.2 + cock * 0.7;
      p.spP = -0.05 + cock * 0.45;
      p.hdP = -0.08 + cock * 0.35;
    }
    if (anim === "cradle") {
      p.hipYaw = 1.15;
      p.spP = 0.55;
      p.lAP = -2.4;
      p.rAP = 0.35;
      p.rF = 1.1;
      p.lT = 0.35;
      p.rT = 1.15;
      p.rS = 1.05;
      p.hdP = 0.35;
    }
    return p;
  }
  if (anim === "reverse") {
    p.hipYaw = 2.2;
    p.spY = 1.4;
    p.rAP = -2.4;
    p.lAP = -1.2;
    p.rAY = 0.6;
    p.hdY = 0.8;
    p.lT = 0.4;
    p.rT = 0.9;
    return p;
  }
  if (anim === "ascension") {
    const u = Math.min(1, t / 0.9);
    p.spP = -0.7 * u;
    p.hdP = -0.4;
    p.lAP = -1.5;
    p.rAP = -2.9;
    p.lT = -0.2;
    p.rT = 0.15;
    p.hipY = 0.08;
    return p;
  }
  if (anim === "crown") {
    const s = Math.sin(t * 6);
    p.lAP = -2.2;
    p.rAP = -2.2;
    p.lAY = 0.8;
    p.rAY = -0.8;
    p.spP = -0.15;
    p.hdP = -0.35;
    p.hipR = s * 0.08;
    p.lT = 1.05;
    p.rT = 0.95;
    p.lS = 1.2;
    p.rS = 1.15;
    return p;
  }
  if (anim === "whirl") {
    const u = clamp01(t / 0.4);
    p.hipYaw = u * Math.PI * 4;
    p.spY = u * 2.2;
    p.rAP = -2.55;
    p.lAP = -0.7;
    p.lT = 0.95;
    p.rT = -0.45;
    p.hdY = u * 3;
    return p;
  }
  if (anim === "apex") {
    const u = clamp01(t / 0.8);
    const gather = u < 0.42 ? u / 0.42 : 1;
    p.lAP = -1.7 - gather * 1.15;
    p.rAP = -1.7 - gather * 1.2;
    p.lAY = 1.05 * (1 - gather);
    p.rAY = -1.05 * (1 - gather);
    p.lF = 0.25 + gather * 1.05;
    p.rF = 0.25 + gather * 1.05;
    p.spP = -0.42;
    p.hdP = -0.62;
    p.lT = 0.15;
    p.rT = 0.12;
    return p;
  }
  if (anim === "slip") {
    const u = clamp01(t / 0.85);
    if (u < 0.62) {
      p.hipY = -0.4;
      p.spP = 1.25;
      p.hipYaw = u * Math.PI * 4;
      p.lT = 1.2;
      p.rT = 0.4;
      p.lAP = 0.4;
      p.rAP = 0.25;
      p.hdP = 0.45;
    } else {
      p.hipY = 0.04;
      p.spP = 0.28;
      p.lT = -0.35;
      p.rT = 0.85;
      p.lAP = -1.25;
      p.rAP = -0.7;
    }
    return p;
  }
  if (anim === "block" || anim === "goaltend") {
    p.lAP = -2.8;
    p.rAP = -2.8;
    p.lF = 0.05;
    p.rF = 0.05;
    p.spP = -0.15;
    return p;
  }
  if (anim === "steal") {
    p.spP = 0.65;
    p.rAP = -1.4;
    p.lAP = -0.9;
    p.lT = 0.55;
    return p;
  }
  if (anim === "clamp") {
    const custom = useStance("clamp");
    if (custom) return custom;
    const up = Math.pow(Math.max(0, Math.sin(t * 1.45)), 0.6);
    p.hipY = -0.04;
    p.spP = 0.1;
    p.hdP = 0.06;
    p.lAP = -1.05 - up * 1.25;
    p.lAY = 1.05 - up * 0.55;
    p.lAR = 0.08;
    p.lF = 0.42 - up * 0.16;
    p.rAP = -1.05;
    p.rAY = -1.05;
    p.rAR = -0.08;
    p.rF = 0.42;
    p.lT = 0.42;
    p.rT = 0.42;
    p.lS = 0.5;
    p.rS = 0.5;
    p.lTZ = 0.82;
    p.rTZ = -0.82;
    p.curl = 0.15;
    return p;
  }
  if (anim === "pass") {
    p.rAP = -1.35;
    p.rF = 0.15;
    p.lAP = -0.4;
    p.spY = 0.25;
    return p;
  }
  if (anim === "stumble") {
    p.spP = 0.85;
    p.hdP = 0.5;
    p.lAP = 0.8;
    p.rAP = 1.1;
    p.hipR = 0.35;
    return p;
  }
  if (anim === "celebrate" || anim === "taunt") {
    const s = Math.sin(t * 8);
    p.lAP = -2.4;
    p.rAP = -2.1 + s * 0.25;
    p.hipR = s * 0.1;
    p.hdR = -0.12;
    return p;
  }
  if (anim === "sulk") {
    p.spP = 0.5;
    p.hdP = 0.4;
    p.lAP = -0.2;
    p.rAP = -0.2;
    return p;
  }
  return p;
}

export type FigLook = {
  fit: FitId;
  skin: number;
  name: string;
  chain: boolean;
  phones: boolean;
  wrist: boolean;
  hat: HatId;
  hair: HairId;
  eyes: EyeId;
  goggles: boolean;
  sleeve: boolean;
  backpack: boolean;
  shellpack: boolean;
  socks?: boolean;
  halo?: boolean;
  tail?: boolean;
  mask: MaskId;
  mood: MoodId;
  height: number;
  bulk: number;
  rival: boolean;
  mark: string;
};

export type FigSnap = {
  x: number;
  y: number;
  z: number;
  yaw: number;
  anim: Anim;
  animT: number;
  face: Face;
  hide: boolean;
  drag: boolean;
  reach?: number;
  form?: DunkId | null;
  possess?: boolean;
};

type Rig = {
  root: THREE.Group;
  hip: THREE.Group;
  spine: THREE.Group;
  head: THREE.Group;
  facePlane: THREE.Mesh;
  lArm: THREE.Group;
  lFore: THREE.Group;
  rArm: THREE.Group;
  rFore: THREE.Group;
  lThigh: THREE.Group;
  lShin: THREE.Group;
  rThigh: THREE.Group;
  rShin: THREE.Group;
  fingers: THREE.Object3D[];
  pose: Pose;
  mood: MoodId;
  eyes: EyeId;
  height: number;
};

function makeLabel(text: string) {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 64;
  const g = c.getContext("2d")!;
  g.clearRect(0, 0, 256, 64);
  g.fillStyle = "#141210";
  g.fillRect(20, 8, 216, 48);
  g.strokeStyle = "#ff7a18";
  g.lineWidth = 4;
  g.strokeRect(20, 8, 216, 48);
  g.fillStyle = "#f4efe4";
  g.font = "700 28px sans-serif";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText(text.slice(0, 12), 128, 34);
  const tex = new THREE.CanvasTexture(c);
  const spr = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true }));
  spr.scale.set(1.4, 0.35, 1);
  spr.position.set(0, 2.25, 0);
  return spr;
}

function buildFig(look: FigLook): Rig {
  if (look.mark !== "demon") {
    const rig = buildPuppet(look);
    if (rig.head.userData.halo) rig.root.userData.halo = rig.head.userData.halo;
    if (rig.spine.userData.tail) rig.root.userData.tail = rig.spine.userData.tail;
    return rig;
  }
  const fit = fitById(look.fit);
  const skin = look.mark === "demon" ? "#d5d3cf" : SKINS[look.skin % SKINS.length];
  const root = new THREE.Group();
  root.scale.set(1, look.height, 1);
  const hip = new THREE.Group();
  hip.position.y = 0.98;
  root.add(hip);
  const spine = new THREE.Group();
  hip.add(spine);
  const head = new THREE.Group();
  head.position.y = 0.58;
  spine.add(head);
  const dressed = fillFig(hip, spine, head, {
    fit,
    skin,
    bulk: look.bulk,
    chain: look.chain,
    wrist: look.wrist,
    backpack: look.backpack,
    shellpack: look.shellpack,
    phones: look.phones,
    goggles: look.goggles,
    sleeve: look.sleeve,
    mask: look.mask,
    eyes: look.eyes,
    mood: look.mood,
    hair: look.hair,
    hat: look.hat,
    rival: look.rival,
    mark: look.mark,
  });
  root.add(makeLabel(look.name));
  if (head.userData.halo) root.userData.halo = head.userData.halo;
  if (spine.userData.tail) root.userData.tail = spine.userData.tail;
  return {
    root, hip, spine, head, ...dressed,
    pose: { ...ZERO },
    mood: look.mark === "demon" ? ("demon" as MoodId) : look.mood,
    eyes: look.eyes,
    height: look.height,
  };
}

function applyPose(r: Rig, target: Pose, face: Face, dt: number) {
  const p = r.pose;
  (Object.keys(target) as (keyof Pose)[]).forEach((key) => {
    if ((key === "hipP" || key === "hipYaw") && Math.abs(target[key] - p[key]) > Math.PI) {
      p[key] = target[key];
      return;
    }
    const gap = Math.abs(target[key] - p[key]);
    const arm = key === "lAP" || key === "rAP" || key === "lAR" || key === "rAR" || key === "lF" || key === "rF";
    const k = 1 - Math.exp(-(arm && gap > 0.7 ? 34 : 14) * dt);
    p[key] += (target[key] - p[key]) * k;
  });
  r.hip.position.y = 0.98 + p.hipY;
  r.hip.rotation.set(p.hipP, p.hipYaw, p.hipR);
  r.spine.rotation.set(p.spP, p.spY, p.spR);
  r.head.rotation.set(p.hdP, p.hdY, p.hdR);
  r.lArm.rotation.set(p.lAP, p.lAY, p.lAR);
  r.lFore.rotation.x = -p.lF;
  r.rArm.rotation.set(p.rAP, p.rAY, p.rAR);
  r.rFore.rotation.x = -p.rF;
  r.lThigh.rotation.order = "ZXY";
  r.rThigh.rotation.order = "ZXY";
  r.lThigh.rotation.x = p.lT;
  r.lThigh.rotation.y = p.lTZ * 0.3;
  r.lThigh.rotation.z = p.lTZ;
  r.lShin.rotation.x = p.lS;
  r.rThigh.rotation.x = p.rT;
  r.rThigh.rotation.y = p.rTZ * 0.3;
  r.rThigh.rotation.z = p.rTZ;
  r.rShin.rotation.x = p.rS;
  for (const f of r.fingers) f.rotation.x = p.curl;
  const key = `${r.mood}|${r.eyes}|${face}`;
  const plane = r.facePlane;
  if (plane.userData.key !== key) {
    plane.userData.key = key;
    const ctx = plane.userData.ctx as CanvasRenderingContext2D;
    paintFace(ctx, r.mood, r.eyes, face);
    (plane.userData.tex as THREE.CanvasTexture).needsUpdate = true;
  }
}

const BALLS: Record<BallId, { fill: string; seam: string; mark: string }> = {
  classic: { fill: "#e25b2a", seam: "#1a120e", mark: "#f4efe4" },
  juice: { fill: "#ff8a1e", seam: "#fff4e4", mark: "#e23b2f" },
  kerf: { fill: "#1f8a3c", seam: "#f3ffe8", mark: "#e8f6d8" },
  midnight: { fill: "#1a2744", seam: "#ffb020", mark: "#6aa4ff" },
  cement: { fill: "#8d8880", seam: "#2a2622", mark: "#f4efe4" },
  heat: { fill: "#d3261c", seam: "#fff6ea", mark: "#ffb020" },
};

function paintBall(id: BallId) {
  const spec = BALLS[id] ?? BALLS.classic;
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 256;
  const g = c.getContext("2d")!;
  g.fillStyle = spec.fill;
  g.fillRect(0, 0, 256, 256);
  if (id === "juice") {
    g.fillStyle = "#6d2fa8";
    g.fillRect(0, 0, 256, 36);
    g.fillRect(0, 220, 256, 36);
    g.fillStyle = "rgba(255,244,228,0.85)";
    g.beginPath();
    g.ellipse(70, 90, 28, 40, 0.4, 0, Math.PI * 2);
    g.ellipse(180, 150, 22, 34, -0.3, 0, Math.PI * 2);
    g.fill();
  }
  if (id === "kerf") {
    g.strokeStyle = "#143018";
    g.lineWidth = 6;
    for (let i = 0; i < 5; i++) {
      g.beginPath();
      g.arc(128, 128, 28 + i * 22, 0, Math.PI * 2);
      g.stroke();
    }
    g.fillStyle = "rgba(58,160,255,0.85)";
    g.beginPath();
    g.ellipse(90, 70, 10, 22, 0.2, 0, Math.PI * 2);
    g.ellipse(160, 180, 8, 18, -0.2, 0, Math.PI * 2);
    g.fill();
  }
  g.strokeStyle = spec.seam;
  g.lineWidth = 12;
  g.beginPath();
  g.arc(128, 128, 96, 0.3, Math.PI * 1.2);
  g.stroke();
  g.beginPath();
  g.arc(128, 128, 96, Math.PI + 0.2, Math.PI * 1.85);
  g.stroke();
  g.beginPath();
  g.moveTo(20, 128);
  g.bezierCurveTo(70, 40, 186, 40, 236, 128);
  g.stroke();
  g.fillStyle = spec.mark;
  g.font = "700 42px sans-serif";
  g.textAlign = "center";
  g.fillText(id === "juice" ? "JB" : id === "kerf" ? "KF" : id === "heat" ? "HOT" : "•", 128, 142);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

const TRIMS: Record<TrimId, { line: string; key: string; rim: string; wash: string; shape: string }> = {
  stock: { line: "#f4efe4", key: "#e23b2f", rim: "#ff7a18", wash: "#00000000", shape: "diamond" },
  juice: { line: "#ffb070", key: "#fff1dc", rim: "#fff6ea", wash: "#ff7a18", shape: "splash" },
  shell: { line: "#b6f5c4", key: "#174d28", rim: "#3dcf6a", wash: "#2f8f45", shape: "shell" },
  chalk: { line: "#f7f4ee", key: "#f7f4ee", rim: "#e23b2f", wash: "#d7d2c8", shape: "chalk" },
  gold: { line: "#ffb020", key: "#f4efe4", rim: "#ffb020", wash: "#ffb020", shape: "crown" },
  night: { line: "#8eb6ff", key: "#c6ff4a", rim: "#c6ff4a", wash: "#6aa4ff", shape: "star" },
};

function paintWash(hex: string) {
  const c = document.createElement("canvas");
  c.width = 4;
  c.height = 4;
  const g = c.getContext("2d")!;
  g.fillStyle = hex;
  g.fillRect(0, 0, 4, 4);
  const tex = new THREE.CanvasTexture(c);
  return tex;
}

const SKYBOXES: Record<string, string> = {
  juice: "sky-juice.jpg",
  kerf: "sky-kerf.jpg",
  skate: "sky-skate.jpg",
};

function wordTex(text: string, fill: string, bg: string) {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 128;
  const g = c.getContext("2d")!;
  g.fillStyle = bg;
  g.fillRect(0, 0, 512, 128);
  g.fillStyle = fill;
  g.font = "900 92px sans-serif";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText(text, 256, 68);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function drawJuiceFace(g: CanvasRenderingContext2D, x: number, y: number, s: number) {
  g.save();
  g.translate(x, y);
  g.fillStyle = "#ff8a1a";
  g.strokeStyle = "#1a1020";
  g.lineWidth = Math.max(4, s * 0.06);
  g.fillRect(-s, -s * 0.9, s * 2, s * 1.75);
  g.strokeRect(-s, -s * 0.9, s * 2, s * 1.75);
  g.fillStyle = "#6d2fa8";
  g.fillRect(-s, -s * 0.9, s * 2, s * 0.42);
  g.fillStyle = "#f2c14e";
  g.font = `900 ${Math.floor(s * 0.26)}px sans-serif`;
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText("JUICE", 0, -s * 0.68);
  g.fillStyle = "#141210";
  g.beginPath();
  g.moveTo(-s * 0.72, -s * 0.18);
  g.lineTo(-s * 0.18, -s * 0.34);
  g.lineTo(-s * 0.18, -s * 0.02);
  g.closePath();
  g.fill();
  g.beginPath();
  g.moveTo(s * 0.72, -s * 0.18);
  g.lineTo(s * 0.18, -s * 0.34);
  g.lineTo(s * 0.18, -s * 0.02);
  g.closePath();
  g.fill();
  g.fillStyle = "#f7f4ee";
  g.fillRect(-s * 0.58, -s * 0.08, s * 0.32, s * 0.16);
  g.fillRect(s * 0.26, -s * 0.08, s * 0.32, s * 0.16);
  g.fillStyle = "#141210";
  g.fillRect(-s * 0.46, -s * 0.05, s * 0.12, s * 0.12);
  g.fillRect(s * 0.34, -s * 0.05, s * 0.12, s * 0.12);
  g.fillStyle = "#c43030";
  g.fillRect(-s * 0.48, s * 0.22, s * 0.96, s * 0.22);
  g.fillStyle = "#f0b429";
  for (let i = 0; i < 6; i++) g.fillRect(-s * 0.42 + i * s * 0.14, s * 0.16, s * 0.1, s * (0.22 + (i % 2) * 0.08));
  g.restore();
}

function drawShellMark(g: CanvasRenderingContext2D, x: number, y: number, s: number) {
  g.save();
  g.translate(x, y);
  g.fillStyle = "#f4e6c4";
  g.beginPath();
  g.arc(0, s * 0.05, s * 0.42, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = "#2f9a45";
  g.beginPath();
  g.ellipse(0, 0, s, s * 0.78, 0, 0, Math.PI * 2);
  g.fill();
  g.strokeStyle = "#145c28";
  g.lineWidth = Math.max(3, s * 0.04);
  for (let i = 0; i < 6; i++) {
    const a = -Math.PI / 2 + (i / 6) * Math.PI * 2;
    g.beginPath();
    g.moveTo(0, 0);
    g.lineTo(Math.cos(a) * s * 0.92, Math.sin(a) * s * 0.72);
    g.stroke();
  }
  g.strokeStyle = "#f2c14e";
  g.lineWidth = Math.max(5, s * 0.06);
  g.beginPath();
  g.ellipse(0, 0, s, s * 0.78, 0, 0, Math.PI * 2);
  g.stroke();
  g.fillStyle = "#141210";
  g.fillRect(-s * 0.46, -s * 0.08, s * 0.92, s * 0.2);
  g.fillStyle = "#f7f4ee";
  g.fillRect(-s * 0.32, -s * 0.02, s * 0.22, s * 0.08);
  g.fillRect(s * 0.1, -s * 0.02, s * 0.22, s * 0.08);
  g.fillStyle = "#3aa0ff";
  g.beginPath();
  g.moveTo(-s * 0.34, s * 0.08);
  g.lineTo(-s * 0.42, s * 0.42);
  g.lineTo(-s * 0.24, s * 0.36);
  g.fill();
  g.beginPath();
  g.moveTo(s * 0.34, s * 0.08);
  g.lineTo(s * 0.46, s * 0.5);
  g.lineTo(s * 0.22, s * 0.38);
  g.fill();
  g.restore();
}

function kerfHoopFace() {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 256;
  const g = c.getContext("2d")!;
  g.clearRect(0, 0, 256, 256);
  drawShellMark(g, 128, 128, 110);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
  function juiceHoopFace() {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 512;
  const g = c.getContext("2d")!;
  g.clearRect(0, 0, 512, 512);
  drawJuiceFace(g, 256, 270, 200);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function brandMural(brand: "juice" | "kerf") {
  const c = document.createElement("canvas");
  c.width = 1024;
  c.height = 460;
  const g = c.getContext("2d")!;
  const juice = brand === "juice";
  g.fillStyle = juice ? "#2a1048" : "#0c2418";
  g.fillRect(0, 0, 1024, 460);
  g.fillStyle = juice ? "rgba(255,138,26,0.85)" : "rgba(47,154,69,0.8)";
  for (let i = 0; i < 8; i++) {
    g.beginPath();
    g.ellipse(80 + i * 120, 40 + (i % 3) * 30, 70, 28, i * 0.4, 0, Math.PI * 2);
    g.fill();
  }
  g.fillStyle = juice ? "#ff8a1a" : "#2f9a45";
  g.fillRect(360, 70, 300, 300);
  if (juice) {
    g.fillStyle = "#6d2fa8";
    g.fillRect(350, 60, 320, 48);
    g.fillRect(350, 330, 320, 36);
    g.fillStyle = "#1a120e";
    g.fillRect(430, 160, 50, 36);
    g.fillRect(540, 160, 50, 36);
    g.fillStyle = "#f4efe4";
    g.fillRect(448, 168, 16, 12);
    g.fillRect(558, 168, 16, 12);
    g.fillStyle = "#e7b84a";
    g.fillRect(450, 250, 120, 28);
    g.fillStyle = "#1a120e";
    for (let i = 0; i < 4; i++) g.fillRect(466 + i * 24, 254, 8, 20);
    g.strokeStyle = "#f7f1e4";
    g.lineWidth = 8;
    g.beginPath();
    g.moveTo(620, 80);
    g.lineTo(700, 20);
    g.stroke();
    g.fillStyle = "#f2c14e";
    g.font = "900 72px sans-serif";
    g.textAlign = "left";
    g.fillText("JUICE", 40, 250);
    g.font = "900 36px sans-serif";
    g.fillText("BOX", 40, 300);
  } else {
    g.fillStyle = "#1c6b32";
    g.beginPath();
    g.arc(510, 210, 120, Math.PI, 0);
    g.fill();
    g.fillStyle = "#141210";
    g.fillRect(430, 180, 160, 36);
    g.fillStyle = "#3aa0ff";
    g.fillRect(450, 220, 14, 40);
    g.fillRect(510, 220, 14, 55);
    g.fillRect(560, 220, 14, 34);
    g.fillStyle = "#c0c4c8";
    g.beginPath();
    g.moveTo(510, 90);
    g.lineTo(530, 40);
    g.lineTo(490, 70);
    g.fill();
    g.fillStyle = "#b6f5c4";
    g.font = "900 54px sans-serif";
    g.textAlign = "left";
    g.fillText("KERF", 40, 240);
    g.fillText("LOOEY", 40, 300);
  }
  g.fillStyle = juice ? "#f2c14e" : "#3aa0ff";
  g.font = "700 28px sans-serif";
  g.textAlign = "right";
  g.fillText(juice ? "SAME JUICE" : "YEAH I'M FINE", 990, 400);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function rastaMural() {
  const c = document.createElement("canvas");
  c.width = 1024;
  c.height = 512;
  const g = c.getContext("2d")!;
  g.fillStyle = "#145c28";
  g.fillRect(0, 0, 1024, 512);
  g.fillStyle = "#e6b325";
  g.fillRect(0, 70, 1024, 36);
  g.fillStyle = "#c62828";
  g.fillRect(0, 112, 1024, 22);
  g.fillStyle = "#e6b325";
  g.fillRect(0, 360, 1024, 36);
  g.fillStyle = "#c62828";
  g.fillRect(0, 402, 1024, 22);
  g.fillStyle = "#f4efe4";
  g.font = "900 92px sans-serif";
  g.textAlign = "center";
  g.fillText("RASTA", 512, 280);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function skateMural() {
  const c = document.createElement("canvas");
  c.width = 1024;
  c.height = 512;
  const g = c.getContext("2d")!;
  g.fillStyle = "#120c18";
  g.fillRect(0, 0, 1024, 512);
  g.strokeStyle = "rgba(255,255,255,0.08)";
  g.lineWidth = 2;
  for (let i = 0; i < 28; i++) {
    g.beginPath();
    g.moveTo(0, i * 18);
    g.lineTo(1024, i * 18);
    g.stroke();
  }
  const word = (text: string, x: number, y: number, fill: string, size: number, rot: number) => {
    g.save();
    g.translate(x, y);
    g.rotate(rot);
    g.fillStyle = fill;
    g.font = `900 ${size}px sans-serif`;
    g.textAlign = "center";
    g.fillText(text, 0, 0);
    g.restore();
  };
  word("SKATE", 230, 200, "#ff2bd6", 92, -0.06);
  word("PARK", 250, 300, "#39f3ff", 88, -0.04);
  word("1V1", 560, 180, "#7dff4a", 100, 0.04);
  word("STREET", 820, 160, "#ff7a18", 54, 0.08);
  word("GRIND", 830, 230, "#ff7a18", 54, 0.08);
  word("HALF COURT", 780, 380, "#b388ff", 42, -0.05);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function skateSkull() {
  const c = document.createElement("canvas");
  c.width = 128;
  c.height = 128;
  const g = c.getContext("2d")!;
  g.clearRect(0, 0, 128, 128);
  g.fillStyle = "#d7fff2";
  g.beginPath();
  g.arc(64, 52, 36, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = "#120c18";
  g.beginPath();
  g.arc(50, 50, 10, 0, Math.PI * 2);
  g.arc(78, 50, 10, 0, Math.PI * 2);
  g.fill();
  g.fillRect(56, 78, 16, 10);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function paintCourtArt(def: CourtDef, line: string, key: string, shape = "diamond") {
  const W = 1024;
  const H = 948;
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const g = c.getContext("2d")!;
  const X = (x: number) => ((x + 7.6) / 15.2) * W;
  const Y = (z: number) => ((z + 0.05) / 14.1) * H;
  g.clearRect(0, 0, W, H);
  if (def.id === "rasta") {
    g.fillStyle = "#18733a";
    g.fillRect(0, 0, W, H);
    g.fillStyle = "#e6b325";
    g.fillRect(0, Math.round(H * 0.08), W, 26);
    g.fillStyle = "#c62828";
    g.fillRect(0, Math.round(H * 0.14), W, 16);
    g.fillStyle = "#e6b325";
    g.fillRect(0, Math.round(H * 0.8), W, 26);
    g.fillStyle = "#c62828";
    g.fillRect(0, Math.round(H * 0.86), W, 16);
  }
  if (def.id === "skate") {
    g.fillStyle = "#12141c";
    g.fillRect(0, 0, W, H);
  }
  const blob = (x: number, z: number, rx: number, ry: number, rot: number, color: string) => {
    g.save();
    g.translate(X(x), Y(z));
    g.rotate(rot);
    g.fillStyle = color;
    g.beginPath();
    g.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    g.fill();
    g.restore();
  };
  if (def.brand === "juice") {
    g.fillStyle = "#2a1448";
    g.fillRect(0, 0, W, H);
    g.strokeStyle = "rgba(12,6,18,0.45)";
    g.lineWidth = 2;
    for (let i = 0; i < 18; i++) {
      g.beginPath();
      g.moveTo(X(-7 + (i % 5)), Y(0.6 + i * 0.7));
      g.lineTo(X(-2 + (i % 4) * 1.5), Y(2 + i * 0.55));
      g.lineTo(X(3 + (i % 3)), Y(4 + i * 0.4));
      g.stroke();
    }
    blob(-4.2, 3.2, 150, 70, -0.4, "rgba(255,138,26,0.82)");
    blob(4.4, 2.4, 130, 60, 0.3, "rgba(255,90,20,0.75)");
    blob(-5.2, 9.4, 170, 80, 0.2, "rgba(109,47,168,0.8)");
    blob(5, 8.2, 160, 70, -0.5, "rgba(255,138,26,0.7)");
    blob(0.2, 11.2, 220, 50, 0, "rgba(74,28,120,0.85)");
    blob(-2, 6.5, 80, 36, 0.6, "rgba(242,193,78,0.35)");
    g.fillStyle = "#f2c14e";
    g.font = "900 78px sans-serif";
    g.textAlign = "center";
    g.save();
    g.translate(X(0), Y(11.6));
    g.fillText("JUICE", 0, 0);
    g.restore();
    g.save();
    g.translate(X(0), Y(4.1));
    g.fillStyle = "#f0b429";
    g.beginPath();
    g.moveTo(0, -28);
    g.lineTo(10, -8);
    g.lineTo(26, -6);
    g.lineTo(14, 8);
    g.lineTo(18, 26);
    g.lineTo(0, 16);
    g.lineTo(-18, 26);
    g.lineTo(-14, 8);
    g.lineTo(-26, -6);
    g.lineTo(-10, -8);
    g.closePath();
    g.fill();
    g.restore();
  } else if (def.brand === "kerf") {
    g.fillStyle = "#0e2a24";
    g.fillRect(0, 0, W, H);
    g.strokeStyle = "rgba(8,20,18,0.5)";
    g.lineWidth = 2;
    for (let i = 0; i < 14; i++) {
      g.beginPath();
      g.moveTo(X(-6 + (i % 4)), Y(1 + i * 0.8));
      g.lineTo(X(2 + (i % 3)), Y(3 + i * 0.6));
      g.stroke();
    }
    blob(-4.8, 4.2, 120, 40, 0.4, "rgba(58,160,255,0.55)");
    blob(4.6, 6.8, 140, 36, -0.3, "rgba(58,160,255,0.5)");
    blob(-3.2, 10.2, 160, 34, 0.15, "rgba(80,200,255,0.4)");
    blob(3.4, 2.2, 90, 30, 0.8, "rgba(47,154,69,0.55)");
    blob(0, 9.2, 70, 28, 0, "rgba(182,245,196,0.25)");
    g.fillStyle = "#b6f5c4";
    g.font = "900 64px sans-serif";
    g.textAlign = "center";
    g.fillText("KERFLOOEY", X(0), Y(11.7));
  }
  g.fillStyle = key;
  g.globalAlpha = 0.22;
  g.fillRect(X(-1.75), Y(0.45), X(1.75) - X(-1.75), Y(5.5) - Y(0.45));
  g.globalAlpha = 1;
  const ink = (draw: () => void, width: number, color: string, alpha = 1) => {
    g.save();
    g.globalAlpha = alpha;
    g.strokeStyle = color;
    g.lineWidth = width;
    g.lineCap = "butt";
    g.lineJoin = "miter";
    g.beginPath();
    draw();
    g.stroke();
    g.restore();
  };
  const bounds = () => {
    g.rect(X(-7.35), Y(0.4), X(7.35) - X(-7.35), Y(13.6) - Y(0.4));
  };
  const lane = () => {
    g.moveTo(X(-1.8), Y(0.4));
    g.lineTo(X(-1.8), Y(5.6));
    g.lineTo(X(1.8), Y(5.6));
    g.lineTo(X(1.8), Y(0.4));
  };
  ink(bounds, 26, "#14110e", 0.75);
  ink(bounds, 14, line);
  ink(bounds, 4, "#fff6ea", 0.55);
  ink(lane, 20, "#14110e", 0.65);
  ink(lane, 11, line);
  const rFt = X(1.8) - X(0);
  ink(() => g.arc(X(0), Y(5.6), rFt, Math.PI, 0, false), 12, line);
  ink(() => g.arc(X(0), Y(1.45), X(6.48) - X(0), Math.PI / 2 - 1.05, Math.PI / 2 + 1.05, false), 12, line);
  if (def.id === "skate" && line === "#f4efe4") {
    ink(bounds, 16, "#ff2bd6");
    ink(bounds, 5, "#ffd6f6");
    ink(lane, 10, "#39f3ff");
    ink(() => g.arc(X(0), Y(5.6), rFt, Math.PI, 0, false), 9, "#7dff4a");
    ink(() => g.arc(X(0), Y(1.45), X(6.48) - X(0), Math.PI / 2 - 1.05, Math.PI / 2 + 1.05, false), 9, "#ff7a18");
    ink(() => g.arc(X(0), Y(8.4), X(1.35) - X(0), 0, Math.PI * 2), 8, "#ff2bd6");
    g.save();
    g.fillStyle = "#7dff4a";
    g.font = "900 54px sans-serif";
    g.textAlign = "center";
    g.globalAlpha = 0.85;
    g.fillText("1V1", X(-4.2), Y(10.4));
    g.restore();
  }
  g.save();
  g.translate(X(0), Y(3.2));
  g.fillStyle = key;
  g.globalAlpha = 0.85;
  g.beginPath();
  if (shape === "splash") {
    g.ellipse(-28, 8, 16, 22, 0.4, 0, Math.PI * 2);
    g.ellipse(26, -6, 12, 18, -0.3, 0, Math.PI * 2);
    g.ellipse(4, 24, 10, 14, 0.1, 0, Math.PI * 2);
  } else if (shape === "shell") {
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 - Math.PI / 2;
      const x = Math.cos(a) * 24;
      const y = Math.sin(a) * 24;
      if (i === 0) g.moveTo(x, y);
      else g.lineTo(x, y);
    }
  } else if (shape === "chalk") {
    g.rect(-26, -5, 52, 10);
    g.rect(-5, -26, 10, 52);
  } else if (shape === "crown") {
    g.moveTo(-26, 10);
    g.lineTo(-26, -4);
    g.lineTo(-14, 6);
    g.lineTo(0, -22);
    g.lineTo(14, 6);
    g.lineTo(26, -4);
    g.lineTo(26, 10);
  } else if (shape === "star") {
    g.moveTo(0, -26);
    g.lineTo(7, -7);
    g.lineTo(26, 0);
    g.lineTo(7, 7);
    g.lineTo(0, 26);
    g.lineTo(-7, 7);
    g.lineTo(-26, 0);
    g.lineTo(-7, -7);
  } else {
    g.moveTo(-18, 0);
    g.lineTo(0, -14);
    g.lineTo(18, 0);
    g.lineTo(0, 14);
  }
  g.closePath();
  g.fill();
  g.restore();
  const mx = X(0);
  const my = Y(3.15);
  const s = 54;
  g.save();
  g.translate(mx, my);
  g.lineJoin = "round";
  g.lineWidth = 5;
  g.strokeStyle = "#14110e";
  g.fillStyle = def.accent;
  g.globalAlpha = 0.95;
  if (def.brand) {
    g.globalAlpha = 0;
  } else if (def.id === "laundry") {
    g.beginPath();
    g.arc(0, 0, s * 0.42, 0, Math.PI * 2);
    g.fill();
    g.stroke();
    g.fillStyle = "#f7f4ee";
    g.beginPath();
    g.arc(-8, -8, 10, 0, Math.PI * 2);
    g.fill();
  } else if (def.id === "skate") {
    g.beginPath();
    g.moveTo(-s * 0.5, 6);
    g.quadraticCurveTo(0, -s * 0.15, s * 0.5, 6);
    g.lineTo(s * 0.42, 16);
    g.quadraticCurveTo(0, 4, -s * 0.42, 16);
    g.closePath();
    g.fill();
    g.stroke();
  } else if (def.id === "arcade") {
    g.beginPath();
    g.arc(0, 0, s * 0.38, 0, Math.PI * 2);
    g.fill();
    g.stroke();
    g.fillStyle = "#14110e";
    g.font = "700 28px sans-serif";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText("1", 0, 2);
  } else if (def.id === "park") {
    g.beginPath();
    g.moveTo(0, -s * 0.4);
    g.lineTo(s * 0.28, s * 0.05);
    g.lineTo(s * 0.1, s * 0.05);
    g.lineTo(s * 0.1, s * 0.4);
    g.lineTo(-s * 0.1, s * 0.4);
    g.lineTo(-s * 0.1, s * 0.05);
    g.lineTo(-s * 0.28, s * 0.05);
    g.closePath();
    g.fill();
    g.stroke();
  } else if (def.id === "roof") {
    g.fillRect(-s * 0.45, -4, 16, s * 0.4);
    g.fillRect(-8, -s * 0.28, 18, s * 0.62);
    g.fillRect(16, 2, 14, s * 0.28);
    g.strokeRect(-s * 0.45, -4, 16, s * 0.4);
    g.strokeRect(-8, -s * 0.28, 18, s * 0.62);
    g.strokeRect(16, 2, 14, s * 0.28);
  } else {
    g.beginPath();
    g.moveTo(-s * 0.46, s * 0.22);
    g.lineTo(-s * 0.46, -2);
    g.lineTo(-s * 0.22, s * 0.12);
    g.lineTo(0, -s * 0.42);
    g.lineTo(s * 0.22, s * 0.12);
    g.lineTo(s * 0.46, -2);
    g.lineTo(s * 0.46, s * 0.22);
    g.closePath();
    g.fill();
    g.stroke();
  }
  g.restore();
  if (def.brand === "juice") drawJuiceFace(g, X(0), Y(8.1), 78);
  else if (def.brand === "kerf") drawShellMark(g, X(0), Y(8.1), 92);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

type DjFace = "smile" | "xd" | "bang" | "shock" | "static" | "evil" | "crown";

type DjRig = {
  root: THREE.Group;
  head: THREE.Group;
  armL: THREE.Group;
  armR: THREE.Group;
  foot: THREE.Group;
  vinylL: THREE.Group;
  vinylR: THREE.Group;
  coneL: THREE.Mesh;
  coneR: THREE.Mesh;
  knob: THREE.Mesh;
};

function calmShadows(root: THREE.Object3D) {
  root.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh) return;
    m.receiveShadow = false;
    if (!m.geometry) return;
    if (!m.geometry.boundingSphere) m.geometry.computeBoundingSphere();
    const r = (m.geometry.boundingSphere?.radius ?? 1) * Math.max(m.scale.x, m.scale.y, m.scale.z);
    if (r < 0.22) m.castShadow = false;
  });
}

function paintDj(g: CanvasRenderingContext2D, face: DjFace, t: number, warp: boolean) {
  const w = 128;
  const h = 96;
  g.fillStyle = warp ? "#12080c" : "#07080a";
  g.fillRect(0, 0, w, h);
  const ink = face === "crown" ? "#ffb020" : face === "evil" ? "#e23b2f" : face === "shock" ? "#d7e7ff" : face === "bang" ? "#f4efe4" : face === "xd" ? "#ff7a18" : "#c6ff4a";
  const cell = (x: number, y: number, n = 1, m = 1) => {
    g.fillStyle = ink;
    g.fillRect(8 + x * 8, 10 + y * 8, n * 8 - 1, m * 8 - 1);
  };
  if (face === "static") {
    for (let i = 0; i < 70; i++) {
      g.fillStyle = Math.random() > 0.5 ? "#d7d2c8" : "#1a1a1a";
      g.fillRect(Math.random() * w, Math.random() * h, 3 + Math.random() * 8, 2);
    }
  } else if (face === "crown") {
    cell(3, 4, 1, 2);
    cell(5, 2, 1, 4);
    cell(7, 4, 1, 2);
    cell(9, 2, 1, 4);
    cell(11, 4, 1, 2);
    cell(3, 6, 9, 1);
    cell(4, 7, 7, 1);
  } else if (face === "xd") {
    cell(1, 2);
    cell(2, 3);
    cell(3, 4);
    cell(2, 5);
    cell(1, 6);
    cell(3, 2);
    cell(1, 4);
    cell(3, 6);
    cell(6, 2, 1, 5);
    cell(7, 2, 3, 1);
    cell(7, 4, 2, 1);
    cell(7, 6, 3, 1);
    cell(9, 3, 1, 3);
  } else if (face === "bang") {
    cell(2, 1, 1, 4);
    cell(1, 5, 3, 1);
    cell(6, 1, 1, 4);
    cell(5, 5, 3, 1);
    cell(10, 1, 1, 4);
    cell(9, 5, 3, 1);
  } else if (face === "shock") {
    cell(3, 2, 2, 2);
    cell(9, 2, 2, 2);
    cell(5, 5, 4, 1);
    cell(6, 6, 2, 2);
    cell(5, 8, 4, 1);
  } else if (face === "evil") {
    cell(2, 2, 3, 1);
    cell(3, 3);
    cell(9, 2, 3, 1);
    cell(10, 3);
    cell(4, 6, 6, 1);
    cell(3, 5);
    cell(10, 5);
  } else {
    cell(3, 2, 2, 2);
    cell(9, 2, 2, 2);
    cell(4, 6);
    cell(5, 7, 4, 1);
    cell(9, 6);
  }
  if (warp) {
    const img = g.getImageData(0, 0, w, h);
    const src = new Uint8ClampedArray(img.data);
    const d = img.data;
    for (let y = 0; y < h; y++) {
      const shift = Math.round(Math.sin(t * 5 + y * 0.33) * 5);
      for (let x = 0; x < w; x++) {
        const from = x - shift;
        const si = (y * w + x) * 4;
        if (from < 0 || from >= w) {
          d[si] = d[si + 1] = d[si + 2] = 0;
          continue;
        }
        const fi = (y * w + from) * 4;
        const bleed = Math.min(w - 1, from + 2);
        const bi = (y * w + bleed) * 4;
        d[si] = Math.min(255, src[fi] * 0.45 + src[bi] * 0.85);
        d[si + 1] = src[fi + 1] * 0.85;
        d[si + 2] = Math.min(255, src[fi + 2] * 0.55 + src[Math.max(0, fi - 8) + 2] * 0.7);
        d[si + 3] = 255;
      }
    }
    g.putImageData(img, 0, 0);
  }
  g.fillStyle = "rgba(0,0,0,0.32)";
  for (let y = 0; y < h; y += 3) g.fillRect(0, y, w, 1);
  if (Math.sin(t * 37) > 0.93) {
    g.fillStyle = "rgba(255,255,255,0.16)";
    g.fillRect(0, 0, w, h);
  } else if (Math.random() < 0.035) {
    g.fillStyle = "rgba(0,0,0,0.45)";
    g.fillRect(0, 0, w, h);
  }
}

function platter() {
  const g = new THREE.Group();
  g.rotation.x = -Math.PI / 2;
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.02, 16), mat("#141210"));
  const label = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.024, 10), mat("#e23b2f"));
  g.add(disc, label);
  return g;
}

function makeDj(scene: THREE.Scene): { rig: DjRig; canvas: HTMLCanvasElement; tex: THREE.CanvasTexture } {
  const root = new THREE.Group();
  const table = new THREE.Group();
  box(table, 1.15, 0.06, 0.52, "#8d9394", 0, 0.74, 0.72);
  for (const [x, z] of [[-0.48, 0.5], [0.48, 0.5], [-0.48, 0.94], [0.48, 0.94]] as const) {
    box(table, 0.05, 0.72, 0.05, "#5c6163", x, 0.36, z);
  }
  const vinylL = platter();
  vinylL.position.set(-0.28, 0.79, 0.72);
  const vinylR = platter();
  vinylR.position.set(0.28, 0.79, 0.72);
  table.add(vinylL, vinylR);
  box(table, 0.08, 0.05, 0.08, "#2a2a2a", 0, 0.8, 0.72);
  const knob = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, 0.045, 8), mat("#ff7a18"));
  knob.position.set(0.1, 0.85, 0.58);
  table.add(knob);
  root.add(table);

  const crate = (x: number, z: number, hex: string) => {
    box(root, 0.42, 0.32, 0.42, hex, x, 0.16, z);
    box(root, 0.32, 0.04, 0.32, "#141210", x, 0.34, z);
  };
  crate(-0.95, 0.35, "#7a3030");
  crate(1.05, 0.55, "#3d4a55");

  const speaker = (x: number) => {
    const g = new THREE.Group();
    box(g, 0.38, 0.52, 0.28, "#1a1a1a", 0, 0.62, 0);
    const cone = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.06, 12), mat("#6a6a6a"));
    cone.rotation.x = Math.PI / 2;
    cone.position.set(0, 0.66, 0.14);
    g.add(cone);
    box(g, 0.16, 0.16, 0.04, "#3a3a3a", 0, 0.46, 0.15);
    g.position.set(x, 0, 0.15);
    root.add(g);
    return cone;
  };
  const coneL = speaker(-1.35);
  const coneR = speaker(1.4);

  const cord = [
    [1.55, 0.08, 0.2],
    [1.9, 0.06, 0.05],
    [2.15, 0.05, -0.2],
    [2.45, 0.05, 0.15],
    [2.7, 0.04, 0.45],
  ];
  cord.forEach(([x, y, z], i) => box(root, 0.28, 0.025, 0.04, i % 2 ? "#e23b2f" : "#141210", x, y, z));

  const signC = document.createElement("canvas");
  signC.width = 256;
  signC.height = 64;
  const sg = signC.getContext("2d")!;
  sg.fillStyle = "#c4a574";
  sg.fillRect(0, 0, 256, 64);
  sg.fillStyle = "#141210";
  sg.font = "700 28px sans-serif";
  sg.textAlign = "center";
  sg.fillText("OFF THE HEEZY", 128, 42);
  const signTex = new THREE.CanvasTexture(signC);
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.18), new THREE.MeshBasicMaterial({ map: signTex }));
  sign.position.set(0, 0.95, 1.02);
  root.add(sign);

  const body = new THREE.Group();
  box(body, 0.22, 0.08, 0.32, "#f4efe4", -0.14, 0.08, 0);
  box(body, 0.22, 0.08, 0.32, "#f4efe4", 0.14, 0.08, 0);
  box(body, 0.2, 0.08, 0.26, "#1a1a1a", -0.14, 0.14, 0);
  const foot = new THREE.Group();
  foot.position.set(0.14, 0.14, 0);
  box(foot, 0.2, 0.08, 0.26, "#1a1a1a", 0, 0, 0.02);
  body.add(foot);
  box(body, 0.16, 0.34, 0.16, "#2a2a2a", -0.12, 0.36, 0);
  box(body, 0.16, 0.34, 0.16, "#2a2a2a", 0.12, 0.36, 0);
  box(body, 0.52, 0.16, 0.32, "#1c1c1c", 0, 0.42, 0);
  box(body, 0.7, 0.52, 0.42, "#141210", 0, 0.8, 0.08);
  box(body, 0.18, 0.1, 0.04, "#ff7a18", 0, 0.78, 0.28);
  box(body, 0.52, 0.1, 0.42, "#101010", 0, 1.06, 0.06);
  const armL = new THREE.Group();
  armL.position.set(-0.28, 0.9, 0.5);
  box(armL, 0.1, 0.08, 0.48, "#161616", 0, 0, -0.1);
  box(armL, 0.14, 0.05, 0.14, "#3a3a3a", 0, 0.04, 0.16);
  body.add(armL);
  const armR = new THREE.Group();
  armR.position.set(0.26, 0.9, 0.52);
  box(armR, 0.1, 0.08, 0.48, "#161616", 0, 0, -0.08);
  box(armR, 0.14, 0.05, 0.14, "#3a3a3a", 0, 0.04, 0.18);
  body.add(armR);
  const head = new THREE.Group();
  head.position.set(0, 1.28, 0);
  box(head, 0.5, 0.4, 0.34, "#3a3a3a", 0, 0, 0);
  box(head, 0.54, 0.08, 0.36, "#2a2a2a", 0, 0.22, 0);
  box(head, 0.06, 0.06, 0.04, "#e23b2f", 0.2, -0.14, 0.16);
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 96;
  const tex = new THREE.CanvasTexture(canvas);
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.26), new THREE.MeshBasicMaterial({ map: tex }));
  screen.position.set(0, 0.02, 0.175);
  head.add(screen);
  body.add(head);
  body.position.set(0, 0, 0.22);
  root.add(body);
  root.position.set(DJ_SPOT.x, 0, DJ_SPOT.z);
  scene.add(root);
  return { rig: { root, head, armL, armR, foot, vinylL, vinylR, coneL, coneR, knob }, canvas, tex };
}

function makeCousins(scene: THREE.Scene) {
  return sculptMascots(scene, BOOTH.juice, BOOTH.kerf);
}

export function dribbleHand(body: { x: number; z: number }, ball: { x: number; z: number }, meshRight: THREE.Vector3) {
  const ox = ball.x - body.x;
  const oz = ball.z - body.z;
  if (ox * ox + oz * oz > 2.4) return 1;
  return ox * meshRight.x + oz * meshRight.z >= 0 ? 1 : -1;
}

const COURT_LIGHT: Record<string, { hemi: string; ground: string; hemiI: number; sun: string; sunI: number; pos: [number, number, number]; rim: string; rimI: number; rimAt: [number, number, number]; prac: number }> = {
  rust: { hemi: "#ffb070", ground: "#2a1438", hemiI: 0.7, sun: "#ff8a1a", sunI: 1.7, pos: [6, 14, 4], rim: "#ff8a1a", rimI: 1.25, rimAt: [-6, 5, 2], prac: 7 },
  laundry: { hemi: "#9ee7c0", ground: "#0c2418", hemiI: 0.62, sun: "#7ec8ff", sunI: 1.35, pos: [-4, 12, 6], rim: "#3aa0ff", rimI: 1.15, rimAt: [5, 5, 1], prac: 5.5 },
  skate: { hemi: "#7a5ab0", ground: "#120818", hemiI: 0.42, sun: "#ff4ad8", sunI: 0.48, pos: [8, 14, 2], rim: "#39f3ff", rimI: 1.7, rimAt: [-7, 7, 5], prac: 8 },
  roof: { hemi: "#6d7e98", ground: "#1a1210", hemiI: 0.48, sun: "#ff9966", sunI: 1.15, pos: [-9, 7, 10], rim: "#e23b2f", rimI: 1.35, rimAt: [4, 5, -3], prac: 5 },
  park: { hemi: "#c9c3b8", ground: "#141618", hemiI: 0.62, sun: "#fff3d6", sunI: 2.05, pos: [2, 18, 4], rim: "#ffb020", rimI: 0.7, rimAt: [-6, 6, 6], prac: 3.5 },
  arcade: { hemi: "#4a2a68", ground: "#120c16", hemiI: 0.55, sun: "#ff7ad9", sunI: 0.85, pos: [4, 10, -2], rim: "#67d4ff", rimI: 1.45, rimAt: [-5, 4, 6], prac: 7 },
  arena: { hemi: "#ffe0bc", ground: "#1a140e", hemiI: 0.5, sun: "#fff6e4", sunI: 2.25, pos: [0, 18, 7], rim: "#ff7a18", rimI: 1.1, rimAt: [-8, 7, 0], prac: 8 },
};

export class World {
  scene = new THREE.Scene();
  player: Rig;
  cpu: Rig;
  ball: THREE.Mesh;
  net: THREE.Mesh;
  crowd: THREE.InstancedMesh;
  cousins: ReturnType<typeof makeCousins>;
  ghost: THREE.Mesh;
  glow: THREE.Mesh;
  dragA: THREE.Mesh;
  dragB: THREE.Mesh;
  time = 0;
  private vel: Float32Array;
  private life = new Float32Array(64);
  private pmesh: THREE.InstancedMesh;
  private scoreTex: THREE.CanvasTexture;
  private scoreCtx: CanvasRenderingContext2D;
  private shown = "";
  private courtId = "";
  private trimId: TrimId = "stock";
  private courtArt: THREE.MeshBasicMaterial | null = null;
  private murals = new Map<string, THREE.Texture>();
  private propGroup = new THREE.Group();
  private lineMat = fresh("#f4efe4");
  private keyMat = fresh("#e23b2f");
  private rimMat = fresh("#ff7a18");
  private washMat: THREE.MeshBasicMaterial;
  private ballMat: THREE.MeshToonMaterial;
  private hemi: THREE.HemisphereLight;
  private sun: THREE.DirectionalLight;
  private rimL: THREE.DirectionalLight;
  private gate!: THREE.Group;
  private gateCanvas!: HTMLCanvasElement;
  private gateTex!: THREE.CanvasTexture;
  private gateGlow!: THREE.Mesh;
  private baseSky = "#1a120e";
  private circuitOn = false;
  private namesOn = true;
  private hoopRim: THREE.Mesh | null = null;
  private hoop: THREE.Group | null = null;
  private museum!: THREE.Group;
  private lie!: THREE.Group;
  private fracture!: THREE.Group;
  private distort = false;
  private dragPuff = 0;
  private fadeAura!: THREE.Group;
  private splashAura!: THREE.Group;
  private ballBrand!: THREE.Group;
  private ballId: BallId = "classic";
  private grips: THREE.Mesh[] = [];
  private gripRay = new THREE.Raycaster();
  private impactRing!: THREE.Mesh;
  private impact = 0;
  private shadeP!: THREE.Mesh;
  private shadeC!: THREE.Mesh;
  private marks: THREE.Mesh[] = [];
  private meshRight = new THREE.Vector3();
  dj: DjRig;
  private djCanvas: HTMLCanvasElement;
  private djTex: THREE.CanvasTexture;
  private djFace: DjFace = "smile";
  private djHold = 0;
  private djPaint = 0;
  private djKey = "";
  private crowdDummy = new THREE.Object3D();
  private partDummy = new THREE.Object3D();
  private partMatrix = new THREE.Matrix4();
  private partParked = new Uint8Array(64);
  private djThen: DjFace | null = null;
  private djScratch = 0;
  private djWarp = false;
  private crowdPop = 0;
  private courtLight: CourtDef | null = null;
  private practicals: THREE.PointLight[] = [];
  private apexHalo!: THREE.Mesh;
  private skyShell!: THREE.Mesh;
  private skyMaps = new Map<string, THREE.Texture>();

  constructor() {
    this.scene.background = new THREE.Color("#e85d04");
    this.scene.fog = new THREE.Fog("#e85d04", 16, 40);
    const shell = new THREE.Mesh(
      new THREE.SphereGeometry(58, 32, 24),
      new THREE.MeshBasicMaterial({ color: "#e85d04", side: THREE.BackSide, depthWrite: false, fog: false }),
    );
    shell.frustumCulled = false;
    shell.renderOrder = -1;
    this.skyShell = shell;
    this.scene.add(shell);
    this.setSkybox("juice");
    this.hemi = new THREE.HemisphereLight("#ffe0c2", "#1a120e", 0.9);
    this.sun = new THREE.DirectionalLight("#fff4e6", 1.45);
    this.sun.position.set(6, 14, 9);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(512, 512);
    this.sun.shadow.camera.near = 2;
    this.sun.shadow.camera.far = 36;
    this.sun.shadow.camera.left = -14;
    this.sun.shadow.camera.right = 14;
    this.sun.shadow.camera.top = 14;
    this.sun.shadow.camera.bottom = -14;
    this.sun.shadow.bias = -0.0008;
    this.scene.add(this.sun.target);
    this.rimL = new THREE.DirectionalLight("#ff7a18", 0.85);
    this.rimL.position.set(-7, 6, -2);
    this.scene.add(this.hemi, this.sun, this.rimL);
    const hoopLamp = new THREE.PointLight("#ffb060", 4.5, 16, 1.5);
    hoopLamp.position.set(0.2, 4.6, 1.05);
    const farLamp = new THREE.PointLight("#ff7a18", 2.8, 14, 1.6);
    farLamp.position.set(0, 3.8, 12.4);
    this.practicals = [hoopLamp, farLamp];
    this.scene.add(hoopLamp, farLamp);
    this.player = buildFig(lookFrom());
    this.cpu = buildFig({
      ...lookFrom(),
      fit: "midnight",
      skin: 1,
      name: "MIKE",
      hat: "none",
      hair: "bald",
      rival: true,
      mark: "mike",
      height: 1.08,
      bulk: 1.25,
    });
    this.scene.add(this.player.root, this.cpu.root);
    this.loadHuman();
    this.ally = buildFig({
      ...lookFrom(),
      fit: "juice",
      skin: 1,
      name: "LANE",
      hat: "none",
      hair: "fro",
      rival: false,
      mark: "crown",
    });
    this.wing = buildFig({
      ...lookFrom(),
      fit: "midnight",
      skin: 0,
      name: "LOCK",
      hat: "snap",
      hair: "bald",
      rival: true,
      mark: "mike",
    });
    this.ally.root.visible = false;
    this.wing.root.visible = false;
    this.scene.add(this.ally.root, this.wing.root);
    calmShadows(this.player.root);
    calmShadows(this.cpu.root);
    calmShadows(this.ally.root);
    calmShadows(this.wing.root);
    this.ballMat = new THREE.MeshToonMaterial({ map: paintBall("classic"), gradientMap: GRAD });
    this.ball = new THREE.Mesh(new THREE.SphereGeometry(0.16, 18, 14), this.ballMat);
    this.ball.castShadow = true;
    this.scene.add(this.ball);
    this.mateBall = new THREE.Mesh(new THREE.SphereGeometry(0.16, 18, 14), this.ballMat.clone());
    (this.mateBall.material as THREE.MeshToonMaterial).color.set("#d7c4ff");
    this.mateBall.castShadow = true;
    this.mateBall.visible = false;
    this.scene.add(this.mateBall);
    const aura = new THREE.Group();
    const ringA = new THREE.Mesh(
      new THREE.TorusGeometry(0.62, 0.03, 8, 28),
      new THREE.MeshBasicMaterial({ color: "#ffb020", transparent: true, opacity: 0.95 }),
    );
    ringA.rotation.x = Math.PI / 2;
    const ringB = new THREE.Mesh(
      new THREE.TorusGeometry(0.34, 0.02, 8, 20),
      new THREE.MeshBasicMaterial({ color: "#fff1c2", transparent: true, opacity: 0.9 }),
    );
    ringB.rotation.z = 0.6;
    aura.add(ringA, ringB);
    aura.visible = false;
    this.fadeAura = aura;
    this.scene.add(aura);
    const splash = new THREE.Group();
    const disc = new THREE.Mesh(
      new THREE.RingGeometry(0.22, 0.48, 20),
      new THREE.MeshBasicMaterial({ color: "#ff7a18", side: THREE.DoubleSide, transparent: true, opacity: 0.85 }),
    );
    disc.rotation.x = Math.PI / 2;
    splash.add(disc);
    const core = new THREE.Mesh(
      new THREE.SphereGeometry(0.1, 10, 8),
      new THREE.MeshBasicMaterial({ color: "#fff4e0", transparent: true, opacity: 0.9 }),
    );
    splash.add(core);
    for (let i = 0; i < 6; i++) {
      const drop = new THREE.Mesh(
        new THREE.SphereGeometry(0.045, 6, 5),
        new THREE.MeshBasicMaterial({ color: i % 2 ? "#ffb020" : "#fff6ea", transparent: true, opacity: 0.95 }),
      );
      drop.userData.orbit = i;
      splash.add(drop);
    }
    splash.visible = false;
    this.splashAura = splash;
    this.scene.add(splash);
    const brand = new THREE.Group();
    const brandRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.28, 0.02, 6, 16),
      new THREE.MeshBasicMaterial({ color: "#ff8a1e", transparent: true, opacity: 0.8 }),
    );
    brand.add(brandRing);
    for (let i = 0; i < 5; i++) {
      brand.add(new THREE.Mesh(
        new THREE.SphereGeometry(0.04, 6, 5),
        new THREE.MeshBasicMaterial({ color: "#ffb020", transparent: true, opacity: 0.9 }),
      ));
    }
    brand.visible = false;
    this.ballBrand = brand;
    this.scene.add(brand);
    this.impactRing = new THREE.Mesh(
      new THREE.RingGeometry(0.35, 0.55, 22),
      new THREE.MeshBasicMaterial({ color: "#ffb020", side: THREE.DoubleSide, transparent: true, opacity: 0 }),
    );
    this.impactRing.rotation.x = -Math.PI / 2;
    this.impactRing.visible = false;
    this.scene.add(this.impactRing);
    this.apexHalo = new THREE.Mesh(
      new THREE.TorusGeometry(0.7, 0.04, 8, 28),
      new THREE.MeshBasicMaterial({ color: "#9fd4ff", transparent: true, opacity: 0.92 }),
    );
    this.apexHalo.rotation.x = Math.PI / 2;
    this.apexHalo.visible = false;
    this.scene.add(this.apexHalo);
    const shade = () => {
      const m = new THREE.Mesh(
        new THREE.CircleGeometry(0.46, 16),
        new THREE.MeshBasicMaterial({ color: "#000000", transparent: true, opacity: 0.35, depthWrite: false }),
      );
      m.rotation.x = -Math.PI / 2;
      m.position.y = 0.03;
      this.scene.add(m);
      return m;
    };
    this.shadeP = shade();
    this.shadeC = shade();
    this.buildHoop();
    this.net = new THREE.Mesh(
      new THREE.CylinderGeometry(0.22, 0.12, 0.45, 10, 1, true),
      new THREE.MeshBasicMaterial({ color: "#f4efe4", wireframe: true, transparent: true, opacity: 0.8 }),
    );
    this.net.position.set(RIM.x, 2.72, RIM.z);
    this.scene.add(this.net);
    this.crowd = this.makeCrowd();
    this.cousins = makeCousins(this.scene);
    calmShadows(this.cousins.juice);
    calmShadows(this.cousins.kerf);
    const dj = makeDj(this.scene);
    this.dj = dj.rig;
    this.djCanvas = dj.canvas;
    this.djTex = dj.tex;
    paintDj(this.djCanvas.getContext("2d")!, "smile", 0, false);
    this.djTex.needsUpdate = true;
    this.ghost = new THREE.Mesh(
      new THREE.RingGeometry(0.28, 0.42, 18),
      new THREE.MeshBasicMaterial({ color: "#ff7a18", side: THREE.DoubleSide, transparent: true, opacity: 0.75 }),
    );
    this.ghost.rotation.x = -Math.PI / 2;
    this.ghost.visible = false;
    this.scene.add(this.ghost);
    this.glow = new THREE.Mesh(
      new THREE.TorusGeometry(0.62, 0.04, 6, 20),
      new THREE.MeshBasicMaterial({ color: "#ffb020", transparent: true, opacity: 0.9 }),
    );
    this.glow.rotation.x = Math.PI / 2;
    this.glow.visible = false;
    this.scene.add(this.glow);
    const dragMat = new THREE.MeshBasicMaterial({ color: "#7f8cff", side: THREE.DoubleSide, transparent: true, opacity: 0.8 });
    this.dragA = new THREE.Mesh(new THREE.RingGeometry(0.42, 0.62, 22), dragMat);
    this.dragB = new THREE.Mesh(new THREE.RingGeometry(0.42, 0.62, 22), dragMat);
    this.dragA.rotation.x = -Math.PI / 2;
    this.dragB.rotation.x = -Math.PI / 2;
    this.dragA.visible = false;
    this.dragB.visible = false;
    this.scene.add(this.dragA, this.dragB);
    this.vel = new Float32Array(64 * 3);
    this.pmesh = new THREE.InstancedMesh(new THREE.SphereGeometry(0.07, 6, 5), fresh("#ff7a18"), 64);
    this.pmesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.pmesh.count = 0;
    const hidden = new THREE.Object3D();
    hidden.position.set(0, -8, 0);
    hidden.scale.setScalar(0);
    hidden.updateMatrix();
    for (let i = 0; i < 64; i++) this.pmesh.setMatrixAt(i, hidden.matrix);
    this.scene.add(this.pmesh);
    const sc = document.createElement("canvas");
    sc.width = 256;
    sc.height = 128;
    this.scoreCtx = sc.getContext("2d")!;
    this.scoreTex = new THREE.CanvasTexture(sc);
    const board = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.15), new THREE.MeshBasicMaterial({ map: this.scoreTex }));
    board.position.set(6.2, 2.3, 12.2);
    board.rotation.y = -0.55;
    this.board = board;
    this.scene.add(board);
    this.washMat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.45, depthWrite: false });
    const wash = new THREE.Mesh(new THREE.PlaneGeometry(14.2, 12.6), this.washMat);
    wash.rotation.x = -Math.PI / 2;
    wash.position.set(0, 0.08, 7);
    wash.renderOrder = 3;
    this.wash = wash;
    this.scene.add(wash);
    this.scene.add(this.propGroup);
    this.buildGate();
    this.buildMuseum();
    this.setCourt(COURTS[0]);
    this.setTrim("stock");
    this.buildAnnex();
  }

  private buildHoop() {
    this.hoop = new THREE.Group();
    this.scene.add(this.hoop);
    this.dressHoop("street");
  }

  private dressHoop(brand: "juice" | "kerf" | "street") {
    const g = this.hoop;
    if (!g) return;
    g.clear();
    const pole = brand === "juice" ? "#4a1c78" : brand === "kerf" ? "#1c6b32" : "#d7d2c8";
    box(g, 0.14, 3.35, 0.14, pole, 0, 1.65, 0.02);
    box(g, 0.1, 0.1, 0.7, pole, 0, 3.15, 0.85);
    if (brand === "juice") {
      box(g, 2.05, 1.55, 0.42, "#ff8a1a", 0, 3.55, 0.62);
      box(g, 2.15, 0.42, 0.48, "#6d2fa8", 0, 4.45, 0.62);
      box(g, 2.15, 0.22, 0.48, "#4a1c78", 0, 2.72, 0.62);
      const word = new THREE.Mesh(new THREE.PlaneGeometry(1.35, 0.28), new THREE.MeshBasicMaterial({ map: wordTex("JUICE", "#f2c14e", "#6d2fa8") }));
      word.position.set(0, 4.45, 0.88);
      g.add(word);
      const face = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 1.15), new THREE.MeshBasicMaterial({ map: juiceHoopFace(), transparent: true }));
      face.position.set(0, 3.45, 0.84);
      g.add(face);
      const straw = new THREE.Group();
      straw.position.set(0.28, 4.7, 0.4);
      straw.rotation.z = -0.9;
      box(straw, 0.12, 0.7, 0.12, "#f7f4ee", 0, 0.28, 0);
      const hook = new THREE.Group();
      hook.position.set(0.22, 0.62, 0);
      hook.rotation.z = 1.2;
      box(hook, 0.1, 0.36, 0.1, "#e6d3b0", 0, 0.12, 0);
      straw.add(hook);
      g.add(straw);
      box(g, 0.22, 0.28, 0.1, "#f0b429", -0.28, 4.82, 0.62);
      box(g, 0.22, 0.42, 0.1, "#f0b429", 0, 4.9, 0.62);
      box(g, 0.22, 0.28, 0.1, "#f0b429", 0.28, 4.82, 0.62);
      box(g, 0.45, 0.28, 0.1, "#ffb020", -1.25, 3.8, 0.78);
      box(g, 0.32, 0.36, 0.1, "#ff8a1a", 1.28, 3.15, 0.74);
    } else if (brand === "kerf") {
      const plates: [number, number, number, number][] = [
        [0, 3.7, 1.15, 0.85],
        [-0.95, 3.9, 0.7, 0.6],
        [0.95, 3.9, 0.7, 0.6],
        [-1.35, 3.25, 0.5, 0.7],
        [1.35, 3.25, 0.5, 0.7],
        [0, 4.45, 0.9, 0.4],
        [-0.55, 2.95, 0.6, 0.4],
        [0.55, 2.95, 0.6, 0.4],
      ];
      for (const [x, y, w, h] of plates) {
        box(g, w, h, 0.28, "#2f9a45", x, y, 0.62);
        box(g, w * 0.62, h * 0.5, 0.06, "#145c28", x, y, 0.78);
      }
      const face = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 1.7), new THREE.MeshBasicMaterial({ map: kerfHoopFace(), transparent: true }));
      face.position.set(0, 3.6, 0.82);
      g.add(face);
      box(g, 0.1, 0.4, 0.08, "#3aa0ff", -0.55, 2.55, 0.8);
      box(g, 0.1, 0.55, 0.08, "#3aa0ff", 0.62, 2.45, 0.78);
      box(g, 0.08, 0.32, 0.06, "#7ec8ff", 0.1, 2.6, 0.84);
    } else {
      box(g, 0.1, 0.1, 1.05, "#d7d2c8", 0, 3.2, 0.5);
      const glass = new THREE.Mesh(
        new THREE.BoxGeometry(1.7, 1.05, 0.06),
        new THREE.MeshToonMaterial({ color: "#f7f4ee", transparent: true, opacity: 0.55, gradientMap: GRAD }),
      );
      glass.position.set(0, 3.45, 0.95);
      g.add(glass);
      box(g, 0.55, 0.38, 0.03, "#e23b2f", 0, 3.28, 1.0);
    }
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.23, 0.025, 8, 20), this.rimMat);
    rim.rotation.x = Math.PI / 2;
    rim.position.set(RIM.x, RIM.y, RIM.z);
    g.add(rim);
    this.hoopRim = rim;
    const net = this.net?.material as THREE.MeshBasicMaterial | undefined;
    if (net) net.color.set(brand === "kerf" ? "#9fd4ff" : brand === "juice" ? "#ffd27a" : "#f4efe4");
  }

  private makeCrowd() {
    const body = new THREE.CapsuleGeometry(0.18, 0.46, 4, 8);
    body.translate(0, 0.42, 0);
    const head = new THREE.SphereGeometry(0.14, 12, 10);
    head.translate(0, 0.9, 0);
    const merged = mergeGeometries([body, head]) ?? body;
    const mesh = new THREE.InstancedMesh(merged, mat("#ffffff"), 28);
    const dummy = new THREE.Object3D();
    const colors = ["#141210", "#f4efe4", "#e23b2f", "#ff7a18", "#ffb020"];
    for (let i = 0; i < 28; i++) {
      const side = i < 14 ? -1 : 1;
      dummy.position.set(side * 8.4, 0.5, 1.6 + (i % 14) * 0.82);
      dummy.scale.set(1, 0.85 + (i % 4) * 0.12, 1);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
      mesh.setColorAt(i, new THREE.Color(colors[i % colors.length]));
    }
    this.scene.add(mesh);
    return mesh;
  }

  setCourt(def: CourtDef) {
    this.setSkybox(def.id === "skate" ? "skate" : def.brand === "kerf" ? "kerf" : "juice");
    this.baseSky = def.sky;
    this.courtLight = def;
    if (!this.circuitOn) {
      this.applySky(def.sky, 18, 48);
      this.applyCourtLight(def);
    }
    if (this.courtId === def.id) return;
    this.courtId = def.id;
    this.dressHoop(def.brand ?? "street");
    this.propGroup.clear();
    const groundMat = fresh("#ffffff");
    groundMat.map = paintAsphalt(def.ground);
    const ground = new THREE.Mesh(new THREE.BoxGeometry(24, 0.4, 22), groundMat);
    ground.position.set(0, -0.2, 7);
    ground.receiveShadow = true;
    this.propGroup.add(ground);
    const floor = def.id === "skate" ? "#12141c" : def.brand === "juice" ? "#3a1860" : def.brand === "kerf" ? "#143028" : "#5a4638";
    const court = new THREE.Mesh(
      new THREE.BoxGeometry(15.2, 0.04, 14.1),
      new THREE.MeshLambertMaterial({ color: floor, map: paintAsphalt(def.id === "skate" ? "#161820" : def.brand === "kerf" ? "#1a4034" : def.brand === "juice" ? "#4a2870" : "#4a3b30") }),
    );
    court.position.set(0, 0.02, 7);
    court.receiveShadow = true;
    this.propGroup.add(court);
    const slab = (x: number, z: number, w: number, h: number, d: number, hex: string) => {
      box(this.propGroup, w, h, d, hex, x, h / 2, z);
    };
    if (def.prop === "barrel") {
      slab(-6.2, -0.6, 0.7, 1.05, 0.7, def.accent);
      slab(5.4, -0.4, 0.9, 0.8, 0.9, "#2a241c");
    } else if (def.prop === "laundry") {
      for (let i = 0; i < 4; i++) slab(-5 + i * 1.1, -0.2, 0.7, 2.2, 0.06, i % 2 ? "#f4efe4" : def.accent);
    } else if (def.prop === "ramp") {
      this.dressSkate();
    } else if (def.prop === "city") {
      for (let i = 0; i < 5; i++) slab(-8 + i * 2.4, -1.6, 1.2, 1.6 + (i % 3) * 0.8, 1.2, i % 2 ? def.accent : "#2a2420");
    } else if (def.prop === "cars") {
      slab(8.6, 4, 2.1, 0.6, 1, "#e23b2f");
      slab(-8.4, 6, 2.1, 0.55, 1, "#141210");
    } else if (def.prop === "cabs") {
      for (let i = 0; i < 3; i++) slab(-8.6, 2.5 + i * 1.8, 0.7, 1.5, 0.45, i % 2 ? "#141210" : def.accent);
    } else {
      slab(0, -1.2, 5, 1.8, 0.15, "#141210");
      slab(0, -1.05, 2.2, 0.35, 0.05, def.accent);
    }
    this.addLandmark(def);
    const art = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false });
    const decal = new THREE.Mesh(new THREE.PlaneGeometry(15.2, 14.1), art);
    decal.rotation.x = -Math.PI / 2;
    decal.position.set(0, 0.055, 7);
    decal.renderOrder = 2;
    this.propGroup.add(decal);
    this.courtArt = art;
    this.paintCourt(def);
  }

  private dressSkate() {
    const g = this.propGroup;
    const neon = (hex: string) => new THREE.MeshBasicMaterial({ color: hex });
    const pipe = (x: number, z: number, yaw: number, hex: string) => {
      const rig = new THREE.Group();
      for (let i = 0; i < 6; i++) {
        const h = 0.16 + i * 0.2;
        box(rig, 2.4, h, 0.38, "#1a1c26", 0, h / 2, -i * 0.34);
      }
      const lip = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.06, 0.08), neon(hex));
      lip.position.set(0, 1.28, -1.7);
      rig.add(lip);
      const rail = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.05, 0.05), neon(hex));
      rail.position.set(0, 1.36, -1.55);
      rig.add(rail);
      rig.position.set(x, 0, z);
      rig.rotation.y = yaw;
      g.add(rig);
    };
    pipe(9.3, 4.2, -Math.PI / 2, "#39f3ff");
    pipe(-9.3, 8.4, Math.PI / 2, "#ff2bd6");
    pipe(9.1, 11.2, -0.4, "#7dff4a");
    const rail = (x: number, z: number, len: number, yaw: number, hex: string) => {
      const rig = new THREE.Group();
      box(rig, 0.06, 0.55, 0.06, "#2a2e38", -len / 2, 0.28, 0);
      box(rig, 0.06, 0.55, 0.06, "#2a2e38", len / 2, 0.28, 0);
      const bar = new THREE.Mesh(new THREE.BoxGeometry(len, 0.05, 0.05), neon(hex));
      bar.position.y = 0.58;
      rig.add(bar);
      rig.position.set(x, 0, z);
      rig.rotation.y = yaw;
      g.add(rig);
    };
    rail(-8.6, 3.2, 2.2, 0.3, "#ff7a18");
    rail(8.5, 6.6, 1.8, -0.2, "#39f3ff");
    box(g, 1.6, 0.12, 0.42, "#2a241c", -8.8, 0.42, 11.4);
    box(g, 1.6, 0.45, 0.08, "#2a241c", -8.8, 0.7, 11.58);
    box(g, 0.7, 0.45, 0.55, "#1a1c26", 8.7, 0.28, 2.2);
    box(g, 0.35, 0.22, 0.2, "#14161e", 8.7, 0.58, 2.2);
    const speaker = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.04, 10), neon("#7dff4a"));
    speaker.rotation.x = Math.PI / 2;
    speaker.position.set(8.55, 0.62, 2.05);
    g.add(speaker);
    for (const [x, z] of [[-8.6, 1.1], [8.6, 13.2], [-8.6, 13.2]] as const) {
      box(g, 0.08, 3.6, 0.08, "#2a2e38", x, 1.8, z);
      const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.12, 0.28), neon("#f4f0ff"));
      lamp.position.set(x, 3.55, z);
      g.add(lamp);
    }
    const board = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.08, 0.28), neon("#ff2bd6"));
    board.position.set(-8.5, 0.7, 5.4);
    board.rotation.z = 0.15;
    g.add(board);
    const skull = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.7), new THREE.MeshBasicMaterial({ map: skateSkull(), transparent: true }));
    skull.position.set(-8.55, 1.15, 5.4);
    g.add(skull);
  }

  private paintCourt(def: CourtDef) {
    if (!this.courtArt) return;
    const t = TRIMS[this.trimId] ?? TRIMS.stock;
    const prev = this.courtArt.map;
    this.courtArt.map = paintCourtArt(def, t.line, t.key, t.shape);
    this.courtArt.needsUpdate = true;
    prev?.dispose();
  }

  private addLandmark(def: CourtDef) {
    const files: Record<string, string> = {
      rust: "mural.jpg",
      laundry: "mural-laundry.jpg",
      skate: "mural-skate.jpg",
      roof: "mural-roof.jpg",
      park: "mural-park.jpg",
      arcade: "mural-arcade.jpg",
      arena: "mural-arena.jpg",
    };
    const name = files[def.id] ?? "mural.jpg";
    let mural = this.murals.get(name);
    if (!mural) {
      mural = new THREE.TextureLoader().load(`${import.meta.env.BASE_URL || "/"}tex/${name}`);
      mural.colorSpace = THREE.SRGBColorSpace;
      this.murals.set(name, mural);
    }
    const juice = def.brand === "juice";
    const kerf = def.brand === "kerf";
    const muralMat = juice || kerf
      ? new THREE.MeshBasicMaterial({ map: brandMural(juice ? "juice" : "kerf") })
      : def.id === "rasta"
        ? new THREE.MeshBasicMaterial({ map: rastaMural() })
        : def.id === "skate"
          ? new THREE.MeshBasicMaterial({ map: skateMural() })
          : new THREE.MeshBasicMaterial({ map: mural });
    const wall = new THREE.Mesh(new THREE.PlaneGeometry(16, 7.2), muralMat);
    wall.position.set(0, 3.4, -2.35);
    this.propGroup.add(wall);
    box(this.propGroup, 0.08, 3.4, 0.08, "#2a241c", -7.4, 1.7, 0.8);
    box(this.propGroup, 0.55, 0.1, 0.28, def.accent, -7.4, 3.4, 0.8);
    for (const x of [-9.1, 9.1]) {
      for (let i = 0; i < 9; i++) box(this.propGroup, 0.07, 1.6, 0.07, "#2a241c", x, 0.8, -0.6 + i * 1.7);
      box(this.propGroup, 0.05, 0.05, 14.5, "#3a322c", x, 1.35, 6);
      box(this.propGroup, 0.05, 0.05, 14.5, "#3a322c", x, 0.45, 6);
    }
    const tag = (text: string, x: number, y: number, z: number, rot: number, hex: string) => {
      const c = document.createElement("canvas");
      c.width = 256;
      c.height = 128;
      const g = c.getContext("2d")!;
      g.fillStyle = "#16120e";
      g.fillRect(0, 0, 256, 128);
      g.strokeStyle = hex;
      g.lineWidth = 8;
      g.strokeRect(10, 10, 236, 108);
      g.fillStyle = hex;
      g.font = "700 46px sans-serif";
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.fillText(text, 128, 68);
      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      const plane = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 1.1), new THREE.MeshBasicMaterial({ map: tex }));
      plane.position.set(x, y, z);
      plane.rotation.y = rot;
      this.propGroup.add(plane);
    };
    if (def.brand === "juice" || def.brand === "kerf") {
      const juice = def.brand === "juice";
      const ink = juice ? "#ff8a1a" : "#3aa0ff";
      const wood = juice ? "#4a1c78" : "#1c6b32";
      const fence = document.createElement("canvas");
      fence.width = 256;
      fence.height = 512;
      const fg = fence.getContext("2d")!;
      fg.fillStyle = juice ? "#241028" : "#0c2418";
      fg.fillRect(0, 0, 256, 512);
      fg.strokeStyle = "rgba(180,180,180,0.25)";
      fg.lineWidth = 2;
      for (let i = 0; i < 12; i++) {
        fg.beginPath();
        fg.moveTo(i * 22, 0);
        fg.lineTo(i * 22, 512);
        fg.moveTo(0, i * 44);
        fg.lineTo(256, i * 44);
        fg.stroke();
      }
      fg.fillStyle = ink;
      fg.font = "900 42px sans-serif";
      fg.textAlign = "center";
      fg.fillText(juice ? "JUICE" : "KERF", 128, 120);
      fg.fillStyle = juice ? "#f2c14e" : "#b6f5c4";
      fg.font = "900 28px sans-serif";
      fg.fillText(juice ? "CROWN" : "SHELL", 128, 280);
      const ftex = new THREE.CanvasTexture(fence);
      ftex.colorSpace = THREE.SRGBColorSpace;
      for (const x of [-8.7, 8.7]) {
        const panel = new THREE.Mesh(new THREE.PlaneGeometry(10, 2.4), new THREE.MeshBasicMaterial({ map: ftex }));
        panel.position.set(x, 1.35, 6.2);
        panel.rotation.y = x < 0 ? Math.PI / 2 : -Math.PI / 2;
        this.propGroup.add(panel);
      }
      tag(juice ? "JUICE" : "KERF", -8.3, 2.3, 3.2, 0.15, ink);
      tag(juice ? "CROWN" : "SHELL", 8.3, 2.3, 9.4, -0.2, juice ? "#f2c14e" : "#b6f5c4");
      box(this.propGroup, 1.8, 0.12, 0.45, wood, 8.7, 0.42, 6.2);
      box(this.propGroup, 1.8, 0.5, 0.1, wood, 8.7, 0.7, 6.38);
      box(this.propGroup, 1.6, 0.12, 0.45, wood, -8.7, 0.42, 8.6);
      box(this.propGroup, 0.7, 0.7, 0.7, juice ? "#ff8a1a" : "#2f9a45", -8.6, 0.35, 4.2);
      box(this.propGroup, 0.55, 0.55, 0.55, juice ? "#6d2fa8" : "#1c6b32", -8.2, 0.85, 4.2);
      box(this.propGroup, 0.55, 0.9, 0.55, "#2a241c", 8.8, 0.45, 3.2);
      box(this.propGroup, 0.7, 0.12, 0.7, ink, 8.8, 0.95, 3.2);
      for (const [x, z] of [[-8.8, 1.2], [8.8, 12.4]] as const) {
        box(this.propGroup, 0.1, 4.2, 0.1, "#2a241c", x, 2.1, z);
        box(this.propGroup, 0.7, 0.1, 0.28, ink, x, 4.1, z);
        box(this.propGroup, 0.12, 0.12, 0.12, "#f7f4ee", x - 0.18, 4.15, z);
        box(this.propGroup, 0.12, 0.12, 0.12, "#f7f4ee", x + 0.18, 4.15, z);
      }
      return;
    }
    if (def.id === "rust") {
      box(this.propGroup, 0.12, 3.4, 0.12, "#6a5438", -8.2, 1.7, 2.2);
      box(this.propGroup, 0.7, 0.16, 0.28, "#ffb020", -7.7, 3.2, 2.2);
      tag("ONE LIGHT", -8.4, 1.6, 6.4, 0.4, "#e23b2f");
    } else if (def.id === "laundry") {
      tag("OPEN LATE", -7.6, 1.7, 4.2, 0.5, "#ff7a18");
      box(this.propGroup, 0.08, 2.2, 1.4, "#d8d2c8", 8.3, 1.3, 8);
    } else if (def.id === "skate") {
      tag("1V1", -8.2, 2.4, 6.2, 0.4, "#7dff4a");
      tag("GRIND", 8.2, 2.2, 8.6, -0.5, "#ff7a18");
    } else if (def.id === "roof") {
      box(this.propGroup, 1.1, 2.4, 1.1, "#3a4550", -8.4, 1.2, 11.2);
      box(this.propGroup, 1.5, 0.7, 1.5, "#5c6a78", -8.4, 2.6, 11.2);
      tag("TANK", -8.2, 1.4, 8.2, 0.3, "#ffb090");
    } else if (def.id === "park") {
      box(this.propGroup, 2.2, 0.9, 0.16, "#141210", 7.8, 2.1, 10.4);
      box(this.propGroup, 0.7, 0.28, 0.04, "#e23b2f", 7.4, 2.15, 10.5);
      box(this.propGroup, 0.4, 0.28, 0.04, "#2a2a2a", 8.3, 2.15, 10.5);
      tag("OUT", 7.6, 1.15, 10.2, -0.4, "#ff7a18");
    } else if (def.id === "arcade") {
      box(this.propGroup, 2.6, 0.45, 0.2, "#ff7a18", -7.4, 2.5, 9.5);
      box(this.propGroup, 2.2, 0.28, 0.08, "#141210", -7.4, 2.5, 9.62);
      tag("INSERT", -7.2, 1.4, 7.2, 0.35, "#e23b2f");
    } else {
      box(this.propGroup, 0.2, 0.7, 1.6, "#ffb020", 8.1, 2.4, 9.2);
      box(this.propGroup, 0.5, 0.2, 0.5, "#ffb020", 8.1, 2.85, 9.2);
      tag("CROWN", 7.4, 1.3, 6.6, -0.5, "#ffb020");
    }
  }

  setNameplates(on: boolean) {
    this.namesOn = on;
  }

  showStanceGrips(on: boolean) {
    if (!this.grips.some((g) => g.userData.grip === "chest")) {
      for (const mesh of this.grips) mesh.removeFromParent();
      this.grips = [];
    }
    if (!this.grips.length || !this.player.root.getObjectById(this.grips[0].id)) {
      this.grips = [];
      const add = (parent: THREE.Object3D, id: string, y: number, z: number, color: string) => {
        const mesh = new THREE.Mesh(
          new THREE.SphereGeometry(0.085, 10, 8),
          new THREE.MeshBasicMaterial({ color, depthTest: false }),
        );
        mesh.position.set(0, y, z);
        mesh.renderOrder = 8;
        mesh.userData.grip = id;
        mesh.userData.ink = color;
        mesh.visible = false;
        parent.add(mesh);
        this.grips.push(mesh);
      };
      add(this.player.hip, "hips", 0.04, 0.16, "#ffb020");
      add(this.player.spine, "chest", 0.28, 0.16, "#e23b2f");
      add(this.player.lFore, "lelbow", 0.02, 0.12, "#c6ff4a");
      add(this.player.rFore, "relbow", 0.02, 0.12, "#c6ff4a");
      add(this.player.lFore, "lhand", -0.34, 0.05, "#ff7a18");
      add(this.player.rFore, "rhand", -0.34, 0.05, "#ff7a18");
      add(this.player.lShin, "lknee", 0.02, 0.12, "#f4efe4");
      add(this.player.rShin, "rknee", 0.02, 0.12, "#f4efe4");
      add(this.player.lShin, "lfoot", -0.42, 0.14, "#6aa4ff");
      add(this.player.rShin, "rfoot", -0.42, 0.14, "#6aa4ff");
      add(this.player.head, "head", 0.02, 0.22, "#d7dde6");
    }
    for (const mesh of this.grips) mesh.visible = on;
  }

  pickGrip(clientX: number, clientY: number, camera: THREE.Camera, canvas: HTMLCanvasElement) {
    const rect = canvas.getBoundingClientRect();
    const ndc = new THREE.Vector2(
      ((clientX - rect.left) / rect.width) * 2 - 1,
      -((clientY - rect.top) / rect.height) * 2 + 1,
    );
    this.gripRay.setFromCamera(ndc, camera);
    const hit = this.gripRay.intersectObjects(this.grips.filter((g) => g.visible), false)[0];
    const id = hit?.object.userData.grip as string | undefined;
    for (const mesh of this.grips) {
      const mat = mesh.material as THREE.MeshBasicMaterial;
      mat.color.set(mesh.userData.grip === id ? "#ffffff" : mesh.userData.ink);
    }
    return id ?? null;
  }

  focusGrip(id: string | null) {
    for (const mesh of this.grips) {
      const mat = mesh.material as THREE.MeshBasicMaterial;
      const on = mesh.userData.grip === id;
      mat.color.set(on ? "#ffffff" : mesh.userData.ink);
      mesh.scale.setScalar(on ? 1.45 : 1);
    }
  }

  setHub(on: boolean, room: 0 | 1 | 2 = 0) {
    this.museum.visible = on;
    this.lie.visible = on && room >= 1;
    this.fracture.visible = on && room >= 2;
    if (on) {
      this.applySky(room >= 2 ? "#070810" : "#120c0a", 8, 24);
      this.sun.intensity = 0.35;
      this.hemi.intensity = 0.35;
    }
  }

  setMarks(spots: { x: number; z: number }[]) {
    this.marks.forEach((m, i) => {
      const s = spots[i];
      m.visible = !!s;
      if (s) m.position.set(s.x, 0.68 + Math.sin(this.time * 3 + i) * 0.06, s.z);
    });
  }

  setDistort(on: boolean) {
    this.distort = on;
  }

  cueDj(face: DjFace, hold: number, then?: DjFace) {
    this.djFace = face;
    this.djHold = hold;
    this.djThen = then ?? null;
  }

  scratchDj() {
    this.djScratch = 0.7;
    this.crowdPop = Math.max(this.crowdPop, 0.85);
  }

  setDjWarp(on: boolean) {
    this.djWarp = on;
  }

  popCrowd(n: number) {
    this.crowdPop = Math.min(1.2, this.crowdPop + n);
  }

  private buildMuseum() {
    const g = new THREE.Group();
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.26, 0.38, 8), mat("#ffb020"));
    cup.position.set(0, 1.15, 9.35);
    g.add(cup);
    box(g, 0.72, 0.86, 0.72, "#2a241c", 0, 0.43, 9.35);
    box(g, 1.7, 1.15, 0.08, "#6b4a2a", 5.35, 1.65, 8.15);
    box(g, 0.5, 0.28, 0.36, "#141210", 3.55, 0.42, 11.15);
    box(g, 0.16, 0.1, 0.04, "#e23b2f", 3.55, 0.58, 11.32);
    this.lie = new THREE.Group();
    box(this.lie, 0.46, 0.36, 0.04, "#f4efe4", 4.95, 2.35, 8.1);
    box(this.lie, 0.46, 0.36, 0.04, "#ff7a18", 5.7, 2.35, 8.1);
    g.add(this.lie);
    this.fracture = new THREE.Group();
    box(this.fracture, 0.08, 2.4, 0.08, "#9ab0ff", -2.1, 1.2, 9.35);
    box(this.fracture, 0.08, 2.4, 0.08, "#ff7a18", 2.1, 1.2, 9.35);
    g.add(this.fracture);
    for (let i = 0; i < 4; i++) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.35, 0.16), mat("#ffb020"));
      post.visible = false;
      g.add(post);
      this.marks.push(post);
    }
    g.visible = false;
    this.museum = g;
    this.scene.add(g);
  }

  setCircuit(on: boolean, title = "", sky = "#05070d", accent = "#ff7a18", kicker = "A MEMORY") {
    this.circuitOn = on;
    this.gate.visible = on;
    if (on) {
      this.applySky(sky, 7, 26);
      this.hemi.intensity = 0.28;
      this.hemi.color.set("#9aafff");
      this.hemi.groundColor.set("#05070d");
      this.sun.intensity = 0.16;
      this.sun.color.set("#c5d0ff");
      this.rimL.intensity = 1.45;
      this.rimL.color.set(accent);
      this.rimL.position.set(-3, 7, 12);
      for (const lamp of this.practicals) lamp.intensity = 0.4;
      this.paintGate(title, accent, kicker);
    } else if (this.courtLight) {
      this.applySky(this.baseSky, 18, 48);
      this.applyCourtLight(this.courtLight);
    } else {
      this.applySky(this.baseSky, 16, 40);
      this.hemi.intensity = 0.9;
      this.hemi.color.set("#ffe0c2");
      this.hemi.groundColor.set("#1a120e");
      this.sun.intensity = 1.45;
      this.sun.color.set("#fff4e6");
      this.rimL.intensity = 0.85;
      this.rimL.color.set("#ff7a18");
      this.rimL.position.set(-7, 6, -2);
    }
  }

  private applyCourtLight(def: CourtDef) {
    const pack = COURT_LIGHT[def.id] ?? COURT_LIGHT.rust;
    this.hemi.color.set(pack.hemi);
    this.hemi.groundColor.set(pack.ground);
    this.hemi.intensity = pack.hemiI;
    this.sun.color.set(pack.sun);
    this.sun.intensity = pack.sunI;
    this.sunBase.set(pack.pos[0], pack.pos[1], pack.pos[2]);
    this.aimSun();
    this.rimL.color.set(pack.rim);
    this.rimL.intensity = pack.rimI;
    this.rimL.position.set(pack.rimAt[0], pack.rimAt[1], pack.rimAt[2]);
    this.practicals[0].color.set(pack.rim);
    this.practicals[0].intensity = pack.prac;
    this.practicals[1].color.set(pack.sun);
    this.practicals[1].intensity = pack.prac * 0.6;
    const fog = this.scene.fog as THREE.Fog;
    fog.color.set(def.sky);
  }

  private applySky(hex: string, near: number, far: number) {
    const fog = this.scene.fog as THREE.Fog;
    fog.color.set(hex);
    fog.near = near;
    fog.far = far;
  }

  setSkybox(id = "juice") {
    const file = SKYBOXES[id] ?? SKYBOXES.juice;
    let tex = this.skyMaps.get(file);
    if (!tex) {
      tex = new THREE.TextureLoader().load(`${import.meta.env.BASE_URL || "/"}tex/${file}`);
      tex.colorSpace = THREE.SRGBColorSpace;
      this.skyMaps.set(file, tex);
    }
    const mat = this.skyShell.material as THREE.MeshBasicMaterial;
    mat.color.set(id === "kerf" ? "#147a48" : id === "skate" ? "#ffffff" : "#d06020");
    mat.map = tex;
    mat.needsUpdate = true;
  }

  private buildGate() {
    const g = new THREE.Group();
    const post = (x: number) => {
      box(g, 0.32, 3.5, 0.32, "#12161e", x, 1.75, 11.4);
      box(g, 0.42, 0.1, 0.42, "#ff7a18", x, 3.46, 11.4);
    };
    post(-2.7);
    post(2.7);
    const c = document.createElement("canvas");
    c.width = 512;
    c.height = 128;
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    const banner = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true }));
    banner.position.set(0.2, 3.55, 10.55);
    banner.scale.set(3.4, 0.85, 1);
    g.add(banner);
    const glow = new THREE.Mesh(
      new THREE.BoxGeometry(5.4, 0.05, 0.22),
      new THREE.MeshBasicMaterial({ color: "#ff7a18" }),
    );
    glow.position.set(0, 0.04, 10.85);
    g.add(glow);
    g.visible = false;
    this.scene.add(g);
    this.gate = g;
    this.gateCanvas = c;
    this.gateTex = tex;
    this.gateGlow = glow;
  }

  private paintGate(title: string, accent: string, kicker = "A MEMORY") {
    const g = this.gateCanvas.getContext("2d")!;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, 512, 128);
    g.fillStyle = "#070b14";
    g.fillRect(0, 0, 512, 128);
    g.strokeStyle = accent;
    g.lineWidth = 12;
    g.strokeRect(8, 8, 496, 112);
    g.fillStyle = accent;
    g.font = "700 26px sans-serif";
    g.textAlign = "center";
    g.fillText(kicker, 256, 40);
    g.fillStyle = "#f4efe4";
    g.font = "700 46px sans-serif";
    g.fillText(title.toUpperCase().slice(0, 18), 256, 96);
    this.gateTex.needsUpdate = true;
    (this.gateGlow.material as THREE.MeshBasicMaterial).color.set(accent);
  }

  setPlayerLook(load: Loadout, live = true) {
    this.scene.remove(this.player.root);
    this.playerLive = live;
    this.player = buildFig({
      fit: load.fit,
      skin: load.skin,
      name: load.name || "CROWN",
      chain: load.chain,
      phones: load.phones,
      wrist: load.wrist,
      hat: load.hat,
      hair: load.hair,
      eyes: load.eyes,
      goggles: load.goggles,
      sleeve: load.sleeve,
      socks: load.socks,
      halo: load.halo,
      tail: load.tail,
      backpack: load.backpack,
      shellpack: load.shellpack,
      mask: load.mask,
      mood: load.mood,
      height: 1,
      bulk: 1,
      rival: false,
      mark: "crown",
    });
    this.scene.add(this.player.root);
    calmShadows(this.player.root);
    this.applyBody();
    this.setBall(load.ball);
    this.setTrim(load.trim);
  }

  setBody(id: "carton" | "human") {
    this.bodyChoice = id;
    this.applyBody();
  }

  private loadHuman() {
    const url = `${import.meta.env.BASE_URL}models/kerf-human.glb`;
    new GLTFLoader().load(url, (gltf) => {
      this.humanTemplate = gltf.scene;
      this.applyBody();
    });
  }

  private applyBody() {
    const use = this.playerLive && this.bodyChoice === "human" && this.humanTemplate;
    if (use) {
      if (!this.human) this.human = new HumanPuppet(this.humanTemplate!);
      this.player.root.add(this.human.root);
      this.player.root.userData.human = this.human;
      this.human.root.visible = true;
      this.cartonMeshes(false);
      return;
    }
    if (this.human) this.human.root.visible = false;
    delete this.player.root.userData.human;
    this.cartonMeshes(true);
  }

  private cartonMeshes(on: boolean) {
    const skip = new Set<THREE.Object3D>();
    if (this.human) this.human.root.traverse((o) => skip.add(o));
    this.player.root.traverse((o) => {
      if (skip.has(o)) return;
      const mesh = o as THREE.Mesh;
      if (mesh.isMesh) mesh.visible = on;
    });
  }

  setAllyLook(load: Loadout) {
    this.scene.remove(this.ally.root);
    this.ally = buildFig({
      fit: load.fit,
      skin: load.skin,
      name: load.name || "LANE",
      chain: load.chain,
      phones: load.phones,
      wrist: load.wrist,
      hat: load.hat,
      hair: load.hair,
      eyes: load.eyes,
      goggles: load.goggles,
      sleeve: load.sleeve,
      socks: load.socks,
      halo: load.halo,
      tail: load.tail,
      backpack: load.backpack,
      shellpack: load.shellpack,
      mask: load.mask,
      mood: load.mood,
      height: 1,
      bulk: 1,
      rival: false,
      mark: "crown",
    });
    this.scene.add(this.ally.root);
    calmShadows(this.ally.root);
  }

  setRival(name: string, fit: FitId, skin: number, height: number, bulk: number, mark = "mike") {
    this.scene.remove(this.cpu.root);
    this.cpu = buildFig({
      fit,
      skin,
      name,
      chain: mark === "coin",
      phones: false,
      wrist: true,
      hat: "none",
      hair: mark === "ollie" ? "fade" : "bald",
      eyes: mark === "light" ? "sleepy" : "normal",
      goggles: false,
      sleeve: false,
      backpack: false,
      shellpack: false,
      mask: "none",
      mood: mark === "meter" ? "mean" : "cool",
      height,
      bulk,
      rival: true,
      mark,
    });
    this.scene.add(this.cpu.root);
    calmShadows(this.cpu.root);
  }

  setBall(id: BallId) {
    this.ballId = id;
    const prev = this.ballMat.map;
    this.ballMat.map = paintBall(id);
    this.ballMat.needsUpdate = true;
    prev?.dispose();
  }

  setTrim(id: TrimId) {
    this.trimId = id;
    const t = TRIMS[id] ?? TRIMS.stock;
    this.lineMat.color.set(t.line);
    this.keyMat.color.set(t.key);
    this.rimMat.color.set(t.rim);
    const old = this.washMat.map;
    this.washMat.map = paintWash(t.wash === "#00000000" ? "#ffffff" : t.wash);
    this.washMat.opacity = id === "stock" ? 0 : 0.1;
    this.washMat.needsUpdate = true;
    old?.dispose();
    if (this.courtLight) this.paintCourt(this.courtLight);
  }

  burst(x: number, y: number, z: number, kind = "pop") {
    const hex =
      kind === "green" ? "#c6ff4a" :
      kind === "ankle" ? "#ffb020" :
      kind === "drag" || kind === "plant" ? "#c8b89a" :
      kind === "read" || kind === "clamp" ? "#f4efe4" :
      kind === "picked" || kind === "locked" ? "#ff7a18" :
      kind === "swat" || kind === "block" ? "#7eb6ff" :
      kind === "myth" || kind === "dunk" ? "#ffd56a" :
      kind === "streak" ? "#fff6ea" :
      "#ff7a18";
    const count = kind === "dunk" || kind === "poster" ? 28 : kind === "streak" ? 6 : 12;
    for (let n = 0; n < count; n++) {
      let slot = -1;
      for (let i = 0; i < 64; i++) if (this.life[i] <= 0) { slot = i; break; }
      if (slot < 0) return;
      this.life[slot] = kind === "dunk" ? 0.7 : 0.55;
      const kick = kind === "dunk" ? 11 : kind === "streak" ? 4 : 7;
      this.vel[slot * 3] = (Math.random() - 0.5) * kick;
      this.vel[slot * 3 + 1] = 2 + Math.random() * (kind === "dunk" ? 8 : 5);
      this.vel[slot * 3 + 2] = (Math.random() - 0.5) * kick;
      const o = this.partDummy;
      o.position.set(x, y, z);
      o.rotation.set(0, 0, 0);
      o.scale.set(1, 1, 1);
      o.updateMatrix();
      this.pmesh.setMatrixAt(slot, o.matrix);
      this.pmesh.setColorAt(slot, this.burstInk.set(n % 2 ? hex : "#f4efe4"));
    }
    this.pmesh.count = 64;
    this.pmesh.instanceMatrix.needsUpdate = true;
    if (this.pmesh.instanceColor) this.pmesh.instanceColor.needsUpdate = true;
  }

  private mateBall!: THREE.Mesh;
  private ally!: Rig;
  private bodyChoice: "carton" | "human" = "carton";
  private playerLive = true;
  private human: HumanPuppet | null = null;
  private humanTemplate: THREE.Object3D | null = null;
  private wing!: Rig;
  private pulp!: THREE.Group;
  private kerflip!: THREE.Group;
  private annex!: THREE.Group;
  private wash!: THREE.Mesh;
  private board!: THREE.Mesh;
  private burstInk = new THREE.Color();
  private dreadTmp = new THREE.Vector3();
  private sunBase = new THREE.Vector3(6, 14, 9);
  private shownCourt = "";
  private walkFog = false;
  private brotherWalk = false;

  parkBrothers() {
    this.brotherWalk = false;
    this.pulp.position.set(TWOS_SIDE.pulp.x, 0, TWOS_SIDE.pulp.z);
    this.pulp.rotation.y = Math.PI / 2;
    this.kerflip.position.set(TWOS_SIDE.kerflip.x, 0, TWOS_SIDE.kerflip.z);
    this.kerflip.rotation.y = Math.PI / 2;
  }

  meetBrothers() {
    this.brotherWalk = false;
    this.pulp.position.set(TWOS_RIM.x - 1.4, 0, 6.4);
    this.pulp.rotation.y = -Math.PI / 2;
    this.kerflip.position.set(TWOS_RIM.x + 1.35, 0, 6.1);
    this.kerflip.rotation.y = -Math.PI / 2;
  }

  sendBrothersHome() {
    this.brotherWalk = true;
  }

  tickBrothers(dt: number) {
    if (!this.brotherWalk) return;
    const step = (group: THREE.Group, goal: { x: number; z: number }) => {
      group.position.x += (goal.x - group.position.x) * Math.min(1, dt * 1.7);
      group.position.z += (goal.z - group.position.z) * Math.min(1, dt * 1.7);
      group.rotation.y = Math.PI / 2;
    };
    step(this.pulp, TWOS_SIDE.pulp);
    step(this.kerflip, TWOS_SIDE.kerflip);
  }

  private buildAnnex() {
    const annex = new THREE.Group();
    this.annex = annex;
    this.scene.add(annex);
    const pathW = TWOS_PATH.maxX - TWOS_PATH.minX;
    const pathD = TWOS_PATH.maxZ - TWOS_PATH.minZ;
    const midZ = (TWOS_PATH.minZ + TWOS_PATH.maxZ) / 2;
    const street = new THREE.Mesh(
      new THREE.BoxGeometry(pathW, 0.08, pathD),
      new THREE.MeshLambertMaterial({ color: "#2a241c" }),
    );
    street.position.set((TWOS_PATH.minX + TWOS_PATH.maxX) / 2, 0.02, midZ);
    street.receiveShadow = true;
    annex.add(street);
    const lane = new THREE.Mesh(
      new THREE.BoxGeometry(pathW - 1.2, 0.02, 0.28),
      new THREE.MeshBasicMaterial({ color: "#f0b429" }),
    );
    lane.position.set((TWOS_PATH.minX + TWOS_PATH.maxX) / 2, 0.07, midZ);
    annex.add(lane);
    for (let i = 0; i < 8; i++) {
      const x = TWOS_PATH.minX + 1.6 + i * 2.6;
      box(annex, 0.16, 2.4, 0.16, "#1a120e", x, 1.2, TWOS_PATH.minZ + 0.35);
      box(annex, 0.16, 2.4, 0.16, "#1a120e", x, 1.2, TWOS_PATH.maxZ - 0.35);
      box(annex, 0.34, 0.34, 0.34, "#ffb020", x, 2.45, TWOS_PATH.minZ + 0.35);
      box(annex, 0.34, 0.34, 0.34, "#ffb020", x, 2.45, TWOS_PATH.maxZ - 0.35);
    }
    box(annex, 0.4, 3.4, 0.4, "#141820", TWOS_GATE - 0.2, 1.7, TWOS_PATH.minZ + 0.4);
    box(annex, 0.4, 3.4, 0.4, "#141820", TWOS_GATE - 0.2, 1.7, TWOS_PATH.maxZ - 0.4);
    box(annex, 0.5, 0.36, pathD, "#f0b429", TWOS_GATE - 0.2, 3.35, midZ);
    const sign = document.createElement("canvas");
    sign.width = 512;
    sign.height = 128;
    const sg = sign.getContext("2d")!;
    sg.fillStyle = "#141820";
    sg.fillRect(0, 0, 512, 128);
    sg.fillStyle = "#f0b429";
    sg.font = "900 54px sans-serif";
    sg.textAlign = "center";
    sg.fillText("JUICEBALL 2.0", 256, 82);
    const signTex = new THREE.CanvasTexture(sign);
    signTex.colorSpace = THREE.SRGBColorSpace;
    const board = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 0.85), new THREE.MeshBasicMaterial({ map: signTex }));
    board.position.set(TWOS_PATH.minX + 1.1, 2.3, midZ);
    board.rotation.y = -Math.PI / 2;
    annex.add(board);
    const mouth = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 0.7), new THREE.MeshBasicMaterial({ map: signTex }));
    mouth.position.set(8.6, 1.8, 5.1);
    mouth.rotation.y = -0.7;
    annex.add(mouth);

    const floor = new THREE.Mesh(
      new THREE.BoxGeometry(16.4, 0.08, 15.2),
      new THREE.MeshLambertMaterial({ color: "#14182a" }),
    );
    floor.position.set(TWOS_RIM.x, 0.03, 7);
    floor.receiveShadow = true;
    annex.add(floor);
    const line = (w: number, d: number, x: number, z: number) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.02, d), new THREE.MeshBasicMaterial({ color: "#f0b429" }));
      m.position.set(x, 0.08, z);
      annex.add(m);
    };
    line(14.6, 0.1, TWOS_RIM.x, TWOS_COURT.minZ + 0.2);
    line(14.6, 0.1, TWOS_RIM.x, TWOS_COURT.maxZ - 0.2);
    line(0.1, 13.4, TWOS_COURT.minX + 0.35, 7);
    line(0.1, 13.4, TWOS_COURT.maxX - 0.35, 7);
    line(4.2, 0.1, TWOS_RIM.x, 5.6);
    line(0.1, 4.4, TWOS_RIM.x - 2.1, 3.5);
    line(0.1, 4.4, TWOS_RIM.x + 2.1, 3.5);
    box(annex, 16.2, 3.2, 0.3, "#1b1030", TWOS_RIM.x, 1.6, -0.4);
    const wallWord = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 1.05), new THREE.MeshBasicMaterial({ map: signTex }));
    wallWord.position.set(TWOS_RIM.x, 2.15, -0.2);
    annex.add(wallWord);
    const hoop = new THREE.Group();
    hoop.position.set(TWOS_RIM.x, 0, 0);
    box(hoop, 0.16, 3.4, 0.16, "#f0b429", 0, 1.7, 0.02);
    box(hoop, 1.9, 1.2, 0.12, "#9b1d3a", 0, 3.45, 0.7);
    box(hoop, 1.9, 0.28, 0.14, "#24306a", 0, 4.15, 0.7);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.23, 0.028, 8, 20), new THREE.MeshBasicMaterial({ color: "#f0b429" }));
    rim.rotation.x = Math.PI / 2;
    rim.position.set(0, TWOS_RIM.y, TWOS_RIM.z);
    hoop.add(rim);
    annex.add(hoop);
    const brothers = sculptBrothers(this.scene);
    this.pulp = brothers.pulp;
    this.kerflip = brothers.kerflip;
    calmShadows(this.pulp);
    calmShadows(this.kerflip);
    this.parkBrothers();
  }

  setLiveCourt(kind: "block" | "bridge" | "twos") {
    if (kind === this.shownCourt) return;
    this.shownCourt = kind;
    const annexOn = kind !== "block";
    const blockOn = kind !== "twos";
    this.hold(this.annex, annexOn);
    this.hold(this.pulp, annexOn);
    this.hold(this.kerflip, annexOn);
    this.hold(this.propGroup, blockOn);
    this.hold(this.crowd, blockOn);
    this.hold(this.cousins.juice, blockOn);
    this.hold(this.cousins.kerf, blockOn);
    if (this.hoop) this.hold(this.hoop, blockOn);
    this.hold(this.dj.root, blockOn);
    this.hold(this.board, blockOn);
    this.hold(this.wash, blockOn);
    if (kind === "twos") this.net.position.set(TWOS_RIM.x, 2.72, TWOS_RIM.z);
    else this.net.position.set(RIM.x, 2.72, RIM.z);
    this.hold(this.net, true);
    this.aimSun();
  }

  private hold(obj: THREE.Object3D, on: boolean) {
    obj.visible = on;
    if (on) {
      if (!obj.parent) this.scene.add(obj);
    } else if (obj.parent) obj.removeFromParent();
  }

  private aimSun() {
    const ox = this.shownCourt === "twos" ? TWOS_RIM.x : this.shownCourt === "bridge" ? 16 : 0;
    this.sun.position.set(this.sunBase.x + ox, this.sunBase.y, this.sunBase.z);
    this.sun.target.position.set(ox, 0, 7);
    this.sun.target.updateMatrixWorld();
  }

  private parkRig(r: Rig) {
    if (!r.root.parent && !r.root.visible) return;
    r.root.visible = false;
    r.root.removeFromParent();
  }

  private wakeRig(r: Rig) {
    if (!r.root.parent) this.scene.add(r.root);
    r.root.visible = true;
  }

  setWalkFog(on: boolean) {
    if (on === this.walkFog) return;
    this.walkFog = on;
    const fog = this.scene.fog as THREE.Fog;
    if (on) {
      fog.near = 26;
      fog.far = 92;
      this.skyShell.scale.setScalar(2.2);
    } else {
      this.skyShell.scale.setScalar(1);
      if (this.courtLight) this.applySky(this.courtLight.sky, 18, 48);
    }
  }

  placeBrothers(pulp: FigSnap, kerflip: FigSnap) {
    this.brotherWalk = false;
    const put = (group: THREE.Group, snap: FigSnap) => {
      group.position.set(snap.x, snap.y, snap.z);
      group.rotation.y = snap.yaw;
    };
    put(this.pulp, pulp);
    put(this.kerflip, kerflip);
  }

  setSquad(mate: FigSnap | null, wing: FigSnap | null, ball: { x: number; y: number; z: number }) {
    const show = (rig: Rig, snap: FigSnap | null) => {
      if (!snap || snap.hide) {
        this.parkRig(rig);
        return;
      }
      this.wakeRig(rig);
      this.place(rig, snap, ball, 0.016);
    };
    show(this.ally, mate);
    show(this.wing, wing);
  }

  setMate(x: number, y: number, z: number, on: boolean) {
    if (!this.mateBall) return;
    this.mateBall.visible = on;
    if (on) this.mateBall.position.set(x, y, z);
  }

  dunkPop(x: number, y: number, z: number) {
    this.burst(x, y, z, "dunk");
    this.burst(x, 0.25, z, "plant");
  }

  paintScore(a: number, b: number) {
    const key = `${a}-${b}`;
    if (key === this.shown) return;
    this.shown = key;
    const g = this.scoreCtx;
    g.fillStyle = "#141210";
    g.fillRect(0, 0, 256, 128);
    g.fillStyle = "#ff7a18";
    g.fillRect(0, 0, 256, 8);
    g.fillStyle = "#f4efe4";
    g.font = "700 54px sans-serif";
    g.textAlign = "center";
    g.fillText(`${a}  ${b}`, 128, 78);
    g.font = "700 18px sans-serif";
    g.fillStyle = "#ff7a18";
    g.fillText("JUICEBALL", 128, 110);
    this.scoreTex.needsUpdate = true;
  }

  sync(p: FigSnap, c: FigSnap, ball: { x: number; y: number; z: number; fade?: boolean; splash?: boolean }, dt: number, hype: number, ghost: { x: number; z: number } | null, glow: boolean, react: number) {
    this.time += dt;
    for (const rig of [this.player, this.cpu]) {
      for (const ch of rig.root.children) {
    if ((ch as THREE.Sprite).isSprite) ch.visible = this.namesOn && !this.circuitOn;
      }
    }
    this.place(this.player, p, ball, dt);
    this.place(this.cpu, c, ball, dt);
    const holder = p.possess && p.form ? p : c.possess && c.form ? c : null;
    if (holder?.form) {
      const rig = holder === p ? this.player : this.cpu;
      const held = ballInHand(rig, dunkHands(holder.form, holder.animT));
      if (held) {
        ball.x = held.x;
        ball.y = held.y;
        ball.z = held.z;
      }
    }
    const plant = (shade: THREE.Mesh, snap: FigSnap) => {
      const lift = Math.max(0, snap.y);
      shade.position.set(snap.x, 0.03, snap.z);
      const s = Math.max(0.25, 1 - lift * 0.35);
      shade.scale.setScalar(s);
      (shade.material as THREE.MeshBasicMaterial).opacity = 0.28 * s;
    };
    plant(this.shadeP, p);
    plant(this.shadeC, c);
    this.ball.position.set(ball.x, ball.y, ball.z);
    this.ball.rotation.y += dt * 3;
    const myth = !!ball.fade && ball.y > 0.45;
    const lob = !!ball.splash && ball.y > 0.4 && !myth;
    this.fadeAura.visible = myth;
    this.splashAura.visible = lob;
    this.ballMat.color.set(myth ? "#ffe08a" : lob ? "#ffd0a0" : "#ffffff");
    if (myth) {
      this.fadeAura.position.set(ball.x, ball.y, ball.z);
      this.fadeAura.rotation.y += dt * 2.4;
      this.fadeAura.rotation.z = Math.sin(this.time * 7) * 0.45;
      const s = 1 + Math.sin(this.time * 11) * 0.14;
      this.fadeAura.scale.setScalar(s);
      this.fadeAura.children[0].rotation.z += dt * 5;
      this.fadeAura.children[1].rotation.y += dt * 4;
      if (Math.floor(this.time * 8) !== Math.floor((this.time - dt) * 8)) this.burst(ball.x, ball.y, ball.z, "myth");
    }
    if (lob) {
      this.splashAura.position.set(ball.x, ball.y, ball.z);
      this.splashAura.rotation.y += dt * 3;
      const pulse = 1 + Math.sin(this.time * 14) * 0.18;
      this.splashAura.children[0].scale.setScalar(pulse);
      this.splashAura.children.forEach((ch, i) => {
        if (i < 2) return;
        const a = this.time * 7 + i * 1.05;
        const r = 0.34 + (i % 3) * 0.08;
        ch.position.set(Math.cos(a) * r, Math.sin(a * 1.6) * 0.22, Math.sin(a) * r);
      });
    }
    const juiceBall = this.ballId === "juice" && ball.y > 0.15 && !myth;
    const kerfBall = this.ballId === "kerf" && ball.y > 0.15 && !myth;
    this.ballBrand.visible = juiceBall || kerfBall;
    if (juiceBall || kerfBall) {
      this.ballBrand.position.set(ball.x, ball.y, ball.z);
      const ring = this.ballBrand.children[0] as THREE.Mesh;
      (ring.material as THREE.MeshBasicMaterial).color.set(juiceBall ? "#ff8a1e" : "#3aa0ff");
      ring.rotation.z += dt * (juiceBall ? 2 : -1.4);
      this.ballBrand.children.forEach((ch, i) => {
        if (i === 0) return;
        const mat = (ch as THREE.Mesh).material as THREE.MeshBasicMaterial;
        mat.color.set(juiceBall ? (i % 2 ? "#ffb020" : "#fff4e4") : (i % 2 ? "#7fd0ff" : "#b6f5c4"));
        const a = this.time * (juiceBall ? 5 : 3) + i;
        const dropY = juiceBall ? Math.sin(a) * 0.18 : -((this.time * 0.7 + i * 0.2) % 1) * 0.45;
        ch.position.set(Math.cos(a) * 0.32, dropY, Math.sin(a) * 0.32);
      });
    }
    const catching = p.anim === "apex" ? p : c.anim === "apex" ? c : null;
    this.apexHalo.visible = !!catching;
    if (catching) {
      this.apexHalo.position.set(catching.x, 1.15 + catching.y, catching.z);
      this.apexHalo.rotation.y += dt * 5;
      this.apexHalo.rotation.z = Math.sin(this.time * 10) * 0.4;
      if (Math.floor(this.time * 10) !== Math.floor((this.time - dt) * 10)) this.burst(catching.x, catching.y + 1.6, catching.z, "read");
    }
    const slamming = p.anim === "dunk" || p.anim === "flip" || p.anim === "poster" || p.anim === "crown" || p.anim === "mill" || p.anim === "whirl" || p.anim === "hawk" || p.anim === "cradle" || c.anim === "dunk" || c.anim === "poster";
    if (slamming && Math.floor(this.time * 16) !== Math.floor((this.time - dt) * 16)) this.burst(ball.x, ball.y, ball.z, "streak");
    if (this.impact > 0) {
      this.impact = Math.max(0, this.impact - dt);
      const u = 1 - this.impact / 0.48;
      this.impactRing.scale.setScalar(0.45 + u * 3.4);
      (this.impactRing.material as THREE.MeshBasicMaterial).opacity = 0.85 * (1 - u);
      if (this.impact <= 0) this.impactRing.visible = false;
    }
    this.net.scale.y = 1 + Math.max(0, react) * 0.7;
    this.ghost.visible = !!ghost;
    if (ghost) this.ghost.position.set(ghost.x, 0.06, ghost.z);
    this.glow.visible = glow;
    if (glow) {
      this.glow.position.set(p.x, 1.1 + p.y, p.z);
      this.glow.rotation.z += dt * 2;
    }
    if (this.hoopRim) {
      const s = this.distort ? 1 + Math.sin(this.time * 3) * 0.2 : 1;
      this.hoopRim.scale.set(s, 1, s);
    }
    this.washMat.color.set(this.distort ? "#ff7a18" : "#ffffff");
    this.washMat.opacity = this.distort ? 0.22 : 0.45;
    const dragRing = (snap: FigSnap, ring: THREE.Mesh) => {
      ring.visible = snap.drag && !snap.hide;
      if (!ring.visible) return;
      const s = 1 + Math.sin(this.time * 7) * 0.08;
      ring.position.set(snap.x, 0.05, snap.z);
      ring.scale.set(s, s, 1);
    };
    dragRing(p, this.dragA);
    dragRing(c, this.dragB);
    this.dragPuff -= dt;
    if (this.dragPuff <= 0 && ((p.drag && !p.hide) || (c.drag && !c.hide))) {
      this.dragPuff = 0.42;
      if (p.drag && !p.hide) this.burst(p.x, 0.35, p.z, "drag");
      if (c.drag && !c.hide) this.burst(c.x, 0.35, c.z, "drag");
    }
    if (this.crowd.parent) {
      const dummy = this.crowdDummy;
      for (let i = 0; i < 28; i++) {
        const side = i < 14 ? -1 : 1;
        const bob = Math.sin(this.time * 3 + i) * (0.04 + hype * 0.0015 + this.crowdPop * 0.05);
        const jump = this.crowdPop > 0.2 && i % 3 === 0 ? this.crowdPop * 0.22 : 0;
        dummy.position.set(side * 8.4, 0.5 + bob + jump, 1.6 + (i % 14) * 0.82);
        dummy.scale.set(1, 0.85 + (i % 4) * 0.12, 1);
        dummy.updateMatrix();
        this.crowd.setMatrixAt(i, dummy.matrix);
      }
      this.crowd.instanceMatrix.needsUpdate = true;
    }
    if (this.cousins.juice.parent) {
      const { juice, jL, jR, kerf, kHead, kArm, kMouth } = this.cousins;
      const hop = react > 0 ? Math.sin((0.45 - react) * 16) * 0.18 : 0;
      juice.position.y = Math.abs(Math.sin(this.time * 2.2)) * 0.04 + hop;
      kerf.position.y = Math.abs(Math.sin(this.time * 2.4 + 1)) * 0.05 + hop * 0.6;
      jL.rotation.z = 0.12;
      jL.rotation.x = 0.2 + Math.sin(this.time * 2.2) * 0.18;
      jR.rotation.z = -0.12;
      jR.rotation.x = -0.45 + Math.sin(this.time * 2.4) * 0.12;
      kHead.rotation.y = Math.sin(this.time * 1.6) * 0.2;
      kArm.rotation.z = -0.4 + Math.sin(this.time * 3) * 0.3;
      kMouth.scale.y = 1 + Math.abs(Math.sin(this.time * 6)) * 0.4;
    }
    if (this.dj.root.parent) this.tickDj(dt, hype);
    this.tickParts(dt);
  }

  private tickDj(dt: number, hype: number) {
    this.crowdPop = Math.max(0, this.crowdPop - dt * 0.35);
    this.djHold = Math.max(0, this.djHold - dt);
    if (this.djHold <= 0 && this.djThen) {
      this.djFace = this.djThen;
      this.djThen = null;
      this.djHold = this.djFace === "evil" ? 0.85 : 0.45;
    } else if (this.djHold <= 0) {
      this.djFace = hype > 74 ? "xd" : "smile";
    }
    this.djScratch = Math.max(0, this.djScratch - dt);
    const beat = this.djWarp ? 5.2 : 8.4;
    const { head, armL, armR, foot, vinylL, vinylR, coneL, coneR, knob } = this.dj;
    head.position.y = 1.28 + Math.abs(Math.sin(this.time * beat)) * 0.035;
    foot.rotation.x = Math.max(0, Math.sin(this.time * beat)) * 0.55;
    if (this.djScratch > 0) {
      armR.position.x = 0.26 + Math.sin(this.djScratch * 42) * 0.14;
      armR.rotation.y = Math.sin(this.djScratch * 36) * 0.7;
      armL.position.y = 0.9;
      vinylL.rotation.z += dt * 18;
      vinylR.rotation.z += dt * -22;
      knob.rotation.y += dt * 14;
    } else {
      armL.position.y = 0.9 + Math.sin(this.time * beat) * 0.03;
      armL.rotation.y = 0;
      armR.position.x = 0.26 + Math.sin(this.time * beat * 0.5) * 0.02;
      armR.rotation.y = Math.sin(this.time * 0.8) * 0.08;
      vinylL.rotation.z += dt * (1.4 + hype * 0.01);
      vinylR.rotation.z += dt * (1.1 + hype * 0.008);
      knob.rotation.y = Math.sin(this.time * 0.6) * 0.4;
    }
    const pulse = 1 + Math.abs(Math.sin(this.time * beat)) * (0.08 + this.crowdPop * 0.2);
    coneL.scale.set(pulse, 1, pulse);
    coneR.scale.set(pulse, 1, pulse);
    const key = `${this.djFace}|${this.djWarp ? 1 : 0}|${this.djScratch > 0.2 ? 1 : 0}`;
    this.djPaint -= dt;
    if (this.djPaint > 0 && key === this.djKey) return;
    this.djPaint = 0.1;
    this.djKey = key;
    const ctx = this.djCanvas.getContext("2d");
    if (ctx) {
      paintDj(ctx, this.djFace, this.time, this.djWarp || this.djScratch > 0.35);
      this.djTex.needsUpdate = true;
    }
  }

  private swingDreads(r: Rig, dt: number) {
    const pos = this.dreadTmp;
    r.head.getWorldPosition(pos);
    const prev = r.head.userData.last as THREE.Vector3 | undefined;
    if (!prev) {
      r.head.userData.last = pos.clone();
      return;
    }
    const vx = (pos.x - prev.x) / Math.max(dt, 0.001);
    const vy = (pos.y - prev.y) / Math.max(dt, 0.001);
    prev.copy(pos);
    const kick = Math.max(-2.2, Math.min(2.2, -vy * 0.015 + vx * 0.008));
    r.head.traverse((o) => {
      const rag = o.userData.rag as { v: number; a: number; lag?: number } | undefined;
      if (!rag) return;
      const rest = (o.userData.restX as number) ?? 0;
      const lag = 1 + (rag.lag ?? 0) * 0.45;
      rag.v += kick * lag;
      rag.v += -rag.a * 14 * dt;
      rag.v *= Math.exp(-4.5 * dt);
      rag.a = Math.max(-0.85, Math.min(0.95, rag.a + rag.v * dt));
      o.rotation.x = rest + rag.a;
    });
  }

  private place(r: Rig, s: FigSnap, ball: { x: number; y: number; z: number }, dt: number) {
    if (s.hide) {
      this.parkRig(r);
      return;
    }
    this.wakeRig(r);
    const fx = -Math.sin(s.yaw);
    const fz = -Math.cos(s.yaw);
    r.root.position.set(s.x, s.y, s.z);
    r.root.lookAt(s.x + fx, s.y, s.z + fz);
    const halo = r.root.userData.halo as THREE.Object3D | undefined;
    if (halo) halo.rotation.y += dt * 2;
    const tail = r.root.userData.tail as THREE.Object3D | undefined;
    if (tail) tail.rotation.y = Math.sin(this.time * 4) * 0.35;
    this.swingDreads(r, dt);
    this.meshRight.set(1, 0, 0).applyQuaternion(r.root.quaternion);
    const hand = dribbleHand(s, ball, this.meshRight);
    const near = (ball.x - s.x) ** 2 + (ball.z - s.z) ** 2 < 2.4 && ball.y < 2.15;
    const live =
      s.anim === "dribble" ||
      s.anim === "idle" ||
      s.anim === "walk" ||
      s.anim === "run" ||
      s.anim === "sprint" ||
      s.anim === "crossover" ||
      s.anim === "behind" ||
      s.anim === "heezy" ||
      s.anim === "hesitation" ||
      s.anim === "euro" ||
      s.anim === "spin" ||
      s.anim === "catch";
    applyPose(r, poseFor(s.anim, s.animT, hand, near && live, r === this.player ? jumpshot : null, s.form ?? null), s.face, dt);
    const reach = s.reach ?? 1;
    r.lArm.scale.set(1, reach, 1);
    r.rArm.scale.set(1, reach, 1);
    const big = s.anim === "dunk" || s.anim === "flip" || s.anim === "fade" || s.anim === "jumper" || s.anim === "splash" || s.anim === "poster" || s.anim === "crown" || s.anim === "mill" || s.anim === "whirl" || s.anim === "hawk" || s.anim === "cradle" || s.anim === "apex" || s.anim === "block" || s.anim === "goaltend";
    const drag = !!s.drag && !big;
    if (drag) {
      r.spine.rotation.x += 0.42;
      r.head.rotation.x += 0.28;
      r.hip.position.y -= 0.08;
    }
    const human = r.root.userData.human as HumanPuppet | undefined;
    if (human) {
      if (drag) {
        r.pose.spP += 0.42;
        r.pose.hdP += 0.28;
        r.pose.hipY -= 0.08;
      }
      human.apply(r.pose);
      if (drag) {
        r.pose.spP -= 0.42;
        r.pose.hdP -= 0.28;
        r.pose.hipY += 0.08;
      }
    }
  }

  private tickParts(dt: number) {
    const o = this.partDummy;
    let dirty = false;
    for (let i = 0; i < 64; i++) {
      if (this.life[i] <= 0) {
        if (this.partParked[i]) continue;
        this.partParked[i] = 1;
        o.position.set(0, -8, 0);
        o.scale.setScalar(0);
        o.updateMatrix();
        this.pmesh.setMatrixAt(i, o.matrix);
        dirty = true;
        continue;
      }
      this.partParked[i] = 0;
      this.life[i] -= dt;
      this.vel[i * 3 + 1] -= 14 * dt;
      this.pmesh.getMatrixAt(i, this.partMatrix);
      o.position.setFromMatrixPosition(this.partMatrix);
      o.position.x += this.vel[i * 3] * dt;
      o.position.y += this.vel[i * 3 + 1] * dt;
      o.position.z += this.vel[i * 3 + 2] * dt;
      o.scale.setScalar(Math.max(0.05, this.life[i]));
      o.updateMatrix();
      this.pmesh.setMatrixAt(i, o.matrix);
      dirty = true;
    }
    if (dirty) this.pmesh.instanceMatrix.needsUpdate = true;
  }

  dispose() {
    this.scene.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.isMesh) {
        m.geometry?.dispose();
      }
    });
    this.scene.clear();
  }
}

function lookFrom(): FigLook {
  return {
    fit: "original",
    skin: 2,
    name: "CROWN",
    chain: false,
    phones: false,
    wrist: true,
    hat: "crown",
    hair: "dreads",
    eyes: "normal",
    goggles: false,
    sleeve: false,
    backpack: false,
    shellpack: false,
    mask: "none",
    mood: "cool",
    height: 1,
    bulk: 1,
    rival: false,
    mark: "crown",
  };
}
