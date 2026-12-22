import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

const mats = new Map<string, THREE.Material>();

function soft(hex: string, rough = 0.6, metal = 0) {
  const key = `${hex}|${rough}|${metal}`;
  let m = mats.get(key);
  if (!m) {
    m = metal > 0.2
      ? new THREE.MeshStandardMaterial({ color: hex, roughness: rough, metalness: metal })
      : new THREE.MeshLambertMaterial({ color: hex });
    mats.set(key, m);
  }
  return m;
}

function wear(hex: string) {
  return soft(hex, 0.84, 0);
}

function faced(g: THREE.BufferGeometry, hex: string) {
  const mesh = new THREE.Mesh(g, soft(hex, 0.68));
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function drop(parent: THREE.Object3D, geometry: THREE.BufferGeometry, material: THREE.Material, x: number, y: number, z: number) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function crestMat() {
  const c = document.createElement("canvas");
  c.width = 128;
  c.height = 128;
  const g = c.getContext("2d")!;
  g.clearRect(0, 0, 128, 128);
  g.fillStyle = "#e23b2f";
  g.beginPath();
  g.arc(64, 64, 46, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = "#f4efe4";
  g.font = "700 42px sans-serif";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText("JB", 64, 68);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshBasicMaterial({ map: tex, transparent: true });
}

const geo = {
  head: new THREE.SphereGeometry(0.23, 32, 24),
  neck: new THREE.CapsuleGeometry(0.07, 0.08, 5, 12),
  ear: new THREE.SphereGeometry(0.048, 10, 8),
  sleeve: new THREE.CapsuleGeometry(0.07, 0.18, 6, 12),
  thigh: new THREE.CapsuleGeometry(0.11, 0.24, 8, 16),
  shin: new THREE.CapsuleGeometry(0.075, 0.22, 8, 14),
  knee: new THREE.SphereGeometry(0.09, 16, 12),
  fore: new THREE.CapsuleGeometry(0.086, 0.16, 8, 14),
  hand: new THREE.SphereGeometry(0.098, 16, 12),
  finger: new THREE.CapsuleGeometry(0.013, 0.042, 3, 6),
  wrist: new THREE.TorusGeometry(0.068, 0.014, 8, 16),
  pack: new RoundedBoxGeometry(0.32, 0.4, 0.16, 3, 0.04),
  toe: new THREE.SphereGeometry(0.08, 14, 10),
  collar: new THREE.TorusGeometry(0.078, 0.016, 8, 16),
  patch: new RoundedBoxGeometry(0.07, 0.05, 0.012, 1, 0.004),
  cone: new THREE.ConeGeometry(0.018, 0.07, 6),
  loc: new THREE.CapsuleGeometry(0.015, 0.28, 3, 6),
  fro: new THREE.SphereGeometry(0.32, 20, 14),
  puff: new THREE.SphereGeometry(0.13, 12, 10),
  band: new THREE.TorusGeometry(0.22, 0.022, 8, 20),
  shorts: new RoundedBoxGeometry(0.36, 0.26, 0.22, 3, 0.04),
  shirt: new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.2, 0),
      new THREE.Vector2(0.23, 0.03),
      new THREE.Vector2(0.21, 0.16),
      new THREE.Vector2(0.2, 0.32),
      new THREE.Vector2(0.21, 0.46),
      new THREE.Vector2(0.18, 0.54),
      new THREE.Vector2(0.1, 0.58),
      new THREE.Vector2(0.045, 0.62),
    ],
    18,
  ),
};

type FigFit = { shirt: string; trim: string; shorts: string; shoe: string; shoeB: string; sole: string };

type FigSpec = {
  fit: FigFit;
  skin: string;
  bulk: number;
  chain: boolean;
  wrist: boolean;
  backpack: boolean;
  shellpack: boolean;
  phones: boolean;
  goggles: boolean;
  sleeve: boolean;
  socks?: boolean;
  halo?: boolean;
  tail?: boolean;
  mask: string;
  eyes: string;
  mood: string;
  hair: string;
  hat: string;
  rival: boolean;
  mark: string;
};

function hair(head: THREE.Group, id: string) {
  const inkHex = "#1a120e";
  const shell = (phi: number, sx: number, sy: number, sz: number) => {
    const mesh = faced(new THREE.SphereGeometry(0.23, 24, 16, 0, Math.PI * 2, 0, phi), inkHex);
    mesh.position.set(0, 0.16, 0);
    mesh.scale.set(sx, sy, sz);
    head.add(mesh);
    return mesh;
  };
  if (id === "bald") return;
  if (id === "fade") {
    shell(Math.PI * 0.42, 1.14, 1.2, 1.1);
    const line = faced(new THREE.TorusGeometry(0.255, 0.007, 6, 28), "#3a2c24");
    line.position.set(0, 0.228, 0);
    line.rotation.x = Math.PI / 2;
    head.add(line);
    return;
  }
  if (id === "puffs") {
    shell(Math.PI * 0.36, 1.1, 1.16, 1.06);
    for (const x of [-0.16, 0.16]) {
      const p = drop(head, geo.puff, soft(inkHex, 0.74), x, 0.38, -0.02);
      p.scale.set(1.05, 0.9, 1);
    }
    return;
  }
  if (id === "fro") {
    const fro = drop(head, geo.fro, soft(inkHex, 0.8), 0, 0.34, -0.06);
    fro.scale.set(0.92, 0.62, 0.82);
    return;
  }
  if (id === "rows") {
    for (let i = -2; i <= 2; i++) {
      for (let j = 0; j < 7; j++) {
        const t = j / 6;
        const bead = drop(head, new THREE.SphereGeometry(0.026, 6, 5), soft(inkHex, 0.82), i * 0.05, 0.3 + Math.sin(t * Math.PI) * 0.06, 0.14 - t * 0.3);
        bead.scale.set(1, 0.72, 1.15);
      }
    }
    return;
  }
  shell(Math.PI * 0.46, 1.16, 1.22, 1.12);
  const roots: Array<[number, number, number, number, number, number]> = [
    [-0.18, 0.34, 0.08, -0.18, -0.5, 3.2],
    [0.18, 0.34, 0.08, -0.18, 0.5, 3.2],
    [-0.22, 0.28, 0, 0.05, -0.55, 3.5],
    [0.22, 0.28, 0, 0.05, 0.55, 3.5],
    [-0.1, 0.4, -0.02, 0.05, -0.18, 3.3],
    [0.1, 0.4, -0.02, 0.05, 0.18, 3.3],
    [0, 0.42, -0.04, 0.12, 0, 3.1],
    [-0.14, 0.32, -0.14, 0.4, -0.28, 3.6],
    [0.14, 0.32, -0.14, 0.4, 0.28, 3.6],
    [0, 0.3, -0.18, 0.5, 0, 3.7],
    [-0.2, 0.26, -0.12, 0.32, -0.4, 3.5],
    [0.2, 0.26, -0.12, 0.32, 0.4, 3.5],
  ];
  for (const [x, y, z, tx, tz, len] of roots) {
    const pivot = new THREE.Group();
    pivot.position.set(x, y, z);
    pivot.rotation.set(tx, 0, tz);
    pivot.userData.rag = { v: 0, a: 0 };
    pivot.userData.restX = tx;
    head.add(pivot);
    let parent: THREE.Object3D = pivot;
    const bits = 3;
    for (let s = 0; s < bits; s++) {
      const seg = s === 0 ? pivot : new THREE.Group();
      if (s > 0) {
        seg.position.y = -0.14;
        seg.userData.rag = { v: 0, a: 0, lag: s };
        seg.userData.restX = 0.08;
        parent.add(seg);
      }
      const loc = drop(seg, geo.loc, soft(inkHex, 0.84), 0, -0.08, 0);
      loc.scale.set(1.15, 0.7 * (len / 3), 1.15);
      parent = seg;
    }
  }
}

function hat(head: THREE.Group, id: string, trim: string) {
  if (id === "none" || id === "band") {
    if (id === "band") {
      const b = faced(new THREE.TorusGeometry(0.255, 0.016, 8, 24), trim);
      b.position.set(0, 0.24, 0);
      b.rotation.x = Math.PI / 2;
      head.add(b);
    }
    return;
  }
  if (id === "bucket") {
    const crown = faced(new THREE.CylinderGeometry(0.3, 0.27, 0.16, 20), "#c45a18");
    crown.position.set(0, 0.36, 0);
    head.add(crown);
    const brim = faced(new THREE.CylinderGeometry(0.42, 0.42, 0.02, 24), "#e07a28");
    brim.position.set(0, 0.28, 0);
    head.add(brim);
    return;
  }
  const dome = (color: string, radius: number, phi: number, y: number) => {
    const mesh = faced(new THREE.SphereGeometry(radius, 22, 14, 0, Math.PI * 2, 0, phi), color);
    mesh.position.set(0, y, -0.01);
    head.add(mesh);
    return mesh;
  };
  if (id === "cap") {
    const crown = faced(new THREE.SphereGeometry(0.24, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.5), "#2c241c");
    crown.position.set(0, 0.16, 0);
    head.add(crown);
    const brim = drop(head, new RoundedBoxGeometry(0.38, 0.02, 0.22, 2, 0.005), soft("#2c241c", 0.7), 0, 0.2, -0.36);
    brim.rotation.x = 0.5;
    drop(head, new RoundedBoxGeometry(0.2, 0.045, 0.016, 1, 0.004), soft("#14110e", 0.55), 0, 0.18, 0.22);
    drop(head, new THREE.SphereGeometry(0.028, 8, 6), soft("#14110e", 0.45), 0, 0.4, 0);
    return;
  }
  if (id === "snap") {
    const crown = dome("#101014", 0.26, Math.PI * 0.5, 0.2);
    crown.position.z = -0.015;
    crown.scale.y = 0.78;
    const brim = drop(head, new RoundedBoxGeometry(0.42, 0.014, 0.16, 2, 0.004), soft("#101014", 0.7), 0, 0.19, 0.3);
    brim.rotation.x = 0.1;
    drop(head, new RoundedBoxGeometry(0.1, 0.05, 0.01, 1, 0.003), soft("#ff7a18", 0.45), 0, 0.28, 0.2);
    drop(head, new RoundedBoxGeometry(0.14, 0.012, 0.035, 1, 0.003), soft("#d5dae2", 0.55), 0, 0.18, -0.22);
    return;
  }
  if (id === "shell") {
    const shell = faced(new THREE.SphereGeometry(0.3, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.5), "#2f9a45");
    shell.position.set(0, 0.34, 0);
    shell.scale.set(1.05, 0.7, 1.08);
    head.add(shell);
    const dark = soft("#1c6b32", 0.55);
    for (const [x, z] of [[-0.1, 0.06], [0.1, 0.06], [0, -0.08], [0, 0.12]] as const) {
      const plate = drop(head, new THREE.BoxGeometry(0.1, 0.02, 0.1), dark, x, 0.5, z);
      plate.rotation.x = -0.4;
    }
    const dripMat = soft("#3aa0ff", 0.35);
    for (const [x, z, h] of [[-0.12, 0.16, 0.1], [0.08, 0.18, 0.14], [0.16, 0.08, 0.08]] as const) {
      const drip = drop(head, new THREE.SphereGeometry(0.02, 6, 5), dripMat, x, 0.3 - h, z);
      drip.scale.set(0.7, 2.2, 0.7);
    }
    return;
  }
  if (id === "crown") {
    const cap = faced(new THREE.SphereGeometry(0.23, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.55), "#1a1612");
    cap.position.set(0, 0.2, 0);
    head.add(cap);
    const fold = faced(new THREE.TorusGeometry(0.22, 0.038, 8, 20), "#2a241c");
    fold.position.set(0, 0.22, 0);
    fold.rotation.x = Math.PI / 2;
    head.add(fold);
    const rib = faced(new THREE.TorusGeometry(0.2, 0.012, 6, 18), trim);
    rib.position.set(0, 0.27, 0);
    rib.rotation.x = Math.PI / 2;
    head.add(rib);
    const badge = new THREE.Group();
    badge.position.set(0, 0.3, 0.24);
    head.add(badge);
    drop(badge, new THREE.BoxGeometry(0.2, 0.028, 0.02), soft("#14110e", 0.4), 0, 0, -0.012);
    drop(badge, new THREE.BoxGeometry(0.16, 0.022, 0.018), soft("#e7b84a", 0.25, 0.85), 0, 0.01, 0);
    const points: Array<[number, number]> = [[-0.06, 0.05], [-0.03, 0.08], [0, 0.12], [0.03, 0.08], [0.06, 0.05]];
    for (const [ox, h] of points) {
      drop(badge, new THREE.BoxGeometry(0.022, h, 0.016), soft("#14110e", 0.35), ox, 0.02 + h * 0.5, -0.01);
      drop(badge, new THREE.BoxGeometry(0.016, h - 0.012, 0.018), soft("#f2c14e", 0.2, 0.9), ox, 0.028 + h * 0.5, 0.004);
    }
    drop(badge, new THREE.SphereGeometry(0.012, 6, 5), soft("#fff1c2", 0.2, 0.8), 0, 0.15, 0.01);
    return;
  }
  const knit = dome(id === "plain" ? "#3a332c" : "#161310", 0.29, Math.PI * 0.46, 0.24);
  knit.scale.set(1.02, 1.02, 1.02);
  const cuff = faced(new THREE.TorusGeometry(0.27, 0.018, 8, 28), id === "plain" ? "#2a2420" : trim);
  cuff.position.set(0, 0.28, -0.01);
  cuff.rotation.x = Math.PI / 2;
  head.add(cuff);
}

function kicks(shin: THREE.Group, fit: FigFit) {
  const g = new THREE.Group();
  g.position.set(0, -0.36, 0.07);
  shin.add(g);
  const sole = drop(g, new THREE.CapsuleGeometry(0.058, 0.3, 6, 16), soft(fit.sole, 0.86), 0, 0, 0.02);
  sole.rotation.x = Math.PI / 2;
  sole.scale.set(1.55, 1, 0.62);
  const mid = drop(g, new THREE.CapsuleGeometry(0.05, 0.26, 5, 14), soft("#f6f1ea", 0.58), 0, 0.04, 0.02);
  mid.rotation.x = Math.PI / 2;
  mid.scale.set(1.35, 0.95, 0.5);
  const upper = drop(g, new THREE.CapsuleGeometry(0.048, 0.16, 6, 14), soft(fit.shoe, 0.5), 0, 0.075, 0);
  upper.rotation.x = Math.PI / 2;
  upper.scale.set(1.2, 1, 0.72);
  const toe = drop(g, geo.toe, soft(fit.shoe, 0.46), 0, 0.055, 0.17);
  toe.scale.set(1.15, 0.62, 1.25);
  const heel = drop(g, geo.knee, soft(fit.shoeB, 0.45), 0, 0.07, -0.13);
  heel.scale.set(0.62, 0.42, 0.42);
  const swoosh = drop(g, geo.patch, soft(fit.trim, 0.4), 0.07, 0.06, 0.04);
  swoosh.rotation.y = Math.PI / 2;
  swoosh.rotation.z = -0.6;
  swoosh.scale.set(1.8, 0.5, 1);
  const collar = drop(g, geo.collar, soft(fit.shoeB, 0.45), 0, 0.1, -0.02);
  collar.rotation.x = Math.PI / 2;
  collar.scale.set(0.9, 1.05, 0.45);
}

function rivalMark(head: THREE.Group, spine: THREE.Group, mark: string, trim: string) {
  if (mark === "demon") {
    dressDemon(head, spine);
    return;
  }
  if (mark === "mike") {
    const boxy = drop(head, geo.pack, soft("#2f5f99", 0.65), 0, 0.42, 0);
    boxy.scale.set(0.85, 0.45, 0.62);
  } else if (mark === "antenna") {
    const pole = faced(new THREE.CylinderGeometry(0.018, 0.018, 0.55, 8), "#d0d4dc");
    pole.position.set(0, 0.7, 0);
    head.add(pole);
  } else if (mark === "light") {
    hat(head, "plain", trim);
  } else {
    hat(head, "crown", trim);
  }
}

function ink(hex: string) {
  return new THREE.MeshLambertMaterial({ color: hex });
}

function dressDemon(head: THREE.Group, spine: THREE.Group) {
  const black = ink("#1A1A1A");
  const crimson = ink("#C82020");
  const red = ink("#FF3030");
  const white = ink("#F2F2F2");
  const gray = ink("#353535");
  spine.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (!mesh.isMesh) return;
    if (mesh.name === "tee" || mesh.name === "sleeve") mesh.material = crimson;
    if (mesh.name === "palm") mesh.material = black;
  });
  const jacket = drop(spine, geo.shorts, black, 0, 0.3, -0.08);
  jacket.scale.set(1.18, 0.62, 1.05);
  jacket.castShadow = false;
  const visor = drop(head, new THREE.BoxGeometry(0.28, 0.055, 0.08), red, 0, 0.04, 0.16);
  visor.castShadow = false;
  const brim = drop(head, new THREE.BoxGeometry(0.3, 0.014, 0.1), crimson, 0, 0.01, 0.2);
  brim.castShadow = false;
  const horn = (x: number, h: number, y: number) => {
    const c = drop(head, new THREE.ConeGeometry(h > 0.2 ? 0.045 : 0.03, h, 6), white, x, y, 0.06);
    c.castShadow = false;
  };
  horn(0, 0.22, 0.34);
  horn(-0.1, 0.12, 0.3);
  horn(0.1, 0.12, 0.3);
  const halo = new THREE.Group();
  halo.position.set(0, 0.46, 0);
  head.add(halo);
  const rings: Array<[number, number]> = [[0.18, 0.18], [0.26, -0.1], [0.33, 0.22]];
  for (const [rad, tilt] of rings) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(rad, 0.012, 5, 10), black);
    ring.rotation.x = Math.PI / 2 + tilt;
    ring.castShadow = false;
    halo.add(ring);
  }
  head.userData.halo = halo;
  const clumps: Array<[number, number, number, number]> = [
    [0, 0.4, -0.02, 1.3],
    [-0.14, 0.34, 0.02, 1],
    [0.15, 0.33, 0, 1.05],
    [-0.08, 0.36, -0.12, 0.9],
    [0.1, 0.34, -0.14, 0.85],
    [0, 0.3, 0.08, 0.7],
  ];
  for (const [x, y, z, s] of clumps) {
    const tuft = drop(head, new THREE.SphereGeometry(0.07, 6, 5), gray, x, y, z);
    tuft.scale.setScalar(s);
    tuft.castShadow = false;
  }
  const tail = new THREE.Group();
  tail.position.set(0, 0.02, -0.18);
  spine.add(tail);
  let joint: THREE.Object3D = tail;
  for (let i = 0; i < 4; i++) {
    const seg = new THREE.Group();
    seg.position.set(0, -0.02, -0.14);
    joint.add(seg);
    const bit = drop(seg, new THREE.CylinderGeometry(0.02, 0.016, 0.16, 5), i % 2 ? crimson : black, 0, 0, -0.06);
    bit.rotation.x = Math.PI / 2;
    bit.castShadow = false;
    joint = seg;
  }
  const tip = drop(joint, new THREE.ConeGeometry(0.045, 0.12, 4), red, 0, 0, -0.22);
  tip.rotation.x = Math.PI / 2;
  tip.castShadow = false;
  spine.userData.tail = tail;
  head.scale.set(1.16, 1.12, 1.12);
}

function juiceFace() {
  const c = document.createElement("canvas");
  c.width = 128;
  c.height = 160;
  const g = c.getContext("2d")!;
  g.clearRect(0, 0, 128, 160);
  g.strokeStyle = "#1a120e";
  g.lineWidth = 7;
  g.lineCap = "round";
  g.beginPath();
  g.moveTo(18, 28);
  g.lineTo(58, 46);
  g.stroke();
  g.beginPath();
  g.moveTo(110, 28);
  g.lineTo(70, 46);
  g.stroke();
  g.fillStyle = "#1a120e";
  g.beginPath();
  g.ellipse(40, 64, 16, 18, 0, 0, Math.PI * 2);
  g.fill();
  g.beginPath();
  g.ellipse(88, 64, 16, 18, 0, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = "#f4efe4";
  g.beginPath();
  g.arc(46, 60, 5, 0, Math.PI * 2);
  g.fill();
  g.beginPath();
  g.arc(94, 60, 5, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = "#e7b84a";
  g.fillRect(34, 108, 60, 20);
  g.strokeStyle = "#1a120e";
  g.lineWidth = 3;
  g.strokeRect(34, 108, 60, 20);
  g.fillStyle = "#1a120e";
  for (let i = 0; i < 4; i++) g.fillRect(44 + i * 13, 110, 3, 16);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const plane = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.3), new THREE.MeshBasicMaterial({ map: tex, transparent: true }));
  return plane;
}

export function fillFig(hip: THREE.Group, spine: THREE.Group, head: THREE.Group, spec: FigSpec) {
  const { fit, skin } = spec;
  const bulk = spec.bulk;
  const tee = drop(spine, geo.shirt, wear(fit.shirt), 0, 0, 0);
  tee.name = "tee";
  tee.scale.set(bulk * 0.96, 1, bulk * 0.78);
  const hem = drop(spine, geo.band, soft(fit.trim, 0.55), 0, 0.04, 0);
  hem.rotation.x = Math.PI / 2;
  hem.scale.set(bulk * 0.62, bulk * 0.5, 0.2);
  const collar = drop(spine, geo.collar, soft(fit.trim, 0.5), 0, 0.58, 0.02);
  collar.rotation.x = Math.PI / 2;
  collar.scale.set(0.72, 0.72, 0.38);
  drop(spine, geo.neck, soft(skin, 0.52, 0.02), 0, 0.58, 0).scale.set(1.15, 1.3, 1.15);

  const shorts = drop(hip, geo.shorts, wear(fit.shorts), 0, 0, 0);
  shorts.scale.set(bulk * 1.02, 1, 0.96);
  const waist = drop(hip, geo.band, soft(fit.trim, 0.5), 0, 0.12, 0);
  waist.rotation.x = Math.PI / 2;
  waist.scale.set(bulk * 0.7, bulk * 0.58, 0.32);

  if (!spec.rival) {
    const logo = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.22), crestMat());
    logo.position.set(0, 0.32, 0.18);
    spine.add(logo);
  }
  if (spec.chain) {
    const gold = soft("#e7b84a", 0.28, 0.9);
    for (let i = 0; i < 11; i++) {
      const a = -1.15 + (i / 10) * 2.3;
      const link = drop(spine, new THREE.TorusGeometry(0.016, 0.005, 6, 10), gold, Math.sin(a) * 0.12, 0.5 - (1 - Math.cos(a)) * 0.03, 0.06 + Math.cos(a) * 0.1);
      link.rotation.y = a;
      link.rotation.x = i % 2 === 0 ? 0.4 : 1.2;
    }
    const pendant = drop(spine, new THREE.CylinderGeometry(0.04, 0.04, 0.01, 16), soft("#ffb020", 0.25, 0.75), 0, 0.44, 0.18);
    pendant.rotation.x = Math.PI / 2;
  }
  if (spec.shellpack) {
    const shell = faced(new THREE.SphereGeometry(0.26, 22, 14, 0, Math.PI * 2, 0, Math.PI / 2), "#1c6b34");
    shell.position.set(0, 0.36, -0.12);
    shell.rotation.x = -Math.PI / 2;
    shell.scale.set(1.2, 0.55, 1.05);
    spine.add(shell);
  } else if (spec.backpack) {
    const pack = drop(spine, geo.pack, soft("#241c16", 0.7), 0, 0.36, -0.22);
    pack.scale.set(0.9, 0.95, 0.7);
  }

  const skull = drop(head, geo.head, soft(skin, 0.5, 0.02), 0, 0.16, 0);
  skull.scale.set(1.05, 1.12, 1.02);
  for (const x of [-1, 1]) {
    const ear = drop(head, geo.ear, soft(skin, 0.52), x * 0.22, 0.14, -0.02);
    ear.scale.set(0.5, 0.9, 0.4);
  }

  const faceCanvas = document.createElement("canvas");
  faceCanvas.width = 256;
  faceCanvas.height = 256;
  const faceCtx = faceCanvas.getContext("2d")!;
  paintFace(faceCtx, spec.mood, spec.eyes, "confident");
  const faceTex = new THREE.CanvasTexture(faceCanvas);
  faceTex.colorSpace = THREE.SRGBColorSpace;
  const facePlane = new THREE.Mesh(
    new THREE.PlaneGeometry(0.34, 0.36),
    new THREE.MeshBasicMaterial({ map: faceTex, transparent: true, depthWrite: false }),
  );
  facePlane.position.set(0, 0.15, 0.27);
  facePlane.renderOrder = 2;
  facePlane.userData.ctx = faceCtx;
  facePlane.userData.tex = faceTex;
  facePlane.userData.key = `${spec.mood}|${spec.eyes}|confident`;
  facePlane.visible = spec.mask === "none";
  head.add(facePlane);

  if (spec.mask === "juice") {
    const carton = drop(head, geo.pack, soft("#ff8a1e", 0.55), 0, 0.17, 0.305);
    carton.scale.set(0.9, 0.92, 0.28);
    const face = juiceFace();
    face.position.set(0, 0.17, 0.332);
    head.add(face);
    const straw = faced(new THREE.CylinderGeometry(0.014, 0.014, 0.16, 8), "#f7f1e4");
    straw.position.set(0.08, 0.4, 0.3);
    straw.rotation.z = -0.4;
    head.add(straw);
  }
  if (spec.goggles) {
    const strap = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.07, 0.17, 0.29),
      new THREE.Vector3(-0.28, 0.16, 0.06),
      new THREE.Vector3(-0.2, 0.15, -0.18),
      new THREE.Vector3(0, 0.14, -0.27),
      new THREE.Vector3(0.2, 0.15, -0.18),
      new THREE.Vector3(0.28, 0.16, 0.06),
      new THREE.Vector3(0.07, 0.17, 0.29),
    ]);
    head.add(new THREE.Mesh(new THREE.TubeGeometry(strap, 24, 0.01, 6, false), soft("#141210", 0.55)));
    const bridge = drop(head, geo.patch, soft("#d7dde6", 0.4), 0, 0.17, 0.3);
    bridge.scale.set(0.55, 0.18, 0.3);
    for (const x of [-0.065, 0.065]) {
      const rim = faced(new THREE.TorusGeometry(0.048, 0.008, 8, 16), "#d7dde6");
      rim.position.set(x, 0.17, 0.305);
      head.add(rim);
      const lens = faced(new THREE.CircleGeometry(0.04, 16), "#9fd4ff");
      const mat = (lens.material as THREE.MeshLambertMaterial).clone();
      mat.transparent = true;
      mat.opacity = 0.4;
      lens.material = mat;
      lens.position.set(x, 0.17, 0.302);
      head.add(lens);
    }
  }
  if (spec.phones) {
    const band = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.26, 0.15, 0.02),
      new THREE.Vector3(-0.16, 0.4, -0.02),
      new THREE.Vector3(0, 0.46, -0.03),
      new THREE.Vector3(0.16, 0.4, -0.02),
      new THREE.Vector3(0.26, 0.15, 0.02),
    ]);
    head.add(new THREE.Mesh(new THREE.TubeGeometry(band, 20, 0.016, 8, false), soft("#141210", 0.5)));
    head.add(new THREE.Mesh(new THREE.TubeGeometry(band, 20, 0.006, 6, false), soft("#ff7a18", 0.45)));
    for (const x of [-1, 1]) {
      const cup = faced(new THREE.CylinderGeometry(0.07, 0.07, 0.045, 16), "#1a1a1a");
      cup.rotation.z = Math.PI / 2;
      cup.position.set(x * 0.26, 0.15, 0.02);
      head.add(cup);
      const pad = faced(new THREE.CylinderGeometry(0.045, 0.045, 0.02, 14), "#ff7a18");
      pad.rotation.z = Math.PI / 2;
      pad.position.set(x * 0.275, 0.15, 0.02);
      head.add(pad);
    }
  }
  if (spec.rival) rivalMark(head, spine, spec.mark, fit.trim);
  else {
    hair(head, spec.hair);
    hat(head, spec.hat, fit.trim);
  }

  const arm = (side: number) => {
    const g = new THREE.Group();
    g.position.set(side * (0.2 * bulk + 0.045), 0.5, 0.012);
    spine.add(g);
    const sleeve = drop(g, geo.sleeve, wear(fit.shirt), 0, -0.13, 0);
    sleeve.name = "sleeve";
    const cuff = drop(g, geo.wrist, soft(fit.trim, 0.5), 0, -0.22, 0);
    cuff.rotation.x = Math.PI / 2;
    cuff.scale.set(0.62, 0.62, 0.35);
    const fore = new THREE.Group();
    fore.position.y = -0.28;
    g.add(fore);
    const elbow = drop(fore, geo.knee, soft(skin, 0.52), 0, 0.02, 0);
    elbow.scale.setScalar(0.48);
    const forearm = drop(fore, geo.fore, soft(skin, 0.52, 0.02), 0, -0.12, 0);
    forearm.scale.set(0.82, 1, 0.82);
    if (spec.wrist) {
      const wrap = drop(fore, geo.wrist, soft("#f4efe4", 0.5), 0, -0.02, 0);
      wrap.rotation.x = Math.PI / 2;
      wrap.scale.set(0.8, 0.8, 0.5);
    }
    const hand = new THREE.Group();
    hand.position.y = -0.26;
    fore.add(hand);
    const palm = drop(hand, geo.hand, soft(skin, 0.5), 0, -0.02, 0.02);
    palm.scale.setScalar(0.78);
    palm.name = "palm";
    const fingers: THREE.Object3D[] = [];
    const thumb = new THREE.Group();
    thumb.position.set(side * 0.04, -0.02, 0.04);
    hand.add(thumb);
    drop(thumb, geo.finger, soft(skin, 0.5), 0, -0.02, 0);
    fingers.push(thumb);
    for (let i = 0; i < 4; i++) {
      const pivot = new THREE.Group();
      pivot.position.set((i - 1.5) * 0.016, -0.06, 0.04);
      hand.add(pivot);
      drop(pivot, geo.finger, soft(skin, 0.5), 0, -0.025, 0);
      fingers.push(pivot);
    }
    return { g, fore, fingers };
  };
  const L = arm(-1);
  const R = arm(1);
  const leg = (side: number) => {
    const thigh = new THREE.Group();
    thigh.position.set(side * 0.11 * bulk, -0.02, 0);
    hip.add(thigh);
    drop(thigh, geo.thigh, soft(skin, 0.55), 0, -0.18, 0);
    const shin = new THREE.Group();
    shin.position.y = -0.38;
    thigh.add(shin);
    drop(shin, geo.shin, soft(skin, 0.55), 0, -0.14, 0);
    const knee = drop(shin, geo.knee, soft(skin, 0.5), 0, 0.02, 0.02);
    knee.scale.setScalar(0.55);
    kicks(shin, fit);
    return { thigh, shin };
  };
  const LL = leg(1);
  const RR = leg(-1);
  return {
    facePlane,
    lArm: L.g,
    lFore: L.fore,
    rArm: R.g,
    rFore: R.fore,
    lThigh: LL.thigh,
    lShin: LL.shin,
    rThigh: RR.thigh,
    rShin: RR.shin,
    fingers: [...L.fingers, ...R.fingers],
  };
}

export function paintFace(g: CanvasRenderingContext2D, mood: string, eyes: string, face: string) {
  const w = 256;
  const h = 256;
  g.clearRect(0, 0, w, h);
  if (mood === "demon") {
    g.fillStyle = "#1A1A1A";
    g.beginPath();
    g.ellipse(88, 118, 26, 32, 0, 0, Math.PI * 2);
    g.fill();
    g.beginPath();
    g.ellipse(168, 118, 26, 32, 0, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = "#F2F2F2";
    g.beginPath();
    g.arc(78, 108, 5, 0, Math.PI * 2);
    g.fill();
    g.beginPath();
    g.arc(158, 108, 5, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = "#FF3030";
    g.lineWidth = 7;
    g.lineCap = "round";
    g.beginPath();
    g.moveTo(62, 158);
    g.lineTo(108, 170);
    g.stroke();
    g.fillStyle = "#F2F2F2";
    g.beginPath();
    g.moveTo(104, 176);
    g.lineTo(128, 210);
    g.lineTo(152, 176);
    g.closePath();
    g.fill();
    g.strokeStyle = "#1A1A1A";
    g.lineWidth = 5;
    g.stroke();
    g.beginPath();
    g.moveTo(114, 188);
    g.lineTo(128, 200);
    g.lineTo(142, 188);
    g.stroke();
    return;
  }
  const sleepy = eyes === "sleepy";
  const star = eyes === "star";
  const wide = eyes === "wide";
  const white = star ? "#111111" : "#f7f4ee";
  const pupil = "#141210";
  const yh = sleepy ? 118 : 112;
  const rh = sleepy ? 10 : wide ? 22 : 16;
  const drawEye = (x: number) => {
    g.fillStyle = white;
    g.strokeStyle = "#141210";
    g.lineWidth = 8;
    g.beginPath();
    g.ellipse(x, yh, 22, rh, 0, 0, Math.PI * 2);
    g.fill();
    g.stroke();
    g.fillStyle = pupil;
    g.beginPath();
    g.arc(x + 2, yh + (sleepy ? 1 : 0), sleepy ? 5 : 7, 0, Math.PI * 2);
    g.fill();
    if (!star) {
      g.fillStyle = "#ffffff";
      g.beginPath();
      g.arc(x - 4, yh - 4, 2.5, 0, Math.PI * 2);
      g.fill();
    }
  };
  drawEye(92);
  drawEye(164);
  g.strokeStyle = "#141210";
  g.lineWidth = 7;
  g.lineCap = "round";
  g.beginPath();
  if (mood === "mean" || face === "mad") {
    g.moveTo(70, 86);
    g.lineTo(108, 98);
    g.moveTo(186, 86);
    g.lineTo(148, 98);
  } else if (mood === "happy" || face === "happy") {
    g.moveTo(72, 92);
    g.quadraticCurveTo(92, 78, 112, 92);
    g.moveTo(144, 92);
    g.quadraticCurveTo(164, 78, 184, 92);
  } else {
    g.moveTo(74, 90);
    g.lineTo(112, 86);
    g.moveTo(182, 90);
    g.lineTo(144, 86);
  }
  g.stroke();
  g.beginPath();
  if (face === "hurt" || face === "sad") {
    g.moveTo(108, 176);
    g.quadraticCurveTo(128, 158, 148, 176);
  } else if (mood === "happy" || face === "happy") {
    g.moveTo(104, 160);
    g.quadraticCurveTo(128, 188, 152, 160);
  } else {
    g.moveTo(112, 166);
    g.quadraticCurveTo(128, 176, 146, 164);
  }
  g.stroke();
}

const asphaltCache = new Map<string, THREE.CanvasTexture>();

export function paintAsphalt(hex: string) {
  const hit = asphaltCache.get(hex);
  if (hit) return hit;
  const c = document.createElement("canvas");
  c.width = 128;
  c.height = 128;
  const g = c.getContext("2d")!;
  g.fillStyle = hex;
  g.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 400; i++) {
    const v = 40 + ((i * 17) % 50);
    g.fillStyle = `rgba(${v},${v - 8},${v - 16},0.35)`;
    g.fillRect((i * 29) % 128, (i * 47) % 128, 2, 2);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 6);
  asphaltCache.set(hex, tex);
  return tex;
}

export function sculptMascots(scene: THREE.Scene, juiceAt: { x: number; z: number }, kerfAt: { x: number; z: number }) {
  const orange = soft("#ff8a1a", 0.62);
  const purple = soft("#6d2fa8", 0.58);
  const purpleDark = soft("#4a1c78", 0.55);
  const gold = soft("#f0b429", 0.35, 0.72);
  const inkBlack = soft("#141210", 0.7);
  const pale = soft("#f4e6c4", 0.62);
  const shellGreen = soft("#2f9a45", 0.6);
  const shellDark = soft("#1c6b32", 0.62);
  const rimYellow = soft("#f2c14e", 0.55);
  const tear = soft("#3aa0ff", 0.4);
  const white = soft("#f7f4ee", 0.55);
  const bladeMat = soft("#d5dae2", 0.28, 0.55);

  const label = document.createElement("canvas");
  label.width = 256;
  label.height = 64;
  const lg = label.getContext("2d")!;
  lg.clearRect(0, 0, 256, 64);
  lg.fillStyle = "#f2c14e";
  lg.font = "900 52px sans-serif";
  lg.textAlign = "center";
  lg.textBaseline = "middle";
  lg.fillText("JUICE", 128, 34);
  const labelTex = new THREE.CanvasTexture(label);
  labelTex.colorSpace = THREE.SRGBColorSpace;
  const labelMat = new THREE.MeshBasicMaterial({ map: labelTex, transparent: true });

  const markW = document.createElement("canvas");
  markW.width = 64;
  markW.height = 64;
  const wg = markW.getContext("2d")!;
  wg.fillStyle = "#f0b429";
  wg.fillRect(0, 0, 64, 64);
  wg.fillStyle = "#141210";
  wg.font = "900 40px sans-serif";
  wg.textAlign = "center";
  wg.textBaseline = "middle";
  wg.fillText("W", 32, 36);
  const wTex = new THREE.CanvasTexture(markW);
  wTex.colorSpace = THREE.SRGBColorSpace;

  const juice = new THREE.Group();
  juice.name = "Juicebox";
  const carton = drop(juice, new THREE.BoxGeometry(0.62, 0.58, 0.48), orange, 0, 0.86, 0);
  carton.castShadow = true;
  const cap = drop(juice, new THREE.BoxGeometry(0.66, 0.16, 0.52), purple, 0, 1.2, 0);
  cap.castShadow = true;
  const word = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.1), labelMat);
  word.position.set(0, 1.2, 0.265);
  juice.add(word);
  drop(juice, new THREE.BoxGeometry(0.64, 0.12, 0.5), purpleDark, 0, 0.52, 0);

  const straw = new THREE.Group();
  straw.position.set(0.08, 1.28, 0.02);
  straw.rotation.z = -0.55;
  straw.rotation.x = 0.25;
  drop(straw, new THREE.CylinderGeometry(0.035, 0.035, 0.22, 6), white, 0, 0.08, 0);
  drop(straw, new THREE.CylinderGeometry(0.028, 0.032, 0.08, 6), soft("#e6d3b0", 0.6), 0.06, 0.2, 0).rotation.z = 0.7;
  juice.add(straw);

  const eye = (x: number, tilt: number) => {
    const lid = drop(juice, new THREE.BoxGeometry(0.16, 0.07, 0.04), inkBlack, x, 0.98, 0.25);
    lid.rotation.z = tilt;
    drop(juice, new THREE.BoxGeometry(0.12, 0.05, 0.03), white, x, 0.92, 0.26);
    drop(juice, new THREE.BoxGeometry(0.045, 0.045, 0.02), inkBlack, x, 0.91, 0.275);
    const brow = drop(juice, new THREE.BoxGeometry(0.16, 0.035, 0.04), inkBlack, x, 1.05, 0.25);
    brow.rotation.z = tilt * 1.6;
  };
  eye(-0.13, 0.35);
  eye(0.13, -0.35);
  drop(juice, new THREE.BoxGeometry(0.34, 0.1, 0.04), soft("#c43030", 0.55), 0, 0.74, 0.25);
  for (let i = 0; i < 6; i++) {
    const h = 0.045 + (i % 2) * 0.02;
    drop(juice, new THREE.BoxGeometry(0.04, h, 0.03), gold, -0.12 + i * 0.048, 0.75 + h * 0.15, 0.27);
  }

  for (let i = 0; i < 7; i++) {
    const a = -0.9 + (i / 6) * 1.8;
    const link = drop(juice, new THREE.TorusGeometry(0.028, 0.008, 4, 6), gold, Math.sin(a) * 0.16, 0.78 - (1 - Math.cos(a)) * 0.04, 0.22);
    link.rotation.y = a;
  }
  const pendant = new THREE.Group();
  pendant.position.set(0, 0.62, 0.28);
  drop(pendant, new THREE.BoxGeometry(0.1, 0.1, 0.02), gold, 0, 0, 0);
  drop(pendant, new THREE.BoxGeometry(0.07, 0.025, 0.025), soft("#ffe08a", 0.4, 0.5), 0, 0.02, 0.01);
  drop(pendant, new THREE.BoxGeometry(0.02, 0.04, 0.025), soft("#ffe08a", 0.4, 0.5), 0, 0.045, 0.01);
  juice.add(pendant);

  const jArm = (side: number) => {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.36, 0.98, 0.02);
    drop(pivot, new THREE.BoxGeometry(0.16, 0.28, 0.16), orange, 0, -0.16, 0);
    drop(pivot, new THREE.BoxGeometry(0.18, 0.14, 0.16), soft("#ff9a3c", 0.6), 0, -0.34, 0.02);
    juice.add(pivot);
    return pivot;
  };
  const jL = jArm(-1);
  const jR = jArm(1);

  const shoe = (x: number) => {
    drop(juice, new THREE.BoxGeometry(0.16, 0.22, 0.16), purple, x, 0.28, 0);
    drop(juice, new THREE.BoxGeometry(0.2, 0.08, 0.32), white, x, 0.05, 0.04);
    drop(juice, new THREE.BoxGeometry(0.18, 0.1, 0.26), purple, x, 0.12, 0.04);
    drop(juice, new THREE.BoxGeometry(0.16, 0.04, 0.2), orange, x, 0.16, 0.06);
  };
  shoe(-0.16);
  shoe(0.16);
  juice.position.set(juiceAt.x, 0, juiceAt.z);
  juice.rotation.y = Math.PI / 2;
  scene.add(juice);

  const kerf = new THREE.Group();
  kerf.name = "Kerflooey";
  drop(kerf, new THREE.BoxGeometry(0.36, 0.22, 0.7), shellGreen, 0, 0.4, -0.02);
  const shell = faced(new THREE.SphereGeometry(0.38, 8, 6, 0, Math.PI * 2, 0, Math.PI * 0.58), "#2f9a45");
  shell.position.set(0, 0.5, -0.06);
  shell.scale.set(1.05, 0.78, 1.25);
  kerf.add(shell);
  for (const [x, z] of [[-0.12, -0.12], [0.12, -0.02], [0, 0.08]] as const) {
    const plate = drop(kerf, new THREE.BoxGeometry(0.12, 0.04, 0.14), shellDark, x, 0.72, z);
    plate.rotation.x = -0.4;
  }
  const band = drop(kerf, new THREE.TorusGeometry(0.34, 0.035, 4, 10), rimYellow, 0, 0.4, -0.05);
  band.rotation.x = Math.PI / 2;
  band.scale.set(1.05, 1.2, 0.7);

  const knife = new THREE.Group();
  knife.position.set(0, 0.78, -0.02);
  knife.rotation.x = -0.55;
  drop(knife, new THREE.BoxGeometry(0.04, 0.16, 0.08), bladeMat, 0, 0.04, 0);
  drop(knife, new THREE.BoxGeometry(0.07, 0.12, 0.07), inkBlack, 0, 0.16, 0);
  kerf.add(knife);
  const drip = (x: number, y: number, z: number, h: number) => {
    const d = drop(kerf, new THREE.ConeGeometry(0.025, h, 4), tear, x, y, z);
    d.rotation.x = Math.PI;
  };
  drip(0.08, 0.62, 0.02, 0.16);
  drip(-0.06, 0.58, -0.08, 0.22);
  drip(0.14, 0.5, -0.16, 0.18);

  const kHead = new THREE.Group();
  kHead.position.set(0, 0.5, 0.38);
  const skull = drop(kHead, new THREE.SphereGeometry(0.24, 8, 6), pale, 0, 0.02, 0);
  skull.scale.set(1.15, 0.95, 1.05);
  const shades = drop(kHead, new THREE.BoxGeometry(0.64, 0.16, 0.14), inkBlack, 0, 0.03, 0.34);
  shades.rotation.x = -0.06;
  drop(kHead, new THREE.BoxGeometry(0.08, 0.1, 0.16), inkBlack, -0.28, 0.02, 0.16);
  drop(kHead, new THREE.BoxGeometry(0.08, 0.1, 0.16), inkBlack, 0.28, 0.02, 0.16);
  const lens = (x: number) => {
    drop(kHead, new THREE.BoxGeometry(0.16, 0.045, 0.02), white, x, -0.01, 0.42);
    drop(kHead, new THREE.BoxGeometry(0.05, 0.04, 0.02), inkBlack, x, -0.012, 0.435);
  };
  lens(-0.12);
  lens(0.12);
  const kMouth = drop(kHead, new THREE.BoxGeometry(0.09, 0.016, 0.02), inkBlack, 0, -0.12, 0.26);
  const tearL = drop(kHead, new THREE.ConeGeometry(0.028, 0.18, 4), tear, -0.2, -0.12, 0.36);
  tearL.rotation.x = Math.PI;
  const tearR = drop(kHead, new THREE.ConeGeometry(0.028, 0.22, 4), tear, 0.2, -0.14, 0.36);
  tearR.rotation.x = Math.PI;
  kerf.add(kHead);

  for (let i = 0; i < 5; i++) {
    const a = -0.7 + (i / 4) * 1.4;
    const link = drop(kerf, new THREE.TorusGeometry(0.02, 0.006, 4, 6), gold, Math.sin(a) * 0.08, 0.32 - i * 0.02, 0.28);
    link.rotation.x = Math.PI / 2;
  }
  const badge = new THREE.Mesh(new THREE.PlaneGeometry(0.1, 0.1), new THREE.MeshBasicMaterial({ map: wTex }));
  badge.position.set(0, 0.16, 0.32);
  kerf.add(badge);

  const hoof = (x: number, z: number) => {
    const pivot = new THREE.Group();
    pivot.position.set(x, 0.36, z);
    drop(pivot, new THREE.CylinderGeometry(0.045, 0.04, 0.2, 5), shellGreen, 0, -0.1, 0);
    drop(pivot, new THREE.CylinderGeometry(0.05, 0.05, 0.08, 6), white, 0, -0.2, 0);
    drop(pivot, new THREE.BoxGeometry(0.14, 0.08, 0.2), white, 0, -0.3, 0.03);
    kerf.add(pivot);
    return pivot;
  };
  hoof(-0.14, 0.22);
  const kArm = hoof(0.14, 0.22);
  hoof(-0.14, -0.28);
  hoof(0.14, -0.28);

  kerf.position.set(kerfAt.x, 0, kerfAt.z);
  kerf.rotation.y = Math.PI / 2;
  scene.add(kerf);
  return { juice, jL, jR, kerf, kHead, kArm, kMouth };
}

/** Brothers. New meshes only. Juicebox and Kerflooey are not touched. */
export function sculptBrothers(scene: THREE.Scene) {
  const cran = soft("#9b1d3a", 0.58);
  const cranDeep = soft("#5c1024", 0.6);
  const gold = soft("#f0b429", 0.35, 0.72);
  const ink = soft("#141210", 0.7);
  const cream = soft("#f7f1e4", 0.55);
  const indigo = soft("#24306a", 0.58);
  const indigoDeep = soft("#141832", 0.62);
  const pale = soft("#f4e6c4", 0.62);
  const leaf = soft("#7dff6a", 0.45);

  const word = (text: string, fill: string, inkHex: string) => {
    const c = document.createElement("canvas");
    c.width = 256;
    c.height = 64;
    const g = c.getContext("2d")!;
    g.clearRect(0, 0, 256, 64);
    g.fillStyle = fill;
    g.font = "900 48px sans-serif";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText(text, 128, 34);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return new THREE.MeshBasicMaterial({ map: tex, transparent: true, color: inkHex });
  };

  const pulp = new THREE.Group();
  pulp.name = "Pulp";
  const body = drop(pulp, new THREE.BoxGeometry(0.7, 0.72, 0.5), cran, 0, 0.98, 0);
  body.castShadow = true;
  drop(pulp, new THREE.BoxGeometry(0.74, 0.14, 0.54), ink, 0, 1.38, 0);
  drop(pulp, new THREE.BoxGeometry(0.74, 0.08, 0.54), gold, 0, 1.28, 0);
  drop(pulp, new THREE.BoxGeometry(0.72, 0.12, 0.52), cranDeep, 0, 0.56, 0);
  const pulpWord = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.12), word("PULP", "#f0b429", "#ffffff"));
  pulpWord.position.set(0, 1.28, 0.28);
  pulp.add(pulpWord);
  const straw = (x: number, lean: number) => {
    const s = new THREE.Group();
    s.position.set(x, 1.46, 0);
    s.rotation.z = lean;
    drop(s, new THREE.CylinderGeometry(0.03, 0.03, 0.28, 6), cream, 0, 0.1, 0);
    drop(s, new THREE.CylinderGeometry(0.026, 0.03, 0.1, 6), gold, 0.05, 0.24, 0).rotation.z = 0.8;
    pulp.add(s);
  };
  straw(-0.1, 0.5);
  straw(0.12, -0.65);
  const pEye = (x: number, tilt: number) => {
    const lid = drop(pulp, new THREE.BoxGeometry(0.18, 0.05, 0.04), ink, x, 1.08, 0.26);
    lid.rotation.z = tilt;
    drop(pulp, new THREE.BoxGeometry(0.1, 0.035, 0.02), gold, x, 1.04, 0.28);
  };
  pEye(-0.14, 0.45);
  pEye(0.14, -0.45);
  drop(pulp, new THREE.BoxGeometry(0.28, 0.06, 0.04), cream, 0, 0.84, 0.26);
  for (let i = 0; i < 5; i++) drop(pulp, new THREE.BoxGeometry(0.045, 0.05, 0.03), gold, -0.1 + i * 0.05, 0.86, 0.29);
  for (let i = 0; i < 8; i++) {
    const a = -1 + (i / 7) * 2;
    const link = drop(pulp, new THREE.TorusGeometry(0.03, 0.008, 4, 6), gold, Math.sin(a) * 0.18, 0.78 - (1 - Math.cos(a)) * 0.05, 0.24);
    link.rotation.y = a;
  }
  drop(pulp, new THREE.BoxGeometry(0.14, 0.16, 0.03), gold, 0, 0.58, 0.3);
  const pArm = (side: number) => {
    drop(pulp, new THREE.BoxGeometry(0.16, 0.32, 0.16), cran, side * 0.42, 0.9, 0);
    drop(pulp, new THREE.BoxGeometry(0.18, 0.12, 0.16), cranDeep, side * 0.42, 0.7, 0.02);
  };
  pArm(-1);
  pArm(1);
  const pShoe = (x: number) => {
    drop(pulp, new THREE.BoxGeometry(0.16, 0.24, 0.16), ink, x, 0.3, 0);
    drop(pulp, new THREE.BoxGeometry(0.22, 0.08, 0.34), gold, x, 0.06, 0.05);
    drop(pulp, new THREE.BoxGeometry(0.18, 0.08, 0.26), cran, x, 0.14, 0.05);
  };
  pShoe(-0.18);
  pShoe(0.18);

  const kerflip = new THREE.Group();
  kerflip.name = "Kerflip";
  drop(kerflip, new THREE.BoxGeometry(0.34, 0.2, 0.66), indigo, 0, 0.4, -0.02);
  const shell = faced(new THREE.SphereGeometry(0.4, 8, 6, 0, Math.PI * 2, 0, Math.PI * 0.58), "#24306a");
  shell.position.set(0, 0.52, -0.04);
  shell.scale.set(1.12, 0.7, 1.3);
  kerflip.add(shell);
  for (const [x, z] of [[-0.14, -0.1], [0.14, 0.02], [0, 0.12]] as const) {
    const plate = drop(kerflip, new THREE.BoxGeometry(0.14, 0.035, 0.16), indigoDeep, x, 0.74, z);
    plate.rotation.x = -0.35;
  }
  const band = drop(kerflip, new THREE.TorusGeometry(0.36, 0.03, 4, 10), gold, 0, 0.4, -0.04);
  band.rotation.x = Math.PI / 2;
  band.scale.set(1.1, 1.25, 0.7);
  const fork = new THREE.Group();
  fork.position.set(0, 0.8, 0.02);
  fork.rotation.x = -0.4;
  drop(fork, new THREE.BoxGeometry(0.035, 0.2, 0.035), gold, 0, 0.06, 0);
  drop(fork, new THREE.BoxGeometry(0.12, 0.04, 0.03), cream, -0.04, 0.16, 0);
  drop(fork, new THREE.BoxGeometry(0.12, 0.04, 0.03), cream, 0.04, 0.16, 0);
  kerflip.add(fork);
  const drip = (x: number, y: number, z: number, h: number) => {
    const d = drop(kerflip, new THREE.ConeGeometry(0.022, h, 4), leaf, x, y, z);
    d.rotation.x = Math.PI;
  };
  drip(0.1, 0.6, 0.04, 0.14);
  drip(-0.08, 0.55, -0.1, 0.2);
  const head = new THREE.Group();
  head.position.set(0, 0.5, 0.4);
  const skull = drop(head, new THREE.SphereGeometry(0.22, 8, 6), pale, 0, 0.02, 0);
  skull.scale.set(1.2, 0.9, 1);
  drop(head, new THREE.TorusGeometry(0.2, 0.028, 6, 12), gold, 0, 0.04, 0.16).rotation.x = Math.PI / 2;
  drop(head, new THREE.CircleGeometry(0.07, 8), soft("#d7ecff", 0.4), -0.09, 0.04, 0.34);
  drop(head, new THREE.CircleGeometry(0.07, 8), soft("#d7ecff", 0.4), 0.09, 0.04, 0.34);
  drop(head, new THREE.CircleGeometry(0.03, 8), ink, -0.09, 0.04, 0.36);
  drop(head, new THREE.CircleGeometry(0.03, 8), ink, 0.09, 0.04, 0.36);
  drop(head, new THREE.BoxGeometry(0.1, 0.02, 0.02), ink, 0, -0.1, 0.24);
  kerflip.add(head);
  for (let i = 0; i < 5; i++) {
    const a = -0.6 + (i / 4) * 1.2;
    drop(kerflip, new THREE.TorusGeometry(0.018, 0.006, 4, 6), gold, Math.sin(a) * 0.07, 0.32 - i * 0.015, 0.26).rotation.x = Math.PI / 2;
  }
  const hoof = (x: number, z: number) => {
    drop(kerflip, new THREE.CylinderGeometry(0.04, 0.038, 0.18, 5), indigo, x, 0.22, z);
    drop(kerflip, new THREE.BoxGeometry(0.14, 0.07, 0.2), cream, x, 0.08, z + 0.03);
    drop(kerflip, new THREE.BoxGeometry(0.12, 0.04, 0.16), leaf, x, 0.12, z + 0.04);
  };
  hoof(-0.14, 0.22);
  hoof(0.14, 0.22);
  hoof(-0.14, -0.28);
  hoof(0.14, -0.28);

  scene.add(pulp, kerflip);
  return { pulp, kerflip };
}

export function dressWorn(head: THREE.Group, spine: THREE.Group, spec: FigSpec) {
  const gear = new THREE.Group();
  gear.name = "Gear";
  gear.scale.setScalar(0.72);
  gear.position.y = -0.115;
  head.add(gear);
  if (spec.mask === "juice") {
    const carton = drop(gear, new THREE.BoxGeometry(0.42, 0.48, 0.12), soft("#ff8a1e", 0.5), 0, 0.16, 0.28);
    const lid = drop(gear, new THREE.BoxGeometry(0.44, 0.1, 0.13), soft("#6d2fa8", 0.45), 0, 0.4, 0.28);
    const base = drop(gear, new THREE.BoxGeometry(0.44, 0.06, 0.13), soft("#6d2fa8", 0.45), 0, -0.08, 0.28);
    void lid;
    void base;
    const face = juiceFace();
    face.position.set(0, 0.16, 0.35);
    gear.add(face);
    const straw = faced(new THREE.CylinderGeometry(0.016, 0.016, 0.2, 8), "#f7f1e4");
    straw.position.set(0.1, 0.52, 0.3);
    straw.rotation.z = -0.55;
    gear.add(straw);
    void carton;
  }
  if (spec.mask === "kerf") {
    const visor = drop(gear, new THREE.BoxGeometry(0.46, 0.12, 0.08), soft("#141210", 0.4), 0, 0.16, 0.3);
    visor.rotation.x = -0.08;
    for (const x of [-0.1, 0.1]) {
      const lens = faced(new THREE.BoxGeometry(0.16, 0.09, 0.02), "#0c0c0c");
      lens.position.set(x, 0.16, 0.34);
      gear.add(lens);
    }
    const drip = soft("#3aa0ff", 0.35);
    for (const [x, h] of [[-0.14, 0.08], [-0.02, 0.12], [0.12, 0.07]] as const) {
      const dropMesh = drop(gear, new THREE.SphereGeometry(0.016, 6, 5), drip, x, 0.08 - h, 0.32);
      dropMesh.scale.set(0.6, 2.4, 0.6);
    }
  }
  if (spec.goggles) {
    const strap = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.07, 0.17, 0.29),
      new THREE.Vector3(-0.28, 0.16, 0.06),
      new THREE.Vector3(-0.2, 0.15, -0.18),
      new THREE.Vector3(0, 0.14, -0.27),
      new THREE.Vector3(0.2, 0.15, -0.18),
      new THREE.Vector3(0.28, 0.16, 0.06),
      new THREE.Vector3(0.07, 0.17, 0.29),
    ]);
    gear.add(new THREE.Mesh(new THREE.TubeGeometry(strap, 24, 0.01, 6, false), soft("#141210", 0.55)));
    const bridge = drop(gear, geo.patch, soft("#d7dde6", 0.4), 0, 0.17, 0.3);
    bridge.scale.set(0.55, 0.18, 0.3);
    for (const x of [-0.065, 0.065]) {
      const rim = faced(new THREE.TorusGeometry(0.048, 0.008, 8, 16), "#d7dde6");
      rim.position.set(x, 0.17, 0.305);
      gear.add(rim);
      const lens = faced(new THREE.CircleGeometry(0.04, 16), "#9fd4ff");
      const mat = (lens.material as THREE.MeshLambertMaterial).clone();
      mat.transparent = true;
      mat.opacity = 0.4;
      lens.material = mat;
      lens.position.set(x, 0.17, 0.302);
      gear.add(lens);
    }
  }
  if (spec.phones) {
    const band = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.26, 0.15, 0.02),
      new THREE.Vector3(-0.16, 0.4, -0.02),
      new THREE.Vector3(0, 0.46, -0.03),
      new THREE.Vector3(0.16, 0.4, -0.02),
      new THREE.Vector3(0.26, 0.15, 0.02),
    ]);
    gear.add(new THREE.Mesh(new THREE.TubeGeometry(band, 20, 0.016, 8, false), soft("#141210", 0.5)));
    gear.add(new THREE.Mesh(new THREE.TubeGeometry(band, 20, 0.006, 6, false), soft("#ff7a18", 0.45)));
    for (const x of [-1, 1]) {
      const cup = faced(new THREE.CylinderGeometry(0.07, 0.07, 0.045, 16), "#1a1a1a");
      cup.rotation.z = Math.PI / 2;
      cup.position.set(x * 0.26, 0.15, 0.02);
      gear.add(cup);
      const pad = faced(new THREE.CylinderGeometry(0.045, 0.045, 0.02, 14), "#ff7a18");
      pad.rotation.z = Math.PI / 2;
      pad.position.set(x * 0.275, 0.15, 0.02);
      gear.add(pad);
    }
  }
  if (spec.chain) {
    const gold = soft("#e7b84a", 0.28, 0.9);
    for (let i = 0; i < 9; i++) {
      const t = i / 8;
      const sag = Math.sin(t * Math.PI);
      const link = drop(spine, new THREE.TorusGeometry(0.02, 0.006, 6, 10), gold, (t - 0.5) * 0.22, 0.5 - sag * 0.08, 0.185);
      link.rotation.x = i % 2 === 0 ? 0.35 : 1.15;
    }
    const pendant = drop(spine, new THREE.CylinderGeometry(0.042, 0.042, 0.014, 14), soft("#ffb020", 0.25, 0.85), 0, 0.4, 0.205);
    pendant.rotation.x = Math.PI / 2;
  }
  if (spec.shellpack) {
    const shell = faced(new THREE.SphereGeometry(0.26, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), "#1c6b34");
    shell.position.set(0, 0.28, -0.16);
    shell.rotation.x = -Math.PI / 2;
    shell.scale.set(1.15, 0.5, 1);
    spine.add(shell);
  } else if (spec.backpack) {
    const pack = drop(spine, geo.pack, soft("#241c16", 0.7), 0, 0.28, -0.22);
    pack.scale.set(0.85, 0.9, 0.65);
  }
  if (spec.sleeve) {
    for (const ch of spine.children) {
      if (ch.position.x < 0.15) continue;
      const fore = ch.children.find((c) => Math.abs(c.position.y + 0.28) < 0.02);
      if (!fore) continue;
      const wrap = drop(fore, new THREE.CylinderGeometry(0.066, 0.058, 0.16, 10), soft("#141210", 0.35), 0, -0.12, 0);
      wrap.name = "ShootSleeve";
    }
  }
  if (spec.socks && spine.parent) {
    for (const thigh of spine.parent.children) {
      if (Math.abs(thigh.position.y + 0.04) > 0.03) continue;
      const shin = thigh.children.find((c) => Math.abs(c.position.y + 0.36) < 0.04);
      if (!shin) continue;
      const sock = drop(shin, new THREE.CylinderGeometry(0.062, 0.055, 0.12, 8), soft("#f4efe4", 0.45), 0, -0.26, 0.01);
      sock.name = "Sock";
      const band = drop(shin, new THREE.CylinderGeometry(0.064, 0.064, 0.02, 8), soft("#e23b2f", 0.4), 0, -0.2, 0.01);
      void band;
    }
  }
  if (spec.halo) {
    const halo = new THREE.Group();
    halo.position.set(0, 0.55, 0);
    halo.name = "WornHalo";
    head.add(halo);
    for (const [rad, tilt] of [[0.2, 0.12], [0.28, -0.08], [0.36, 0.2]] as const) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(rad, 0.014, 6, 18), soft("#141210", 0.55));
      ring.rotation.x = Math.PI / 2 + tilt;
      halo.add(ring);
    }
    head.userData.halo = halo;
  }
  if (spec.tail) {
    const tail = new THREE.Group();
    tail.position.set(0, 0.08, -0.2);
    tail.name = "WornTail";
    spine.add(tail);
    let joint: THREE.Object3D = tail;
    for (let i = 0; i < 4; i++) {
      const seg = new THREE.Group();
      seg.position.set(0, -0.02, -0.13);
      joint.add(seg);
      const bit = drop(seg, new THREE.CylinderGeometry(0.022, 0.016, 0.15, 6), soft(i % 2 ? "#c82020" : "#1a1a1a", 0.5), 0, 0, -0.05);
      bit.rotation.x = Math.PI / 2;
      joint = seg;
    }
    const tip = drop(joint, new THREE.ConeGeometry(0.05, 0.12, 5), soft("#ff3030", 0.4), 0, 0, -0.2);
    tip.rotation.x = Math.PI / 2;
    spine.userData.tail = tail;
  }
  if (spec.rival) rivalMark(gear, spine, spec.mark, spec.fit.trim);
  else {
    hair(gear, spec.hair);
    hat(gear, spec.hat, spec.fit.trim);
  }
}
