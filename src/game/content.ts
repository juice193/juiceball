import type { BallId, EyeId, FitId, Grade, HairId, HatId, MoodId, SkillDef, SkillId, TrimId } from "./types";

export type Arch = "general" | "shooter" | "slasher" | "lock" | "show";

export type Rival = {
  id: string;
  name: string;
  nick: string;
  arch: Arch;
  handles: number;
  shoot: number;
  finish: number;
  defense: number;
  stam: number;
  skin: number;
  fit: FitId;
  height: number;
  bulk: number;
  blurb: string;
};

export const RIVALS: Rival[] = [
  { id: "mike", name: "MAILBOX MIKE", nick: "Mike", arch: "lock", handles: 44, shoot: 40, finish: 52, defense: 76, stam: 70, skin: 1, fit: "original", height: 1.05, bulk: 1.22, blurb: "Guards the lane like the mail still has to get through." },
  { id: "spin", name: "SPIN CYCLE", nick: "Cycle", arch: "general", handles: 70, shoot: 58, finish: 54, defense: 60, stam: 68, skin: 3, fit: "midnight", height: 1, bulk: 1, blurb: "Turns you around and folds you into a neat square." },
  { id: "ollie", name: "OLLIE", nick: "Ollie", arch: "slasher", handles: 62, shoot: 48, finish: 80, defense: 50, stam: 74, skin: 0, fit: "sunset", height: 1.08, bulk: 0.92, blurb: "Takes off early and lands somewhere illegal." },
  { id: "antenna", name: "ANTENNA", nick: "Antenna", arch: "shooter", handles: 58, shoot: 84, finish: 46, defense: 48, stam: 66, skin: 4, fit: "neon", height: 1.12, bulk: 0.88, blurb: "Catches range the way a roof catches weather." },
  { id: "meter", name: "METER MAID", nick: "Maid", arch: "general", handles: 74, shoot: 70, finish: 60, defense: 72, stam: 78, skin: 2, fit: "varsity", height: 1.02, bulk: 1.05, blurb: "Writes tickets for lazy dribbles. The fine is the ball." },
  { id: "coin", name: "INSERT COIN", nick: "Coin", arch: "show", handles: 80, shoot: 66, finish: 74, defense: 52, stam: 70, skin: 1, fit: "neon", height: 0.98, bulk: 1, blurb: "Plays for the crowd first and the scoreboard second. Both listen." },
  { id: "light", name: "LAST LIGHT", nick: "Light", arch: "lock", handles: 78, shoot: 76, finish: 80, defense: 86, stam: 84, skin: 3, fit: "midnight", height: 1.1, bulk: 1.08, blurb: "The actual tape. No nickname bigger than the stop." },
  { id: "demon", name: "DEMON", nick: "Demon", arch: "show", handles: 76, shoot: 80, finish: 78, defense: 54, stam: 76, skin: 0, fit: "asphalt", height: 0.82, bulk: 0.9, blurb: "Blacktop Demon. Three possessions. You will not guess the next one." },
];

export type CourtId = "rust" | "laundry" | "skate" | "roof" | "park" | "arcade" | "arena" | "rasta";

export type CourtBrand = "juice" | "kerf";

export type CourtDef = {
  id: CourtId;
  name: string;
  sky: string;
  ground: string;
  accent: string;
  line: string;
  prop: "barrel" | "laundry" | "ramp" | "city" | "cars" | "cabs" | "banner";
  brand?: CourtBrand;
};

export const COURTS: CourtDef[] = [
  { id: "rust", name: "Juicebox Court", sky: "#4a1868", ground: "#241430", accent: "#ff8a1a", line: "#f2c14e", prop: "barrel", brand: "juice" },
  { id: "laundry", name: "Kerflooey Court", sky: "#0a4060", ground: "#102820", accent: "#3aa0ff", line: "#d8ffe4", prop: "laundry", brand: "kerf" },
  { id: "skate", name: "Skatepark Court", sky: "#14081c", ground: "#101218", accent: "#ff2bd6", line: "#39f3ff", prop: "ramp" },
  { id: "roof", name: "Rooftop Court", sky: "#24140f", ground: "#2a2420", accent: "#e23b2f", line: "#ffb090", prop: "city" },
  { id: "park", name: "Parking Paradise", sky: "#121418", ground: "#2a2e32", accent: "#ff7a18", line: "#f4efe4", prop: "cars" },
  { id: "arcade", name: "Forgotten Arcade", sky: "#160f18", ground: "#241c28", accent: "#e23b2f", line: "#f4efe4", prop: "cabs" },
  { id: "arena", name: "Asphalt Arena", sky: "#120e0c", ground: "#1c1916", accent: "#ff7a18", line: "#f4efe4", prop: "banner" },
  { id: "rasta", name: "Rasta Court", sky: "#24180c", ground: "#1c2414", accent: "#e6b325", line: "#f4efe4", prop: "banner" },
];

export type Chapter = {
  id: number;
  title: string;
  court: CourtId;
  rival: string;
  target: number;
  juice: string;
  kerf: string;
  aim: string;
  myth: SkillId | null;
  banner: string;
};

export const CHAPTERS: Chapter[] = [
  {
    id: 0,
    title: "The First Goaltend",
    court: "rust",
    rival: "mike",
    target: 7,
    juice: "Before me, they respected the line.",
    kerf: "You slapped it into traffic.",
    aim: "Stop his last shot.",
    myth: "reject",
    banner: "A MEMORY",
  },
  {
    id: 1,
    title: "Before Europe",
    court: "laundry",
    rival: "spin",
    target: 7,
    juice: "I invented it before Europe.",
    kerf: "Europe was already there.",
    aim: "Break his ankles.",
    myth: "border",
    banner: "A MEMORY",
  },
  {
    id: 2,
    title: "The Double Pass",
    court: "skate",
    rival: "ollie",
    target: 11,
    juice: "That did not happen.",
    kerf: "Three surfaces. One pass.",
    aim: "Score off your own pass.",
    myth: "service",
    banner: "A MEMORY",
  },
  {
    id: 3,
    title: "Slip N' Slide",
    court: "roof",
    rival: "antenna",
    target: 11,
    juice: "The court was wet.",
    kerf: "His feet stayed. His future left.",
    aim: "Make him bite the wrong way.",
    myth: "slip",
    banner: "A MEMORY",
  },
  {
    id: 4,
    title: "The Fade Worth Four",
    court: "park",
    rival: "meter",
    target: 11,
    juice: "He was falling the whole time.",
    kerf: "Too close if they can block it.",
    aim: "Score from deep.",
    myth: "fader",
    banner: "A MEMORY",
  },
  {
    id: 5,
    title: "The Line That Moved",
    court: "arcade",
    rival: "coin",
    target: 11,
    juice: "I dunked from the free-throw line.",
    kerf: "The line moved. I watched it.",
    aim: "The floor believes the story.",
    myth: "claim",
    banner: "IT DOESN'T MATCH",
  },
  {
    id: 6,
    title: "The Lost Tape",
    court: "rust",
    rival: "mike",
    target: 7,
    juice: "That tape is not us.",
    kerf: "We got tired. The story did not.",
    aim: "Play it straight.",
    myth: "crowd",
    banner: "THE TAPE",
  },
  {
    id: 7,
    title: "Last Light",
    court: "arena",
    rival: "light",
    target: 15,
    juice: "If he wins, we were only good.",
    kerf: "Do not let the quiet one be right.",
    aim: "Legend, or the real game.",
    myth: null,
    banner: "LAST LIGHT",
  },
];

export const SKILLS: SkillDef[] = [
  { id: "euro", name: "Eurostep", kind: "active", rare: "Core", blurb: "Two big steps. Slips a square defender.", cost: 14, level: 1 },
  { id: "behind", name: "Behind the Back", kind: "active", rare: "Core", blurb: "The ball wraps all the way around your back.", cost: 14, level: 1 },
  { id: "spin", name: "Spin Move", kind: "active", rare: "Rare", blurb: "Plant and whirl in place. Two full turns. They are still facing last year.", cost: 16, level: 4 },
  { id: "stepback", name: "Stepback Heater", kind: "active", rare: "Rare", blurb: "Creates a pocket. For 2 seconds the green window is bigger.", cost: 12, level: 4 },
  { id: "reverse", name: "Rent Due Reverse", kind: "active", rare: "Elite", blurb: "Acrobatic reverse finish at the rim. High style.", cost: 26, level: 6 },
  { id: "poster", name: "Mailbox Posterizer", kind: "active", rare: "Legendary", blurb: "Contact dunk. The defender becomes postage.", cost: 18, level: 8 },
  { id: "heezy", name: "Off the Heezy", kind: "active", rare: "Elite", blurb: "Pop it off a forehead. Four times out of five. The miss is a turnover.", cost: 16, level: 1 },
  { id: "flip", name: "Flip Dunk", kind: "active", rare: "Legendary", blurb: "Front flip into the rim. Paint only.", cost: 22, level: 1 },
  { id: "glass", name: "Off the Glass", kind: "active", rare: "Legendary", blurb: "Toss it from anywhere. The catch still has to be a real dunk.", cost: 18, level: 1 },
  { id: "showtime", name: "Showtime", kind: "active", rare: "Legendary", blurb: "Paint only. Cycles a windmill, a 360, a tomahawk, and a cradle.", cost: 20, level: 1 },
  { id: "apex", name: "Apex Catch", kind: "passive", rare: "Legendary", blurb: "On defense, the block button jumps the shot and catches it. The ball stays.", cost: 16, level: 1 },
  { id: "fader", name: "Fader", kind: "active", rare: "Legendary", blurb: "Juicebox: \"Off balance all game.\" Kerflooey: \"Too close if they can block it.\" Lean back. Tighter green. Logo makes are 4.", cost: 18, level: 1 },
  { id: "slip", name: "Slippin and Slidin", kind: "active", rare: "Legendary", blurb: "Kerflooey: \"His feet stayed.\" Juicebox: \"Court was wet.\" Drop, spin past them, then explode the other way.", cost: 16, level: 1 },
  { id: "border", name: "Border Crossing", kind: "active", rare: "Myth", blurb: "Juicebox: \"Invented internationally.\" Kerflooey: \"You crossed one guy.\" Two cuts. One of them bites.", cost: 16, level: 99 },
  { id: "service", name: "Self Service", kind: "active", rare: "Myth", blurb: "Throw it from anywhere. Glass, floor, then a dunk that still has to be in range.", cost: 18, level: 99 },
  { id: "reject", name: "Mailbox Rejection", kind: "passive", rare: "Myth", blurb: "Juicebox: \"First legal goaltend.\" Kerflooey: \"Still illegal.\" Blocks leave with extra push.", cost: 0, level: 99 },
  { id: "crowd", name: "Crowd Control", kind: "passive", rare: "Myth", blurb: "Juicebox: \"They remember it better.\" Kerflooey: \"The bleachers kept score.\" The stands feed hype.", cost: 0, level: 99 },
  { id: "splash", name: "Parking Lot Splash", kind: "active", rare: "Legendary", blurb: "A deep lob that wants the rim. From the logo it counts 4.", cost: 22, level: 16 },
  { id: "sidewalk", name: "Sidewalk Closed", kind: "active", rare: "Rare", blurb: "On defense: longer steal and block arms for a few seconds.", cost: 16, level: 12 },
  { id: "tax", name: "Property Tax", kind: "active", rare: "Elite", blurb: "On defense: a steal that also invoices their stamina.", cost: 20, level: 18 },
  { id: "hot", name: "Hot Hands", kind: "passive", rare: "Core", blurb: "Wider green window.", cost: 0, level: 1 },
  { id: "ice", name: "Ice Grill", kind: "passive", rare: "Core", blurb: "Misses cost less swagger.", cost: 0, level: 1 },
  { id: "wind", name: "Second Wind", kind: "passive", rare: "Rare", blurb: "Stamina comes back faster.", cost: 0, level: 12 },
  { id: "ankles", name: "Ankle Tax", kind: "passive", rare: "Elite", blurb: "Crosses pay extra swagger and hype.", cost: 0, level: 14 },
  { id: "child", name: "Poster Child", kind: "passive", rare: "Rare", blurb: "Dunks pour extra style into the crowd.", cost: 0, level: 8 },
  { id: "heat", name: "Heat Check", kind: "ultimate", rare: "Elite", blurb: "Eight seconds where the rim looks friendly.", cost: 24, level: 3 },
  { id: "ascension", name: "Asphalt Ascension", kind: "ultimate", rare: "Legendary", blurb: "Take off from outside the paint. Free-throw flight.", cost: 26, level: 10 },
  { id: "prophet", name: "Street Prophet", kind: "ultimate", rare: "Elite", blurb: "Reads the next cut. Steals get easier for a bit.", cost: 22, level: 20 },
  { id: "zip", name: "ZIP Code Jumper", kind: "ultimate", rare: "Mythic", blurb: "Heave from anywhere. Tiny window, but the ball still gets to the rim.", cost: 28, level: 24 },
  { id: "goaltend", name: "Goaltend Anyway", kind: "ultimate", rare: "Mythic", blurb: "The next swat erases a make. No foul. Crowd loses it.", cost: 36, level: 28 },
  { id: "crown", name: "Crown Flight", kind: "ultimate", rare: "Mythic", blurb: "Signature. Time thins out. Paint hits the night.", cost: 34, level: 32 },
  { id: "claim", name: "Cousins' Claim", kind: "ultimate", rare: "Myth", blurb: "Juicebox: \"Historically accurate.\" Kerflooey: \"Historically louder.\" For a few seconds the paint moves.", cost: 24, level: 99 },
  { id: "tape", name: "The Actual Tape", kind: "passive", rare: "Myth", blurb: "Juicebox: \"We were good. That's the tape.\" Kerflooey: \"Good is a kind of myth.\" A wider, honest green. No tricks.", cost: 0, level: 99 },
  { id: "unfilmed", name: "They Never Filmed This", kind: "ultimate", rare: "Myth", blurb: "Juicebox: \"Nothing can disprove it.\" Kerflooey: \"We never pressed record.\" A dunk the tape cannot argue with.", cost: 28, level: 99 },
];

export type ShopSlot = "toggle" | "hat" | "hair" | "eyes" | "mood" | "ball" | "trim";

export type ShopItem = {
  id: string;
  name: string;
  price: number;
  blurb: string;
  slot: ShopSlot;
  group: string;
  value?: string;
};

export const SHOP: ShopItem[] = [
  { id: "wrist", name: "Wrist wraps", price: 0, blurb: "Tape and intention.", slot: "toggle", group: "Gear" },
  { id: "chain", name: "Court chain", price: 60, blurb: "Catches the sodium light.", slot: "toggle", group: "Gear" },
  { id: "phones", name: "Headphones", price: 70, blurb: "One cup on. The mixtape is private.", slot: "toggle", group: "Gear" },
  { id: "goggles", name: "Goggles", price: 50, blurb: "Lab goggles. The rim is the experiment.", slot: "toggle", group: "Gear" },
  { id: "sleeve", name: "Shooting sleeve", price: 40, blurb: "Black sleeve on the right arm. For the nights the jumper has to answer.", slot: "toggle", group: "Gear" },
  { id: "socks", name: "Socks", price: 30, blurb: "Crew socks over the shin. The shoe still shows.", slot: "toggle", group: "Gear" },
  { id: "halo", name: "Demon halo", price: 90, blurb: "Blacktop Demon's rings. They sit over the head.", slot: "toggle", group: "Gear" },
  { id: "tail", name: "Demon tail", price: 90, blurb: "Blacktop Demon's tail. It hangs off the back.", slot: "toggle", group: "Gear" },
  { id: "backpack", name: "Backpack", price: 75, blurb: "Still packed from the last gym.", slot: "toggle", group: "Gear" },
  { id: "shellpack", name: "Shell pack", price: 85, blurb: "Two-tone turtle shell. Kerflooey's colorway on your back.", slot: "toggle", group: "Gear" },
  { id: "mask-juice", name: "Juicebox mask", price: 80, blurb: "The carton. Purple lid, straw, and that grill.", slot: "toggle", group: "Gear" },
  { id: "mask-kerf", name: "Kerf's mask", price: 80, blurb: "The crying sunglasses. Water included.", slot: "toggle", group: "Gear" },
  { id: "hat-crown", name: "Crown beanie", price: 0, blurb: "A knit beanie with a gold crown on the front.", slot: "hat", value: "crown", group: "Hats" },
  { id: "hat-plain", name: "Plain beanie", price: 40, blurb: "Same energy, quieter.", slot: "hat", value: "plain", group: "Hats" },
  { id: "hat-band", name: "Headband", price: 40, blurb: "Lets the hair talk.", slot: "hat", value: "band", group: "Hats" },
  { id: "hat-bucket", name: "Bucket hat", price: 55, blurb: "Shade for a noon run.", slot: "hat", value: "bucket", group: "Hats" },
  { id: "hat-snap", name: "Snapback", price: 65, blurb: "Brim flat. Stories tall.", slot: "hat", value: "snap", group: "Hats" },
  { id: "hat-cap", name: "Ball cap", price: 45, blurb: "Brim to the back.", slot: "hat", value: "cap", group: "Hats" },
  { id: "hat-shell", name: "Shell cap", price: 70, blurb: "Kerflooey's shell. It drips.", slot: "hat", value: "shell", group: "Hats" },
  { id: "hat-none", name: "No hat", price: 0, blurb: "Bareheaded on purpose.", slot: "hat", value: "none", group: "Hats" },
  { id: "hair-dreads", name: "Dreads", price: 0, blurb: "The original hang.", slot: "hair", value: "dreads", group: "Hair" },
  { id: "hair-fade", name: "Fade", price: 35, blurb: "Tight on the sides.", slot: "hair", value: "fade", group: "Hair" },
  { id: "hair-puffs", name: "Two puffs", price: 45, blurb: "Lift on both sides.", slot: "hair", value: "puffs", group: "Hair" },
  { id: "hair-fro", name: "Fro", price: 50, blurb: "The whole silhouette.", slot: "hair", value: "fro", group: "Hair" },
  { id: "hair-rows", name: "Cornrows", price: 55, blurb: "Tight rows over the scalp.", slot: "hair", value: "rows", group: "Hair" },
  { id: "hair-bald", name: "Bald", price: 20, blurb: "Nothing to grab.", slot: "hair", value: "bald", group: "Hair" },
  { id: "eyes-normal", name: "Steady eyes", price: 0, blurb: "Default look.", slot: "eyes", value: "normal", group: "Eyes" },
  { id: "eyes-wide", name: "Wide eyes", price: 25, blurb: "Sees the help early.", slot: "eyes", value: "wide", group: "Eyes" },
  { id: "eyes-sleepy", name: "Sleepy eyes", price: 25, blurb: "Unbothered.", slot: "eyes", value: "sleepy", group: "Eyes" },
  { id: "eyes-star", name: "Star pupils", price: 40, blurb: "Caught the flash.", slot: "eyes", value: "star", group: "Eyes" },
  { id: "mood-cool", name: "Cool", price: 0, blurb: "Resting smirk.", slot: "mood", value: "cool", group: "Face" },
  { id: "mood-mean", name: "Mean mug", price: 30, blurb: "Brows down.", slot: "mood", value: "mean", group: "Face" },
  { id: "mood-happy", name: "Open grin", price: 30, blurb: "Teeth out.", slot: "mood", value: "happy", group: "Face" },
  { id: "mood-blank", name: "Blank", price: 20, blurb: "No tell.", slot: "mood", value: "blank", group: "Face" },
  { id: "ball-classic", name: "Classic rock", price: 0, blurb: "Orange and honest.", slot: "ball", value: "classic", group: "Ball" },
  { id: "ball-juice", name: "Juice ball", price: 45, blurb: "Orange pulp, white seams.", slot: "ball", value: "juice", group: "Ball" },
  { id: "ball-kerf", name: "Kerflooey ball", price: 45, blurb: "Green shell colorway. Same cut as the juice ball.", slot: "ball", value: "kerf", group: "Ball" },
  { id: "ball-midnight", name: "Midnight ball", price: 45, blurb: "Navy with a gold seam.", slot: "ball", value: "midnight", group: "Ball" },
  { id: "ball-cement", name: "Cement ball", price: 35, blurb: "Grey, loud, honest.", slot: "ball", value: "cement", group: "Ball" },
  { id: "ball-heat", name: "Heat ball", price: 55, blurb: "Red enough to hear it.", slot: "ball", value: "heat", group: "Ball" },
  { id: "trim-stock", name: "Stock lines", price: 0, blurb: "Paint as found. The lines still read.", slot: "trim", value: "stock", group: "Court" },
  { id: "trim-juice", name: "Juice lines", price: 60, blurb: "Orange paint, a splash in the lane, cream iron.", slot: "trim", value: "juice", group: "Court" },
  { id: "trim-shell", name: "Shell lines", price: 60, blurb: "Green paint and a shell stamp. The lines pop.", slot: "trim", value: "shell", group: "Court" },
  { id: "trim-chalk", name: "Chalk", price: 40, blurb: "White lines with a chalk smear through the paint.", slot: "trim", value: "chalk", group: "Court" },
  { id: "trim-gold", name: "Gold iron", price: 80, blurb: "Gold lines and a crown in the lane.", slot: "trim", value: "gold", group: "Court" },
  { id: "trim-night", name: "Night paint", price: 70, blurb: "Blue lines, a star in the paint, acid rim.", slot: "trim", value: "night", group: "Court" },
];

export function shopById(id: string) {
  return SHOP.find((s) => s.id === id);
}

export type { BallId, EyeId, HairId, HatId, MoodId, TrimId };

export function skillById(id: SkillId) {
  return SKILLS.find((s) => s.id === id)!;
}

export function rivalById(id: string) {
  return RIVALS.find((r) => r.id === id) ?? RIVALS[0];
}

export function courtById(id: string) {
  return COURTS.find((c) => c.id === id) ?? COURTS[0];
}

export function unlockedSkills(level: number, giftCrown: boolean, myths: SkillId[] = []) {
  const known = new Set(myths);
  return SKILLS.filter((s) => s.level <= level || (giftCrown && s.id === "crown") || known.has(s.id)).map((s) => s.id);
}

export function gradeFrom(style: number, target: number): Grade {
  const par = Math.max(7, target) * 42;
  const r = style / par;
  if (r >= 1.35) return "S";
  if (r >= 1.05) return "A";
  if (r >= 0.75) return "B";
  if (r >= 0.45) return "C";
  return "D";
}

export function xpReward(points: number, style: number, win: boolean, grade: Grade) {
  const g = { D: 0, C: 20, B: 40, A: 70, S: 110 }[grade];
  return Math.round(40 + points * 4 + style * 0.08 + (win ? 80 : 25) + g);
}

export function coinReward(points: number, grade: Grade, win: boolean, first: boolean) {
  const g = { D: 0, C: 8, B: 16, A: 28, S: 48 }[grade];
  return Math.round((win ? 22 : 8) + points + g + (first ? 70 : 0));
}
