import { Booth } from "./commentary";
import { courtById, gradeFrom, rivalById, skillById, type Arch, type CourtId, type Rival } from "./content";
import {
  angDelta,
  BOOTH,
  clamp,
  COURT,
  TWOS_COURT,
  TWOS_PATH,
  DJ_SPOT,
  RIM,
  THREE_DIST,
  type Anim,
  type Face,
  type SkillId,
  type StoryGoal,
  dunkHold,
} from "./types";
import { dunkNow } from "./gfx";

export type Side = "player" | "cpu";

type Act = {
  kind: string;
  t: number;
  dur: number;
  fx: number;
  fz: number;
  sx: number;
  sz: number;
  fromX: number;
  fromZ: number;
  fired: boolean;
  style: number;
  hold: number;
};

type Body = {
  side: Side;
  x: number;
  z: number;
  vx: number;
  vz: number;
  yaw: number;
  speed: number;
  stamina: number;
  swagger: number;
  anim: Anim;
  animT: number;
  lift: number;
  face: Face;
  hasBall: boolean;
  metering: boolean;
  meter: number;
  act: Act | null;
  stumble: number;
  buff: number;
  heat: number;
  prophet: number;
  goaltend: number;
  step: number;
  heater: number;
  claim: number;
  follow: number;
  brain: number;
  blockCd: number;
  stealCd: number;
  sprinting: boolean;
  clamping: boolean;
  clampAge: number;
  clampRec: number;
  clampAt: number;
  lowJump: boolean;
  handles: number;
  shoot: number;
  finish: number;
  defense: number;
  arch: Arch;
};

type Ball = {
  mode: "carry" | "shot" | "pass" | "loose" | "net" | "booth" | "glass";
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  green: boolean;
  shooter: Side | null;
  points: number;
  spun: number;
  noScore: boolean;
  scored: boolean;
  live: number;
  passT: number;
  px: number;
  py: number;
  pz: number;
  tx: number;
  tz: number;
  shotClockIgnore: boolean;
  hold: "juice" | "kerf" | null;
  lob: "out" | "back" | "oop" | "self" | "mate" | "wing" | "pulp";
  fade: boolean;
  splash: boolean;
};

export type Ev =
  | { t: "sfx"; id: string }
  | { t: "float"; text: string; good: boolean }
  | { t: "shake"; n: number }
  | { t: "slow"; n: number }
  | { t: "stop"; n: number }
  | { t: "over" }
  | { t: "talk" }
  | { t: "king" }
  | { t: "dj" }
  | { t: "demon" }
  | { t: "bark"; who: string; text: string }
  | { t: "fx"; kind: string; x: number; y: number; z: number };

export type MatchCfg = {
  mode: "career" | "quick" | "king" | "park" | "squad";
  target: number;
  seconds: number;
  winBy2: boolean;
  chapter: number;
  court: CourtId;
  rival: string;
  streak: number;
  story?: StoryGoal;
  skills: SkillId[];
  actives: SkillId[];
  selected: number;
  ultimate: SkillId | null;
  passives: SkillId[];
  level: number;
  squad?: "shoot" | "challenge";
};

const G = -18;

function len(x: number, z: number) {
  return Math.hypot(x, z);
}

function distRim(b: { x: number; z: number }) {
  return Math.hypot(b.x - RIM.x, b.z - RIM.z);
}

function inDunkRange(b: { x: number; z: number }) {
  return distRim(b) <= 3.9;
}

function swaggerMul(s: number) {
  if (s > 72) return 1.1;
  if (s < 28) return 0.9;
  return 1;
}

function meterValue(t: number) {
  const period = 1.12;
  const u = (t % period) / period;
  return Math.sin(u * Math.PI);
}

function animOf(kind: string): Anim {
  if (kind === "crown") return "crown";
  if (kind === "poster") return "poster";
  if (kind === "reverse") return "reverse";
  if (kind === "ascension") return "ascension";
  if (kind === "flip") return "flip";
  if (kind === "glassdunk") return "selfoop";
  if (kind === "heezy") return "heezy";
  if (kind === "apex") return "apex";
  if (kind === "fader") return "fade";
  if (kind === "slip") return "slip";
  if (kind === "border") return "euro";
  if (kind === "toss") return "pass";
  if (kind === "dunk" || kind === "alley") return "dunk";
  if (kind === "jelly") return "jelly";
  if (kind === "crossover") return "crossover";
  if (kind === "behind") return "behind";
  if (kind === "spin") return "spin";
  if (kind === "euro") return "euro";
  if (kind === "hesitation") return "hesitation";
  if (kind === "stepback") return "splash";
  if (kind === "block") return "block";
  if (kind === "goaltend") return "goaltend";
  if (kind === "steal" || kind === "tax") return "steal";
  return "dribble";
}

export class MatchSim {
  phase: "show" | "live" | "celebrate" | "over" = "show";
  previewRival = false;
  exhibit = false;
  roam = false;
  hubHoop = false;
  cfg: MatchCfg | null = null;
  player: Body;
  cpu: Body;
  ball: Ball;
  booth: Booth;
  events: Ev[] = [];
  time = 0;
  shotClock = 16;
  clock = 0;
  playerScore = 0;
  cpuScore = 0;
  hype = 18;
  heatT = 0;
  style = 0;
  combo = 0;
  bestCombo = 0;
  greens = 0;
  dunks = 0;
  posters = 0;
  threes = 0;
  bombs = 0;
  ankles = 0;
  blocks = 0;
  steals = 0;
  miss = 0;
  parkStreak = 0;
  bestPark = 0;
  demonPhase: "away" | "walkin" | "live" | "walkout" = "away";
  demonPoss = 0;
  demonWait = 11;
  mateX = -3.5;
  mateZ = 8.4;
  mateYaw = 0;
  wingX = 3.3;
  wingZ = 6.6;
  wingYaw = 0;
  hands: "crown" | "lane" = "crown";
  wingBall = false;
  mateAnim: Anim = "idle";
  mateAnimT = 0;
  wingAnim: Anim = "idle";
  wingAnimT = 0;
  private mateVx = 0;
  private mateVz = 0;
  private wingVx = 0;
  private wingVz = 0;
  private wingPose = 0;
  private wingCd = 0;
  private wingHold = 0;
  private demonSpot: { x: number; z: number } | null = null;
  kingStreak = 0;
  chapter = 0;
  court: CourtId = "rust";
  rival: Rival = rivalById("mike");
  react = 0;
  celeb = 0;
  winner: Side | null = null;
  ot = false;
  clutchSaid = false;
  dribbleLow = false;
  lastBounce = 0;
  returnT = 0;
  showT = 0;
  camNote = 0;
  nextBooth: "juice" | "kerf" = "juice";
  lookLock = 0;
  lookX = 0;
  lookZ = 0;
  djCd = 0;
  clockHeat = 0;
  private pendingBreak: { att: Side; chance: number; t: number } | null = null;
  private cpuClampRolled = false;
  private cpuClampDelay = -1;

  constructor(heard: string[]) {
    this.booth = new Booth(heard);
    this.player = this.makeBody("player");
    this.cpu = this.makeBody("cpu");
    this.ball = this.makeBall();
    this.placeShow();
  }

  private makeBody(side: Side): Body {
    return {
      side,
      x: 0,
      z: 8,
      vx: 0,
      vz: 0,
      yaw: 0,
      speed: 0,
      stamina: 100,
      swagger: 56,
      anim: "dribble",
      animT: 0,
      lift: 0,
      face: "confident",
      hasBall: side === "player",
      metering: false,
      meter: 0,
      act: null,
      stumble: 0,
      buff: 0,
      heat: 0,
      prophet: 0,
      goaltend: 0,
      step: 0,
      heater: 0,
      claim: 0,
      follow: 0,
      brain: 0.2,
      blockCd: 0,
      stealCd: 0,
      sprinting: false,
      clamping: false,
      clampAge: 0,
      clampRec: 0,
      clampAt: -10,
      lowJump: false,
      handles: 64,
      shoot: 64,
      finish: 64,
      defense: 60,
      arch: "slasher",
    };
  }

  private makeBall(): Ball {
    return {
      mode: "carry",
      x: 0,
      y: 1,
      z: 8,
      vx: 0,
      vy: 0,
      vz: 0,
      green: false,
      shooter: null,
      points: 2,
      spun: 0,
      noScore: false,
      scored: false,
      live: 0,
      passT: 0,
      px: 0,
      py: 1,
      pz: 0,
      tx: 0,
      tz: 0,
      shotClockIgnore: false,
      hold: null,
      lob: "out",
      fade: false,
      splash: false,
    };
  }

  private ev(e: Ev) {
    this.events.push(e);
  }

  pull() {
    const e = this.events;
    this.events = [];
    return e;
  }

  private say(id: string) {
    this.booth.cue(id, this.chapter);
    this.ev({ t: "talk" });
    this.react = 0.45;
  }

  private float(text: string, good: boolean) {
    this.ev({ t: "float", text, good });
  }

  private addStyle(n: number, label?: string) {
    const hot = this.heatT > 0 ? 1.2 : 1;
    const gain = n * hot * (this.player.swagger > 72 ? 1.15 : 1);
    this.style += gain;
    const hypeGain = n * 0.09 * (this.has("crowd") ? 1.35 : 1);
    this.hype = clamp(this.hype + hypeGain, 0, 100);
    if (label) this.float(label, true);
    if (this.hype >= 99 && this.heatT <= 0) {
      this.heatT = 7;
      this.say("hype");
      this.ev({ t: "sfx", id: "cheer" });
    }
  }

  private bumpSwag(body: Body, n: number) {
    const ice = body.side === "player" && n < 0 && this.has("ice") ? 0.45 : 1;
    const extra = body.side === "player" && n > 0 && this.has("ankles") && labelish(n) ? 1 : 1;
    body.swagger = clamp(body.swagger + n * ice * extra, 0, 100);
  }

  has(id: SkillId) {
    const c = this.cfg;
    if (!c) return false;
    return c.passives.includes(id) || c.actives.includes(id) || c.ultimate === id;
  }

  start(cfg: MatchCfg) {
    this.cfg = cfg;
    this.chapter = cfg.chapter;
    this.court = cfg.court;
    this.rival = rivalById(cfg.rival);
    this.kingStreak = cfg.streak;
    this.phase = "live";
    this.playerScore = 0;
    this.cpuScore = 0;
    this.style = 0;
    this.combo = 0;
    this.bestCombo = 0;
    this.greens = this.dunks = this.posters = this.threes = this.bombs = 0;
    this.ankles = this.blocks = this.steals = this.miss = 0;
    this.parkStreak = 0;
    this.hype = 20;
    this.heatT = 0;
    this.winner = null;
    this.ot = false;
    this.clutchSaid = false;
    this.clock = cfg.seconds;
    this.shotClock = 16;
    const lv = cfg.level;
    this.player.handles = 60 + lv * 0.35;
    this.player.shoot = 62 + lv * 0.4;
    this.player.finish = 64 + lv * 0.35;
    this.player.defense = 58 + lv * 0.3;
    this.player.arch = "show";
    const b = 1 + cfg.streak * 0.035;
    this.cpu.handles = this.rival.handles * b;
    this.cpu.shoot = this.rival.shoot * b;
    this.cpu.finish = this.rival.finish * b;
    this.cpu.defense = this.rival.defense * b;
    this.cpu.arch = this.rival.arch;
    this.player.stamina = 100;
    this.cpu.stamina = 100;
    this.player.swagger = 58;
    this.cpu.swagger = this.rival.arch === "show" ? 68 : 52;
    this.player.act = null;
    this.cpu.act = null;
    this.player.metering = false;
    this.cpu.metering = false;
    this.clearClamp(this.player);
    this.clearClamp(this.cpu);
    this.pendingBreak = null;
    this.cpuClampRolled = false;
    this.cpuClampDelay = -1;
    this.lookLock = 0;
    this.clockHeat = 0;
    this.djCd = 0;
    this.player.heat = this.player.prophet = this.player.goaltend = this.player.claim = this.player.heater = 0;
    this.cpu.heat = this.cpu.prophet = this.cpu.goaltend = this.cpu.claim = this.cpu.heater = 0;
    this.inbound("player");
    this.splashShot = false;
    this.fadeShot = false;
    this.ball.fade = false;
    this.ball.splash = false;
    this.skillMeter = false;
    this.previewRival = false;
    this.exhibit = false;
    this.roam = false;
    this.demonPhase = "away";
    this.demonPoss = 0;
    this.demonSpot = null;
    this.demonWait = 9 + Math.random() * 5;
    this.booth.tipoff(cfg.chapter);
    this.ev({ t: "sfx", id: "whistle" });
    this.ev({ t: "talk" });
    if (cfg.mode === "park") {
      this.cpu.x = 40;
      this.cpu.z = 40;
      this.cpu.hasBall = false;
    } else if (cfg.mode === "squad") {
      this.hands = "crown";
      this.mateX = -3.5;
      this.mateZ = 8.4;
      this.mateYaw = 0;
      this.mateVx = this.mateVz = 0;
      this.wingX = 3.3;
      this.wingZ = 6.6;
      this.wingYaw = 0;
      this.wingVx = this.wingVz = 0;
      this.demonPhase = "away";
      this.demonWait = 999;
      if (cfg.squad === "shoot") {
        this.cpu.x = 40;
        this.cpu.z = 40;
        this.cpu.hasBall = false;
        this.wingX = 40;
        this.wingZ = 40;
      }
    } else if (cfg.story?.goal === "blocks") {
      this.inbound("cpu");
    }
    if (cfg.story?.distort) this.float(cfg.story.id === "line" ? "THE LINE MOVED" : "THE STORY BENDS", true);
  }

  placeShow() {
    this.phase = "show";
    this.roam = false;
    this.previewRival = false;
    this.player.x = 0.2;
    this.player.z = 8.2;
    this.player.yaw = 0.4;
    this.player.vx = this.player.vz = 0;
    this.player.hasBall = true;
    this.player.anim = "hero";
    this.player.metering = false;
    this.player.act = null;
    this.player.lift = 0;
    this.cpu.hasBall = false;
    this.cpu.x = 30;
    this.cpu.z = 30;
    this.ball.mode = "carry";
    this.ball.scored = false;
  }

  placeShowdown() {
    this.placeShow();
    this.previewRival = true;
    this.cpu.x = -1.2;
    this.cpu.z = 6.15;
    this.cpu.yaw = Math.atan2(-(this.player.x - this.cpu.x), -(this.player.z - this.cpu.z));
    this.cpu.anim = "taunt";
    this.cpu.animT = 0;
    this.cpu.lift = 0;
    this.cpu.vx = 0;
    this.cpu.vz = 0;
    this.cpu.face = "determined";
  }

  private inbound(side: Side) {
    this.player.act = null;
    this.cpu.act = null;
    this.player.metering = false;
    this.cpu.metering = false;
    this.player.lift = 0;
    this.cpu.lift = 0;
    this.player.stumble = 0;
    this.cpu.stumble = 0;
    this.clearClamp(this.player);
    this.clearClamp(this.cpu);
    this.pendingBreak = null;
    this.player.x = side === "player" ? 0 : 0.2;
    this.player.z = side === "player" ? 10.5 : 7.3;
    this.cpu.x = side === "cpu" ? 0 : 2.6;
    this.cpu.z = side === "cpu" ? 10.4 : 7.1;
    this.player.vx = this.player.vz = this.cpu.vx = this.cpu.vz = 0;
    this.player.yaw = Math.atan2(-(RIM.x - this.player.x), -(RIM.z - this.player.z));
    this.cpu.yaw = Math.atan2(-(RIM.x - this.cpu.x), -(RIM.z - this.cpu.z));
    this.give(side);
    this.shotClock = 16;
    this.ball.noScore = false;
    this.ball.scored = false;
    if (this.cfg?.mode === "park") {
      if (this.demonPhase === "live") {
        this.player.x = side === "player" ? 0 : 0.35;
        this.player.z = side === "player" ? 10.2 : 6.5;
        this.cpu.x = side === "cpu" ? 0.1 : 1.5;
        this.cpu.z = side === "cpu" ? 9.8 : 6.3;
        this.give(side);
        return;
      }
      this.cpu.x = 40;
      this.cpu.z = 40;
      this.give("player");
    }
    if (this.cfg?.mode === "squad") this.squadInbound(side);
  }

  private toggleHubHoop() {
    this.hubHoop = !this.hubHoop;
    this.player.act = null;
    this.player.metering = false;
    this.ball.shooter = null;
    this.ball.scored = false;
    if (!this.hubHoop) {
      this.player.hasBall = false;
      this.ball.mode = "loose";
      this.ball.y = -6;
      this.float("POCKETS", false);
      return;
    }
    this.give("player");
    this.float("ROCK", true);
  }

  private hubButtons(down: Record<string, boolean>, shootHeld: boolean) {
    const p = this.player;
    if (down.dunk && !p.act && p.stumble <= 0 && p.hasBall) {
      this.tryDunk(p);
      return;
    }
    if (down.crossover) this.useMove("crossover", 12, 0.72);
    if (down.shoot && p.metering) {
      this.release(p, false);
      return;
    }
    if (down.shoot && p.hasBall && !p.act && p.stumble <= 0) this.startMeter(p, false);
    if (p.metering && !shootHeld && !this.skillMeter) this.release(p, false);
  }

  private give(side: Side) {
    this.wingBall = false;
    this.wingHold = 0;
    this.player.hasBall = side === "player";
    this.cpu.hasBall = side === "cpu";
    this.ball.mode = "carry";
    this.ball.vx = this.ball.vy = this.ball.vz = 0;
    this.ball.fade = false;
    this.ball.splash = false;
    const b = side === "player" ? this.player : this.cpu;
    const c = carry(b, this.time);
    this.ball.x = c.x;
    this.ball.y = c.y;
    this.ball.z = c.z;
  }

  private other(b: Body) {
    return b.side === "player" ? this.cpu : this.player;
  }

  private squadInbound(side: Side) {
    this.wingBall = false;
    this.wingHold = 0;
    this.wingPose = 0;
    if (this.cfg?.squad === "shoot") {
      this.cpu.x = 40;
      this.cpu.z = 40;
      this.cpu.vx = this.cpu.vz = 0;
      this.cpu.hasBall = false;
      this.wingX = 40;
      this.wingZ = 40;
      this.mateX = -3.4;
      this.mateZ = 8.3;
      this.mateVx = this.mateVz = 0;
      this.give("player");
      return;
    }
    if (side === "player") {
      this.player.x = 0;
      this.player.z = 10.4;
      this.mateX = -3.3;
      this.mateZ = 8.1;
      this.cpu.x = 1.7;
      this.cpu.z = 7.4;
      this.wingX = 3.4;
      this.wingZ = 6.5;
    } else {
      this.cpu.x = 0;
      this.cpu.z = 10.4;
      this.wingX = 3.2;
      this.wingZ = 8;
      this.player.x = 1.6;
      this.player.z = 7.2;
      this.mateX = -2.6;
      this.mateZ = 6.6;
    }
    this.player.vx = this.player.vz = this.cpu.vx = this.cpu.vz = 0;
    this.mateVx = this.mateVz = this.wingVx = this.wingVz = 0;
    this.player.yaw = Math.atan2(-(RIM.x - this.player.x), -(RIM.z - this.player.z));
    this.cpu.yaw = Math.atan2(-(RIM.x - this.cpu.x), -(RIM.z - this.cpu.z));
    this.mateYaw = Math.atan2(-(this.wingX - this.mateX), -(this.wingZ - this.mateZ));
    this.wingYaw = Math.atan2(-(RIM.x - this.wingX), -(RIM.z - this.wingZ));
    this.give(side);
  }

  private selectedSkill(): SkillId | null {
    const c = this.cfg;
    if (!c || !c.actives.length) return null;
    return c.actives[clamp(c.selected, 0, c.actives.length - 1)] ?? null;
  }

  greenThreshold(body: Body, contested: boolean, deep: boolean, layup: boolean, zip: boolean, splash = false) {
    let t = 0.9;
    if (body.side === "player" && this.has("hot")) t -= 0.045;
    if (body.heat > 0 || this.heatT > 0) t -= 0.07;
    if (body.swagger > 72) t -= 0.03;
    if (body.swagger < 28) t += 0.05;
    if (body.heater > 0) t -= 0.09;
    if (body.step > 0) t -= 0.05;
    if (layup) t -= 0.06;
    if (this.fadeShot && body.side === "player") t += 0.06;
    if (body.side === "player" && this.has("tape")) t -= 0.05;
    if (deep && body.side === "player" && this.cfg?.actives.includes("splash") && !splash) t -= 0.04;
    if (contested && !splash) t += 0.07;
    if (splash) t = 0.4;
    if (zip) t = 0.985;
    if (splash && !zip) return clamp(t, 0.4, 0.55);
    return clamp(t, 0.72, 0.99);
  }

  step(dt: number, ax: number, ay: number, sprint: boolean, shootHeld: boolean, down: Record<string, boolean>, camYaw: number, edge: boolean, clampHeld = false) {
    this.time += dt;
    this.react = Math.max(0, this.react - dt);
    this.booth.tick(dt);
    if (this.phase === "show") {
      this.showT += dt;
      if (this.exhibit) {
        if (this.roam) {
          if (edge && down.pass) this.toggleHubHoop();
          this.player.sprinting = false;
          this.tickBody(this.player, dt);
          if (this.hubHoop) {
            if (this.player.metering) {
              this.player.meter += dt;
              if (this.player.meter > 1.22) this.release(this.player, false);
            }
            if (edge) this.hubButtons(down, shootHeld);
            if (!this.player.act || this.player.act.kind === "pass") {
              if (this.player.stumble <= 0 && !this.dunking(this.player)) {
                const scale = this.player.metering ? 0.42 : 1;
                this.drive(this.player, ax, ay, camYaw, sprint && !this.player.metering, dt, scale);
              }
            }
            this.applyAct(this.player, dt);
            if (!this.dunking(this.player)) this.integrate(this.player, dt);
            this.clampBody(this.player);
            this.face(this.player, dt);
            this.idleAnim(this.player, dt);
            this.poseFaces();
            this.stepBall(dt);
            this.regen(this.player, dt);
          } else {
            this.player.hasBall = false;
            this.ball.mode = "loose";
            this.ball.y = -6;
            this.drive(this.player, ax, ay, camYaw, sprint, dt, 0.92);
            this.integrate(this.player, dt);
            this.clampBody(this.player);
            this.face(this.player, dt);
            this.idleAnim(this.player, dt);
          }
          if (this.previewRival) {
            const d = len(this.player.x - this.cpu.x, this.player.z - this.cpu.z);
            if (d < 0.9 && d > 0.001) {
              this.player.x += ((this.player.x - this.cpu.x) / d) * (0.9 - d);
              this.player.z += ((this.player.z - this.cpu.z) / d) * (0.9 - d);
            }
            this.cpu.vx = 0;
            this.cpu.vz = 0;
            this.cpu.anim = "idle";
            this.cpu.animT += dt;
            this.cpu.yaw = Math.atan2(-(this.player.x - this.cpu.x), -(this.player.z - this.cpu.z));
          }
          return;
        }
        this.player.anim = "idle";
        this.player.animT += dt;
        this.player.vx = this.player.vz = 0;
        this.player.hasBall = false;
        this.ball.mode = "loose";
        this.ball.y = -4;
        if (this.previewRival) {
          this.cpu.anim = "taunt";
          this.cpu.animT += dt;
          this.cpu.face = "determined";
          this.cpu.vx = 0;
          this.cpu.vz = 0;
        }
        return;
      }
      this.player.anim = this.showT % 10 < 6 ? "hero" : "dribble";
      this.player.animT += dt;
      this.player.face = "smirk";
      const c = carry(this.player, this.time);
      if (this.player.anim === "hero") {
        const fx = -Math.sin(this.player.yaw);
        const fz = -Math.cos(this.player.yaw);
        this.ball.x = this.player.x + fx * 0.42;
        this.ball.y = 1.35;
        this.ball.z = this.player.z + fz * 0.42;
      } else {
        this.ball.x = c.x;
        this.ball.y = c.y;
        this.ball.z = c.z;
      }
      this.ball.mode = "carry";
      if (this.previewRival) {
        this.cpu.anim = "taunt";
        this.cpu.animT += dt;
        this.cpu.face = "determined";
        this.cpu.vx = 0;
        this.cpu.vz = 0;
      }
      return;
    }
    if (this.heatT > 0) {
      this.heatT -= dt;
      if (this.heatT <= 0 && this.hype >= 100) this.heatT = 6.5;
    }
    this.booth.bark(this.chapter);

    if (this.phase === "celebrate") {
      this.celeb -= dt;
      this.player.sprinting = false;
      this.cpu.sprinting = false;
      this.player.clamping = false;
      this.cpu.clamping = false;
      this.regen(this.player, dt);
      this.regen(this.cpu, dt);
      this.poseFaces();
      if (this.celeb <= 0) {
        if (this.winner) {
          this.phase = "over";
          this.ev({ t: "over" });
          this.ev({ t: "sfx", id: "buzzer" });
          return;
        }
        const side: Side = this.lastScorer ?? "player";
        this.inbound(side);
        this.phase = "live";
        if (!this.clutchSaid && this.cfg && this.cfg.target > 0) {
          const need = this.cfg.target;
          if (this.playerScore >= need - 2 && this.cpuScore >= need - 2) {
            this.clutchSaid = true;
            this.say("clutch");
          }
        }
      }
      return;
    }
    if (this.phase === "over") return;

    this.player.sprinting = false;
    this.cpu.sprinting = false;
    this.lookLock = Math.max(0, this.lookLock - dt);
    this.clockHeat = Math.max(0, this.clockHeat - dt);
    this.djCd = Math.max(0, this.djCd - dt);
    this.tickBody(this.player, dt);
    this.tickBody(this.cpu, dt);
    this.updateClamp(this.player, clampHeld, edge && !!down.clamp, dt);
    this.tickClampBody(this.cpu, dt);
    if (this.cfg?.mode === "park") this.tickDemon(dt);
    const squadShoot = this.cfg?.mode === "squad" && this.cfg.squad === "shoot";
    if (squadShoot) {
      this.cpu.x = 40;
      this.cpu.z = 40;
      this.cpu.vx = this.cpu.vz = 0;
      this.cpu.hasBall = false;
    } else if (this.cfg?.mode !== "park" || this.demonPhase === "live") this.cpuAI(dt);
    if (this.cfg?.mode === "squad") this.tickSquad(dt);
    if (this.player.metering) {
      this.player.meter += dt;
      if (this.player.meter > (this.skillMeter ? 2.4 : 1.22)) this.release(this.player, this.zipShot);
    }
    if (edge) this.playerButtons(down, sprint, shootHeld);
    if (!this.player.act || this.player.act.kind === "pass" || this.player.act.kind === "spin") {
      if (this.player.stumble <= 0 && !this.dunking(this.player)) {
        const spinning = this.player.act?.kind === "spin";
        const scale = this.player.metering ? 0.42 : spinning ? 0.62 : 1;
        this.drive(this.player, ax, ay, camYaw, sprint && !this.player.metering, dt, scale);
      }
    }
    this.applyAct(this.player, dt);
    this.applyAct(this.cpu, dt);
    if (!this.dunking(this.player)) this.integrate(this.player, dt);
    if (!this.dunking(this.cpu)) this.integrate(this.cpu, dt);
    if (this.fadeShot && this.player.metering) {
      this.player.vx = Math.sin(this.player.yaw) * 2.5;
      this.player.vz = Math.cos(this.player.yaw) * 2.5;
      this.player.anim = "fade";
    }
    if (this.cfg?.mode !== "park" || this.demonPhase === "live") this.separate(this.player, this.cpu);
    if (this.cfg?.mode === "squad") this.separateSquad();
    this.clampBody(this.player);
    if (this.cfg?.mode !== "park" || this.demonPhase === "live") this.clampBody(this.cpu);
    this.face(this.player, dt);
    this.face(this.cpu, dt);
    this.idleAnim(this.player, dt);
    this.idleAnim(this.cpu, dt);
    this.poseFaces();
    this.tickPending(dt);
    this.stepBall(dt);
    this.regen(this.player, dt);
    this.regen(this.cpu, dt);
    if (this.cfg?.mode !== "park" && this.cfg?.seconds) {
      if (!this.ot) {
        this.clock -= dt;
        if (this.clock <= 0) {
          this.clock = 0;
          if (this.playerScore === this.cpuScore) {
            this.ot = true;
            this.float("NEXT BASKET", true);
          } else {
            this.finish(this.playerScore > this.cpuScore ? "player" : "cpu");
          }
        }
      }
    }
    if (this.cfg?.mode !== "park" && !(this.cfg?.mode === "squad" && this.cfg.squad === "shoot") && (this.ball.mode === "carry" || this.wingBall)) {
      this.shotClock -= dt;
      if (this.shotClock <= 0) {
        const who: Side = this.player.hasBall ? "cpu" : "player";
        this.say("clock");
        this.float("SHOT CLOCK", false);
        this.bumpSwag(this.player.hasBall ? this.player : this.cpu, -8);
        this.phase = "celebrate";
        this.celeb = 0.7;
        this.lastScorer = who;
        this.winner = null;
        this.ev({ t: "sfx", id: "buzzer" });
      }
    }
    this.checkStory();
  }

  lastScorer: Side | null = "player";

  private dunking(b: Body) {
    const k = b.act?.kind;
    return k === "dunk" || k === "alley" || k === "poster" || k === "crown" || k === "ascension" || k === "reverse" || k === "flip" || k === "glassdunk" || k === "show" || k === "jelly";
  }

  private tickBody(b: Body, dt: number) {
    b.stumble = Math.max(0, b.stumble - dt);
    b.buff = Math.max(0, b.buff - dt);
    b.heat = Math.max(0, b.heat - dt);
    b.prophet = Math.max(0, b.prophet - dt);
    b.goaltend = Math.max(0, b.goaltend - dt);
    b.step = Math.max(0, b.step - dt);
    b.heater = Math.max(0, b.heater - dt);
    b.claim = Math.max(0, b.claim - dt);
    b.follow = Math.max(0, b.follow - dt);
    b.brain = Math.max(0, b.brain - dt);
    b.blockCd = Math.max(0, b.blockCd - dt);
    b.stealCd = Math.max(0, b.stealCd - dt);
    b.animT += dt;
    if (b.metering) {
      b.lift = Math.sin(clamp(b.meter * 2.2, 0, 1) * Math.PI) * 0.55;
    } else if (!this.dunking(b) && b.act?.kind !== "block" && b.act?.kind !== "goaltend" && b.act?.kind !== "apex") {
      b.lift = Math.max(0, b.lift - dt * 4);
    }
  }

  private drive(b: Body, ax: number, ay: number, camYaw: number, sprint: boolean, dt: number, scale: number) {
    const fx = -Math.sin(camYaw);
    const fz = -Math.cos(camYaw);
    const rx = Math.cos(camYaw);
    const rz = -Math.sin(camYaw);
    let wx = fx * ay + rx * ax;
    let wz = fz * ay + rz * ax;
    const l = len(wx, wz);
    const sm = swaggerMul(b.swagger) * (this.heatT > 0 ? 1.06 : 1);
    const clamping = b.clamping;
    const recovering = !clamping && b.clampRec > 0;
    const sprinting = sprint && !clamping && !recovering;
    let spd = (sprinting && b.stamina > 2 ? 7.55 : 4.75) * sm * scale;
    let response = 14;
    let dirx = l < 0.12 ? 0 : wx / l;
    let dirz = l < 0.12 ? 0 : wz / l;
    if (clamping && l >= 0.12) {
      const o = this.other(b);
      const fl = len(o.x - b.x, o.z - b.z) || 1;
      const fxx = (o.x - b.x) / fl;
      const fzz = (o.z - b.z) / fl;
      const lxx = -fzz;
      const lzz = fxx;
      const forward = dirx * fxx + dirz * fzz;
      const lateral = dirx * lxx + dirz * lzz;
      const mx = fxx * forward * 0.58 + lxx * lateral * 1.36;
      const mz = fzz * forward * 0.58 + lzz * lateral * 1.36;
      const ml = len(mx, mz) || 1;
      dirx = mx / ml;
      dirz = mz / ml;
      const mag = Math.abs(lateral) + Math.abs(forward) || 1;
      spd = ((Math.abs(lateral) * 5.45 + Math.abs(forward) * 3.05) / mag) * sm * scale;
      response = Math.abs(lateral) > Math.abs(forward) + 0.12 ? 22 : 5.5;
    } else if (recovering) {
      spd = Math.min(spd, 5.05 * sm * scale);
      response = 6.5;
    }
    if ((clamping || recovering) && l >= 0.12 && b.speed > 1.2) {
      const dot = b.vx * dirx + b.vz * dirz;
      if (dot < 0.35) response = Math.min(response, 3.4);
    }
    const k = 1 - Math.exp(-response * dt);
    const tx = l < 0.12 ? 0 : dirx * spd;
    const tz = l < 0.12 ? 0 : dirz * spd;
    b.vx += (tx - b.vx) * k;
    b.vz += (tz - b.vz) * k;
    if (sprinting && l >= 0.12) {
      b.sprinting = true;
      b.stamina = Math.max(10, b.stamina - 5 * dt);
    }
    if (sprinting && b.speed > 5 && this.time - this.camNote > 0.42) {
      this.camNote = this.time;
      this.ev({ t: "sfx", id: "squeak" });
    }
  }

  private driveTo(b: Body, tx: number, tz: number, sprint: boolean, dt: number) {
    const dx = tx - b.x;
    const dz = tz - b.z;
    const l = len(dx, dz);
    if (l < 0.4) {
      b.vx *= 0.8;
      b.vz *= 0.8;
      return;
    }
    const cam = Math.atan2(-dx, -dz);
    const go = Math.min(1, (l - 0.2) / 1.6);
    this.drive(b, 0, go, cam, sprint && l > 2.4, dt, 1);
  }

  private integrate(b: Body, dt: number) {
    b.x += b.vx * dt;
    b.z += b.vz * dt;
    b.speed = len(b.vx, b.vz);
  }

  private separate(a: Body, b: Body) {
    let dx = b.x - a.x;
    let dz = b.z - a.z;
    let d = len(dx, dz);
    const min = 0.94;
    if (d < 0.0001) {
      dx = 1;
      dz = 0;
      d = 1;
    }
    if (d >= min) return;
    const push = min - d;
    const nx = dx / d;
    const nz = dz / d;
    const aShare = a.hasBall && !b.hasBall ? 0.12 : b.hasBall && !a.hasBall ? 0.88 : 0.5;
    a.x -= nx * push * aShare;
    a.z -= nz * push * aShare;
    b.x += nx * push * (1 - aShare);
    b.z += nz * push * (1 - aShare);
    const rel = (b.vx - a.vx) * nx + (b.vz - a.vz) * nz;
    if (rel < 0) {
      const kick = -rel * 0.55;
      if (!a.hasBall) {
        a.vx -= nx * kick;
        a.vz -= nz * kick;
      }
      if (!b.hasBall) {
        b.vx += nx * kick;
        b.vz += nz * kick;
      }
    }
  }

  private separateSquad() {
    this.pushOut(this.player, this.mateX, this.mateZ, 0.92);
    if (this.cfg?.squad !== "challenge") return;
    this.pushOut(this.player, this.wingX, this.wingZ, 0.92);
    this.pushOut(this.cpu, this.wingX, this.wingZ, 0.92);
    this.pushOut(this.cpu, this.mateX, this.mateZ, 0.92);
  }

  private pushOut(b: { x: number; z: number }, x: number, z: number, min: number) {
    const dx = b.x - x;
    const dz = b.z - z;
    const d = len(dx, dz);
    if (d >= min || d < 0.0001) return;
    b.x += (dx / d) * (min - d);
    b.z += (dz / d) * (min - d);
  }

  private clampBody(b: Body) {
    if (b.side === "player" && this.cfg?.mode === "park" && this.demonPhase !== "live") {
      b.x = clamp(b.x, COURT.minX, TWOS_COURT.maxX);
      const onBridge = b.x > COURT.maxX && b.x < TWOS_COURT.minX;
      b.z = clamp(b.z, onBridge ? TWOS_PATH.minZ : COURT.minZ, onBridge ? TWOS_PATH.maxZ : COURT.maxZ);
      return;
    }
    b.x = clamp(b.x, COURT.minX, COURT.maxX);
    let minZ = COURT.minZ;
    if (b.side === "player" && b.x > 1.55 && b.x < 4.6) minZ = -1.45;
    b.z = clamp(b.z, minZ, COURT.maxZ);
  }

  private face(b: Body, dt: number) {
    if (b.act?.kind === "spin") return;
    const sp = b.speed;
    let target = b.yaw;
    if (sp > 0.85) target = Math.atan2(-b.vx, -b.vz);
    else if (b.side === "player" && this.cfg?.mode !== "squad" && Math.hypot(b.x - DJ_SPOT.x, b.z - DJ_SPOT.z) < 1.85) {
      target = Math.atan2(-(DJ_SPOT.x - b.x), -(DJ_SPOT.z - b.z));
    } else if (b.hasBall) target = Math.atan2(-(RIM.x - b.x), -(RIM.z - b.z));
    else {
      const o = this.other(b);
      target = Math.atan2(-(o.x - b.x), -(o.z - b.z));
    }
    const turn = b.clamping ? 5.2 : this.dunking(b) ? 4 : 12;
    b.yaw += clamp(angDelta(b.yaw, target), -turn * dt, turn * dt);
  }

  private idleAnim(b: Body, dt: number) {
    if (b.act || b.metering || b.follow > 0) return;
    if (b.stumble > 0.05) {
      b.anim = "stumble";
      return;
    }
    if (b.clamping) {
      b.anim = "clamp";
      return;
    }
    if (b.speed < 0.45) b.anim = b.hasBall ? "dribble" : "idle";
    else if (b.speed < 2.4) b.anim = "walk";
    else if (b.speed < 5.6) b.anim = "run";
    else b.anim = "sprint";
    void dt;
  }

  private poseFaces() {
    for (const b of [this.player, this.cpu]) {
      if (this.phase === "celebrate") b.face = b.side === this.lastScorer ? "victory" : "determined";
      else if (b.metering || b.anim === "jumper" || b.anim === "splash" || b.anim === "layup") b.face = "focused";
      else if (b.anim === "dunk" || b.anim === "flip" || b.anim === "selfoop" || b.anim === "poster" || b.anim === "reverse" || b.anim === "ascension" || b.anim === "crown" || b.anim === "mill" || b.anim === "whirl" || b.anim === "hawk" || b.anim === "cradle" || b.anim === "apex" || b.anim === "fade" || b.anim === "slip") b.face = "determined";
      else if (b.anim === "clamp" || b.anim === "steal" || b.anim === "block") b.face = "focused";
      else if (b.swagger > 70) b.face = "smirk";
      else if (b.swagger < 30) b.face = "determined";
      else b.face = "confident";
    }
  }

  private regen(b: Body, dt: number) {
    if ((b.sprinting || b.clamping) && this.phase === "live") return;
    let r = 11;
    if (b.swagger > 72) r *= 1.2;
    if (b.swagger < 28) r *= 0.75;
    if (b.side === "player" && this.has("wind")) r *= 1.35;
    b.stamina = clamp(b.stamina + r * dt, 0, 100);
  }

  private playerButtons(down: Record<string, boolean>, sprint: boolean, shootHeld: boolean) {
    const p = this.player;
    if (down.pause) return;
    if (p.clamping && (down.shoot || down.dunk || down.crossover || down.skill || down.pass || down.ultimate || down.taunt)) {
      this.releaseClamp(p);
    }
    if (down.taunt && !p.act && p.stumble <= 0) {
      p.follow = 0.7;
      p.anim = "taunt";
      this.addStyle(8, "TOO EASY");
      this.say("taunt");
    }
    if (down.cycle) {
      const n = this.cfg?.actives.length ?? 1;
      if (this.cfg) this.cfg.selected = (this.cfg.selected + 1) % Math.max(1, n);
    }
    if (down.ultimate) this.useUlt();
    if (down.skill && this.atDecks()) {
      this.djCd = 0.95;
      this.ev({ t: "dj" });
      this.say("yerrrt");
    } else if (down.skill) this.useSkill();
    if (down.crossover) this.useMove("crossover", 12, 0.72);
    if (down.pass) this.usePass();
    if (down.steal) this.useSteal(false);
    if (down.block) this.useBlock(false);
    if (down.shoot && p.metering) {
      this.release(p, this.zipShot);
      return;
    }
    if (down.dunk && p.act && this.dunking(p) && p.act.kind !== "jelly" && !p.act.fired && p.act.t < p.act.dur * 0.46) {
      const waiting =
        (p.act.kind === "alley" && this.ball.mode === "pass") ||
        (p.act.kind === "glassdunk" && this.ball.mode === "glass");
      if (!waiting) {
        this.cancelToJelly(p);
        return;
      }
    }
    if (down.dunk && !p.act && p.stumble <= 0) {
      if (this.ball.mode === "glass" && this.ball.passT > 0.78) {
        this.beginGlassDunk();
        return;
      }
      if (this.ball.mode === "booth" && this.ball.hold) {
        this.beginAlley();
        return;
      }
      if (p.hasBall) {
        this.tryDunk(p);
        return;
      }
    }
    if (down.shoot && this.ball.mode === "booth" && this.ball.hold && !p.act) {
      this.beginBoothShot();
      return;
    }
    if (down.shoot && p.hasBall && p.stumble <= 0 && (!p.act || (p.act.kind === "spin" && p.act.t > p.act.dur * 0.62))) {
      if (p.act?.kind === "spin") p.act = null;
      this.splashShot = false;
      this.startMeter(p, false);
    }
    if (p.metering && !shootHeld && !this.skillMeter) this.release(p, false);
  }

  decksNear() {
    if (this.phase !== "live" || this.cfg?.mode === "squad") return false;
    const p = this.player;
    if (p.metering || p.act || this.dunking(p)) return false;
    return Math.hypot(p.x - DJ_SPOT.x, p.z - DJ_SPOT.z) < 1.72;
  }

  private atDecks() {
    const p = this.player;
    if (this.djCd > 0 || p.stumble > 0.05) return false;
    return this.decksNear();
  }

  private spend(b: Body, cost: number) {
    if (b.stamina < cost + 10) {
      if (b.side === "player") this.float("GASSED", false);
      return false;
    }
    b.stamina = Math.max(10, b.stamina - cost);
    return true;
  }

  private useMove(kind: string, cost: number, power: number) {
    const p = this.player;
    if (!p.hasBall || p.act || p.stumble > 0) return;
    if (!this.spend(p, cost)) return;
    this.beginMove(p, kind, power);
  }

  private useSkill() {
    const id = this.selectedSkill();
    const p = this.player;
    if (!id) {
      this.useMove("crossover", 12, 0.72);
      return;
    }
    const def = skillById(id);
    if (id === "sidewalk" || id === "tax") {
      if (p.hasBall) {
        this.float("ON DEFENSE", false);
        this.useMove("crossover", 12, 0.6);
        return;
      }
      if (!this.spend(p, def.cost)) return;
      if (id === "sidewalk") {
        p.buff = 4.2;
        this.float("LANE CLOSED", true);
        p.follow = 0.4;
        p.anim = "block";
      } else this.useSteal(true);
      return;
    }
    if (id === "apex") {
      if (p.hasBall || p.act) {
        this.float("ON DEFENSE", false);
        return;
      }
      this.launchApex(p);
      return;
    }
    if (!p.hasBall) {
      this.float("NEED THE ROCK", false);
      return;
    }
    if (id === "splash") {
      if (!this.spend(p, def.cost)) return;
      this.splashShot = true;
      this.startMeter(p, false);
      p.anim = "splash";
      p.step = Math.max(p.step, 0.35);
      return;
    }
    if (id === "poster" || id === "reverse") {
      const max = id === "poster" ? 7.2 : 5.8;
      if (distRim(p) > max || p.z < RIM.z - 0.4) {
        this.float("GET CLOSER", false);
        return;
      }
      if (!this.spend(p, def.cost)) return;
      this.beginDunk(p, id);
      return;
    }
    if (id === "flip") {
      if (!this.canFinish(p)) {
        this.float("PAINT ONLY", false);
        return;
      }
      if (!this.spend(p, def.cost)) return;
      this.beginDunk(p, "flip");
      return;
    }
    if (id === "fader") {
      if (!this.spend(p, def.cost)) return;
      this.fadeShot = true;
      this.splashShot = false;
      this.startMeter(p, false);
      p.anim = "fade";
      this.float("FADER", true);
      return;
    }
    if (id === "slip" || id === "border") {
      this.useMove(id, def.cost, 0.9);
      return;
    }
    if (id === "glass") {
      this.beginGlass(def.cost);
      return;
    }
    if (id === "service") {
      this.beginGlass(def.cost, true);
      return;
    }
    if (id === "showtime") {
      this.beginShowtime(def.cost);
      return;
    }
    if (id === "heezy") {
      this.useMove("heezy", def.cost, 0.8);
      return;
    }
    const cost = def.cost || 14;
    const power = id === "euro" || id === "behind" ? 0.78 : id === "spin" ? 0.84 : 0.7;
    this.useMove(id, cost, power);
  }

  private useUlt() {
    const id = this.cfg?.ultimate;
    const p = this.player;
    if (!id) {
      this.float("NO ULT YET", false);
      return;
    }
    if (this.hype < 100) {
      this.float("NEED HYPE", false);
      return;
    }
    const def = skillById(id);
    if (id === "heat") {
      if (p.heat > 0) return;
      if (!this.spend(p, def.cost)) return;
      p.heat = 8;
      this.float("HEAT CHECK", true);
      this.say("heat");
      return;
    }
    if (id === "claim") {
      if (p.claim > 0) return;
      if (!this.spend(p, def.cost)) return;
      p.claim = 6;
      this.float("THE LINE MOVED", true);
      this.say("heat");
      return;
    }
    if (id === "unfilmed") {
      if (!p.hasBall || p.act) {
        this.float("NEED THE ROCK", false);
        return;
      }
      if (distRim(p) > 9 || p.z < RIM.z - 0.4) {
        this.float("GET CLOSER", false);
        return;
      }
      if (!this.spend(p, def.cost)) return;
      const style = Math.floor(Math.random() * 4);
      this.beginDunk(p, "show", style);
      this.float("NEVER FILMED", true);
      return;
    }
    if (id === "prophet") {
      if (!this.spend(p, def.cost)) return;
      p.prophet = 6;
      this.float("READ", true);
      return;
    }
    if (id === "goaltend") {
      if (p.hasBall) {
        this.float("ON DEFENSE", false);
        return;
      }
      if (!this.spend(p, def.cost)) return;
      p.goaltend = 8;
      this.float("ANYWAY", true);
      p.anim = "goaltend";
      p.follow = 0.4;
      return;
    }
    if (!p.hasBall || p.act) return;
    if (id === "zip") {
      if (!this.spend(p, def.cost)) return;
      this.startMeter(p, true);
      return;
    }
    if (id === "ascension" || id === "crown") {
      const maxD = id === "crown" ? 7 : 8.2;
      if (distRim(p) > maxD) {
        this.float("GET CLOSER", false);
        return;
      }
      if (!this.spend(p, def.cost)) return;
      this.beginDunk(p, id);
    }
  }

  private usePass() {
    if (this.cfg?.mode === "squad") {
      this.squadPass();
      return;
    }
    const p = this.player;
    if (this.ball.mode === "booth" && this.ball.hold) {
      const who = this.ball.hold;
      this.ball.mode = "pass";
      this.ball.lob = "back";
      this.ball.passT = 0;
      this.ball.px = this.ball.x;
      this.ball.py = this.ball.y;
      this.ball.pz = this.ball.z;
      this.ball.tx = p.x;
      this.ball.tz = p.z;
      this.ball.hold = null;
      this.float("DISH BACK", true);
      this.ev({ t: "sfx", id: "pass" });
      return;
    }
    if (!p.hasBall || p.act || this.ball.mode !== "carry") return;
    const who = this.nextBooth;
    this.nextBooth = who === "juice" ? "kerf" : "juice";
    const spot = BOOTH[who];
    this.ball.mode = "pass";
    this.ball.lob = "out";
    this.ball.hold = who;
    this.ball.passT = 0;
    this.ball.px = this.ball.x;
    this.ball.py = this.ball.y;
    this.ball.pz = this.ball.z;
    this.ball.tx = spot.x;
    this.ball.tz = spot.z;
    this.ball.shooter = "player";
    p.hasBall = false;
    p.anim = "pass";
    p.follow = 0.35;
    this.float(who === "juice" ? "JUICEBOX" : "KERFLOOEY", true);
    this.ev({ t: "sfx", id: "pass" });
    this.ev({ t: "fx", kind: "pass", x: p.x, y: 1.5, z: p.z });
  }

  private squadPass() {
    const p = this.player;
    if (p.hasBall && !p.act && this.ball.mode === "carry") {
      this.ball.mode = "pass";
      this.ball.lob = "mate";
      this.ball.hold = null;
      this.ball.passT = 0;
      this.ball.px = this.ball.x;
      this.ball.py = Math.max(1.1, this.ball.y);
      this.ball.pz = this.ball.z;
      this.ball.tx = this.mateX;
      this.ball.tz = this.mateZ;
      this.ball.shooter = "player";
      p.hasBall = false;
      p.anim = "pass";
      p.follow = 0.35;
      this.float(this.hands === "crown" ? "LANE" : "CROWN", true);
      this.ev({ t: "sfx", id: "pass" });
      return;
    }
    if (this.ball.mode === "pass" || p.act) return;
    if (this.cfg?.squad !== "challenge") return;
    this.swapSquad();
    this.float("SWITCH", true);
  }

  private swapSquad() {
    const x = this.player.x;
    const z = this.player.z;
    const yaw = this.player.yaw;
    const vx = this.player.vx;
    const vz = this.player.vz;
    this.player.x = this.mateX;
    this.player.z = this.mateZ;
    this.player.yaw = this.mateYaw;
    this.player.vx = this.mateVx;
    this.player.vz = this.mateVz;
    this.mateX = x;
    this.mateZ = z;
    this.mateYaw = yaw;
    this.mateVx = vx;
    this.mateVz = vz;
    this.hands = this.hands === "crown" ? "lane" : "crown";
  }

  private seekSpot(kind: "mate" | "wing", tx: number, tz: number, sprint: boolean, dt: number) {
    const x = kind === "mate" ? this.mateX : this.wingX;
    const z = kind === "mate" ? this.mateZ : this.wingZ;
    let vx = kind === "mate" ? this.mateVx : this.wingVx;
    let vz = kind === "mate" ? this.mateVz : this.wingVz;
    const dx = tx - x;
    const dz = tz - z;
    const d = len(dx, dz);
    if (d < 0.4) {
      vx *= 0.7;
      vz *= 0.7;
    } else {
      const spd = sprint && d > 1.8 ? 7.2 : 4.6;
      const k = 1 - Math.exp(-12 * dt);
      vx += ((dx / d) * spd - vx) * k;
      vz += ((dz / d) * spd - vz) * k;
    }
    let nx = x + vx * dt;
    let nz = z + vz * dt;
    nx = clamp(nx, COURT.minX + 0.4, COURT.maxX - 0.4);
    nz = clamp(nz, COURT.minZ + 0.35, COURT.maxZ - 0.35);
    const speed = len(vx, vz);
    const anim: Anim = speed > 5.2 ? "sprint" : speed > 1.2 ? "run" : "idle";
    const yaw = speed > 0.7 ? Math.atan2(-vx, -vz) : kind === "mate" ? this.mateYaw : this.wingYaw;
    if (kind === "mate") {
      this.mateX = nx;
      this.mateZ = nz;
      this.mateVx = vx;
      this.mateVz = vz;
      this.mateYaw = yaw;
      this.mateAnim = anim;
      this.mateAnimT += dt;
    } else {
      this.wingX = nx;
      this.wingZ = nz;
      this.wingVx = vx;
      this.wingVz = vz;
      this.wingYaw = yaw;
      if (this.wingPose <= 0) this.wingAnim = anim;
      this.wingAnimT += dt;
    }
  }

  private kickWing() {
    const c = this.cpu;
    this.ball.mode = "pass";
    this.ball.lob = "wing";
    this.ball.hold = null;
    this.ball.passT = 0;
    this.ball.px = this.ball.x;
    this.ball.py = Math.max(1.1, this.ball.y);
    this.ball.pz = this.ball.z;
    this.ball.tx = this.wingX;
    this.ball.tz = this.wingZ;
    this.ball.shooter = "cpu";
    c.hasBall = false;
    this.player.hasBall = false;
    c.anim = "pass";
    c.follow = 0.32;
    c.brain = 0.7;
    this.wingCd = 2.4;
    this.float("KICK", false);
    this.ev({ t: "sfx", id: "pass" });
  }

  private fireFrom(x: number, y: number, z: number, side: Side) {
    const dist = Math.hypot(x - RIM.x, z - RIM.z) || 1;
    const deep = dist >= THREE_DIST;
    const nx = (RIM.x - x) / dist;
    const nz = (RIM.z - z) / dist;
    const open = len(this.player.x - x, this.player.z - z) > 2.15 && len(this.mateX - x, this.mateZ - z) > 1.5;
    const skill = side === "cpu" ? this.cpu.shoot : this.player.shoot;
    const green = open && Math.random() < clamp(0.16 + skill / 190, 0.18, 0.58);
    let aimX = RIM.x + nx * 0.05;
    let aimZ = RIM.z + nz * 0.06;
    const aimY = RIM.y + 0.16;
    if (!green) {
      const miss = Math.random() < 0.5 ? -1 : 1;
      aimX += -nz * miss * 0.58;
      aimZ += nx * miss * 0.58;
    }
    const T = clamp(0.62 + dist * 0.045, 0.66, 1.15);
    this.ball.mode = "shot";
    this.ball.x = x;
    this.ball.y = y;
    this.ball.z = z;
    this.ball.vx = (aimX - x) / T;
    this.ball.vy = (aimY - y - 0.5 * G * T * T) / T;
    this.ball.vz = (aimZ - z) / T;
    this.ball.green = green;
    this.ball.shooter = side;
    this.ball.points = deep ? 3 : 2;
    this.ball.fade = false;
    this.ball.splash = false;
    this.ball.spun = (Math.random() * 2 - 1) * (green ? 0.22 : 1);
    this.ball.noScore = false;
    this.ball.scored = false;
    this.ball.live = 0;
    this.ball.lob = "out";
    this.player.hasBall = false;
    this.cpu.hasBall = false;
    this.ev({ t: "sfx", id: "whoosh" });
  }

  private nearestGuard(x: number, z: number) {
    return Math.min(len(this.player.x - x, this.player.z - z), len(this.mateX - x, this.mateZ - z));
  }

  private wingDish() {
    this.wingBall = false;
    this.wingHold = 0;
    this.ball.mode = "pass";
    this.ball.lob = "pulp";
    this.ball.hold = null;
    this.ball.passT = 0;
    this.ball.px = this.ball.x;
    this.ball.py = Math.max(1.1, this.ball.y);
    this.ball.pz = this.ball.z;
    this.ball.tx = this.cpu.x;
    this.ball.tz = this.cpu.z;
    this.ball.shooter = "cpu";
    this.player.hasBall = false;
    this.cpu.hasBall = false;
    this.wingAnim = "pass";
    this.wingPose = 0.32;
    this.wingCd = 1.4;
    this.float("SWING", false);
    this.ev({ t: "sfx", id: "pass" });
  }

  private tickWingHold(dt: number) {
    this.wingHold += dt;
    const d = distRim({ x: this.wingX, z: this.wingZ });
    const open = this.nearestGuard(this.wingX, this.wingZ);
    const wantYaw = Math.atan2(-(RIM.x - this.wingX), -(RIM.z - this.wingZ));
    this.wingYaw += clamp(angDelta(this.wingYaw, wantYaw), -8 * dt, 8 * dt);
    if (open < 1.55 && this.wingHold > 0.28) {
      this.wingDish();
    } else if (d > 8.6) {
      this.seekSpot("wing", RIM.x + (this.wingX < 0 ? -2.2 : 2.2), 6.2, true, dt);
    } else if (this.wingHold > 0.48 && d > 3.4 && d < 9.2 && open > 1.9) {
      this.wingBall = false;
      this.wingHold = 0;
      this.fireFrom(this.wingX, 2.05, this.wingZ, "cpu");
      this.wingPose = 0.62;
      this.wingAnim = "jumper";
      this.wingAnimT = 0;
      this.wingCd = 1.6;
    } else if (this.wingHold > 1.15) {
      this.wingDish();
    } else if (this.wingPose <= 0) {
      this.wingAnim = "dribble";
      this.wingAnimT += dt;
    }
    if (!this.cpu.act && !this.cpu.metering && !this.cpu.hasBall) {
      const spot = this.wingX < 0 ? 3.2 : -3.2;
      this.driveTo(this.cpu, spot, 7.4, false, dt);
    }
    const help = d < 4.5 && this.wingZ < 5.2;
    if (help) this.seekSpot("mate", this.wingX * 0.35, Math.max(2.2, this.wingZ - 0.8), true, dt);
    else {
      const dx = RIM.x - this.cpu.x;
      const dz = RIM.z - this.cpu.z;
      const dl = len(dx, dz) || 1;
      this.seekSpot("mate", this.cpu.x + (dx / dl) * 1.2, this.cpu.z + (dz / dl) * 1.2, false, dt);
    }
  }

  private tickSquad(dt: number) {
    const shoot = this.cfg?.squad === "shoot";
    const p = this.player;
    const side = p.x < RIM.x ? 1 : -1;
    this.wingPose = Math.max(0, this.wingPose - dt);
    this.wingCd = Math.max(0, this.wingCd - dt);
    if (this.wingBall) {
      this.tickWingHold(dt);
      return;
    }
    const driving = p.hasBall && distRim(p) < 4.6 && p.z < 5.4;
    if (p.hasBall || (this.ball.mode === "shot" && this.ball.shooter === "player")) {
      this.seekSpot("mate", driving ? side * 1.15 : side * 3.55, driving ? 3.35 : 7.7, driving, dt);
    } else if (!shoot && this.cpu.hasBall) {
      const meToBall = len(p.x - this.cpu.x, p.z - this.cpu.z);
      const meToWing = len(p.x - this.wingX, p.z - this.wingZ);
      const userOnWing = meToWing + 0.45 < meToBall;
      const pulpDrive = distRim(this.cpu) < 4.4 && this.cpu.z < 5.2;
      if (userOnWing) {
        const dx = RIM.x - this.cpu.x;
        const dz = RIM.z - this.cpu.z;
        const dl = len(dx, dz) || 1;
        this.seekSpot("mate", this.cpu.x + (dx / dl) * 1.35, this.cpu.z + (dz / dl) * 1.35, pulpDrive, dt);
      } else if (pulpDrive) {
        const dx = RIM.x - this.cpu.x;
        const dz = RIM.z - this.cpu.z;
        const dl = len(dx, dz) || 1;
        this.seekSpot("mate", this.cpu.x + (dx / dl) * 1.15, this.cpu.z + (dz / dl) * 1.05, true, dt);
      } else {
        const dx = RIM.x - this.wingX;
        const dz = RIM.z - this.wingZ;
        const dl = len(dx, dz) || 1;
        this.seekSpot("mate", this.wingX + (dx / dl) * 1.2, this.wingZ + (dz / dl) * 1.2, false, dt);
      }
    } else {
      this.seekSpot("mate", side * 3.3, 8.15, false, dt);
    }
    if (shoot) return;
    if (p.hasBall) {
      if (driving) {
        const dx = p.x - this.wingX;
        const dz = p.z - this.wingZ;
        const dl = len(dx, dz) || 1;
        this.seekSpot("wing", p.x - (dx / dl) * 1.2, Math.max(COURT.minZ + 0.4, p.z - (dz / dl) * 1.0), true, dt);
      } else {
        const dx = RIM.x - this.mateX;
        const dz = RIM.z - this.mateZ;
        const dl = len(dx, dz) || 1;
        this.seekSpot("wing", this.mateX + (dx / dl) * 1.15, this.mateZ + (dz / dl) * 1.15, len(this.wingX - this.mateX, this.wingZ - this.mateZ) > 2.4, dt);
      }
      return;
    }
    if (this.cpu.hasBall && !this.cpu.metering && !this.cpu.act && this.ball.mode === "carry") {
      const spotSide = this.cpu.x < 0 ? 1 : -1;
      this.seekSpot("wing", spotSide * 3.6, 6.8, false, dt);
      const crowded = Math.min(len(p.x - this.cpu.x, p.z - this.cpu.z), len(this.mateX - this.cpu.x, this.mateZ - this.cpu.z)) < 1.72;
      const kickRange = distRim(this.cpu) > 4.2;
      const spaced = len(this.wingX - this.cpu.x, this.wingZ - this.cpu.z) > 2.2;
      const wingOpen = this.nearestGuard(this.wingX, this.wingZ) > 1.7;
      if (crowded && kickRange && spaced && wingOpen && this.wingCd <= 0) this.kickWing();
      return;
    }
    if (this.ball.mode === "shot" || this.ball.mode === "loose") {
      this.seekSpot("wing", RIM.x + (this.wingX < 0 ? -1.1 : 1.1), RIM.z + 1.7, true, dt);
      if (!this.cpu.hasBall && !this.cpu.act && !this.cpu.metering) this.driveTo(this.cpu, this.ball.x, this.ball.z, true, dt);
    }
  }

  private useSteal(tax: boolean) {
    const p = this.player;
    if (p.hasBall || p.act) return;
    if (this.wingBall && len(p.x - this.wingX, p.z - this.wingZ) < 1.45) {
      this.beginMove(p, "steal", 0);
      p.stamina = Math.max(0, p.stamina - 6);
      if (Math.random() < 0.62) {
        this.wingBall = false;
        this.give("player");
        this.float("POKE", true);
        this.steals += 1;
        this.ev({ t: "sfx", id: "steal" });
      }
      return;
    }
    if (this.ball.mode !== "carry" || !this.cpu.hasBall) {
      this.beginMove(p, "steal", 0);
      p.stamina = Math.max(0, p.stamina - 6);
      return;
    }
    this.attemptSteal(p, this.cpu, tax);
  }

  private useBlock(fromCpu: boolean) {
    const b = fromCpu ? this.cpu : this.player;
    if (b.act || b.blockCd > 0) return;
    if (!fromCpu && b.hasBall) {
      this.useMove("hesitation", 8, 0.55);
      this.float("PUMP", true);
      return;
    }
    b.lowJump = b.clamping || b.clampRec > 0;
    if (b.clamping) this.releaseClamp(b);
    if (!fromCpu && b.goaltend <= 0 && this.has("apex") && b.stamina >= 26) {
      this.launchApex(b);
      return;
    }
    b.blockCd = 0.7;
    const kind = b.goaltend > 0 ? "goaltend" : "block";
    this.beginAct(b, kind, kind === "goaltend" ? 0.62 : 0.5);
    this.ev({ t: "sfx", id: "whoosh" });
  }

  private beginMove(b: Body, kind: string, power: number) {
    if (kind === "steal") {
      this.beginAct(b, "steal", 0.32);
      return;
    }
    const fx = -Math.sin(b.yaw);
    const fz = -Math.cos(b.yaw);
    const dur = kind === "euro" ? 0.48 : kind === "spin" ? 0.9 : kind === "slip" ? 0.85 : kind === "border" ? 0.72 : kind === "heezy" ? 0.78 : kind === "behind" ? 0.52 : kind === "stepback" ? 0.4 : kind === "hesitation" ? 0.28 : 0.36;
    this.beginAct(b, kind, dur);
    const a = b.act!;
    a.fx = fx;
    a.fz = fz;
    a.sx = Math.cos(b.yaw);
    a.sz = -Math.sin(b.yaw);
    if (Math.random() < 0.5 && kind === "crossover") {
      a.sx *= -1;
      a.sz *= -1;
    }
    a.fired = false;
    (a as Act & { power: number }).fired = false;
    b.follow = 0;
    void power;
    this.pendingPower.set(b.side, power);
  }

  pendingPower = new Map<Side, number>();

  private beginAct(b: Body, kind: string, dur: number, style = 0) {
    const fx = -Math.sin(b.yaw);
    const fz = -Math.cos(b.yaw);
    b.act = {
      kind,
      t: 0,
      dur,
      fx,
      fz,
      sx: Math.cos(b.yaw),
      sz: -Math.sin(b.yaw),
      fromX: b.x,
      fromZ: b.z,
      fired: false,
      style,
      hold: 0,
    };
    b.anim = animOf(kind);
    b.animT = 0;
    b.metering = false;
  }

  private beginDunk(b: Body, kind: string, style = 0) {
    const dur = kind === "crown" || kind === "show" ? 0.92 : kind === "flip" ? 1.05 : kind === "ascension" || kind === "glassdunk" ? 0.86 : 0.78;
    this.beginAct(b, kind, dur, style);
    this.ev({ t: "sfx", id: "whoosh" });
    if (kind === "crown") {
      this.ev({ t: "slow", n: 0.72 });
      this.booth.silenceThen("mythic_after");
      this.ev({ t: "talk" });
    }
  }

  private showIx = 0;

  private canFinish(b: Body) {
    if (inDunkRange(b)) return true;
    return b.claim > 0 && distRim(b) <= 8.2;
  }

  private beginShowtime(cost: number) {
    const p = this.player;
    if (p.act || !p.hasBall) return;
    if (!this.canFinish(p)) {
      this.float(p.claim > 0 ? "GET CLOSER" : "PAINT ONLY", false);
      return;
    }
    if (!this.spend(p, cost)) return;
    const names = ["WINDMILL", "360", "TOMAHAWK", "CRADLE"];
    const style = this.showIx % names.length;
    this.showIx += 1;
    this.beginDunk(p, "show", style);
    this.float(names[style], true);
  }

  private launchApex(b: Body) {
    if (b.act || b.hasBall) return false;
    if (!this.spend(b, 16)) return false;
    b.blockCd = 1.05;
    this.beginAct(b, "apex", 0.8);
    this.float(b.side === "player" ? "CATCH" : "SWAT", true);
    this.ev({ t: "sfx", id: "whoosh" });
    return true;
  }

  private beginBoothShot() {
    const who = this.ball.hold;
    if (!who || this.ball.mode !== "booth") return;
    const from = BOOTH[who];
    const fromY = 1.72;
    const aimX = RIM.x;
    const aimY = RIM.y + 0.14;
    const aimZ = RIM.z + 0.05;
    const T = 0.92;
    this.ball.mode = "shot";
    this.ball.x = from.x;
    this.ball.y = fromY;
    this.ball.z = from.z;
    this.ball.vx = (aimX - from.x) / T;
    this.ball.vz = (aimZ - from.z) / T;
    this.ball.vy = (aimY - fromY - 0.5 * G * T * T) / T;
    this.ball.green = true;
    this.ball.points = 1;
    this.ball.shooter = "player";
    this.ball.noScore = false;
    this.ball.scored = false;
    this.ball.hold = null;
    this.ball.live = 0;
    this.ball.spun = 0;
    this.player.hasBall = false;
    this.cpu.hasBall = false;
    this.float(who === "juice" ? "JUICEBOX · 1" : "KERFLOOEY · 1", true);
    this.ev({ t: "sfx", id: "whoosh" });
    this.ev({ t: "talk" });
    this.react = 0.45;
  }

  private cancelToJelly(b: Body) {
    const a = b.act;
    if (!a) return;
    a.hold = Math.max(b.lift, 0.8);
    a.fromX = b.x;
    a.fromZ = b.z;
    a.kind = "jelly";
    a.t = 0;
    a.dur = 0.92;
    a.fired = false;
    b.anim = "jelly";
    b.animT = 0;
    b.hasBall = true;
    this.ball.mode = "shot";
    this.ball.shooter = b.side;
    this.ball.noScore = true;
    this.ball.scored = false;
    this.ball.green = false;
    this.ball.points = 2;
    this.ball.vx = this.ball.vy = this.ball.vz = 0;
    this.float("JELLY", true);
    this.ev({ t: "sfx", id: "whoosh" });
  }

  private tickJelly(b: Body, a: Act) {
    const glide = Math.min(1, a.t / 0.4);
    const destX = RIM.x - a.fx * 0.7;
    const destZ = RIM.z - a.fz * 0.7;
    b.x = a.fromX + (destX - a.fromX) * glide;
    b.z = a.fromZ + (destZ - a.fromZ) * glide;
    b.vx = 0;
    b.vz = 0;
    const hang = Math.sin(Math.min(1, a.t / 0.42) * Math.PI);
    b.lift = Math.max(0.2, a.hold * (1 - a.t / a.dur) + hang * 0.22);
    if (!a.fired) {
      const ext = Math.min(1, a.t / 0.2);
      const reach = 0.26 + ext * 0.28;
      this.ball.mode = "shot";
      this.ball.noScore = true;
      this.ball.shooter = b.side;
      this.ball.x = b.x + a.fx * reach + a.fz * 0.14;
      this.ball.z = b.z + a.fz * reach - a.fx * 0.14;
      this.ball.y = b.lift + 1.2 + ext * 1.2;
      this.ball.vx = this.ball.vy = this.ball.vz = 0;
      if (a.t >= 0.2) {
        a.fired = true;
        b.hasBall = false;
        const T = 0.78;
        const y = this.ball.y;
        const aimY = RIM.y + 0.02;
        this.ball.noScore = false;
        this.ball.green = true;
        this.ball.points = 2;
        this.ball.scored = false;
        this.ball.vx = (RIM.x - this.ball.x) / T;
        this.ball.vz = (RIM.z - this.ball.z) / T;
        this.ball.vy = (aimY - y - 0.5 * G * T * T) / T;
        if (b.side === "player") this.addStyle(36, "JELLY");
        this.ev({ t: "sfx", id: "whoosh" });
      }
    }
  }

  private tryDunk(b: Body) {
    if (!b.hasBall || b.act) return false;
    if (!this.canFinish(b)) {
      if (b.side === "player") this.float(b.claim > 0 ? "GET CLOSER" : "PAINT ONLY", false);
      return true;
    }
    if (!this.spend(b, 14)) return true;
    this.beginDunk(b, "dunk");
    return true;
  }

  private beginGlass(cost: number, self = false) {
    const p = this.player;
    if (p.act || !p.hasBall) return;
    if (!this.spend(p, cost)) return;
    const c = carry(p, this.time);
    p.hasBall = false;
    this.beginAct(p, "toss", 0.34);
    this.ball.mode = "glass";
    this.ball.passT = 0;
    this.ball.px = c.x;
    this.ball.py = Math.max(1.15, c.y);
    this.ball.pz = c.z;
    this.ball.x = c.x;
    this.ball.y = c.y;
    this.ball.z = c.z;
    this.ball.vx = this.ball.vy = this.ball.vz = 0;
    this.ball.shooter = "player";
    this.ball.noScore = true;
    this.ball.scored = false;
    this.ball.green = false;
    this.ball.hold = null;
    this.ball.lob = self ? "self" : "out";
    this.float(self ? "SELF SERVICE" : "OFF THE GLASS", true);
    this.ev({ t: "sfx", id: "pass" });
  }

  private beginGlassDunk() {
    const p = this.player;
    if (p.act || this.ball.mode !== "glass") return;
    if (!this.canFinish(p)) {
      this.float(p.claim > 0 ? "GET CLOSER" : "PAINT ONLY", false);
      return;
    }
    if (!this.spend(p, 8)) return;
    this.beginDunk(p, "glassdunk");
    this.float("GO GET IT", true);
  }

  private beginAlley() {
    const p = this.player;
    if (p.act || p.stumble > 0) return;
    if (this.ball.mode !== "booth" || !this.ball.hold) return;
    const d = distRim(p);
    if (!inDunkRange(p) || p.z < RIM.z - 0.4) {
      this.float(d > 6 ? "NOT FROM THREE" : "GET CLOSER", false);
      return;
    }
    if (!this.spend(p, 12)) return;
    const who = this.ball.hold;
    const fromX = this.ball.x;
    const fromY = this.ball.y;
    const fromZ = this.ball.z;
    this.beginDunk(p, "alley");
    this.ball.mode = "pass";
    this.ball.lob = "oop";
    this.ball.hold = null;
    this.ball.passT = 0;
    this.ball.px = fromX;
    this.ball.py = fromY;
    this.ball.pz = fromZ;
    this.ball.tx = RIM.x;
    this.ball.tz = RIM.z + 0.1;
    this.ball.shooter = "player";
    this.ball.noScore = true;
    this.ball.scored = false;
    this.float("ALLEY OOP", true);
    this.ev({ t: "sfx", id: "pass" });
    this.ev({ t: "fx", kind: "pass", x: BOOTH[who].x, y: 1.6, z: BOOTH[who].z });
  }

  private startMeter(b: Body, zip: boolean) {
    if (b.metering || !b.hasBall) return;
    b.metering = true;
    b.meter = 0;
    const d = distRim(b);
    b.anim = zip || d > THREE_DIST + 1.5 ? "splash" : d < 3.35 ? "layup" : "jumper";
    if (this.splashShot && b.side === "player") b.anim = "splash";
    b.animT = 0;
    this.zipShot = zip && b.side === "player";
    this.skillMeter = b.side === "player" && (this.splashShot || this.zipShot || this.fadeShot);
    if (b.side === "cpu") this.cpuWant = 0.78 + (b.shoot * this.smother(b) / 100) * 0.2 + (Math.random() - 0.5) * (1 - b.shoot / 140);
  }

  private zipShot = false;
  private splashShot = false;
  private fadeShot = false;
  private skillMeter = false;
  private cpuWant = 0.9;

  private release(b: Body, zip: boolean) {
    if (!b.metering) return;
    b.metering = false;
    b.follow = 0.4;
    const cpos = carry(b, this.time);
    const from = { x: cpos.x, y: Math.max(1.7, cpos.y) + (this.fadeShot && b.side === "player" ? 0.45 : 0), z: cpos.z };
    const dist = Math.hypot(from.x - RIM.x, from.z - RIM.z);
    const layup = b.anim === "layup" || dist < 3.3;
    const deep = dist >= THREE_DIST;
    const def = this.other(b);
    const between = this.between(def, b);
    const contested = len(def.x - b.x, def.z - b.z) < 2.15 && between && def.stumble < 0.2;
    const value = meterValue(b.meter);
    const splash = this.splashShot && b.side === "player";
    const th = this.greenThreshold(b, contested, deep, layup, zip || this.zipShot, splash);
    const smothered = this.smother(b) < 1;
    let green = value >= (smothered ? Math.min(0.99, th + 0.03) : th);
    if (!splash && contested && value < th + 0.02 && Math.random() < 0.25) green = false;
    let points = deep ? 3 : 2;
    if ((zip || this.zipShot || splash || (b.side === "player" && this.cfg?.actives.includes("splash") && b.anim === "splash")) && dist > 10.2) points = 4;
    if (this.fadeShot && b.side === "player" && dist > 10.2) points = 4;
    const nx = (RIM.x - from.x) / (dist || 1);
    const nz = (RIM.z - from.z) / (dist || 1);
    let aimX = RIM.x + nx * 0.05;
    let aimZ = RIM.z + nz * 0.06;
    let aimY = RIM.y + 0.16;
    if (!green) {
      const miss = Math.max(0.12, th - value);
      const side = Math.random() < 0.5 ? -1 : 1;
      const mag = splash ? 0.16 + miss * 0.65 : 0.28 + miss * 1.5;
      aimX += -nz * side * mag;
      aimZ += nx * side * mag;
      aimX += nx * (0.25 + miss * 0.35);
      aimZ += nz * (0.25 + miss * 0.35);
      if (zip || this.zipShot) {
        aimX += (Math.random() * 2 - 1) * 0.7;
        aimZ += nz * 0.2;
      }
    }
    const T = splash ? clamp(1.05 + dist * 0.06, 1.15, 1.85) : clamp(0.58 + dist * 0.048, 0.6, 1.2);
    const vx = (aimX - from.x) / T;
    const vz = (aimZ - from.z) / T;
    const vy = (aimY - from.y - 0.5 * G * T * T) / T;
    this.ball.mode = "shot";
    this.ball.x = from.x;
    this.ball.y = from.y;
    this.ball.z = from.z;
    this.ball.vx = vx;
    this.ball.vy = vy;
    this.ball.vz = vz;
    this.ball.green = green;
    this.ball.shooter = b.side;
    this.ball.points = points;
    this.ball.fade = this.fadeShot && b.side === "player";
    this.ball.splash = splash;
    this.ball.spun = (Math.random() * 2 - 1) * (green ? 0.2 : 1);
    this.ball.noScore = false;
    this.ball.scored = false;
    this.ball.live = 0;
    this.splashShot = false;
    this.zipShot = false;
    this.fadeShot = false;
    this.skillMeter = false;
    b.hasBall = false;
    this.cpu.hasBall = false;
    this.player.hasBall = false;
    this.zipShot = false;
    this.ev({ t: "sfx", id: "whoosh" });
    if (contested && b.side === "player") this.float("CONTESTED", false);
    if (b.side === "cpu") b.anim = deep ? "splash" : "jumper";
  }

  private between(def: Body, att: Body) {
    const dx = RIM.x - att.x;
    const dz = RIM.z - att.z;
    const px = def.x - att.x;
    const pz = def.z - att.z;
    const dot = dx * px + dz * pz;
    return dot > 0;
  }

  private applyAct(b: Body, dt: number) {
    const a = b.act;
    if (!a) return;
    a.t += dt;
    const glassWait = a.kind === "glassdunk" && this.ball.mode === "glass" && this.ball.passT < (this.ball.lob === "self" ? 1.08 : 0.62);
    if (a.kind === "alley" && this.ball.mode === "pass" && this.ball.lob === "oop" && a.t > a.dur * 0.5) {
      a.t = a.dur * 0.5;
    }
    if (glassWait && a.t > a.dur * 0.42) a.t = a.dur * 0.42;
    const showAnim = ["mill", "whirl", "hawk", "cradle"] as const;
    b.anim = a.kind === "show" ? showAnim[a.style % showAnim.length] : animOf(a.kind);
    b.animT = a.t;
    if (a.kind === "crossover") {
      b.vx = a.sx * 6;
      b.vz = a.sz * 6;
      if (!a.fired && a.t > 0.14) {
        a.fired = true;
        this.tryAnkle(b, 0.74);
      }
    } else if (a.kind === "behind") {
      b.vx = a.sx * 1.2 + a.fx * 1.05;
      b.vz = a.sz * 1.2 + a.fz * 1.05;
      if (!a.fired && a.t > 0.22) {
        a.fired = true;
        this.tryAnkle(b, 0.8);
      }
    } else if (a.kind === "heezy") {
      b.vx = a.fx * 2.4;
      b.vz = a.fz * 2.4;
      if (!a.fired && a.t > 0.3) {
        a.fired = true;
        const vic = this.other(b);
        const d = len(b.x - vic.x, b.z - vic.z);
        if (d < 1.85 && vic.clamping) {
          this.resolveClamp(b, vic, 0.8, this.time - vic.clampAt <= 0.15);
        } else if (d < 1.85 && Math.random() < 0.8) {
          vic.stumble = 0.72;
          vic.act = null;
          vic.metering = false;
          this.bumpSwag(b, 12);
          this.bumpSwag(vic, -8);
          if (b.side === "player") {
            this.addStyle(32, "OFF THE HEEZY");
            this.ev({ t: "sfx", id: "ankle" });
            this.ev({ t: "fx", kind: "ankle", x: vic.x, y: 1.7, z: vic.z });
            this.ev({ t: "shake", n: 0.28 });
          }
        } else if (d < 1.85) {
          b.hasBall = false;
          vic.hasBall = true;
          vic.act = null;
          this.ball.mode = "carry";
          this.ball.hold = null;
          this.bumpSwag(b, -8);
          this.bumpSwag(vic, 6);
          if (b.side === "player") this.float("TURNOVER", false);
        } else if (b.side === "player") this.float("NOBODY HOME", false);
      }
    } else if (a.kind === "euro") {
      const side = a.t < 0.2;
      b.vx = side ? a.sx * 7 : a.fx * 8;
      b.vz = side ? a.sz * 7 : a.fz * 8;
      if (!a.fired && a.t > 0.26) {
        a.fired = true;
        this.tryAnkle(b, 0.8);
      }
    } else if (a.kind === "spin") {
      b.yaw += dt * 24;
      b.vx = b.vx * 0.4 + a.fx * 2.4;
      b.vz = b.vz * 0.4 + a.fz * 2.4;
      if (!a.fired && a.t > 0.28) {
        a.fired = true;
        this.tryAnkle(b, 0.9);
      }
    } else if (a.kind === "hesitation") {
      b.vx *= 0.82;
      b.vz *= 0.82;
      if (!a.fired && a.t > 0.12) {
        a.fired = true;
        this.tryAnkle(b, 0.48);
      }
    } else if (a.kind === "stepback") {
      b.vx = -a.fx * 6.5;
      b.vz = -a.fz * 6.5;
      if (!a.fired && a.t > a.dur * 0.7) {
        a.fired = true;
        b.heater = 2;
        this.float(b.side === "player" ? "STEPBACK" : "HEATER", true);
      }
    } else if (a.kind === "border") {
      const phase = a.t < 0.32;
      b.vx = (phase ? a.sx : -a.sx) * 7 + a.fx * 1.6;
      b.vz = (phase ? a.sz : -a.sz) * 7 + a.fz * 1.6;
      if (!a.fired && a.t > 0.16) {
        a.fired = true;
        this.tryAnkle(b, 0.96);
      }
      if (a.style === 0 && a.t > 0.4) {
        a.style = 1;
        this.tryAnkle(b, 0.96);
      }
    } else if (a.kind === "slip") {
      const u = clamp(a.t / a.dur, 0, 1);
      if (u < 0.58) {
        b.vx = a.sx * 6.5;
        b.vz = a.sz * 6.5;
        b.yaw += dt * 26;
      } else {
        b.vx = -a.sx * 8.4 + a.fx * 3.2;
        b.vz = -a.sz * 8.4 + a.fz * 3.2;
      }
      if (!a.fired && a.t > 0.28) {
        a.fired = true;
        const vic = this.other(b);
        const d = len(b.x - vic.x, b.z - vic.z);
        if (d < 2.15 && vic.clamping) {
          this.resolveClamp(b, vic, 0.8, this.time - vic.clampAt <= 0.15);
        } else if (d < 2.15 && this.cfg?.mode !== "park" && Math.random() < 0.8) {
          vic.stumble = 1.25;
          vic.act = null;
          vic.metering = false;
          this.bumpSwag(b, 14);
          this.bumpSwag(vic, -14);
          if (b.side === "player") {
            this.addStyle(40, "SLIPPIN");
            this.ev({ t: "sfx", id: "ankle" });
            this.ev({ t: "fx", kind: "ankle", x: vic.x, y: 0.35, z: vic.z });
          }
        } else if (b.side === "player") this.addStyle(8);
      }
    } else if (a.kind === "steal") {
      b.vx = a.fx * 7;
      b.vz = a.fz * 7;
    } else if (a.kind === "block" || a.kind === "goaltend" || a.kind === "apex") {
      const u = clamp(a.t / a.dur, 0, 1);
      b.lift = Math.sin(u * Math.PI) * (a.kind === "apex" ? 2.05 : a.kind === "goaltend" ? 1.45 : 0.95) * (b.lowJump ? 0.72 : 1);
      b.vx *= 0.9;
      b.vz *= 0.9;
    } else if (this.dunking(b)) {
      if (a.kind === "jelly") {
        this.tickJelly(b, a);
      } else {
      const slam = a.dur * 0.5;
      const u = clamp(a.t / a.dur, 0, 1);
      const arm = Math.min(1, a.t / slam);
      const destX = RIM.x - a.fx * 0.28;
      const destZ = RIM.z - a.fz * 0.28;
      b.x = a.fromX + (destX - a.fromX) * arm;
      b.z = a.fromZ + (destZ - a.fromZ) * arm;
      b.vx = 0;
      b.vz = 0;
      const peak = a.kind === "crown" || a.kind === "show" ? 1.2 : 1.16;
      b.lift = Math.sin(u * Math.PI) * peak;
      if (a.kind === "show" && a.style === 1) b.yaw += dt * 22;
      const waiting =
        (a.kind === "alley" && this.ball.mode === "pass" && this.ball.lob === "oop") ||
        (a.kind === "glassdunk" && this.ball.mode === "glass" && this.ball.passT < (this.ball.lob === "self" ? 1.08 : 0.62));
      if (!waiting && a.t < slam) {
        this.ball.mode = "shot";
        this.ball.shooter = b.side;
        this.ball.noScore = true;
        const hy = 1.12 + arm * 0.77;
        const hz = 0.46 - arm * 0.16;
        if (a.kind === "flip") {
          const theta = Math.min(1, a.t / slam) * Math.PI * 2;
          const chest = 0.9;
          const ly = hy - chest;
          const ry = ly * Math.cos(theta) - hz * Math.sin(theta);
          const rz = ly * Math.sin(theta) + hz * Math.cos(theta);
          this.ball.x = b.x + a.fx * rz;
          this.ball.z = b.z + a.fz * rz;
          this.ball.y = b.lift + chest + ry;
        } else {
          const form = b.side === "player" && a.kind === "dunk" ? dunkHold(dunkNow(), a.t, a.dur) : null;
          const hy = form ? form.y : 1.12 + arm * 0.77;
          const hz = form ? form.forward : 0.46 - arm * 0.16;
          const hs = form ? form.side : 0;
          this.ball.x = b.x + a.fx * hz + a.fz * hs;
          this.ball.z = b.z + a.fz * hz - a.fx * hs;
          this.ball.y = b.lift + hy;
        }
        this.ball.vx = this.ball.vy = this.ball.vz = 0;
      }
      if (!a.fired && a.t >= slam && !waiting) {
        a.fired = true;
        this.ball.x = RIM.x;
        this.ball.y = RIM.y + 0.04;
        this.ball.z = RIM.z;
        this.resolveDunk(b, a.kind);
      }
      }
    }
    if (a.t >= a.dur) b.act = null;
  }

  private clearClamp(b: Body) {
    b.clamping = false;
    b.clampAge = 0;
    b.clampRec = 0;
    b.clampAt = -10;
    b.lowJump = false;
  }

  private releaseClamp(b: Body) {
    if (!b.clamping) return;
    b.clamping = false;
    b.clampAge = 0;
    b.clampRec = 0.25;
  }

  private updateClamp(b: Body, held: boolean, pressed: boolean, dt: number) {
    if (pressed) {
      if (b.hasBall) this.float("ON DEFENSE", false);
      else this.setClamp(b, true);
    } else if (!held && b.clamping) this.releaseClamp(b);
    this.tickClampBody(b, dt);
  }

  private tickClampBody(b: Body, dt: number) {
    if (b.clamping) {
      b.clampAge += dt;
      b.stamina = Math.max(0, b.stamina - 16 * dt);
      if (b.stamina <= 8 || b.hasBall || b.stumble > 0.15 || b.metering) this.releaseClamp(b);
    } else b.clampRec = Math.max(0, b.clampRec - dt);
  }

  private setClamp(b: Body, on: boolean) {
    if (!on) {
      this.releaseClamp(b);
      return;
    }
    if (b.clamping || b.stumble > 0.05 || b.hasBall || b.act || b.metering) return;
    if (b.clampRec > 0) {
      if (b.side === "player") this.float("RECOVER", false);
      return;
    }
    if (b.stamina < 14) {
      if (b.side === "player") this.float("GASSED", false);
      return;
    }
    b.clamping = true;
    b.clampAge = 0;
    b.clampAt = this.time;
    b.lowJump = false;
    this.ev({ t: "fx", kind: "plant", x: b.x, y: 0.12, z: b.z });
    this.ev({ t: "sfx", id: "plant" });
    this.parryPending(b);
  }

  private smother(att: Body) {
    const def = this.other(att);
    if (!def.clamping) return 1;
    if (len(att.x - def.x, att.z - def.z) > 2.7) return 1;
    return 0.8;
  }

  private tryAnkle(att: Body, power: number) {
    const vic = this.other(att);
    if (this.cfg?.mode === "park" && this.demonPhase !== "live") return;
    const d = len(att.x - vic.x, att.z - vic.z);
    if (d > 1.9 || !att.hasBall || (vic.stumble > 0.1 && !vic.clamping)) {
      if (att.side === "player") this.addStyle(6);
      return;
    }
    const chance = clamp(power * (att.handles / (att.handles + vic.defense)), 0.02, 0.92);
    if (vic.clamping) {
      this.resolveClamp(att, vic, chance, this.time - vic.clampAt <= 0.15);
      return;
    }
    this.pendingBreak = { att: att.side, chance, t: 0 };
  }

  private tickPending(dt: number) {
    const p = this.pendingBreak;
    if (!p) return;
    p.t += dt;
    if (p.t < 0.05) return;
    this.pendingBreak = null;
    const att = p.att === "player" ? this.player : this.cpu;
    this.applyAnkle(att, this.other(att), p.chance);
  }

  private parryPending(def: Body) {
    const p = this.pendingBreak;
    if (!p || p.t > 0.05) return;
    const att = p.att === "player" ? this.player : this.cpu;
    if (this.other(att) !== def) return;
    this.pendingBreak = null;
    this.resolveClamp(att, def, p.chance, true);
  }

  private applyAnkle(att: Body, vic: Body, chance: number) {
    if ((this.cfg?.mode === "park" && this.demonPhase !== "live") || !att.hasBall) return;
    if (vic.clamping) {
      this.resolveClamp(att, vic, chance, this.time - vic.clampAt <= 0.05);
      return;
    }
    if (Math.random() > chance) {
      if (att.side === "player") this.addStyle(4);
      return;
    }
    vic.stumble = 0.9;
    vic.act = null;
    vic.metering = false;
    this.bumpSwag(att, att.side === "player" && this.has("ankles") ? 16 : 11);
    this.bumpSwag(vic, -12);
    if (att.side === "player") {
      this.ankles += 1;
      this.addStyle(36, "ANKLE BREAKER");
      this.say("ankle");
      this.ev({ t: "sfx", id: "ankle" });
      this.ev({ t: "fx", kind: "ankle", x: vic.x, y: 0.45, z: vic.z });
      this.ev({ t: "shake", n: 0.35 });
    } else {
      this.bumpSwag(this.player, -12);
      this.float("CROSSED", false);
      this.say("ankle");
      this.combo = 0;
    }
  }

  private resolveClamp(att: Body, def: Body, chance: number, perfect: boolean) {
    def.stumble = 0;
    def.act = null;
    def.metering = false;
    const you = def.side === "player";
    const roll = Math.random();
    if (roll >= chance) {
      if (perfect) {
        this.ev({ t: "fx", kind: "read", x: def.x, y: 1.2, z: def.z });
        this.ev({ t: "sfx", id: "snap" });
        if (you) {
          this.float("READ", true);
          this.addStyle(8);
        }
      } else this.ev({ t: "fx", kind: "clamp", x: def.x, y: 0.85, z: def.z });
      if (att.side === "player" && !you) this.addStyle(4);
      return;
    }
    const u = roll / Math.max(0.001, chance);
    if (perfect && u < 0.1) this.lockBall(att, def);
    else this.popLoose(att, def, perfect && u < 0.45 ? "PICKED CLEAN" : "CLAMPED", perfect && u < 0.45);
  }

  private popLoose(att: Body, def: Body, label: string, roar: boolean) {
    const nx = att.x - def.x;
    const nz = att.z - def.z;
    const l = len(nx, nz) || 1;
    att.hasBall = false;
    def.hasBall = false;
    att.stumble = roar ? 0.95 : 0.78;
    att.metering = false;
    att.act = null;
    att.anim = "stumble";
    att.vx = (nx / l) * (roar ? 3.2 : 4.4);
    att.vz = (nz / l) * (roar ? 3.2 : 4.4);
    this.ball.mode = "loose";
    this.ball.x = att.x + (nx / l) * 0.35;
    this.ball.y = 0.95;
    this.ball.z = att.z + (nz / l) * 0.35;
    this.ball.vx = (nx / l) * 5.6 + (Math.random() - 0.5) * 1.6;
    this.ball.vy = roar ? 4.1 : 3.3;
    this.ball.vz = (nz / l) * 5.6 + (Math.random() - 0.5) * 1.6;
    this.ball.hold = null;
    this.ball.scored = false;
    this.ball.noScore = false;
    this.ball.shooter = null;
    this.shotClock = Math.max(4, this.shotClock - (roar ? 2 : 1.5));
    this.clockHeat = 2;
    this.bumpSwag(def, roar ? 12 : 8);
    this.bumpSwag(att, roar ? -12 : -8);
    this.ev({ t: "fx", kind: roar ? "picked" : "clamp", x: this.ball.x, y: 0.9, z: this.ball.z });
    this.ev({ t: "sfx", id: roar ? "cheer" : "snap" });
    if (roar) {
      this.ev({ t: "shake", n: 0.34 });
      this.react = 0.55;
    }
    const you = def.side === "player";
    if (you) {
      this.float(label, true);
      this.addStyle(roar ? 36 : 18);
      this.say(roar ? "picked" : "clamp");
    } else {
      this.float(label, false);
      this.combo = 0;
      this.bumpSwag(this.player, roar ? -10 : -6);
      this.say(roar ? "picked" : "clamp");
    }
  }

  private lockBall(att: Body, def: Body) {
    att.hasBall = false;
    att.stumble = 1.05;
    att.metering = false;
    att.act = null;
    att.anim = "stumble";
    def.hasBall = true;
    this.releaseClamp(def);
    this.ball.mode = "carry";
    this.ball.hold = null;
    this.ball.scored = false;
    this.ball.noScore = false;
    this.shotClock = 16;
    this.bumpSwag(def, 14);
    this.bumpSwag(att, -14);
    this.lookLock = 0.72;
    this.lookX = def.x;
    this.lookZ = def.z;
    this.react = 0.7;
    this.ev({ t: "fx", kind: "locked", x: def.x, y: 1.15, z: def.z });
    this.ev({ t: "sfx", id: "snap" });
    this.ev({ t: "sfx", id: "cheer" });
    this.ev({ t: "sfx", id: "steal" });
    this.ev({ t: "slow", n: 0.62 });
    this.ev({ t: "shake", n: 0.48 });
    this.ev({ t: "stop", n: 0.045 });
    const you = def.side === "player";
    if (you) {
      this.steals += 1;
      this.float("LOCKED", true);
      this.addStyle(52);
      this.say("locked");
    } else {
      this.float("LOCKED", false);
      this.combo = 0;
      this.bumpSwag(this.player, -10);
      this.say("locked");
    }
  }

  private resolveDunk(att: Body, kind: string) {
    const def = this.other(att);
    const soft = kind === "dunk" || kind === "alley" || kind === "glassdunk";
    const near = len(def.x - RIM.x, def.z - RIM.z) < (soft ? 2.55 : 2) && def.z > RIM.z - 0.35 && this.cfg?.mode !== "park";
    const jumping = def.act?.kind === "block" || def.act?.kind === "goaltend" || def.lift > 0.4;
    let blocked = false;
    if (near && (jumping || def.goaltend > 0 || (def.arch === "lock" && Math.random() < (soft ? 0.38 : 0.25)))) {
      const atk = att.finish * this.smother(att) + (kind === "poster" ? 24 : 0) + (kind === "crown" ? 34 : 0) + (kind === "ascension" ? 12 : 0);
      const dfn = def.defense + (jumping ? (soft ? 28 : 18) : 0);
      const bias = soft ? 0.98 : 0.8;
      blocked = def.goaltend > 0 || Math.random() < Math.min(0.8, (dfn / (atk + dfn)) * bias);
    }
    if (blocked) {
      att.hasBall = false;
      this.ball.mode = "shot";
      this.ball.noScore = def.goaltend > 0;
      this.ball.scored = false;
      this.ball.green = false;
      this.ball.x = RIM.x;
      this.ball.y = 3.3;
      this.ball.z = RIM.z + 0.45;
      this.ball.vx = (Math.random() * 2 - 1) * 3.5;
      this.ball.vy = 6.5;
      this.ball.vz = 3.2;
      this.ball.shooter = att.side;
      this.ball.live = 0;
      if (def.goaltend > 0) {
        def.goaltend = 0;
        this.ball.noScore = true;
      }
      if (att.side === "player") {
        this.combo = 0;
        this.bumpSwag(att, -6);
        this.float(def.goaltend > 0 || this.ball.noScore ? "GOAL TEND" : "REJECTED", false);
        this.say(this.ball.noScore ? "goaltend" : near && def.arch === "lock" ? "nofly" : "block");
        if (this.rival.id === "light") this.booth.silenceThen("lastlight");
      } else {
        this.blocks += 1;
        this.addStyle(40, "SWAT");
        this.bumpSwag(this.player, 10);
        this.say("block");
        this.ev({ t: "shake", n: 0.4 });
      }
      this.ev({ t: "sfx", id: "block" });
      this.ev({ t: "fx", kind: "block", x: RIM.x, y: 3.1, z: RIM.z });
      return;
    }
    const contact = near;
    if (att.side === "player") {
      if (contact) this.posters += 1;
      this.dunks += 1;
      if (this.has("child")) this.addStyle(20);
      const showName = ["WINDMILL", "360", "TOMAHAWK", "CRADLE"][att.act?.style ?? 0] ?? "SHOW";
      this.addStyle(contact ? 70 : kind === "alley" || kind === "glassdunk" || kind === "flip" || kind === "show" ? 62 : 48, contact || kind === "poster" ? "POSTER" : kind === "alley" ? "ALLEY OOP" : kind === "flip" ? "FLIP" : kind === "glassdunk" ? "OFF THE GLASS" : kind === "show" ? showName : kind === "crown" ? "CROWN" : "DUNK");
      this.ev({ t: "shake", n: kind === "crown" ? 1.05 : 0.82 });
      if (kind === "poster" || kind === "crown" || contact) this.ev({ t: "stop", n: 0.05 });
      this.ev({ t: "sfx", id: "dunk" });
      this.ev({ t: "sfx", id: "cheer" });
    }
    this.score(att.side, 2, true, contact || kind === "poster" ? "poster" : kind === "alley" ? "dunk" : kind === "crown" ? "crown" : "dunk");
    if (kind === "crown") this.react = 0.8;
  }

  private attemptSteal(att: Body, vic: Body, tax: boolean) {
    if (att.clamping) this.releaseClamp(att);
    const d = len(att.x - vic.x, att.z - vic.z);
    const reach = 1.48 + (att.buff > 0 ? 0.4 : 0) + (att.prophet > 0 ? 0.22 : 0);
    this.beginAct(att, "steal", 0.3);
    if (d > reach || !this.dribbleLow && Math.random() < 0.55) {
      att.stumble = Math.max(att.stumble, 0.22);
      return;
    }
    let chance = 0.34 + (att.defense - vic.handles * this.smother(vic)) * 0.004 + (this.dribbleLow ? 0.22 : 0);
    if (tax) chance += 0.12;
    if (att.prophet > 0) chance += 0.12;
    if (Math.random() > clamp(chance, 0.08, 0.82)) {
      att.stumble = Math.max(att.stumble, 0.25);
      return;
    }
    vic.hasBall = false;
    vic.stumble = 0.5;
    vic.metering = false;
    att.hasBall = true;
    this.ball.mode = "carry";
    this.shotClock = 16;
    if (tax) vic.stamina = Math.max(0, vic.stamina - 28);
    this.bumpSwag(att, 8);
    this.bumpSwag(vic, -8);
    if (this.demonPhase === "live") {
      if (att.side === "player") {
        this.steals += 1;
        this.addStyle(26, "STEAL");
        this.say("steal");
      } else {
        this.float("PICKED", false);
        this.say("steal");
      }
      this.ev({ t: "sfx", id: "steal" });
      this.demonChange(att.side);
      return;
    }
    if (att.side === "player") {
      this.steals += 1;
      this.addStyle(tax ? 34 : 26, tax ? "PROPERTY TAX" : "STEAL");
      this.say(tax ? "tax" : "steal");
      this.combo = 0;
    } else {
      this.float("PICKED", false);
      this.say("steal");
      this.combo = 0;
      this.bumpSwag(this.player, -6);
    }
    this.ev({ t: "sfx", id: "steal" });
  }

  private tickDemon(dt: number) {
    if (this.roam || this.phase !== "live") return;
    const c = this.cpu;
    if (this.demonPhase === "away") {
      if (this.player.x > COURT.maxX + 0.5) {
        this.demonWait = 2;
        return;
      }
      this.demonWait -= dt;
      if (this.demonWait > 0) return;
      if (this.ball.mode === "shot" || this.player.metering || this.player.act) {
        this.demonWait = 1.1;
        return;
      }
      this.demonPhase = "walkin";
      this.rival = rivalById("demon");
      this.cpu.arch = this.rival.arch;
      this.cpu.handles = this.rival.handles;
      this.cpu.shoot = this.rival.shoot;
      this.cpu.finish = this.rival.finish;
      this.cpu.defense = this.rival.defense;
      this.cpu.stamina = 100;
      this.cpu.swagger = 70;
      this.cpu.hasBall = false;
      this.cpu.act = null;
      this.cpu.x = COURT.maxX - 0.25;
      this.cpu.z = 8.2;
      this.cpu.vx = this.cpu.vz = 0;
      this.ev({ t: "demon" });
      return;
    }
    if (this.demonPhase === "walkin") {
      const tx = clamp(this.player.x + 1.35, COURT.minX + 0.4, COURT.maxX - 0.4);
      const tz = clamp(this.player.z + 0.2, 2.2, 11.4);
      this.driveTo(c, tx, tz, true, dt);
      if (len(c.x - tx, c.z - tz) < 0.55) {
        this.demonPhase = "live";
        this.demonPoss = 0;
        this.demonSpot = null;
        c.vx = c.vz = 0;
        this.ev({ t: "bark", who: "BLACKTOP DEMON", text: "Show me what you've got. Three possessions." });
      }
      return;
    }
    if (this.demonPhase === "walkout") {
      if (c.hasBall) this.give("player");
      this.driveTo(c, COURT.maxX - 0.15, 11.2, true, dt);
      if (c.x > COURT.maxX - 0.45) {
        c.x = 40;
        c.z = 40;
        c.vx = c.vz = 0;
        c.hasBall = false;
        this.demonPhase = "away";
        this.demonPoss = 0;
        this.demonSpot = null;
        this.demonWait = 24 + Math.random() * 12;
      }
    }
  }

  private demonChange(next: Side) {
    if (this.demonPhase !== "live") return;
    this.demonPoss += 1;
    this.demonSpot = null;
    this.cpu.metering = false;
    this.player.metering = false;
    if (this.demonPoss >= 3) {
      this.demonPhase = "walkout";
      this.float("THAT'S THREE", true);
      this.ev({ t: "bark", who: "BLACKTOP DEMON", text: "That's three. Don't get comfortable." });
      this.give("player");
      return;
    }
    this.give(next);
    this.shotClock = 16;
    const left = 3 - this.demonPoss;
    this.float(left === 1 ? "ONE LEFT" : `${left} LEFT`, true);
  }

  private pickDemonSpot() {
    const spots = [
      { x: 0, z: 9.4 },
      { x: -3.5, z: 7.6 },
      { x: 3.5, z: 7.6 },
      { x: -5.2, z: 2.6 },
      { x: 5.2, z: 2.6 },
      { x: -1.5, z: 4.5 },
      { x: 1.7, z: 4.3 },
      { x: 0.1, z: 2.25 },
    ];
    return spots[Math.floor(Math.random() * spots.length)];
  }

  private demonChoose(c: Body, d: number, open: boolean, gap: number) {
    const roll = Math.random();
    if (d <= 3.7 && c.stamina > 22 && (open || roll < 0.38)) {
      if (roll < 0.58 && this.spend(c, 20)) this.beginDunk(c, "dunk");
      else this.startMeter(c, false);
      this.demonSpot = null;
      return;
    }
    if (!open && gap < 1.9 && c.stamina > 12 && roll < 0.58) {
      const kind = roll < 0.16 ? "crossover" : roll < 0.3 ? "hesitation" : roll < 0.42 ? "euro" : "behind";
      c.stamina -= 10;
      this.beginMove(c, kind, kind === "crossover" ? 0.74 : 0.55);
      this.demonSpot = { x: clamp(c.x + (Math.random() - 0.5) * 2.4, -5.4, 5.4), z: clamp(c.z - 1.5, 1.8, 10) };
      return;
    }
    if (d > 3.3 && d < 6.7 && c.stamina > 8 && (open || roll < 0.46)) {
      if (!open && roll < 0.2) {
        c.stamina -= 8;
        this.beginMove(c, "stepback", 0.4);
        return;
      }
      this.startMeter(c, false);
      this.demonSpot = null;
      return;
    }
    if (open && d >= 6.1 && d < 11.5 && c.stamina > 8 && roll < 0.74) {
      this.startMeter(c, false);
      this.demonSpot = null;
      return;
    }
    this.demonSpot = this.pickDemonSpot();
  }

  private demonOffense(dt: number) {
    const c = this.cpu;
    const p = this.player;
    const d = distRim(c);
    const gap = len(c.x - p.x, c.z - p.z);
    const open = gap > 2.3 || p.stumble > 0.2;
    if (!this.demonSpot) this.demonSpot = this.pickDemonSpot();
    const spot = this.demonSpot;
    const arrived = len(c.x - spot.x, c.z - spot.z) < 0.75;
    if (c.brain <= 0 && !c.act && (arrived || (open && d < 3.5))) {
      c.brain = 0.38 + Math.random() * 0.28;
      this.demonChoose(c, d, open, gap);
    }
    if (!c.act && !c.metering && this.demonSpot) this.driveTo(c, this.demonSpot.x, this.demonSpot.z, d > 4, dt);
  }

  private cpuAI(dt: number) {
    const c = this.cpu;
    const p = this.player;
    if (c.act && this.dunking(c)) return;
    if (c.metering) {
      c.meter += dt;
      const v = meterValue(c.meter);
      const prev = meterValue(Math.max(0, c.meter - dt));
      if ((v >= this.cpuWant && prev < this.cpuWant) || c.meter > 1.05) this.release(c, false);
      this.driveTo(c, RIM.x, RIM.z + 1.2, false, dt);
      return;
    }
    if (c.stumble > 0) return;
    const bodyGuard =
      !c.hasBall &&
      (this.ball.mode === "booth" ||
        (this.ball.mode === "pass" && this.ball.lob !== "mate" && this.ball.lob !== "wing" && this.ball.lob !== "pulp") ||
        this.ball.mode === "glass" ||
        p.act?.kind === "alley" ||
        p.act?.kind === "glassdunk");
    if (bodyGuard) {
      const dx = RIM.x - p.x;
      const dz = RIM.z - p.z;
      const l = len(dx, dz) || 1;
      const gap = 1.55;
      const far = len(c.x - p.x, c.z - p.z) > 3.4;
      this.driveTo(c, p.x + (dx / l) * gap, p.z + (dz / l) * gap, far, dt);
      if (p.act?.kind === "alley" && c.blockCd <= 0 && len(c.x - RIM.x, c.z - RIM.z) < 2.75) this.useBlock(true);
      return;
    }
    if (!c.hasBall && this.ball.mode === "loose") {
      if (c.clamping) this.releaseClamp(c);
      this.driveTo(c, this.ball.x, this.ball.z, true, dt);
      return;
    }
    if (c.hasBall) {
      if (c.clamping) this.releaseClamp(c);
      this.cpuClampRolled = false;
      if (this.rival.id === "demon") {
        this.demonOffense(dt);
        return;
      }
      const d = distRim(c);
      const guard = this.cfg?.mode === "squad" ? this.nearestGuard(c.x, c.z) : len(c.x - p.x, c.z - p.z);
      const mateTight = this.cfg?.mode === "squad" && len(c.x - this.mateX, c.z - this.mateZ) < 2.45;
      const open = guard > 2.45 || (p.stumble > 0.2 && !mateTight);
      if (c.brain <= 0) {
        c.brain = 0.34;
        const forceShot = this.cfg?.story?.goal === "blocks" && d > 3.2 && d < 9.5;
        if (forceShot) this.startMeter(c, false);
        else if (d <= 3.9 && c.stamina > 30 && (open || c.arch === "slasher" || c.arch === "show")) {
          if (this.spend(c, 26)) this.beginDunk(c, "dunk");
        } else if (open && d > 3.8 && d < (c.arch === "shooter" ? 11 : 8.5) && c.stamina > 8) {
          if (c.arch !== "lock" || d > 6) this.startMeter(c, false);
        } else if (!open && guard < 1.85 && c.stamina > 14 && Math.random() < 0.55) {
          const kind = c.arch === "general" ? "euro" : c.arch === "show" ? "behind" : "crossover";
          c.stamina -= 12;
          this.beginMove(c, kind, 0.62);
        }
      }
      if (!c.act) this.driveTo(c, RIM.x + (c.arch === "slasher" ? 0 : 0.4), RIM.z + 1.15, d > 3, dt);
      return;
    }
    if (p.hasBall) {
      this.cpuThinkClamp(dt);
      const drill = this.rival.id === "demon";
      const sag = drill ? (this.threes > this.dunks + 1 ? 0.4 : this.dunks > this.threes ? -0.28 : 0) : 0;
      const dx = RIM.x - p.x;
      const dz = RIM.z - p.z;
      const l = len(dx, dz) || 1;
      const gap = drill ? 2.05 + sag : p.prophet > 0 ? 1.15 : 1.62;
      const tx = p.x + (dx / l) * gap;
      const tz = p.z + (dz / l) * gap;
      const far = len(c.x - p.x, c.z - p.z) > 3.2;
      this.driveTo(c, tx, tz, far, dt);
      if (c.brain <= 0) {
        c.brain = drill ? 0.55 : 0.4;
        const close = len(c.x - p.x, c.z - p.z);
        const reach = drill ? Math.random() < 0.28 && close < 1.32 : this.dribbleLow && close < 1.55;
        if (c.stealCd <= 0 && reach) {
          c.stealCd = drill ? 1.6 : 1.15;
          this.attemptSteal(c, p, false);
        }
      }
      if ((p.metering || this.ball.mode === "shot") && c.blockCd <= 0 && len(c.x - p.x, c.z - p.z) < 2.6) {
        this.useBlock(true);
      }
      const finishing = p.act?.kind === "dunk" || p.act?.kind === "alley" || p.act?.kind === "glassdunk";
      if (finishing && c.blockCd <= 0 && len(c.x - RIM.x, c.z - RIM.z) < 2.9) this.useBlock(true);
    }
    void dt;
  }

  private cpuThinkClamp(dt: number) {
    const c = this.cpu;
    const p = this.player;
    if (!p.hasBall || this.ball.mode !== "carry") {
      if (c.clamping) this.releaseClamp(c);
      this.cpuClampRolled = false;
      return;
    }
    const tier = c.defense >= 80 || (c.arch === "lock" && c.defense >= 72) ? 0.7 : c.defense >= 58 ? 0.35 : 0.1;
    const confidence = tier >= 0.7 ? 46 : tier >= 0.35 ? 64 : 80;
    const threat = p.handles > confidence;
    const kind = p.act?.kind ?? "";
    const move = kind === "crossover" || kind === "behind" || kind === "euro" || kind === "spin" || kind === "hesitation" || kind === "border" || kind === "heezy" || kind === "slip";
    if (move && !this.cpuClampRolled) {
      this.cpuClampRolled = true;
      const impact = kind === "spin" ? 0.4 : kind === "heezy" ? 0.3 : kind === "slip" || kind === "euro" ? 0.26 : kind === "behind" ? 0.22 : kind === "border" ? 0.16 : 0.14;
      const lead = tier >= 0.7 ? 0.06 : tier >= 0.35 ? 0.11 : 0.22;
      this.cpuClampDelay = threat && Math.random() < tier ? Math.max(0, impact - lead) : -1;
    }
    if (!move) {
      this.cpuClampRolled = false;
      this.cpuClampDelay = -1;
    } else if (this.cpuClampDelay >= 0 && (p.act?.t ?? 0) >= this.cpuClampDelay) {
      this.setClamp(c, true);
      this.cpuClampDelay = -1;
    }
    if (!move && threat && !c.clamping && c.stamina > 52 && Math.random() < tier * 0.22 * dt) this.setClamp(c, true);
    if (c.clamping && !move && c.clampAge > (tier >= 0.7 ? 0.6 : 1.05)) this.releaseClamp(c);
  }

  private stepBall(dt: number) {
    const b = this.ball;
    if (b.mode === "carry") {
      if (this.wingBall) {
        const fx = -Math.sin(this.wingYaw);
        const fz = -Math.cos(this.wingYaw);
        const bob = Math.abs(Math.sin(this.time * 7.5));
        b.x = this.wingX + fx * 0.38;
        b.z = this.wingZ + fz * 0.38;
        b.y = 0.92 + bob * 0.42;
        this.dribbleLow = bob < 0.2;
        return;
      }
      const owner = this.player.hasBall ? this.player : this.cpu.hasBall ? this.cpu : null;
      if (!owner) {
        b.mode = "loose";
        return;
      }
      if (owner.act?.kind === "apex") {
        b.x = owner.x - Math.sin(owner.yaw) * 0.2;
        b.z = owner.z - Math.cos(owner.yaw) * 0.2;
        b.y = owner.lift + 2.05;
        this.dribbleLow = false;
        return;
      }
      if (owner.act?.kind === "heezy") {
        const vic = owner.side === "player" ? this.cpu : this.player;
        const u = clamp(owner.act.t / (owner.act.dur || 0.78), 0, 1);
        const out = u < 0.42 ? u / 0.42 : Math.max(0, 1 - (u - 0.42) / 0.48);
        const hx = owner.x + Math.cos(owner.yaw) * 0.36;
        const hz = owner.z - Math.sin(owner.yaw) * 0.36;
        const near = len(owner.x - vic.x, owner.z - vic.z) < 2.15;
        const fx = -Math.sin(vic.yaw);
        const fz = -Math.cos(vic.yaw);
        const tx = near ? vic.x + fx * 0.32 : owner.x - Math.sin(owner.yaw) * 0.85;
        const tz = near ? vic.z + fz * 0.32 : owner.z - Math.cos(owner.yaw) * 0.85;
        b.x = hx + (tx - hx) * out;
        b.z = hz + (tz - hz) * out;
        b.y = 0.9 + out * (near ? 0.95 : 0.4);
        this.dribbleLow = false;
        return;
      }
      if (owner.act?.kind === "slip" && owner.act.t < 0.55) {
        const c = carry(owner, this.time);
        b.x = c.x;
        b.y = 0.32;
        b.z = c.z;
        this.dribbleLow = true;
        return;
      }
      const c = carry(owner, this.time);
      b.x = c.x;
      b.y = c.y;
      b.z = c.z;
      if (c.low && !this.dribbleLow && this.time - this.lastBounce > 0.08) {
        this.lastBounce = this.time;
        this.ev({ t: "sfx", id: "dribble" });
      }
      this.dribbleLow = c.low;
      return;
    }
    if (b.mode === "net") {
      b.x = RIM.x;
      b.y = 2.72;
      b.z = RIM.z;
      if (this.cfg?.mode === "park" || this.roam || (this.cfg?.mode === "squad" && this.cfg.squad === "shoot")) {
        this.returnT -= dt;
        if (this.returnT <= 0) this.give("player");
      }
      return;
    }
    if (b.mode === "glass") {
      b.passT += dt;
      const t = b.passT;
      const self = b.lob === "self";
      if (self) {
        const paintZ = 2.6;
        if (t < 0.4) {
          const u = t / 0.4;
          const e = u * u * (3 - 2 * u);
          b.x = b.px + (0 - b.px) * e;
          b.z = b.pz + (-2.05 - b.pz) * e;
          b.y = b.py + (3.35 - b.py) * e + Math.sin(u * Math.PI) * 0.5;
        } else if (t < 0.72) {
          const u = (t - 0.4) / 0.32;
          const e = u * u;
          b.x = 0;
          b.z = -2.05 + (paintZ + 2.05) * e;
          b.y = 3.2 + (0.2 - 3.2) * e;
        } else {
          const u = clamp((t - 0.72) / 0.9, 0, 1);
          const up = Math.sin(Math.min(1, u) * Math.PI);
          b.x = 0;
          b.z = paintZ;
          b.y = 0.2 + up * 3.45;
          if (u >= 1 && this.player.act?.kind !== "glassdunk") {
            b.mode = "loose";
            b.vy = 1.2;
            b.vx = 0;
            b.vz = 0.3;
            this.float("TOO LATE", false);
          }
        }
      } else if (t < 0.48) {
        const u = t / 0.48;
        const e = u * u * (3 - 2 * u);
        b.x = b.px + (0 - b.px) * e;
        b.z = b.pz + (1.02 - b.pz) * e;
        b.y = b.py + (3.2 - b.py) * e + Math.sin(u * Math.PI) * 0.35;
      } else {
        const u = clamp((t - 0.48) / 1.05, 0, 1);
        const e = u * u * (3 - 2 * u);
        b.x = 0;
        b.z = 1.02 + (RIM.z + 1.2 - 1.02) * e;
        b.y = 3.15 + Math.sin(Math.min(1, u) * Math.PI) * 0.45;
        if (u >= 1 && this.player.act?.kind !== "glassdunk") {
          b.mode = "loose";
          b.vx = 0;
          b.vy = 1.2;
          b.vz = 1.6;
          this.float("TOO LATE", false);
        }
      }
      return;
    }
    if (b.mode === "pass") {
      const dur = b.lob === "oop" ? 0.4 : 0.62;
      b.passT += dt / dur;
      const u = clamp(b.passT, 0, 1);
      const ease = u * u * (3 - 2 * u);
      if (b.lob === "back") {
        b.tx = this.player.x;
        b.tz = this.player.z;
      }
      if (b.lob === "mate") {
        b.tx = this.mateX;
        b.tz = this.mateZ;
      }
      if (b.lob === "pulp") {
        b.tx = this.cpu.x;
        b.tz = this.cpu.z;
      }
      b.x = b.px + (b.tx - b.px) * ease;
      b.z = b.pz + (b.tz - b.pz) * ease;
      if (b.lob === "oop") {
        const y0 = Math.max(b.py, 1.2);
        const y1 = RIM.y + 0.02;
        b.y = y0 + (y1 - y0) * ease + Math.sin(u * Math.PI) * 0.42;
      } else {
        b.y = Math.max(b.py, 1.1) + Math.sin(u * Math.PI) * 2.35;
      }
      if (u >= 1) {
        if (b.lob === "mate") {
          this.swapSquad();
          this.give("player");
          this.player.step = 0.85;
          this.player.anim = "catch";
          this.player.follow = 0.28;
          this.ev({ t: "sfx", id: "pass" });
          return;
        }
        if (b.lob === "wing") {
          this.wingBall = true;
          this.wingHold = 0;
          this.ball.mode = "carry";
          this.ball.lob = "out";
          this.player.hasBall = false;
          this.cpu.hasBall = false;
          this.wingAnim = "catch";
          this.wingPose = 0.28;
          this.wingAnimT = 0;
          return;
        }
        if (b.lob === "pulp") {
          this.wingBall = false;
          this.give("cpu");
          this.cpu.anim = "catch";
          this.cpu.follow = 0.28;
          this.ev({ t: "sfx", id: "pass" });
          return;
        }
        if (b.lob === "oop") {
          b.mode = "shot";
          b.lob = "out";
          b.noScore = true;
          b.green = false;
          b.scored = false;
          b.vx = b.vy = b.vz = 0;
          b.x = RIM.x;
          b.z = RIM.z + 0.06;
          b.y = RIM.y + 0.02;
          this.ev({ t: "sfx", id: "pass" });
          return;
        }
        if (b.lob === "out" && b.hold) {
          b.mode = "booth";
          b.x = BOOTH[b.hold].x;
          b.y = 1.35;
          b.z = BOOTH[b.hold].z;
          b.vx = b.vy = b.vz = 0;
          return;
        }
        this.give("player");
        this.player.step = 0.85;
        this.player.anim = "catch";
        this.player.follow = 0.28;
        this.addStyle(8, "DISH");
        this.ev({ t: "sfx", id: "pass" });
      }
      return;
    }
    if (b.mode === "booth") {
      const h = b.hold ?? "juice";
      b.x = BOOTH[h].x + Math.sin(this.time * 2) * 0.04;
      b.y = 1.32 + Math.sin(this.time * 3) * 0.05;
      b.z = BOOTH[h].z;
      return;
    }
    if (
      b.mode === "shot" &&
      b.noScore &&
      b.vx === 0 &&
      b.vy === 0 &&
      b.vz === 0 &&
      (this.dunking(this.player) || this.dunking(this.cpu))
    ) {
      return;
    }
    const prev = { x: b.x, y: b.y, z: b.z };
    b.vy += G * dt;
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.z += b.vz * dt;
    b.live += dt;
    if (b.mode === "shot" && b.green && !b.noScore && b.vy < 0 && b.y > RIM.y) {
      const d = Math.hypot(b.x - RIM.x, b.z - RIM.z);
      if (d < 1.6) {
        const tHit = Math.max(0.045, (b.y - RIM.y) / Math.max(1.2, -b.vy));
        b.vx = (RIM.x - b.x) / tHit;
        b.vz = (RIM.z + 0.02 - b.z) / tHit;
      }
    }
    this.maybeBlockShot();
    if (b.mode === "shot" && b.points === 1 && b.green && !b.scored && !b.noScore && b.vy < 0 && b.y > RIM.y && b.y < RIM.y + 0.55) {
      const d = Math.hypot(b.x - RIM.x, b.z - RIM.z);
      if (d < 1.2 && b.z > 1.02) {
        b.x = RIM.x;
        b.z = RIM.z + 0.05;
        b.vx *= 0.12;
        b.vz *= 0.12;
      }
    }
    if (b.mode === "shot" && !b.scored && !b.noScore) {
      const hit = rimCross(prev, b);
      if (hit === "in") {
        this.onMake();
        return;
      }
      if (hit === "rim") {
        b.vx += (b.x - RIM.x) * 6;
        b.vz += (b.z - RIM.z) * 6;
        b.vy = Math.abs(b.vy) * 0.45;
        b.green = false;
        this.ev({ t: "sfx", id: "rim" });
        b.spun = 1;
      }
    }
    const BZ = 1.02;
    const inCylinder = Math.hypot(b.x - RIM.x, b.z - RIM.z) < 0.28 && b.y < RIM.y + 0.35;
    if (!inCylinder && (prev.z - BZ) * (b.z - BZ) < 0) {
      const t = (prev.z - BZ) / (prev.z - b.z || 1);
      const x = prev.x + (b.x - prev.x) * t;
      const y = prev.y + (b.y - prev.y) * t;
      if (Math.abs(x) < 0.9 && y > 2.3 && y < 3.95) {
        b.z = BZ + 0.2;
        b.vz = Math.abs(b.vz) * 0.62;
        b.vy *= 0.9;
        b.vx += b.spun * 0.8;
        this.ev({ t: "sfx", id: "board" });
        b.green = false;
      }
    }
    if (b.y < 0.16) {
      b.y = 0.16;
      if (b.vy < -1.4) {
        b.vy = -b.vy * 0.5;
        b.vx *= 0.7;
        b.vz *= 0.7;
        this.ev({ t: "sfx", id: "dribble" });
      } else {
        b.vy = 0;
        b.vx *= 0.8;
        b.vz *= 0.8;
        if (b.mode === "shot") this.onMiss(prev);
        b.fade = false;
        if (!b.scored) b.mode = "loose";
      }
    }
    if (b.x < -7.8 || b.x > 7.8 || b.z > 14.2 || b.z < -0.25) {
      if (!b.scored) this.onMiss(prev, true);
    }
    if (b.mode === "loose") this.pickup();
    if (b.live > 6 && (b.mode === "shot" || b.mode === "loose")) {
      const side: Side = b.shooter === "player" ? "cpu" : "player";
      this.phase = "celebrate";
      this.celeb = 0.4;
      this.lastScorer = side;
    }
  }

  private maybeBlockShot() {
    if (this.ball.mode !== "shot" || this.ball.scored) return;
    const boothShot = this.ball.points === 1;
    if (this.cfg?.mode === "park" && this.demonPhase !== "live" && !boothShot) return;
    const shooter = this.ball.shooter === "cpu" ? this.cpu : this.player;
    const def = boothShot ? this.player : this.other(shooter);
    const youAreShooter = !boothShot && shooter.side === "player";
    const jumping = (def.act?.kind === "block" || def.act?.kind === "goaltend" || def.act?.kind === "apex") && def.lift > (def.act?.kind === "apex" ? 0.85 : 0.35);
    if (!jumping && def.goaltend <= 0) return;
    const apex = def.act?.kind === "apex";
    const d = Math.hypot(def.x - this.ball.x, def.z - this.ball.z);
    let reach = (apex ? 1.9 : 1.15) + (def.buff > 0 ? 0.35 : 0);
    if (def.lowJump) reach *= 0.72;
    if (this.ball.fade) reach *= 0.55;
    if (def.side === "player" && this.has("reject")) reach += 0.4;
    const nearRim = Math.hypot(this.ball.x - RIM.x, this.ball.z - RIM.z) < 1.4 && this.ball.y > 2.4;
    if (def.goaltend > 0 && nearRim && this.ball.vy < 0) {
      def.goaltend = 0;
      this.ball.noScore = true;
      this.ball.green = false;
      this.ball.vy = 5;
      this.ball.vz = 2.5;
      this.ball.vx = (def.x > 0 ? -1 : 1) * 2;
      if (youAreShooter) {
        this.float("GOAL TEND", false);
        this.say("goaltend");
        this.combo = 0;
        if (this.rival.id === "light") this.booth.silenceThen("lastlight");
      } else {
        this.blocks += 1;
        this.addStyle(boothShot ? 40 : 64, boothShot ? "NO YOU DON'T" : "ANYWAY");
        this.say("goaltend");
        this.ev({ t: "shake", n: 0.7 });
        if (!boothShot) this.booth.silenceThen("mythic_after");
      }
      this.ev({ t: "sfx", id: "board" });
      this.ev({ t: "sfx", id: "cheer" });
      return;
    }
    if (jumping && d < reach && this.ball.y > (apex ? 2.15 : 1.7) && this.ball.y < (apex ? 4.55 : 3.4)) {
      if (apex) {
        this.catchShot(def, youAreShooter);
        return;
      }
      this.ball.green = false;
      this.ball.vy = 5.5;
      this.ball.vx += (this.ball.x - def.x) * 3;
      this.ball.vz += 2;
      if (youAreShooter) {
        this.float(apex ? "APEX" : "SWAT", false);
        this.say("block");
      } else {
        this.blocks += 1;
        this.addStyle(apex ? 48 : 36, apex ? "APEX" : "SWAT");
        if (def.side === "player" && this.has("reject")) {
          this.ball.vy += 2.6;
          this.ball.vx *= 1.45;
          this.addStyle(12);
        }
        this.say("block");
        this.bumpSwag(this.player, 8);
      }
      this.ev({ t: "sfx", id: "swat" });
      this.ev({ t: "fx", kind: "swat", x: this.ball.x, y: this.ball.y, z: this.ball.z });
    }
  }

  private catchShot(def: Body, youAreShooter: boolean) {
    const shooter = this.ball.shooter === "cpu" ? this.cpu : this.player;
    shooter.hasBall = false;
    shooter.metering = false;
    def.hasBall = true;
    this.ball.mode = "carry";
    this.ball.shooter = null;
    this.ball.scored = false;
    this.ball.noScore = false;
    this.ball.green = false;
    this.ball.fade = false;
    this.ball.splash = false;
    this.ball.hold = null;
    this.ball.vx = this.ball.vy = this.ball.vz = 0;
    this.shotClock = 16;
    if (youAreShooter) {
      this.float("CAUGHT", false);
      this.combo = 0;
      this.bumpSwag(this.player, -8);
      this.say("block");
    } else {
      this.blocks += 1;
      this.addStyle(58, "CAUGHT");
      this.float("CAUGHT", true);
      this.bumpSwag(this.player, 10);
      this.say("block");
      this.ev({ t: "shake", n: 0.35 });
    }
    this.ev({ t: "sfx", id: "swish" });
    this.ev({ t: "fx", kind: "read", x: def.x, y: def.lift + 2, z: def.z });
  }

  private onMake() {
    if (this.ball.scored) return;
    this.ball.fade = false;
    this.ball.splash = false;
    const side = this.ball.shooter ?? "player";
    const pts = this.ball.points;
    if (side === "player") {
      if (pts === 1) this.addStyle(16);
      else if (this.ball.green) {
        this.greens += 1;
        this.addStyle(28, "GREEN");
        this.ev({ t: "sfx", id: "green" });
        this.ev({ t: "fx", kind: "green", x: RIM.x, y: RIM.y + 0.2, z: RIM.z });
      }
      if (pts === 3) {
        this.threes += 1;
        this.addStyle(34, "THREE");
      }
      if (pts >= 4) {
        this.bombs += 1;
        this.addStyle(80, "FROM THE LOT");
      }
      this.ev({ t: "sfx", id: "swish" });
      this.ev({ t: "sfx", id: "cheer" });
    }
    this.score(side, pts, false);
  }

  private onMiss(prev: { y: number }, oob = false) {
    if (this.ball.scored || this.ball.shooter == null) return;
    if (this.roam) {
      this.returnT = 0.4;
      this.ball.mode = "net";
      this.ball.scored = true;
      this.ball.shooter = null;
      this.float("OFF", false);
      return;
    }
    const side = this.ball.shooter;
    if (this.demonPhase === "live" && oob) {
      if (side === "player") {
        this.miss += 1;
        this.combo = 0;
        this.parkStreak = 0;
        this.float("OUT", false);
      }
      this.demonChange(side === "player" ? "cpu" : "player");
      return;
    }
    const dist = Math.hypot(prev.y - 0); 
    void dist;
    const air = !oob && this.ball.spun !== 1 && this.ball.live < 2.2 && Math.hypot(this.ball.x - RIM.x, this.ball.z - RIM.z) > 1.3;
    if (side === "player") {
      this.miss += 1;
      this.combo = 0;
      this.bumpSwag(this.player, air ? -10 : -4);
      this.float(air ? "AIRBALL" : oob ? "OUT" : "BRICK", false);
      this.say(air ? "air" : this.ball.points === 2 && this.ball.live < 1.2 ? "layup_miss" : "brick");
      this.ev({ t: "sfx", id: "groan" });
      if (this.cfg?.mode === "park") {
        if (this.demonPhase === "live") {
          this.parkStreak = 0;
          this.ball.mode = "loose";
          this.ball.scored = false;
          return;
        }
        this.parkStreak = 0;
        this.returnT = 0.55;
        this.ball.mode = "net";
        this.ball.scored = true;
      }
    } else if (air || oob) {
      this.say(air ? "air" : "brick");
    }
    this.ball.shooter = this.ball.shooter;
    if (oob && this.cfg?.mode !== "park") {
      const next: Side = side === "player" ? "cpu" : "player";
      this.ball.scored = true;
      this.phase = "celebrate";
      this.celeb = 0.65;
      this.lastScorer = next;
      this.ball.mode = "net";
    }
  }

  private pickup() {
    if (this.ball.y > 1.45) return;
    const sp = len(this.ball.vx, this.ball.vz);
    if (sp > 4.5 && this.ball.y > 0.4) return;
    const dp = len(this.player.x - this.ball.x, this.player.z - this.ball.z);
    const dc = this.cfg?.mode === "park" && this.demonPhase !== "live" ? 99 : len(this.cpu.x - this.ball.x, this.cpu.z - this.ball.z);
    const reach = 1.2;
    if (dp > reach && dc > reach) return;
    const side: Side = dp <= dc ? "player" : "cpu";
    if (this.demonPhase === "live" && this.ball.shooter && this.ball.shooter !== side) {
      this.demonChange(side);
      return;
    }
    this.give(side);
    const floor = this.clockHeat > 0 ? 6 : 8;
    this.shotClock = Math.max(this.shotClock, floor);
    if (side === "player") this.addStyle(8, "BOARD");
    this.say("rebound");
    this.ev({ t: "sfx", id: "dribble" });
  }

  private score(side: Side, pts: number, dunk: boolean, line?: string) {
    if (this.roam) {
      this.ball.scored = true;
      this.ball.mode = "net";
      this.ball.noScore = false;
      this.returnT = 0.35;
      this.float(dunk ? "DUNK" : "BUCKET", true);
      this.ev({ t: "sfx", id: "swish" });
      return;
    }
    if (this.cfg?.mode === "squad" && this.cfg.squad === "shoot") {
      this.ball.scored = true;
      this.ball.mode = "net";
      this.ball.noScore = false;
      this.returnT = 0.45;
      if (side === "player") this.playerScore += pts;
      this.float(dunk ? "DUNK" : `+${pts}`, side === "player");
      this.ev({ t: "sfx", id: dunk ? "dunk" : "swish" });
      return;
    }
    if (this.ball.scored && !dunk) return;
    this.ball.scored = true;
    this.ball.mode = "net";
    this.ball.noScore = false;
    if (side === "player") {
      this.playerScore += pts;
      this.combo += 1;
      this.bestCombo = Math.max(this.bestCombo, this.combo);
      this.bumpSwag(this.player, dunk ? 12 : pts >= 3 ? 8 : 5);
      if (this.combo >= 3) this.float(`X${this.combo}`, true);
      if (this.cfg?.mode === "park") {
        this.parkStreak += 1;
        this.bestPark = Math.max(this.bestPark, this.parkStreak);
        this.float(dunk ? "DUNK" : `+${pts}`, true);
        if (!dunk) this.say(pts >= 4 ? "bomb" : pts === 3 ? "three" : this.ball.green ? "green" : "two");
        else this.say(line ?? "dunk");
        if (this.demonPhase === "live") this.demonChange("cpu");
        else {
          this.returnT = 0.45;
          this.ball.mode = "net";
        }
        return;
      }
    } else {
      this.cpuScore += pts;
      this.combo = 0;
      this.bumpSwag(this.cpu, 6);
      this.bumpSwag(this.player, -3);
      if (this.cfg?.mode === "park" && this.demonPhase === "live") {
        this.float(dunk ? "DEMON" : `DEMON +${pts}`, false);
        this.say(dunk ? "dunk" : pts === 3 ? "three" : "two");
        this.demonChange("player");
        return;
      }
    }
    if (!dunk && side === "player") this.say(pts >= 4 ? "bomb" : pts === 3 ? "three" : this.ball.green ? "green" : "two");
    if (dunk && side === "player") this.say(line ?? "dunk");
    if (side === "cpu") this.say(dunk ? "dunk" : pts === 3 ? "three" : "two");
    this.lastScorer = side;
    this.checkWin();
    if (this.phase !== "over") {
      this.phase = "celebrate";
      this.celeb = dunk ? 1.15 : 0.95;
    }
    this.player.anim = side === "player" ? "celebrate" : "sulk";
    this.cpu.anim = side === "cpu" ? "celebrate" : "sulk";
    this.player.follow = 1;
    this.cpu.follow = 1;
  }

  placeExhibit() {
    this.placeShow();
    this.exhibit = true;
    this.player.hasBall = false;
    this.player.anim = "idle";
    this.ball.mode = "loose";
    this.ball.y = -4;
  }

  placeRoam() {
    this.placeShow();
    this.roam = true;
    this.exhibit = true;
    this.player.hasBall = false;
    this.player.x = 0;
    this.player.z = 6.4;
    this.player.yaw = 0;
    this.player.vx = this.player.vz = 0;
    this.player.lift = 0;
    this.player.anim = "idle";
    this.cpu.hasBall = false;
    this.cpu.x = 40;
    this.cpu.z = 40;
    this.ball.mode = "loose";
    this.ball.y = -6;
    this.hubHoop = false;
    this.cfg = null;
  }

  private checkStory() {
    const s = this.cfg?.story;
    if (!s || this.winner || this.phase !== "live") return;
    if (s.distort) {
      this.player.claim = Math.max(this.player.claim, 0.4);
      if (s.id === "goaltend") this.player.goaltend = Math.max(this.player.goaltend, 0.4);
    }
    if (s.goal === "score") return;
    const got =
      s.goal === "blocks" ? this.blocks : s.goal === "ankles" ? this.ankles : s.goal === "dunks" ? this.dunks : this.threes + this.bombs;
    if (got >= s.need) this.finish("player");
    else if (s.failAt > 0 && this.cpuScore >= s.failAt) this.finish("cpu");
  }

  private checkWin() {
    const cfg = this.cfg;
    if (!cfg || cfg.mode === "park" || cfg.target <= 0) return;
    const hi = Math.max(this.playerScore, this.cpuScore);
    const lo = Math.min(this.playerScore, this.cpuScore);
    const mercy = cfg.target + 4;
    const by2 = cfg.winBy2 && !this.ot;
    if (this.ot && this.playerScore !== this.cpuScore) {
      this.finish(this.playerScore > this.cpuScore ? "player" : "cpu");
      return;
    }
    if (hi >= cfg.target && (!by2 || hi - lo >= 2 || hi >= mercy)) {
      this.finish(this.playerScore >= this.cpuScore ? "player" : "cpu");
    }
  }

  private finish(side: Side) {
    if (this.cfg?.mode === "king" && side === "player") {
      this.kingStreak += 1;
      this.say("win");
      this.float(`KING ${this.kingStreak}`, true);
      this.ev({ t: "king" });
      const order = ["mike", "spin", "ollie", "antenna", "meter", "coin", "light"];
      const i = order.indexOf(this.rival.id);
      const next = order[(i + 1) % order.length];
      if (this.cfg) {
        this.cfg.rival = next;
        this.cfg.streak = this.kingStreak;
        this.cfg.target = 7;
      }
      this.rival = rivalById(next);
      const b = 1 + this.kingStreak * 0.04;
      this.cpu.handles = this.rival.handles * b;
      this.cpu.shoot = this.rival.shoot * b;
      this.cpu.finish = this.rival.finish * b;
      this.cpu.defense = this.rival.defense * b;
      this.cpu.arch = this.rival.arch;
      this.playerScore = 0;
      this.cpuScore = 0;
      this.phase = "celebrate";
      this.celeb = 1;
      this.winner = null;
      this.lastScorer = "player";
      return;
    }
    this.winner = side;
    this.phase = "celebrate";
    this.celeb = 1.2;
    this.say(side === "player" ? "win" : "loss");
    if (side === "player" && this.chapter >= 6) this.booth.startTape();
  }

  result() {
    const win = this.winner === "player";
    const target = this.cfg?.target ?? 11;
    const grade = gradeFrom(this.style, this.cfg?.mode === "park" ? 7 : target);
    return {
      win,
      grade,
      playerScore: this.playerScore,
      cpuScore: this.cpuScore,
      style: Math.round(this.style),
      greens: this.greens,
      dunks: this.dunks,
      posters: this.posters,
      threes: this.threes,
      bombs: this.bombs,
      ankles: this.ankles,
      blocks: this.blocks,
      steals: this.steals,
      combo: this.bestCombo,
      kingStreak: this.kingStreak,
      parkStreak: this.bestPark,
      mode: this.cfg?.mode ?? "quick",
      chapter: this.chapter,
      court: this.court,
      rival: this.rival.name,
    };
  }

  meterRead() {
    if (!this.player.metering) return -1;
    return meterValue(this.player.meter);
  }

  ghost() {
    if (this.player.prophet <= 0 || this.cfg?.mode === "park") return null;
    return { x: this.cpu.x + this.cpu.vx * 0.35, z: this.cpu.z + this.cpu.vz * 0.35 };
  }
}

function carry(b: Body, time: number) {
  const rx = Math.cos(b.yaw);
  const rz = -Math.sin(b.yaw);
  const fx = -Math.sin(b.yaw);
  const fz = -Math.cos(b.yaw);
  if (b.anim === "behind") {
    const u = clamp(b.animT / 0.52, 0, 1);
    const side = Math.cos(Math.PI * u);
    const back = Math.sin(Math.PI * u);
    const dip = Math.sin(Math.PI * u);
    return {
      x: b.x + rx * 0.42 * side + Math.sin(b.yaw) * 0.58 * back,
      y: 0.95 - dip * 0.75,
      z: b.z + rz * 0.42 * side + Math.cos(b.yaw) * 0.58 * back,
      low: dip > 0.35,
    };
  }
  if (b.anim === "crossover") {
    const side = Math.sin(b.animT * 16);
    const bob = Math.abs(Math.sin(b.animT * 8));
    const palm = 1.08;
    return {
      x: b.x + rx * 0.36 * side + fx * 0.5,
      y: b.lift + 0.17 + bob * (palm - 0.17 - 0.15),
      z: b.z + rz * 0.36 * side + fz * 0.5,
      low: Math.abs(side) < 0.25 || bob < 0.18,
    };
  }
  const bob = Math.abs(Math.sin(b.animT * 8));
  const hx = 0.2;
  const hz = 0.36;
  const palm = 1.08;
  return {
    x: b.x + fz * hx + fx * hz,
    y: b.lift + 0.17 + bob * (palm - 0.17 - 0.15),
    z: b.z - fx * hx + fz * hz,
    low: bob < 0.18,
  };
}

function rimCross(prev: { x: number; y: number; z: number }, b: Ball): "in" | "rim" | null {
  if (prev.y < RIM.y || b.y > RIM.y || b.vy >= 0) return null;
  const t = (prev.y - RIM.y) / (prev.y - b.y || 1);
  const cx = prev.x + (b.x - prev.x) * t;
  const cz = prev.z + (b.z - prev.z) * t;
  if (cz < RIM.z - 0.25) return null;
  const d = Math.hypot(cx - RIM.x, cz - RIM.z);
  if (d < 0.2) return "in";
  if (d < 0.42) return "rim";
  return null;
}

export function courtName(id: string) {
  return courtById(id).name;
}

function labelish(_n: number) {
  return false;
}
