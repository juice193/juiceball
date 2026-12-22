import { THREE_DIST, TWOS_COURT, TWOS_RIM, clamp, type Anim, type DunkId, type Face } from "./types";

const G = -18;
const DUNK_RANGE = 3.9;
const DUNK_DUR = 0.78;

type Side = "us" | "them";
type Role = "me" | "mate" | "a" | "b";

type Guy = {
  role: Role;
  side: Side;
  x: number;
  z: number;
  vx: number;
  vz: number;
  yaw: number;
  lift: number;
  anim: Anim;
  animT: number;
  face: Face;
  hasBall: boolean;
  act: "" | "dunk" | "cross";
  actT: number;
  think: number;
  cool: number;
  fromX: number;
  fromZ: number;
  fx: number;
  fz: number;
};

type Ball = {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  mode: "carry" | "pass" | "shot" | "loose";
  hold: Role | null;
  to: Role | null;
  passT: number;
  px: number;
  pz: number;
  py: number;
  shooter: Side | null;
  green: boolean;
  points: number;
  live: number;
};

function len(x: number, z: number) {
  return Math.hypot(x, z);
}

function meterValue(t: number) {
  const u = (t % 1.12) / 1.12;
  return Math.sin(u * Math.PI);
}

function guy(role: Role, side: Side, x: number, z: number): Guy {
  return {
    role, side, x, z, vx: 0, vz: 0, yaw: 0, lift: 0, anim: "idle", animT: 0, face: "confident",
    hasBall: false, act: "", actT: 0, think: 0, cool: 0, fromX: x, fromZ: z, fx: 0, fz: 1,
  };
}

export class Twos {
  me = guy("me", "us", TWOS_RIM.x, 11.2);
  mate = guy("mate", "us", TWOS_RIM.x - 3.6, 8.4);
  a = guy("a", "them", TWOS_RIM.x, 4.4);
  b = guy("b", "them", TWOS_RIM.x + 3.2, 6.4);
  ball: Ball = {
    x: 0, y: 1, z: 0, vx: 0, vy: 0, vz: 0, mode: "carry", hold: "me", to: null,
    passT: 0, px: 0, pz: 0, py: 1, shooter: null, green: false, points: 2, live: 0,
  };
  us = 0;
  them = 0;
  target = 11;
  winBy2 = true;
  phase: "live" | "point" | "done" = "live";
  wait = 0;
  keep: Side = "us";
  control: "me" | "mate" = "me";
  kind: "shoot" | "challenge" = "challenge";
  lineWho = "";
  lineText = "";
  meter = 0;
  metering = false;
  meterT = 0;
  note = "";
  noteGood = true;
  sfx: string[] = [];
  private scored = false;

  start(kind: "shoot" | "challenge", target: number, winBy2: boolean) {
    this.kind = kind;
    this.target = target;
    this.winBy2 = winBy2;
    this.us = 0;
    this.them = 0;
    this.phase = "live";
    this.wait = 0;
    this.keep = "us";
    this.control = "me";
    this.metering = false;
    this.meter = 0;
    this.note = kind === "shoot" ? "SHOOTAROUND" : "CHECK";
    this.noteGood = true;
    this.sfx = ["whistle"];
    this.lineWho = kind === "challenge" ? "PULP" : "KERFLIP";
    this.lineText = kind === "challenge"
      ? "Alright. You and Lane. Me and the fork. Make it, take it."
      : "Shoot. Pass it. Whoever has it, plays.";
    this.inbound("us");
  }

  takeLine() {
    if (!this.lineWho) return null;
    const line = { who: this.lineWho, text: this.lineText };
    this.lineWho = "";
    this.lineText = "";
    return line;
  }

  takeNote() {
    const n = this.note;
    this.note = "";
    return n;
  }

  private say(text: string, good: boolean) {
    this.note = text;
    this.noteGood = good;
  }

  private guys() {
    return this.kind === "shoot" ? [this.me, this.mate] : [this.me, this.mate, this.a, this.b];
  }

  private byRole(role: Role) {
    return [this.me, this.mate, this.a, this.b].find((g) => g.role === role)!;
  }

  private handler() {
    return this.guys().find((g) => g.hasBall) ?? null;
  }

  private you() {
    return this.control === "mate" ? this.mate : this.me;
  }

  private partner() {
    return this.control === "mate" ? this.me : this.mate;
  }

  private distRim(g: { x: number; z: number }) {
    return Math.hypot(g.x - TWOS_RIM.x, g.z - TWOS_RIM.z);
  }

  private nearestDef(g: Guy) {
    let best: Guy | null = null;
    let bd = 99;
    for (const o of this.guys()) {
      if (o.side === g.side) continue;
      const d = len(o.x - g.x, o.z - g.z);
      if (d < bd) {
        bd = d;
        best = o;
      }
    }
    return { guy: best, d: bd };
  }

  private markOf(def: Guy) {
    const mates = this.guys().filter((g) => g.side !== def.side);
    const onBall = mates.find((g) => g.hasBall);
    const other = mates.find((g) => g !== onBall) ?? mates[0];
    const defs = this.guys().filter((g) => g.side === def.side);
    const closest = defs.slice().sort((p, q) => {
      const ball = onBall ?? other;
      return len(p.x - ball.x, p.z - ball.z) - len(q.x - ball.x, q.z - ball.z);
    })[0];
    return def === closest ? (onBall ?? other) : other;
  }

  private inbound(side: Side) {
    this.phase = "live";
    this.scored = false;
    this.metering = false;
    this.meter = 0;
    const rx = TWOS_RIM.x;
    const usBall = side === "us";
    this.me.x = rx;
    this.me.z = 11.2;
    this.mate.x = rx + (usBall ? -3.6 : 3.6);
    this.mate.z = 8.6;
    this.a.x = rx + 0.4;
    this.a.z = usBall ? 8.4 : 11.2;
    this.b.x = rx + 3.4;
    this.b.z = usBall ? 6.8 : 8.6;
    for (const g of [this.me, this.mate, this.a, this.b]) {
      g.vx = g.vz = 0;
      g.lift = 0;
      g.act = "";
      g.actT = 0;
      g.hasBall = false;
      g.anim = "idle";
      g.think = 0.35;
      g.cool = 0;
    }
    const first = usBall ? this.me : this.a;
    if (!usBall) this.control = "me";
    first.hasBall = true;
    this.ball.mode = "carry";
    this.ball.hold = first.role;
    this.ball.shooter = null;
    this.ball.vy = 0;
    this.ball.green = false;
    this.ball.points = 2;
    if (this.kind === "shoot") {
      this.a.x = 80;
      this.a.z = 40;
      this.b.x = 84;
      this.b.z = 40;
      this.a.vx = this.a.vz = this.b.vx = this.b.vz = 0;
      this.control = "me";
      this.me.hasBall = true;
      this.mate.hasBall = false;
    }
    this.carry();
  }

  private carry() {
    const h = this.handler();
    if (!h || this.ball.mode === "shot" || this.ball.mode === "pass" || h.act === "dunk") return;
    const fx = -Math.sin(h.yaw);
    const fz = -Math.cos(h.yaw);
    const moving = len(h.vx, h.vz) > 0.8;
    const bob = moving ? Math.abs(Math.sin(h.animT * 8.5)) : 0;
    this.ball.x = h.x + fx * 0.38;
    this.ball.z = h.z + fz * 0.38;
    this.ball.y = moving ? 0.42 + bob * 0.62 : 1.05;
    this.ball.vx = this.ball.vy = this.ball.vz = 0;
    this.ball.hold = h.role;
    this.ball.mode = "carry";
  }

  private give(role: Role) {
    for (const g of [this.me, this.mate, this.a, this.b]) g.hasBall = g.role === role;
    this.ball.mode = "carry";
    this.ball.hold = role;
    this.ball.shooter = null;
    if (this.kind === "shoot" && (role === "me" || role === "mate")) this.control = role;
    this.carry();
  }

  private contested(from: Guy) {
    const def = this.nearestDef(from);
    if (!def.guy || def.d > 1.55) return false;
    const dx = TWOS_RIM.x - from.x;
    const dz = TWOS_RIM.z - from.z;
    const px = def.guy.x - from.x;
    const pz = def.guy.z - from.z;
    return dx * px + dz * pz > 0;
  }

  private launch(from: Guy, green: boolean) {
    const y = 1.85 + from.lift;
    const dist = this.distRim(from);
    const deep = dist >= THREE_DIST;
    const T = clamp(0.58 + dist * 0.048, 0.6, 1.2);
    let aimX = TWOS_RIM.x;
    let aimZ = TWOS_RIM.z + 0.02;
    const contest = this.contested(from);
    if (!green || contest) {
      const miss = green ? 0.22 : 0.55 + Math.random() * 0.45;
      aimX += (Math.random() * 2 - 1) * miss;
      aimZ += (Math.random() * 2 - 1) * miss * 0.6;
    }
    this.ball.mode = "shot";
    this.ball.hold = null;
    this.ball.x = from.x;
    this.ball.y = y;
    this.ball.z = from.z;
    this.ball.vx = (aimX - from.x) / T;
    this.ball.vz = (aimZ - from.z) / T;
    this.ball.vy = (TWOS_RIM.y + 0.12 - y - 0.5 * G * T * T) / T;
    this.ball.shooter = from.side;
    this.ball.green = green && !contest;
    this.ball.points = deep ? 3 : 2;
    this.ball.live = 0;
    from.hasBall = false;
    from.anim = "jumper";
    from.animT = 0;
    this.sfx.push("whoosh");
    if (contest && from.role === this.you().role) this.say("CONTESTED", false);
  }

  private startDunk(g: Guy) {
    if (this.distRim(g) > DUNK_RANGE) {
      if (g.role === this.you().role) this.say("PAINT ONLY", false);
      return;
    }
    const dx = TWOS_RIM.x - g.x;
    const dz = TWOS_RIM.z - g.z;
    const d = len(dx, dz) || 1;
    g.act = "dunk";
    g.actT = 0;
    g.fromX = g.x;
    g.fromZ = g.z;
    g.fx = dx / d;
    g.fz = dz / d;
    g.vx = g.vz = 0;
    this.metering = false;
    this.sfx.push("whoosh");
  }

  private score(side: Side, dunk: boolean) {
    if (this.scored) return;
    this.scored = true;
    const pts = dunk ? 2 : this.ball.points;
    if (side === "us") this.us += pts;
    else this.them += pts;
    this.keep = this.kind === "shoot" ? "us" : side;
    this.ball.mode = "loose";
    this.ball.y = TWOS_RIM.y - 0.4;
    this.ball.x = TWOS_RIM.x;
    this.ball.z = TWOS_RIM.z + 0.2;
    this.ball.vx = this.ball.vy = this.ball.vz = 0;
    for (const g of this.guys()) g.hasBall = false;
    this.sfx.push(dunk ? "dunk" : "swish");
    if (this.kind === "shoot") {
      this.say(dunk ? "DUNK" : pts === 3 ? "THREE" : "BUCKET", true);
      this.phase = "point";
      this.wait = 0.7;
      return;
    }
    const us = side === "us";
    this.lineWho = us ? "KERFLIP" : dunk ? "PULP" : "KERFLIP";
    this.lineText = us
      ? (dunk ? "A dunk. Rude. Do it again so I can hate it correctly." : "That went in. I'm filing it under luck.")
      : (dunk ? "Fork stays in. So does the ball." : "Open look. That's the whole crime.");
    this.say(dunk ? "DUNK" : us ? (pts === 3 ? "THREE" : "BUCKET") : "THEIRS", us);
    const lead = Math.abs(this.us - this.them);
    const hi = Math.max(this.us, this.them);
    const won = hi >= this.target && (!this.winBy2 || lead >= 2);
    if (won) {
      this.phase = "done";
      this.wait = 1.6;
      this.lineWho = this.us > this.them ? "PULP" : "KERFLIP";
      this.lineText = this.us > this.them ? "Enjoy it. We'll still be on the sideline, talking." : "Told you. Two of us is a different game.";
      this.say(this.us > this.them ? "YOU TOOK IT" : "THEY TOOK IT", this.us > this.them);
      this.sfx.push("buzzer");
    } else {
      this.phase = "point";
      this.wait = 0.9;
    }
  }

  private moveToward(g: Guy, tx: number, tz: number, sprint: boolean, dt: number) {
    const dx = tx - g.x;
    const dz = tz - g.z;
    const d = len(dx, dz);
    if (d < 0.35) {
      g.vx *= 0.72;
      g.vz *= 0.72;
      return;
    }
    const spd = sprint && d > 1.6 ? 7.55 : 4.75;
    const k = 1 - Math.exp(-14 * dt);
    g.vx += ((dx / d) * spd - g.vx) * k;
    g.vz += ((dz / d) * spd - g.vz) * k;
  }

  private driveYou(ax: number, ay: number, camYaw: number, sprint: boolean, dt: number) {
    const g = this.you();
    if (g.act === "dunk") return;
    const fx = -Math.sin(camYaw);
    const fz = -Math.cos(camYaw);
    const rx = Math.cos(camYaw);
    const rz = -Math.sin(camYaw);
    const wx = fx * ay + rx * ax;
    const wz = fz * ay + rz * ax;
    const l = len(wx, wz);
    const spd = sprint ? 7.55 : 4.75;
    const k = 1 - Math.exp(-14 * dt);
    const tx = l < 0.12 ? 0 : (wx / l) * spd;
    const tz = l < 0.12 ? 0 : (wz / l) * spd;
    if (g.act === "cross") {
      g.vx = g.fx * 6.2;
      g.vz = g.fz * 6.2;
      return;
    }
    g.vx += (tx - g.vx) * k;
    g.vz += (tz - g.vz) * k;
  }

  private spotFor(g: Guy) {
    const left = g.role === "mate" || g.role === "b";
    const sign = left ? -1 : 1;
    const wing = g.role === "b" ? 6.4 : 8.2;
    return { x: TWOS_RIM.x + sign * 3.5, z: wing };
  }

  private aiOffense(g: Guy, dt: number) {
    if (g.act === "dunk" || g.act === "cross") return;
    const d = this.distRim(g);
    const def = this.nearestDef(g);
    const open = def.d > 2.2;
    const mate = this.guys().find((o) => o.side === g.side && o !== g);
    g.think -= dt;
    if (g.role === "b" && d > 4.2 && d < 8.2 && open && g.think <= 0) {
      this.launch(g, true);
      g.think = 0.8;
      return;
    }
    if (d <= DUNK_RANGE && (open || def.d > 1.35) && g.think <= 0 && g.role !== "b") {
      this.startDunk(g);
      g.think = 0.6;
      return;
    }
    if (!open && mate && g.think <= 0) {
      const mateOpen = this.nearestDef(mate).d > 2.3;
      if (mateOpen) {
        this.pass(g, mate);
        g.think = 0.7;
        return;
      }
    }
    if (open && d > 4 && d < 7.4 && g.think <= 0 && g.role !== "a") {
      this.launch(g, true);
      g.think = 0.7;
      return;
    }
    const side = (g.x < TWOS_RIM.x ? -1 : 1) * (open ? 0.2 : 1.1);
    this.moveToward(g, TWOS_RIM.x + side, TWOS_RIM.z + 1.15, d > 3.2, dt);
  }

  private aiDefense(g: Guy, dt: number) {
    if (g.act === "dunk") return;
    const man = this.markOf(g);
    if (!man) return;
    const onBall = man.hasBall || (this.ball.mode === "shot" && this.ball.shooter !== g.side);
    if (this.ball.mode === "loose") {
      this.moveToward(g, this.ball.x, this.ball.z, true, dt);
      return;
    }
    if (this.ball.mode === "shot") {
      const mates = this.guys().filter((o) => o.side === g.side);
      const nearer = mates.slice().sort((p, q) => this.distRim(p) - this.distRim(q))[0];
      if (g === nearer) this.moveToward(g, TWOS_RIM.x, TWOS_RIM.z + 0.9, true, dt);
      else {
        const man = this.guys().find((o) => o.side !== g.side && o !== this.handler());
        if (man) this.moveToward(g, man.x, man.z + 0.8, false, dt);
      }
      return;
    }
    const dx = TWOS_RIM.x - man.x;
    const dz = TWOS_RIM.z - man.z;
    const dl = len(dx, dz) || 1;
    const gap = onBall ? 1.45 : 1.15;
    let tx = man.x + (dx / dl) * gap;
    let tz = man.z + (dz / dl) * gap;
    if (!onBall && this.handler() && this.distRim(this.handler()!) < 3.4) {
      tx = tx * 0.62 + TWOS_RIM.x * 0.38;
      tz = tz * 0.62 + (TWOS_RIM.z + 1.2) * 0.38;
    }
    const far = len(g.x - tx, g.z - tz) > 2.4;
    this.moveToward(g, tx, tz, far || onBall, dt);
    g.cool -= dt;
    if (onBall && man.hasBall && len(g.x - man.x, g.z - man.z) < 1.05 && g.cool <= 0 && Math.random() < 0.08) {
      man.hasBall = false;
      this.give(g.role);
      this.say(g.side === "us" ? "PICKED" : "STRIPPED", g.side === "us");
      this.sfx.push("steal");
      g.cool = 1.4;
      if (g.side === "them") {
        this.lineWho = g.role === "a" ? "PULP" : "KERFLIP";
        this.lineText = g.role === "a" ? "That's mine now. Don't reach." : "Hands. I have them. You don't.";
      }
    }
  }

  private ai(dt: number) {
    if (this.kind === "shoot") {
      const holder = this.me.hasBall ? this.me : this.mate.hasBall ? this.mate : null;
      if (!holder) return;
      const other = holder === this.me ? this.mate : this.me;
      if (other.role === this.control || other.act === "dunk") return;
      const spot = this.spotFor(other);
      this.moveToward(other, spot.x, spot.z, false, dt);
      return;
    }
    const ball = this.handler();
    for (const g of this.guys()) {
      if (g.role === this.control || g.act === "dunk") continue;
      if (g.hasBall) this.aiOffense(g, dt);
      else if (ball && g.side === ball.side) {
        const spot = this.spotFor(g);
        const def = this.nearestDef(g);
        const cut = def.d > 2.8 && this.distRim(ball) < 4.2;
        this.moveToward(g, cut ? TWOS_RIM.x + (g.x < TWOS_RIM.x ? -0.8 : 0.8) : spot.x, cut ? TWOS_RIM.z + 2.2 : spot.z, cut, dt);
      } else this.aiDefense(g, dt);
    }
  }

  private pass(from: Guy, to: Guy) {
    if (from.act === "dunk") return;
    from.hasBall = false;
    this.ball.mode = "pass";
    this.ball.hold = null;
    this.ball.to = to.role;
    this.ball.passT = 0;
    this.ball.px = from.x;
    this.ball.py = 1.25;
    this.ball.pz = from.z;
    this.ball.x = from.x;
    this.ball.y = 1.25;
    this.ball.z = from.z;
    this.ball.shooter = null;
    this.metering = false;
    this.sfx.push("pass");
  }

  private tickPass(dt: number) {
    if (this.ball.mode !== "pass" || !this.ball.to) return;
    const to = this.byRole(this.ball.to);
    this.ball.passT += dt;
    const t = clamp(this.ball.passT / 0.42, 0, 1);
    const ease = t * t * (3 - 2 * t);
    this.ball.x = this.ball.px + (to.x - this.ball.px) * ease;
    this.ball.z = this.ball.pz + (to.z - this.ball.pz) * ease;
    this.ball.y = 1.15 + Math.sin(t * Math.PI) * 0.85;
    if (t >= 1) this.give(to.role);
  }

  private tickShot(dt: number) {
    if (this.ball.mode !== "shot") return;
    const prevY = this.ball.y;
    this.ball.vy += G * dt;
    this.ball.x += this.ball.vx * dt;
    this.ball.y += this.ball.vy * dt;
    this.ball.z += this.ball.vz * dt;
    this.ball.live += dt;
    if (this.ball.green && this.ball.vy < 0 && this.ball.y > TWOS_RIM.y) {
      const d = Math.hypot(this.ball.x - TWOS_RIM.x, this.ball.z - TWOS_RIM.z);
      if (d < 1.6) {
        const tHit = Math.max(0.05, (this.ball.y - (TWOS_RIM.y + 0.02)) / Math.max(1.2, -this.ball.vy));
        this.ball.vx = (TWOS_RIM.x - this.ball.x) / tHit;
        this.ball.vz = (TWOS_RIM.z - this.ball.z) / tHit;
      }
    }
    if (prevY > TWOS_RIM.y && this.ball.y <= TWOS_RIM.y && this.ball.vy < 0) {
      const d = Math.hypot(this.ball.x - TWOS_RIM.x, this.ball.z - TWOS_RIM.z);
      if (d < 0.32 && this.ball.shooter) {
        this.score(this.ball.shooter, false);
        return;
      }
      this.ball.vy = Math.abs(this.ball.vy) * 0.42;
      this.ball.vx *= 0.7;
      this.ball.vz *= 0.7;
      this.ball.green = false;
      this.sfx.push("rim");
      this.say("RIM", false);
    }
    if (this.ball.y < 0.22) {
      this.ball.y = 0.22;
      this.ball.vy = Math.abs(this.ball.vy) * 0.35;
      this.ball.vx *= 0.55;
      this.ball.vz *= 0.55;
      if (Math.hypot(this.ball.vx, this.ball.vz) < 0.8 && Math.abs(this.ball.vy) < 0.8) this.ball.mode = "loose";
    }
  }

  private pickup() {
    if (this.ball.mode !== "loose" || this.ball.y > 1.3) return;
    let best: Guy | null = null;
    let bd = 1.05;
    for (const g of this.guys()) {
      if (g.act === "dunk") continue;
      const d = len(g.x - this.ball.x, g.z - this.ball.z);
      if (d < bd) {
        bd = d;
        best = g;
      }
    }
    if (best) this.give(best.role);
  }

  private tickDunk(g: Guy, dt: number) {
    if (g.act !== "dunk") return;
    g.actT += dt;
    g.vx = g.vz = 0;
    const slam = DUNK_DUR * 0.5;
    const arm = Math.min(1, g.actT / slam);
    const u = clamp(g.actT / DUNK_DUR, 0, 1);
    const destX = TWOS_RIM.x - g.fx * 0.28;
    const destZ = TWOS_RIM.z - g.fz * 0.28;
    g.x = g.fromX + (destX - g.fromX) * arm;
    g.z = g.fromZ + (destZ - g.fromZ) * arm;
    g.lift = Math.sin(u * Math.PI) * 1.16;
    g.anim = "dunk";
    g.yaw = Math.atan2(-g.fx, -g.fz);
    if (g.actT < slam && g.hasBall) {
      const hy = 1.12 + arm * 0.77;
      const hz = 0.46 - arm * 0.16;
      this.ball.mode = "carry";
      this.ball.x = g.x + g.fx * hz;
      this.ball.z = g.z + g.fz * hz;
      this.ball.y = g.lift + hy;
      this.ball.vx = this.ball.vy = this.ball.vz = 0;
    }
    if (g.actT >= slam && g.hasBall) {
      g.hasBall = false;
      const swat = this.guys().some((d) => d.side !== g.side && this.distRim(d) < 1.25 && len(d.x - g.x, d.z - g.z) < 1.15);
      this.ball.x = TWOS_RIM.x;
      this.ball.z = TWOS_RIM.z;
      this.ball.y = TWOS_RIM.y + 0.04;
      if (swat) {
        this.ball.mode = "shot";
        this.ball.vy = 4.2;
        this.ball.vx = (Math.random() - 0.5) * 2.4;
        this.ball.vz = 2.4;
        this.ball.green = false;
        this.ball.shooter = null;
        this.say("REJECTED", false);
        this.sfx.push("block");
        this.lineWho = "PULP";
        this.lineText = "Get that out of here.";
      } else this.score(g.side, true);
    }
    if (g.actT >= DUNK_DUR) {
      g.act = "";
      g.lift = 0;
    }
  }

  private tickCross(g: Guy, dt: number) {
    if (g.act !== "cross") return;
    g.actT += dt;
    g.anim = "crossover";
    g.vx = g.fx * 6.2;
    g.vz = g.fz * 6.2;
    if (g.actT > 0.16) {
      const def = this.nearestDef(g);
      if (def.guy && def.d < 1.35) {
        def.guy.vx *= 0.2;
        def.guy.vz *= 0.2;
        def.guy.cool = 0.45;
        if (g.role === this.you().role) this.say("ANKLE", true);
      }
    }
    if (g.actT >= 0.28) g.act = "";
  }

  private clampGuy(g: Guy) {
    if (this.kind === "shoot" && g.side === "them") return;
    g.x = clamp(g.x, TWOS_COURT.minX + 0.35, TWOS_COURT.maxX - 0.35);
    g.z = clamp(g.z, TWOS_COURT.minZ + 0.3, TWOS_COURT.maxZ - 0.3);
  }

  private separate() {
    const list = this.guys();
    for (let i = 0; i < list.length; i++) {
      for (let j = i + 1; j < list.length; j++) {
        const a = list[i];
        const b = list[j];
        if (a.act === "dunk" || b.act === "dunk") continue;
        let dx = b.x - a.x;
        let dz = b.z - a.z;
        let d = len(dx, dz);
        if (d < 0.001) {
          dx = 1;
          dz = 0;
          d = 1;
        }
        if (d >= 0.94) continue;
        const push = 0.94 - d;
        const nx = dx / d;
        const nz = dz / d;
        const aShare = a.hasBall && !b.hasBall ? 0.15 : b.hasBall && !a.hasBall ? 0.85 : 0.5;
        a.x -= nx * push * aShare;
        a.z -= nz * push * aShare;
        b.x += nx * push * (1 - aShare);
        b.z += nz * push * (1 - aShare);
      }
    }
  }

  private animate(g: Guy, dt: number) {
    g.animT += dt;
    if (g.act === "dunk" || g.act === "cross") return;
    const sp = len(g.vx, g.vz);
    if (sp > 0.85) g.yaw = Math.atan2(-g.vx, -g.vz);
    else if (g.hasBall) g.yaw = Math.atan2(-(TWOS_RIM.x - g.x), -(TWOS_RIM.z - g.z));
    else {
      const ball = this.handler();
      const look = ball ?? g;
      g.yaw = Math.atan2(-(look.x - g.x), -(look.z - g.z));
    }
    if (g.anim === "jumper" && g.animT < 0.45) return;
    if (sp < 0.45) g.anim = g.hasBall ? "dribble" : "idle";
    else if (sp < 2.4) g.anim = "walk";
    else if (sp < 5.6) g.anim = "run";
    else g.anim = "sprint";
    g.face = g.hasBall ? "focused" : "confident";
    if (g.lift > 0) g.lift = Math.max(0, g.lift - dt * 3);
  }

  step(dt: number, ax: number, ay: number, sprint: boolean, shootHeld: boolean, down: Record<string, boolean>, camYaw: number) {
    if (this.phase === "done") {
      this.wait -= dt;
      return;
    }
    if (this.phase === "point") {
      this.wait -= dt;
      if (this.wait <= 0) this.inbound(this.keep);
      return;
    }
    const you = this.you();
    const partner = this.partner();
    if (down.shoot && you.hasBall && !this.metering && you.act !== "dunk") {
      this.metering = true;
      this.meterT = 0;
    }
    if (this.metering) {
      this.meterT += dt;
      this.meter = meterValue(this.meterT);
      if (!shootHeld || this.meterT > 1.15) {
        const perfect = this.meter > 0.84;
        this.launch(you, perfect);
        this.metering = false;
        this.meter = 0;
      }
    }
    if (down.dunk && you.hasBall && you.act !== "dunk") this.startDunk(you);
    if (down.crossover && you.hasBall && you.act === "") {
      const rx = Math.cos(you.yaw);
      const rz = -Math.sin(you.yaw);
      you.act = "cross";
      you.actT = 0;
      you.fx = rx;
      you.fz = rz;
    }
    if (down.pass) {
      if (you.hasBall && partner.act !== "dunk") this.pass(you, partner);
      else if (this.kind === "challenge" && partner.hasBall) this.pass(partner, you);
      else if (this.kind === "challenge" && !you.hasBall && !partner.hasBall) {
        this.control = partner.role === "mate" ? "mate" : "me";
        this.metering = false;
        this.say("SWITCH", true);
      }
    }
    if (down.steal && !you.hasBall && you.act !== "dunk") {
      const h = this.handler();
      if (h && h.side !== you.side && len(you.x - h.x, you.z - h.z) < 1.2) {
        h.hasBall = false;
        this.give(you.role);
        this.say("PICKED", true);
        this.sfx.push("steal");
      }
    }
    if (down.block && !you.hasBall && this.ball.mode === "shot" && this.ball.y > 1.4) {
      const d = Math.hypot(you.x - this.ball.x, you.z - this.ball.z);
      if (d < 1.45 && this.distRim(you) < 3.2) {
        this.ball.green = false;
        this.ball.shooter = null;
        this.ball.vy = 4.5;
        this.ball.vx = (this.ball.x - TWOS_RIM.x) * 2;
        this.ball.vz = 2.2;
        you.lift = 0.8;
        you.anim = "block";
        you.animT = 0;
        this.say("REJECTED", true);
        this.sfx.push("block");
      }
    }
    this.driveYou(ax, ay, camYaw, sprint && !this.metering && you.act !== "dunk", dt);
    this.ai(dt);
    for (const g of this.guys()) {
      this.tickDunk(g, dt);
      this.tickCross(g, dt);
      if (g.act !== "dunk") {
        g.x += g.vx * dt;
        g.z += g.vz * dt;
      }
      this.clampGuy(g);
      this.animate(g, dt);
    }
    this.separate();
    this.tickPass(dt);
    this.tickShot(dt);
    if (this.ball.mode === "carry") this.carry();
    this.pickup();
  }

  focus() {
    const g = this.you();
    return { x: g.x, y: g.lift, z: g.z, anim: g.anim };
  }

  snap(g: Guy) {
    const holding = g.act === "dunk" && g.actT < DUNK_DUR * 0.5 && g.hasBall;
    const human = g.role === "me" || g.role === "mate";
    return {
      x: g.x,
      y: g.lift,
      z: g.z,
      yaw: g.yaw,
      anim: g.anim,
      animT: g.animT,
      face: g.face,
      hide: false,
      drag: false,
      form: holding && human ? ("two" as DunkId) : null,
      possess: holding && human,
    };
  }
}
