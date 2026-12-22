import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { dressWorn } from "./sculpt";
import { fitById, SKINS, type EyeId, type FitId, type HairId, type HatId, type MaskId, type MoodId } from "./types";

const GRAD = (() => {
  const c = document.createElement("canvas");
  c.width = 4;
  c.height = 1;
  const g = c.getContext("2d")!;
  g.fillStyle = "#4a403c";
  g.fillRect(0, 0, 1, 1);
  g.fillStyle = "#9a9088";
  g.fillRect(1, 0, 1, 1);
  g.fillStyle = "#e4ddd4";
  g.fillRect(2, 0, 1, 1);
  g.fillStyle = "#ffffff";
  g.fillRect(3, 0, 1, 1);
  const t = new THREE.CanvasTexture(c);
  t.magFilter = THREE.NearestFilter;
  t.minFilter = THREE.NearestFilter;
  t.generateMipmaps = false;
  return t;
})();

const geos = new Map<string, THREE.BufferGeometry>();

function geo(key: string, build: () => THREE.BufferGeometry) {
  let g = geos.get(key);
  if (!g) {
    const src = build();
    g = src.index ? src.toNonIndexed() : src;
    g.computeVertexNormals();
    if (g !== src) src.dispose();
    geos.set(key, g);
  }
  return g;
}

function solid(w: number, h: number, d: number, r = 0.02) {
  return geo(`b:${w}:${h}:${d}:${r}`, () => new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2, h / 2, d / 2)));
}
function rock(radius: number, ws = 8, hs = 6) {
  return geo(`s:${radius}:${ws}:${hs}`, () => new THREE.SphereGeometry(radius, ws, hs));
}
function drum(rt: number, rb: number, height: number, seg = 7) {
  return geo(`c:${rt}:${rb}:${height}:${seg}`, () => new THREE.CylinderGeometry(rt, rb, height, seg));
}

function toon(hex: string) {
  return new THREE.MeshToonMaterial({ color: hex, gradientMap: GRAD });
}

function part(parent: THREE.Object3D, geometry: THREE.BufferGeometry, material: THREE.Material, name: string) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = name;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

export type PuppetLook = {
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
  socks?: boolean;
  halo?: boolean;
  tail?: boolean;
  backpack: boolean;
  shellpack: boolean;
  mask: MaskId;
  mood: MoodId;
  height: number;
  bulk: number;
  rival: boolean;
  mark: string;
};

const ZERO = {
  hipY: 0, hipP: 0, hipR: 0, hipYaw: 0, spP: 0.08, spR: 0, spY: 0,
  hdP: 0, hdY: 0, hdR: 0,
  lAP: -0.45, lAY: 0.25, lAR: 0.15, lF: 0.4,
  rAP: -0.7, rAY: -0.15, rAR: -0.1, rF: 0.55,
  lT: 0.2, lS: 0.3, lTZ: 0, rT: 0.2, rS: 0.3, rTZ: 0, curl: 0.15,
};

function sculptHead(src: THREE.BufferGeometry) {
  const pos = src.attributes.position;
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const len = v.length() || 1;
    const ny = v.y / len;
    const nz = v.z / len;
    if (ny < -0.12) {
      const k = Math.min(1, (ny + 0.12) / -0.88);
      v.x *= 1 - k * 0.32;
      v.z *= 1 - k * 0.14;
      v.y -= k * 0.012;
    }
    if (nz > 0.2 && ny > -0.05 && ny < 0.42) v.z += 0.012;
    if (nz < -0.15) v.z *= 0.94;
    pos.setXYZ(i, v.x, v.y, v.z);
  }
  pos.needsUpdate = true;
}

function crest() {
  const c = document.createElement("canvas");
  c.width = 64;
  c.height = 64;
  const g = c.getContext("2d")!;
  g.clearRect(0, 0, 64, 64);
  g.fillStyle = "#e23b2f";
  g.beginPath();
  g.arc(32, 32, 26, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = "#f4efe4";
  g.font = "700 22px sans-serif";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText("JB", 32, 34);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false });
}

function eyeCard(style: PuppetLook["eyes"]) {
  const c = document.createElement("canvas");
  c.width = 128;
  c.height = 128;
  const g = c.getContext("2d")!;
  g.clearRect(0, 0, 128, 128);
  const sleepy = style === "sleepy";
  const wide = style === "wide";
  const star = style === "star";
  const ry = sleepy ? 28 : wide ? 52 : 40;
  g.fillStyle = "#141210";
  g.beginPath();
  g.ellipse(64, 66, 52, ry + 8, 0, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = star ? "#101014" : "#f6f3ec";
  g.beginPath();
  g.ellipse(64, 66, 44, ry, 0, 0, Math.PI * 2);
  g.fill();
  if (!star) {
    g.fillStyle = "#6a3a22";
    g.beginPath();
    g.ellipse(66, 68, wide ? 22 : 18, wide ? 24 : 20, 0, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = "#3a2014";
    g.beginPath();
    g.arc(66, 68, 12, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = "#0c0c0c";
    g.beginPath();
    g.arc(66, 68, 7, 0, Math.PI * 2);
    g.fill();
  } else {
    g.fillStyle = "#f2c14e";
    g.beginPath();
    g.moveTo(64, 36);
    g.lineTo(72, 60);
    g.lineTo(96, 66);
    g.lineTo(72, 74);
    g.lineTo(64, 98);
    g.lineTo(56, 74);
    g.lineTo(32, 66);
    g.lineTo(56, 60);
    g.closePath();
    g.fill();
    g.fillStyle = "#fff6d0";
    g.beginPath();
    g.arc(64, 66, 4, 0, Math.PI * 2);
    g.fill();
  }
  g.fillStyle = "#ffffff";
  g.beginPath();
  g.arc(50, 54, 5, 0, Math.PI * 2);
  g.fill();
  g.beginPath();
  g.arc(74, 76, 2.5, 0, Math.PI * 2);
  g.fill();
  if (sleepy) {
    g.save();
    g.beginPath();
    g.ellipse(64, 66, 46, 30, 0, 0, Math.PI * 2);
    g.clip();
    g.fillStyle = "#1a120e";
    g.fillRect(12, 28, 104, 30);
    g.restore();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function buildPuppet(look: PuppetLook) {
  const fit = fitById(look.fit);
  const skin = SKINS[look.skin % SKINS.length];
  const skinMat = toon(skin);
  const shirt = toon(fit.shirt);
  const shorts = toon(fit.shorts);
  const accent = toon(fit.trim);
  const shoe = toon(fit.shoe);
  const shoeDark = toon(fit.shoeB);
  const shoePop = toon(fit.trim);

  const root = new THREE.Group();
  root.scale.set(look.bulk, look.height, look.bulk);
  const hip = new THREE.Group();
  hip.position.y = 0.98;
  root.add(hip);
  const spine = new THREE.Group();
  spine.position.y = 0.06;
  hip.add(spine);

  const shirtMesh = part(spine, solid(0.5, 0.56, 0.28, 0.04), shirt, "Shirt");
  shirtMesh.position.y = 0.24;
  part(spine, solid(0.51, 0.04, 0.29, 0.01), accent, "Hem").position.y = 0.02;
  if (!look.rival) {
    const mark = new THREE.Mesh(new THREE.PlaneGeometry(0.18, 0.18), crest());
    mark.position.set(0, 0.3, 0.148);
    spine.add(mark);
  }
  part(spine, drum(0.055, 0.062, 0.08, 7), skinMat, "Neck").position.y = 0.52;

  const head = new THREE.Group();
  head.position.set(0, 0.66, 0.01);
  spine.add(head);
  const skullGeo = new THREE.SphereGeometry(0.158, 10, 8);
  sculptHead(skullGeo);
  const skull = part(head, skullGeo.toNonIndexed(), skinMat, "Head");
  skull.geometry.computeVertexNormals();

  const addEye = (x: number, browZ: number) => {
    const sleepy = look.eyes === "sleepy";
    const wide = look.eyes === "wide";
    const w = wide ? 0.072 : 0.06;
    const h = sleepy ? 0.034 : wide ? 0.058 : 0.046;
    const mat = new THREE.MeshBasicMaterial({ map: eyeCard(look.eyes), transparent: true, depthWrite: false });
    const eye = part(head, new THREE.PlaneGeometry(w, h), mat, "Eye");
    eye.position.set(x, 0.034, 0.178);
    eye.renderOrder = 4;
    const brow = part(head, solid(0.064, 0.012, 0.016, 0.003), toon("#1a120e"), "Brow");
    brow.position.set(x, 0.072, 0.162);
    brow.rotation.z = browZ * (look.mood === "mean" ? 1.4 : look.mood === "happy" ? 0.3 : 0.85);
  };
  addEye(-0.046, 0.35);
  addEye(0.046, -0.35);
  const nose = part(head, geo("nose", () => new THREE.ConeGeometry(0.02, 0.055, 4)), skinMat, "Nose");
  nose.rotation.x = Math.PI / 2;
  nose.position.set(0, -0.012, 0.155);
  const mouth = part(head, solid(0.07, 0.012, 0.018, 0.004), toon("#4a2a22"), "Mouth");
  mouth.position.set(0.008, -0.058, 0.142);
  mouth.rotation.z = look.mood === "happy" ? 0.25 : -0.22;
  for (const x of [-1, 1]) {
    const ear = part(head, rock(0.032, 5, 4), skinMat, "Ear");
    ear.position.set(x * 0.15, -0.01, 0);
    ear.scale.set(0.55, 1, 0.7);
  }

  const shortsMesh = part(hip, solid(0.42, 0.3, 0.24, 0.03), shorts, "Shorts");
  shortsMesh.position.y = -0.06;
  part(hip, solid(0.43, 0.035, 0.25, 0.01), accent, "ShortHem").position.y = -0.2;

  const arm = (side: number) => {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.27, 0.4, 0);
    spine.add(shoulder);
    const upper = part(shoulder, drum(0.058, 0.05, 0.22, 6), skinMat, "UpperArm");
    upper.position.y = -0.16;
    const sleeve = part(shoulder, solid(0.18, 0.16, 0.18, 0.03), shirt, "Sleeve");
    sleeve.position.y = -0.04;
    const cuff = part(shoulder, solid(0.185, 0.035, 0.185, 0.01), accent, "Cuff");
    cuff.position.y = -0.11;
    const fore = new THREE.Group();
    fore.position.y = -0.28;
    shoulder.add(fore);
    const foreMesh = part(fore, drum(0.05, 0.042, 0.22, 6), skinMat, "Forearm");
    foreMesh.position.y = -0.12;
    if (look.wrist) {
      const band = part(fore, drum(0.052, 0.052, 0.045, 7), toon("#f3f0e8"), "Wristband");
      band.position.y = -0.23;
    }
    const hand = new THREE.Group();
    hand.position.y = -0.27;
    fore.add(hand);
    const palm = part(hand, solid(0.09, 0.1, 0.05, 0.02), skinMat, "Palm");
    palm.position.y = -0.04;
    return { shoulder, fore };
  };
  const left = arm(-1);
  const right = arm(1);

  const shoeOn = (foot: THREE.Group) => {
    const place = (g: THREE.BufferGeometry, mat: THREE.Material, y: number, z: number, name: string) => {
      const m = part(foot, g, mat, name);
      m.position.set(0, y, z);
      return m;
    };
    place(solid(0.15, 0.05, 0.36, 0.02), shoePop, -0.23, 0.05, "Outsole");
    place(solid(0.14, 0.04, 0.33, 0.016), shoe, -0.185, 0.045, "Midsole");
    place(solid(0.128, 0.1, 0.24, 0.02), shoe, -0.11, 0.05, "Upper");
    place(solid(0.122, 0.07, 0.1, 0.02), shoe, -0.12, 0.17, "Toe");
    place(solid(0.136, 0.05, 0.13, 0.012), shoeDark, -0.09, 0.04, "Saddle");
    place(solid(0.132, 0.1, 0.09, 0.016), shoePop, -0.11, -0.09, "Heel");
  };

  const leg = (side: number) => {
    const thigh = new THREE.Group();
    thigh.position.set(side * 0.1, -0.04, 0);
    hip.add(thigh);
    const thighMesh = part(thigh, drum(0.07, 0.058, 0.32, 6), skinMat, "Thigh");
    thighMesh.position.y = -0.18;
    const shin = new THREE.Group();
    shin.position.y = -0.36;
    thigh.add(shin);
    const shinMesh = part(shin, drum(0.055, 0.046, 0.32, 6), skinMat, "Shin");
    shinMesh.position.y = -0.17;
    const foot = new THREE.Group();
    foot.position.y = -0.34;
    shin.add(foot);
    shoeOn(foot);
    return { thigh, shin };
  };
  const legL = leg(-1);
  const legR = leg(1);

  dressWorn(head, spine, {
    fit,
    skin,
    bulk: 1,
    chain: look.chain,
    wrist: look.wrist,
    backpack: look.backpack,
    shellpack: look.shellpack,
    phones: look.phones,
    goggles: look.goggles,
    sleeve: look.sleeve,
    socks: look.socks,
    halo: look.halo,
    tail: look.tail,
    mask: look.mask,
    eyes: look.eyes,
    mood: look.mood,
    hair: look.hair,
    hat: look.hat,
    rival: look.rival,
    mark: look.mark,
  });

  const label = makeLabel(look.name);
  root.add(label);

  const faceCanvas = document.createElement("canvas");
  faceCanvas.width = 64;
  faceCanvas.height = 64;
  const facePlane = new THREE.Mesh(
    new THREE.PlaneGeometry(0.01, 0.01),
    new THREE.MeshBasicMaterial({ transparent: true, opacity: 0 }),
  );
  facePlane.visible = false;
  facePlane.userData.ctx = faceCanvas.getContext("2d");
  facePlane.userData.tex = new THREE.CanvasTexture(faceCanvas);
  facePlane.userData.key = "";
  head.add(facePlane);

  return {
    root,
    hip,
    spine,
    head,
    facePlane,
    lArm: left.shoulder,
    lFore: left.fore,
    rArm: right.shoulder,
    rFore: right.fore,
    lThigh: legL.thigh,
    lShin: legL.shin,
    rThigh: legR.thigh,
    rShin: legR.shin,
    fingers: [] as THREE.Object3D[],
    pose: { ...ZERO },
    mood: look.mood,
    eyes: look.eyes,
    height: look.height,
  };
}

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
  spr.position.set(0, 2.15, 0);
  return spr;
}
