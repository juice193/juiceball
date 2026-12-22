export const ACTIONS = [
  "up",
  "down",
  "left",
  "right",
  "shoot",
  "dunk",
  "sprint",
  "skill",
  "crossover",
  "pass",
  "steal",
  "block",
  "clamp",
  "ultimate",
  "taunt",
  "pause",
  "cycle",
] as const;

export type Action = (typeof ACTIONS)[number];

export const ACTION_LABEL: Record<Action, string> = {
  up: "Move up",
  down: "Move down",
  left: "Move left",
  right: "Move right",
  shoot: "Shoot",
  dunk: "Dunk",
  sprint: "Sprint",
  skill: "Skill",
  crossover: "Crossover",
  pass: "Pass to the booth",
  steal: "Steal",
  block: "Block",
  clamp: "Clamp",
  ultimate: "Ultimate",
  taunt: "Taunt",
  pause: "Pause",
  cycle: "Cycle skill",
};

export type Binds = Record<Action, string[]>;
export type PadBinds = Record<Action, number[]>;

export const DEFAULT_BINDS: Binds = {
  up: ["KeyW", "ArrowUp"],
  down: ["KeyS", "ArrowDown"],
  left: ["KeyA", "ArrowLeft"],
  right: ["KeyD", "ArrowRight"],
  shoot: ["Space", "Mouse0"],
  dunk: ["KeyV"],
  sprint: ["ShiftLeft"],
  skill: ["KeyE"],
  crossover: ["KeyC"],
  pass: ["KeyX"],
  steal: ["KeyQ"],
  block: ["KeyF", "Mouse2"],
  clamp: ["KeyG"],
  ultimate: ["KeyR"],
  taunt: ["KeyT"],
  pause: ["Escape"],
  cycle: ["KeyZ"],
};

export const DEFAULT_PAD: PadBinds = {
  up: [],
  down: [],
  left: [],
  right: [],
  shoot: [0],
  dunk: [8],
  sprint: [6, 10],
  skill: [3],
  crossover: [4],
  pass: [1],
  steal: [2],
  block: [5],
  clamp: [11],
  ultimate: [7],
  taunt: [],
  pause: [9],
  cycle: [],
};

const PAD_NAME = [
  "Cross",
  "Circle",
  "Square",
  "Triangle",
  "L1",
  "R1",
  "L2",
  "R2",
  "Create",
  "Options",
  "L3",
  "R3",
  "D-pad up",
  "D-pad down",
  "D-pad left",
  "D-pad right",
  "PS",
  "Touchpad",
];

export function padSide(action: Action): "off" | "def" | "any" {
  if (action === "shoot" || action === "dunk" || action === "crossover") return "off";
  if (action === "pass") return "any";
  if (action === "steal" || action === "block" || action === "clamp") return "def";
  return "any";
}

export function padLabel(index: number) {
  return PAD_NAME[index] ?? `Button ${index}`;
}

export type FitId = "original" | "neon" | "midnight" | "sunset" | "varsity" | "juice" | "kerf" | "ice" | "asphalt" | "gold" | "rasta";

export type Fit = {
  id: FitId;
  name: string;
  shirt: string;
  trim: string;
  shorts: string;
  shoe: string;
  shoeB: string;
  sole: string;
  price: number;
};

export const FITS: Fit[] = [
  { id: "original", name: "Original", shirt: "#f7f4ee", trim: "#e23b2f", shorts: "#d12626", shoe: "#f7f4ee", shoeB: "#e23b2f", sole: "#141210", price: 0 },
  { id: "neon", name: "Neon", shirt: "#161417", trim: "#c6ff4a", shorts: "#2a1840", shoe: "#c6ff4a", shoeB: "#b14bff", sole: "#141210", price: 80 },
  { id: "midnight", name: "Midnight", shirt: "#1a1e28", trim: "#6aa4ff", shorts: "#10141c", shoe: "#243044", shoeB: "#6aa4ff", sole: "#f4efe4", price: 80 },
  { id: "sunset", name: "Sunset", shirt: "#ff7a18", trim: "#e23b2f", shorts: "#2a120c", shoe: "#ffc39a", shoeB: "#e23b2f", sole: "#141210", price: 100 },
  { id: "varsity", name: "Varsity", shirt: "#3a2460", trim: "#ffb020", shorts: "#3a2460", shoe: "#f4efe4", shoeB: "#ffb020", sole: "#241433", price: 140 },
  { id: "juice", name: "Juice", shirt: "#ff7a18", trim: "#f4efe4", shorts: "#e23b2f", shoe: "#f4efe4", shoeB: "#ff7a18", sole: "#141210", price: 90 },
  { id: "kerf", name: "Kerflooey", shirt: "#1f7a3a", trim: "#e7d3a1", shorts: "#143018", shoe: "#2f8f45", shoeB: "#e7d3a1", sole: "#0c2414", price: 90 },
  { id: "ice", name: "Ice", shirt: "#d7e7ff", trim: "#6aa4ff", shorts: "#1a2740", shoe: "#f4efe4", shoeB: "#6aa4ff", sole: "#141210", price: 90 },
  { id: "asphalt", name: "Asphalt", shirt: "#2a2a2a", trim: "#ffb020", shorts: "#141210", shoe: "#1a1a1a", shoeB: "#ffb020", sole: "#f4efe4", price: 110 },
  { id: "gold", name: "Gold Leaf", shirt: "#141210", trim: "#ffb020", shorts: "#141210", shoe: "#ffb020", shoeB: "#f4efe4", sole: "#141210", price: 160 },
  { id: "rasta", name: "Rasta", shirt: "#1a7a32", trim: "#e6b325", shorts: "#c62828", shoe: "#e6b325", shoeB: "#1a7a32", sole: "#141210", price: 120 },
];

export const SKINS = ["#e8b896", "#c68642", "#8d5524", "#3d2314", "#f3d2b5"];

export type HatId = "crown" | "plain" | "band" | "bucket" | "snap" | "cap" | "shell" | "none";
export type HairId = "dreads" | "fade" | "puffs" | "bald" | "fro" | "rows";
export type EyeId = "normal" | "wide" | "sleepy" | "star";
export type MoodId = "cool" | "mean" | "happy" | "blank";
export type MaskId = "none" | "juice" | "kerf";
export type BallId = "classic" | "juice" | "kerf" | "midnight" | "cement" | "heat";
export type TrimId = "stock" | "juice" | "shell" | "chalk" | "gold" | "night";

export type Loadout = {
  name: string;
  fit: FitId;
  skin: number;
  chain: boolean;
  phones: boolean;
  wrist: boolean;
  beanie: "crown" | "plain" | "band";
  hat: HatId;
  hair: HairId;
  eyes: EyeId;
  goggles: boolean;
  sleeve: boolean;
  socks: boolean;
  halo: boolean;
  tail: boolean;
  backpack: boolean;
  shellpack: boolean;
  mask: MaskId;
  mood: MoodId;
  ball: BallId;
  trim: TrimId;
};

export const DEFAULT_LOADOUT: Loadout = {
  name: "CROWN",
  fit: "original",
  skin: 2,
  chain: false,
  phones: false,
  wrist: true,
  beanie: "crown",
  hat: "crown",
  hair: "dreads",
  eyes: "normal",
  goggles: false,
  sleeve: false,
  socks: false,
  halo: false,
  tail: false,
  backpack: false,
  shellpack: false,
  mask: "none",
  mood: "cool",
  ball: "classic",
  trim: "stock",
};

export type Settings = {
  master: number;
  music: number;
  sfx: number;
  mute: boolean;
  sens: number;
  invertY: boolean;
  shake: number;
  quality: "low" | "medium" | "high";
  camDist: number;
  meter: boolean;
  winBy2: boolean;
  target: number;
  hideTouch: boolean;
  padMenus: boolean;
  body: "carton" | "human";
};

export const DEFAULT_SETTINGS: Settings = {
  master: 0.8,
  music: 0.55,
  sfx: 0.85,
  mute: false,
  sens: 1,
  invertY: false,
  shake: 0.7,
  quality: "high",
  camDist: 8.2,
  meter: true,
  winBy2: true,
  target: 11,
  hideTouch: false,
  padMenus: true,
  body: "carton",
};

export type SkillKind = "active" | "passive" | "ultimate";

export type SkillId =
  | "euro"
  | "behind"
  | "spin"
  | "stepback"
  | "reverse"
  | "poster"
  | "splash"
  | "heezy"
  | "flip"
  | "glass"
  | "showtime"
  | "apex"
  | "fader"
  | "slip"
  | "border"
  | "service"
  | "sidewalk"
  | "tax"
  | "hot"
  | "ankles"
  | "wind"
  | "child"
  | "ice"
  | "heat"
  | "ascension"
  | "prophet"
  | "zip"
  | "goaltend"
  | "crown"
  | "reject"
  | "crowd"
  | "claim"
  | "tape"
  | "unfilmed";

export type SkillDef = {
  id: SkillId;
  name: string;
  kind: SkillKind;
  rare: string;
  blurb: string;
  cost: number;
  level: number;
};

export type TrailId = "goaltend" | "europe" | "pass" | "slide" | "fade" | "line" | "tape" | "light";
export type StoryVoice = "juice" | "kerf" | "witness" | "own";
export type StoryGoal = {
  id: TrailId;
  goal: "blocks" | "ankles" | "dunks" | "deep" | "score";
  need: number;
  failAt: number;
  distort: boolean;
  voice: StoryVoice;
};
export type StoryState = {
  myth: number;
  reality: number;
  fragments: TrailId[];
  heard: Partial<Record<TrailId, StoryVoice[]>>;
  belief: Partial<Record<TrailId, StoryVoice>>;
  evidence: string[];
  tape: "locked" | "found" | "watched";
  light: boolean;
  legacy: "air" | "bury" | null;
  room: 0 | 1 | 2;
};

export function emptyStory(): StoryState {
  return {
    myth: 8,
    reality: 8,
    fragments: [],
    heard: {},
    belief: {},
    evidence: [],
    tape: "locked",
    light: false,
    legacy: null,
    room: 0,
  };
}

export type Grade = "D" | "C" | "B" | "A" | "S";

export type SaveData = {
  version: 1;
  xp: number;
  coins: number;
  cleared: number;
  grades: Grade[];
  ownedFits: FitId[];
  owned: string[];
  loadout: Loadout;
  lane: Loadout;
  settings: Settings;
  binds: Binds;
  padBinds: PadBinds;
  actives: SkillId[];
  passives: SkillId[];
  ultimate: SkillId | null;
  selected: number;
  heard: string[];
  giftCrown: boolean;
  myths: SkillId[];
  ending: "air" | "bury" | null;
  story: StoryState;
  stances: StanceBook;
  shot: ShotId;
  dunk: DunkId;
  stats: {
    wins: number;
    losses: number;
    points: number;
    threes: number;
    dunks: number;
    posters: number;
    greens: number;
    ankles: number;
    blocks: number;
    steals: number;
    bestKing: number;
    bestPark: number;
    bestStyle: number;
  };
};

export type StanceId = "idle" | "dribble" | "clamp" | "steal" | "block" | "taunt";

export type ShotId = "set" | "flow" | "high" | "step" | "lean" | "hop" | "push" | "rhythm" | "sling" | "statue";

export const SHOTS: { id: ShotId; name: string; blurb: string }[] = [
  { id: "set", name: "Set Shot", blurb: "Both hands. A pause, then the release." },
  { id: "flow", name: "One Motion", blurb: "No hitch. The arms and the legs leave together." },
  { id: "high", name: "High Release", blurb: "The ball comes out over the contest." },
  { id: "step", name: "Side Step", blurb: "One foot stays, the shoulder slides off the defender." },
  { id: "lean", name: "Leaner", blurb: "The chest goes back. The release stays on line." },
  { id: "hop", name: "Hop Gather", blurb: "A small jump into the shot, then the arms finish." },
  { id: "push", name: "Push Shot", blurb: "The right hand does the work. The left just guides." },
  { id: "rhythm", name: "Rhythm", blurb: "Holds the set point, then snaps through." },
  { id: "sling", name: "Sling", blurb: "Starts low and whips the elbow up." },
  { id: "statue", name: "Statue", blurb: "The feet barely move. It is all arms." },
];

export type DunkId = "two" | "hammer" | "south" | "hawk" | "mill" | "statue" | "cock" | "wave" | "sweep" | "clutch" | "rock";

export const DUNKS: { id: DunkId; name: string; blurb: string }[] = [
  { id: "two", name: "Two Hand", blurb: "The dunk you already have. Both hands, straight up." },
  { id: "hammer", name: "Right Hammer", blurb: "The right hand cocks it and throws it down." },
  { id: "south", name: "Left Hammer", blurb: "Same punch, off the left hand." },
  { id: "hawk", name: "Tomahawk", blurb: "Starts behind the head, then comes over the top." },
  { id: "mill", name: "Windmill", blurb: "The right arm sweeps up from the side." },
  { id: "statue", name: "Statue", blurb: "Hands are already up. The body barely moves." },
  { id: "cock", name: "Cock Back", blurb: "Holds it at the shoulder, then punches." },
  { id: "wave", name: "One Hand Wave", blurb: "One palm. The wrist flicks at the rim." },
  { id: "sweep", name: "Sweep", blurb: "Comes across the body into the right hand." },
  { id: "clutch", name: "Double Clutch", blurb: "Goes up, dips back into the hands, then finishes." },
  { id: "rock", name: "Rock", blurb: "Cradled at the waist, then both hands throw it down." },
];

export type DunkHold = { y: number; forward: number; side: number };

function mix(a: number, b: number, t: number) {
  return a + (b - a) * t;
}

export function dunkHold(id: DunkId, t: number, dur = 0.78): DunkHold {
  const g = Math.max(0, Math.min(1, t / (dur * 0.5)));
  if (id === "two") return { y: 1.12 + g * 0.77, forward: 0.46 - g * 0.16, side: 0 };
  if (id === "hammer") return { y: mix(1.22, 1.9, g), forward: mix(0.2, 0.3, g), side: mix(0.34, 0.14, g) };
  if (id === "south") return { y: mix(1.22, 1.9, g), forward: mix(0.2, 0.3, g), side: mix(-0.34, -0.14, g) };
  if (id === "hawk") {
    if (g < 0.42) {
      const k = g / 0.42;
      return { y: mix(1.38, 1.68, k), forward: mix(0.08, -0.16, k), side: 0.2 };
    }
    const k = (g - 0.42) / 0.58;
    return { y: mix(1.68, 1.94, k), forward: mix(-0.16, 0.32, k), side: mix(0.2, 0.08, k) };
  }
  if (id === "mill") return { y: 1.08 + Math.sin(g * Math.PI) * 0.28 + g * 0.72, forward: mix(0.12, 0.3, g), side: mix(0.56, 0.06, g) };
  if (id === "statue") return { y: 1.7 + g * 0.2, forward: 0.24, side: 0 };
  if (id === "cock") {
    if (g < 0.5) return { y: 1.08, forward: 0.16, side: 0.28 };
    const k = (g - 0.5) / 0.5;
    return { y: mix(1.08, 1.9, k), forward: mix(0.16, 0.3, k), side: mix(0.28, 0.06, k) };
  }
  if (id === "wave") return { y: mix(1.18, 1.9, g), forward: 0.32, side: mix(0.3, 0.12, g) };
  if (id === "sweep") {
    const s = g < 0.45 ? mix(-0.36, -0.08, g / 0.45) : mix(-0.08, 0.1, (g - 0.45) / 0.55);
    return { y: mix(1.12, 1.88, g), forward: 0.28, side: s };
  }
  if (id === "clutch") {
    const dip = Math.sin(g * Math.PI);
    return { y: 1.16 + g * 0.7 - dip * 0.32, forward: 0.3, side: 0 };
  }
  if (g < 0.4) return { y: 0.96, forward: 0.3, side: 0 };
  const k = (g - 0.4) / 0.6;
  return { y: mix(0.96, 1.88, k), forward: mix(0.3, 0.28, k), side: 0 };
}

export const STANCE_KEYS = [
  "hipY", "hipP", "hipR", "hipYaw", "spP", "spR", "spY", "hdP", "hdY", "hdR",
  "lAP", "lAY", "lAR", "lF", "rAP", "rAY", "rAR", "rF",
  "lT", "lS", "lTZ", "rT", "rS", "rTZ", "curl",
] as const;

export type StanceTune = Partial<Record<(typeof STANCE_KEYS)[number], number>>;
export type StanceBook = Partial<Record<StanceId, StanceTune>>;

export type Anim =
  | "idle"
  | "dribble"
  | "walk"
  | "run"
  | "sprint"
  | "hesitation"
  | "crossover"
  | "behind"
  | "spin"
  | "euro"
  | "pass"
  | "catch"
  | "layup"
  | "jelly"
  | "jumper"
  | "splash"
  | "dunk"
  | "flip"
  | "heezy"
  | "selfoop"
  | "poster"
  | "reverse"
  | "ascension"
  | "crown"
  | "mill"
  | "whirl"
  | "hawk"
  | "cradle"
  | "apex"
  | "fade"
  | "slip"
  | "steal"
  | "block"
  | "clamp"
  | "goaltend"
  | "stumble"
  | "celebrate"
  | "sulk"
  | "taunt"
  | "hero";

export type Face = "neutral" | "confident" | "focused" | "determined" | "smirk" | "victory";

export const RIM = { x: 0, y: 3.05, z: 1.45 };
export const COURT = { minX: -7.35, maxX: 7.35, minZ: 0.35, maxZ: 13.65 };
/** Juiceball 2.0 lives down the right sideline. The 1v1 rim never moves. */
export const TWOS_RIM = { x: 36, y: 3.05, z: 1.45 };
export const TWOS_COURT = { minX: 28.65, maxX: 43.35, minZ: 0.35, maxZ: 13.65 };
export const TWOS_PATH = { minX: 7.4, maxX: 28.9, minZ: 3.6, maxZ: 10.8 };
export const TWOS_GATE = 27.2;
export const TWOS_SPOT = { x: 36, z: 8.2 };
export const THREE_DIST = 6.48;
export const BOOTH = {
  juice: { x: -6.35, z: 10.65 },
  kerf: { x: -6.5, z: 8.85 },
};

/** Same sideline relationship as Juicebox and Kerflooey, on the 2.0 court. */
export const TWOS_SIDE = {
  pulp: { x: TWOS_RIM.x - 6.35, z: 10.65 },
  kerflip: { x: TWOS_RIM.x - 6.5, z: 8.85 },
};

/** Just off the right baseline, behind the hoop. Not a menu. */
export const DJ_SPOT = { x: 3.15, z: -0.82 };

export function clamp(v: number, a: number, b: number) {
  return Math.max(a, Math.min(b, v));
}

export function lerp(a: number, b: number, t: number) {
  return a + (b - a) * t;
}

export function angDelta(a: number, b: number) {
  return Math.atan2(Math.sin(b - a), Math.cos(b - a));
}

export function fitById(id: FitId) {
  return FITS.find((f) => f.id === id) ?? FITS[0];
}

export function levelInfo(xp: number) {
  let level = 1;
  let rest = xp;
  while (level < 100) {
    const need = 70 + level * 12;
    if (rest < need) return { level, into: rest, need };
    rest -= need;
    level += 1;
  }
  return { level: 100, into: rest, need: 70 + 100 * 12 };
}

export function bindLabel(code: string) {
  if (code === "Mouse0") return "LMB";
  if (code === "Mouse1") return "MMB";
  if (code === "Mouse2") return "RMB";
  if (code === "Space") return "Space";
  if (code === "ShiftLeft" || code === "ShiftRight") return "Shift";
  if (code === "Escape") return "Esc";
  if (code.startsWith("Key")) return code.slice(3);
  if (code.startsWith("Arrow")) return code.slice(5);
  if (code.startsWith("Digit")) return code.slice(5);
  return code;
}

export function emptySave(): SaveData {
  return {
    version: 1,
    xp: 0,
    coins: 0,
    cleared: 0,
    grades: [],
    ownedFits: ["original"],
    owned: ["wrist"],
    loadout: { ...DEFAULT_LOADOUT },
    lane: { ...DEFAULT_LOADOUT, name: "LANE", fit: "juice", hair: "fro", hat: "none", eyes: "sleepy" },
    settings: { ...DEFAULT_SETTINGS },
    binds: structuredClone(DEFAULT_BINDS),
    padBinds: structuredClone(DEFAULT_PAD),
    actives: ["euro", "behind"],
    passives: ["hot", "ice"],
    ultimate: null,
    selected: 0,
    heard: [],
    giftCrown: false,
    myths: [],
    ending: null,
    story: emptyStory(),
    stances: {},
    shot: "set",
    dunk: "two",
    stats: {
      wins: 0,
      losses: 0,
      points: 0,
      threes: 0,
      dunks: 0,
      posters: 0,
      greens: 0,
      ankles: 0,
      blocks: 0,
      steals: 0,
      bestKing: 0,
      bestPark: 0,
      bestStyle: 0,
    },
  };
}
