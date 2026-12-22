import { P2PRoom } from "@/lib/multiplayer";
import { COURT, RIM, THREE_DIST, clamp, type Anim, type Face } from "./types";

export type RunRules = { target: 7 | 11 | 21; winBy2: boolean; take: boolean };

type Ball = {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  held: boolean;
  green: boolean;
  age: number;
};

type Guy = {
  x: number;
  z: number;
  yaw: number;
  lift: number;
  anim: Anim;
  animT: number;
  face: Face;
  ball: Ball;
  metering: boolean;
  meter: number;
  dunk: number;
};

export type RunView = {
  me: { x: number; y: number; z: number; yaw: number; anim: Anim; animT: number; face: Face; hide: boolean; drag: boolean };
  other: { x: number; y: number; z: number; yaw: number; anim: Anim; animT: number; face: Face; hide: boolean; drag: boolean };
  ball: { x: number; y: number; z: number };
  mate: { x: number; y: number; z: number; on: boolean };
  us: number;
  them: number;
  marks: { x: number; z: number }[];
  meter: number;
  hint: string;
  prompt: string;
  sub: string;
  theirName: string;
};

const SPOT = { x: 0, z: 7.4 };
const GRAV = 16;

function ballAt(x: number, z: number): Ball {
  return { x, y: 1.05, z, vx: 0, vy: 0, vz: 0, held: true, green: false, age: 0 };
}

function guy(x: number, z: number): Guy {
  return {
    x,
    z,
    yaw: 0,
    lift: 0,
    anim: "idle",
    animT: 0,
    face: "confident",
    ball: ballAt(x, z + 0.4),
    metering: false,
    meter: 0,
    dunk: 0,
  };
}

export class RunIt {
  readonly code: string;
  host: boolean;
  readonly name: string;
  live = false;
  connected = false;
  phase: "park" | "play" | "over" = "park";
  rules: RunRules = { target: 11, winBy2: true, take: true };
  hostScore = 0;
  guestScore = 0;
  poss: "host" | "guest" = "host";
  matchBall = ballAt(0, 8);
  overLeft = 0;
  note = "";
  theirName = "THEM";
  me: Guy;
  them: Guy;
  guestReady = false;
  hostReady = false;
  private room: P2PRoom | null = null;
  private selfId = crypto.randomUUID();
  private sendAcc = 0;
  private seenThem = false;
  private saidHi = false;
  private drawX = 40;
  private drawZ = 8.2;
  private drawYaw = 0;
  private shotOwner: "host" | "guest" | null = null;
  private shotResolved = true;
  private swatted = false;
  private blockCd = 0;
  private stealCd = 0;
  private shotPoints = 2;
  private resultN = 0;
  private netDrop = 0;
  private dunkFromX = 0;
  private dunkFromZ = 0;
  private seeX = 0;
  private seeY = 1;
  private seeZ = 8;
  private seeReady = false;
  private theirDunk = 0;
  private wasDunk = false;
  private camYaw = 0;

  constructor(code: string, host: boolean, name: string) {
    this.code = code.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 4);
    this.host = host;
    this.name = name.slice(0, 16) || "CROWN";
    this.me = guy(host ? -2.2 : 2.2, 8.2);
    this.them = guy(host ? 2.2 : -2.2, 8.2);
    this.them.x = 40;
  }

  join() {
    const room = new P2PRoom({
      room: `juice-${this.code}`,
      selfId: this.selfId,
      name: this.name,
      onPeersChanged: (peers) => {
        const up = peers.find((p) => p.connectionState === "connected");
        this.connected = !!up;
        if (up?.name) this.theirName = up.name;
      },
      onHost: (hostId) => {
        if (this.phase !== "park") return;
        this.host = hostId === this.selfId;
      },
      onMessage: (_from, data) => this.onMsg(data),
    });
    this.room = room;
    void room.join();
  }

  close() {
    this.room?.close();
    this.room = null;
    this.live = false;
  }

  private send(data: unknown, reliable = false) {
    if (!this.room) return;
    if (reliable) this.room.send(data);
    else this.room.broadcast(data);
  }

  private onMsg(data: unknown) {
    const m = data as {
      t?: string;
      x?: number;
      z?: number;
      yaw?: number;
      anim?: Anim;
      animT?: number;
      lift?: number;
      bx?: number;
      by?: number;
      bz?: number;
      held?: boolean;
      name?: string;
      host?: boolean;
      target?: 7 | 11 | 21;
      win?: boolean;
      take?: boolean;
      phase?: "park" | "play" | "over";
      poss?: "host" | "guest";
      hs?: number;
      gs?: number;
      note?: string;
      on?: boolean;
      kind?: string;
      meter?: number;
      id?: number;
      ox?: number;
      oy?: number;
      oz?: number;
      vx?: number;
      vy?: number;
      vz?: number;
      green?: boolean;
      points?: number;
      who?: "host" | "guest";
      side?: "host" | "guest";
    };
    if (!m || typeof m.t !== "string") return;
    if (m.t === "hi") {
      if (m.name) this.theirName = m.name;
      this.seenThem = true;
      return;
    }
    if (m.t === "body") {
      const first = !this.seenThem;
      this.seenThem = true;
      this.them.x = m.x ?? this.them.x;
      this.them.z = m.z ?? this.them.z;
      this.them.yaw = m.yaw ?? this.them.yaw;
      this.them.anim = m.anim ?? "idle";
      this.them.animT = m.animT ?? 0;
      this.them.lift = m.lift ?? 0;
      if (first) {
        this.drawX = this.them.x;
        this.drawZ = this.them.z;
        this.drawYaw = this.them.yaw;
      }
      if (this.phase === "park") {
        this.them.ball.x = m.bx ?? this.them.ball.x;
        this.them.ball.y = m.by ?? this.them.ball.y;
        this.them.ball.z = m.bz ?? this.them.ball.z;
        this.them.ball.held = !!m.held;
      } else if (!this.host && typeof m.bx === "number") {
        this.matchBall.x = m.bx;
        this.matchBall.y = m.by ?? this.matchBall.y;
        this.matchBall.z = m.bz ?? this.matchBall.z;
        this.matchBall.held = !!m.held;
        if (!this.seeReady) {
          this.seeX = this.matchBall.x;
          this.seeY = this.matchBall.y;
          this.seeZ = this.matchBall.z;
          this.seeReady = true;
        }
        if (m.poss === "host" || m.poss === "guest") this.poss = m.poss;
        if (typeof m.hs === "number") this.hostScore = m.hs;
        if (typeof m.gs === "number") this.guestScore = m.gs;
        if (m.note) this.note = m.note;
        if (m.phase === "play" || m.phase === "over" || m.phase === "park") this.phase = m.phase;
      }
      return;
    }
    if (m.t === "rules" && !this.host) {
      if (m.target === 7 || m.target === 11 || m.target === 21) this.rules.target = m.target;
      this.rules.winBy2 = !!m.win;
      this.rules.take = !!m.take;
      return;
    }
    if (m.t === "ready") {
      if (this.host) this.guestReady = !!m.on;
      else this.hostReady = !!m.on;
      return;
    }
    if (m.t === "live") {
      this.beginLive();
      return;
    }
    if (m.t === "park") {
      this.phase = "park";
      this.note = "Shoot around.";
      this.me.ball.held = true;
      return;
    }
    if (m.t === "shot") {
      if (this.host) this.acceptShot(m);
      return;
    }
    if (m.t === "dunk" && this.host) {
      this.theirDunk = 0.85;
      this.shotOwner = "guest";
      this.shotResolved = false;
      this.swatted = false;
      this.shotPoints = 2;
      this.wasDunk = true;
      this.netDrop = 0;
      return;
    }
    if (m.t === "result" && m.id !== this.resultN) {
      this.resultN = m.id ?? this.resultN;
      if (m.poss) this.poss = m.poss;
      this.hostScore = m.hs ?? this.hostScore;
      this.guestScore = m.gs ?? this.guestScore;
      if (m.note) this.note = m.note;
      this.matchBall.held = true;
      this.shotResolved = true;
      this.swatted = false;
      if (m.phase === "over") {
        this.phase = "over";
        this.overLeft = 3.2;
      }
      return;
    }
    if (m.t === "steal") {
      this.takeSteal(m.x ?? 0, m.z ?? 0, m.side ?? "guest");
      return;
    }
    if (m.t === "block") {
      this.applyBlock(m.x ?? 0, m.z ?? 0, m.side ?? "guest");
      return;
    }
    if (m.t === "act" && this.host && this.phase === "play") {
      this.resolveGuest(m.kind ?? "", m.meter ?? 0.5);
      return;
    }
    if (m.t === "state" && !this.host) {
      if (m.phase) this.phase = m.phase;
      if (m.poss) this.poss = m.poss;
      this.hostScore = m.hs ?? this.hostScore;
      this.guestScore = m.gs ?? this.guestScore;
      this.matchBall.x = m.bx ?? this.matchBall.x;
      this.matchBall.y = m.by ?? this.matchBall.y;
      this.matchBall.z = m.bz ?? this.matchBall.z;
      if (m.note) this.note = m.note;
      if (m.target === 7 || m.target === 11 || m.target === 21) this.rules.target = m.target;
      if (typeof m.win === "boolean") this.rules.winBy2 = m.win;
      if (typeof m.take === "boolean") this.rules.take = m.take;
    }
  }

  setRules(patch: Partial<RunRules>) {
    if (!this.host || this.phase === "play") return;
    this.rules = { ...this.rules, ...patch };
    this.send({ t: "rules", target: this.rules.target, win: this.rules.winBy2, take: this.rules.take }, true);
  }

  meAtSpot() {
    return Math.hypot(this.me.x - SPOT.x, this.me.z - SPOT.z) < 1.8;
  }

  nearSpot() {
    return this.meAtSpot() && Math.hypot(this.them.x - SPOT.x, this.them.z - SPOT.z) < 2.4 && this.seenThem;
  }

  toggleReady() {
    if (this.phase !== "park") return;
    if (!this.host) return;
    if (!this.connected) return;
    this.startMatch();
  }

  mineHas() {
    if (this.phase !== "play") return this.me.ball.held;
    return this.poss === (this.host ? "host" : "guest");
  }

  offense() {
    if (this.phase !== "play") return true;
    return this.mineHas() || this.me.metering || this.me.dunk > 0;
  }

  step(dt: number, ax: number, ay: number, sprint: boolean, shoot: boolean, down: { dunk?: boolean; steal?: boolean; skill?: boolean; block?: boolean }, camYaw: number) {
    this.camYaw = camYaw;
    this.live = true;
    const g = this.me;
    const step = Math.min(dt, 1 / 30);
    g.animT += dt;
    this.blockCd = Math.max(0, this.blockCd - dt);
    this.stealCd = Math.max(0, this.stealCd - dt);
    if (g.dunk > 0) {
      const dur = 0.85;
      g.dunk = Math.max(0, g.dunk - dt);
      const u = 1 - g.dunk / dur;
      const approach = Math.min(1, u / 0.48);
      g.x = this.dunkFromX + (RIM.x - this.dunkFromX) * approach;
      g.z = this.dunkFromZ + ((RIM.z + 0.85) - this.dunkFromZ) * approach;
      g.lift = Math.sin(Math.min(1, u) * Math.PI) * 1.7;
      g.yaw = Math.atan2(-(RIM.x - g.x), -(RIM.z - g.z));
      g.anim = "dunk";
      g.metering = false;
      const ball = this.phase === "park" || this.host ? (this.phase === "park" ? g.ball : this.matchBall) : null;
      if (ball && u < 0.74) {
        ball.held = true;
        ball.x = g.x + (RIM.x - g.x) * u;
        ball.z = g.z + (RIM.z - g.z) * u;
        ball.y = 0.85 + g.lift + Math.min(1, u / 0.4) * 0.85;
      } else if (ball) {
        const w = (u - 0.74) / 0.26;
        ball.held = true;
        ball.x = RIM.x;
        ball.z = RIM.z;
        ball.y = RIM.y + 0.28 - w * 0.55;
      }
      if (g.dunk <= 0 && (this.host || this.phase === "park")) this.beginSwish(this.phase === "park" || !this.swatted);
    } else if (g.metering) {
      g.meter += step;
      g.lift = Math.sin(Math.min(1, this.meterRead() * 1.2) * Math.PI) * 0.35;
      g.anim = "jumper";
      if (!shoot || g.meter > 1.12) this.release(true);
    } else {
      g.lift = Math.max(0, g.lift - dt * 4);
      this.move(g, ax, ay, sprint, dt, camYaw);
    }
    if (this.phase === "park") this.fly(g.ball, dt, true);
    if (this.phase === "play" && this.host) {
      if (this.theirDunk > 0) this.rideGuestDunk(dt);
      this.fly(this.matchBall, dt, false);
    }
    if (this.phase === "play" && !this.host) this.chaseBall(dt);
    if (this.netDrop > 0) {
      this.netDrop = Math.max(0, this.netDrop - dt);
      if (this.netDrop === 0) this.finishSwish();
    }
    if (this.phase === "over") {
      this.overLeft -= dt;
      if (this.overLeft <= 0) this.backToPark();
    }
    if (down.block && this.phase === "play" && !this.mineHas() && this.blockCd <= 0) this.jumpBlock();
    if (down.dunk && this.mineHas() && this.distRim(g) <= 3.9 && g.dunk <= 0 && !g.metering) this.beginDunk();
    if (shoot && !g.metering && g.dunk <= 0 && this.mineHas() && this.phase !== "over") {
      g.metering = true;
      g.meter = 0;
    }
    if (down.steal && this.phase === "play") this.trySteal();
    if (this.phase === "park") this.carry(g);
    if (this.phase === "play" && this.host) this.carryMatch();
    const follow = 1 - Math.exp(-18 * dt);
    this.drawX += (this.them.x - this.drawX) * follow;
    this.drawZ += (this.them.z - this.drawZ) * follow;
    let dyaw = this.them.yaw - this.drawYaw;
    while (dyaw > Math.PI) dyaw -= Math.PI * 2;
    while (dyaw < -Math.PI) dyaw += Math.PI * 2;
    this.drawYaw += dyaw * follow;
    this.sendAcc += dt;
    if (this.sendAcc > 0.05) {
      this.sendAcc = 0;
      const b = this.phase === "park" ? g.ball : this.matchBall;
      this.send({
        t: "body",
        x: g.x,
        z: g.z,
        yaw: g.yaw,
        anim: g.anim,
        animT: g.animT,
        lift: g.lift,
        bx: b.x,
        by: b.y,
        bz: b.z,
        held: this.phase === "park" ? g.ball.held : this.matchBall.held,
        poss: this.poss,
        hs: this.hostScore,
        gs: this.guestScore,
        note: this.note,
        phase: this.phase,
      });
      if (!this.saidHi && this.connected) {
        this.saidHi = true;
        this.send({ t: "hi", name: this.name, host: this.host }, true);
      }
    }
  }

  private move(g: Guy, ax: number, ay: number, sprint: boolean, dt: number, camYaw: number) {
    const fx = -Math.sin(camYaw);
    const fz = -Math.cos(camYaw);
    const rx = Math.cos(camYaw);
    const rz = -Math.sin(camYaw);
    const wx = fx * ay + rx * ax;
    const wz = fz * ay + rz * ax;
    const l = Math.hypot(wx, wz);
    const spd = l < 0.12 ? 0 : (sprint ? 7.5 : 5) * Math.min(1, l);
    const guarded = this.phase === "play" && this.mineHas() && this.gap() < 1.35;
    const pace = guarded ? spd * 0.58 : spd;
    if (pace > 0.2) {
      const dx = wx / l;
      const dz = wz / l;
      g.x = clamp(g.x + dx * pace * dt, COURT.minX, COURT.maxX);
      g.z = clamp(g.z + dz * pace * dt, COURT.minZ, COURT.maxZ);
      g.yaw = Math.atan2(-dx, -dz);
      g.anim = sprint && !guarded ? "sprint" : "run";
      g.face = "confident";
    } else {
      g.anim = this.mineHas() ? "dribble" : "idle";
    }
    if (this.phase === "play" && this.gap() < 0.85 && this.gap() > 0.001) {
      const nx = (g.x - this.drawX) / this.gap();
      const nz = (g.z - this.drawZ) / this.gap();
      g.x = clamp(g.x + nx * (0.85 - this.gap()), COURT.minX, COURT.maxX);
      g.z = clamp(g.z + nz * (0.85 - this.gap()), COURT.minZ, COURT.maxZ);
    }
  }

  private carry(g: Guy) {
    if (this.netDrop > 0 || g.dunk > 0) return;
    if (!g.ball.held || g.metering) return;
    const fx = -Math.sin(g.yaw);
    const fz = -Math.cos(g.yaw);
    const bob = Math.abs(Math.sin(g.animT * 8));
    g.ball.x = g.x + fx * 0.32 + fz * 0.2;
    g.ball.z = g.z + fz * 0.32 - fx * 0.2;
    g.ball.y = 0.2 + bob * 0.85;
  }

  private carryMatch() {
    if (this.netDrop > 0 || this.me.dunk > 0 || this.theirDunk > 0) return;
    if (this.matchBall.held === false) return;
    const mine = this.poss === this.side();
    const x = mine ? this.me.x : this.drawX;
    const z = mine ? this.me.z : this.drawZ;
    const yaw = mine ? this.me.yaw : this.drawYaw;
    const lift = mine ? this.me.lift : this.them.lift;
    const animT = mine ? this.me.animT : this.them.animT;
    if ((mine && (this.me.dunk > 0 || this.me.metering)) || (!mine && this.them.anim === "dunk")) return;
    const fx = -Math.sin(yaw);
    const fz = -Math.cos(yaw);
    const bob = Math.abs(Math.sin(animT * 8));
    this.matchBall.x = x + fx * 0.32 + fz * 0.2;
    this.matchBall.z = z + fz * 0.32 - fx * 0.2;
    this.matchBall.y = 0.2 + bob * 0.85 + lift;
    this.matchBall.held = true;
  }

  private beginDunk() {
    this.me.dunk = 0.85;
    this.me.anim = "dunk";
    this.dunkFromX = this.me.x;
    this.dunkFromZ = this.me.z;
    this.swatted = false;
    this.shotResolved = false;
    this.shotOwner = this.side();
    this.shotPoints = 2;
    this.wasDunk = true;
    if (this.phase === "park") this.me.ball.held = true;
    else if (this.host) this.matchBall.held = true;
    else this.send({ t: "dunk" }, true);
  }

  private beginSwish(make: boolean) {
    const ball = this.phase === "park" ? this.me.ball : this.matchBall;
    ball.x = RIM.x;
    ball.y = RIM.y - 0.02;
    ball.z = RIM.z + 0.04;
    ball.vx = 0;
    ball.vy = -3.4;
    ball.vz = 0.15;
    ball.held = false;
    ball.green = false;
    this.netDrop = make ? 0.45 : 0.01;
    if (!make && this.phase === "play") {
      this.netDrop = 0;
      this.finishSwish();
    }
  }

  private finishSwish() {
    if (this.phase === "park") {
      this.me.ball.held = true;
      this.me.face = "victory";
      this.note = this.me.anim === "dunk" ? "Dunk." : "Bucket.";
      return;
    }
    if (!this.host) return;
    if (this.shotResolved) return;
    this.note = this.swatted ? "Blocked." : this.wasDunk ? "Dunk." : "";
    this.wasDunk = false;
    this.resolveFlight(!this.swatted);
  }

  private release(local: boolean) {
    const g = this.me;
    if (!g.metering) return;
    const value = this.meterRead();
    const contested = this.handsUp();
    g.metering = false;
    g.meter = 0;
    const green = value >= (contested ? 0.96 : 0.9);
    if (this.phase === "park") this.launch(g.ball, g, green, 2);
    else if (local && this.host) {
      this.note = contested ? "Contested." : "";
      this.launch(this.matchBall, g, green, this.distRim(g) >= THREE_DIST ? 3 : 2);
      this.shotOwner = "host";
      this.shotResolved = false;
      this.swatted = false;
      this.wasDunk = false;
    } else if (local) {
      this.note = contested ? "Contested." : "";
      const scratch = ballAt(g.x, g.z);
      this.launch(scratch, g, green, this.distRim(g) >= THREE_DIST ? 3 : 2);
      this.send(
        {
          t: "shot",
          who: "guest",
          ox: scratch.x,
          oy: scratch.y,
          oz: scratch.z,
          vx: scratch.vx,
          vy: scratch.vy,
          vz: scratch.vz,
          green,
          points: this.shotPoints,
        },
        true,
      );
    }
  }

  private chaseBall(dt: number) {
    const k = 1 - Math.exp(-30 * dt);
    this.seeX += (this.matchBall.x - this.seeX) * k;
    this.seeY += (this.matchBall.y - this.seeY) * k;
    this.seeZ += (this.matchBall.z - this.seeZ) * k;
  }

  private rideGuestDunk(dt: number) {
    this.theirDunk = Math.max(0, this.theirDunk - dt);
    const u = 1 - this.theirDunk / 0.85;
    const ball = this.matchBall;
    const x = this.them.x;
    const z = this.them.z;
    if (u < 0.74) {
      ball.held = true;
      ball.x = x + (RIM.x - x) * u;
      ball.z = z + (RIM.z - z) * u;
      ball.y = 0.85 + this.them.lift + Math.min(1, u / 0.4) * 0.85;
    } else {
      const w = (u - 0.74) / 0.26;
      ball.held = true;
      ball.x = RIM.x;
      ball.z = RIM.z;
      ball.y = RIM.y + 0.28 - w * 0.55;
    }
    if (this.theirDunk <= 0) this.beginSwish(!this.swatted);
  }

  private meterRead() {
    const period = 1.12;
    const u = (this.me.meter % period) / period;
    return Math.sin(u * Math.PI);
  }

  private side(): "host" | "guest" {
    return this.host ? "host" : "guest";
  }

  private gap() {
    return Math.hypot(this.me.x - this.drawX, this.me.z - this.drawZ);
  }

  private handsUp() {
    const dx = RIM.x - this.me.x;
    const dz = RIM.z - this.me.z;
    const px = this.drawX - this.me.x;
    const pz = this.drawZ - this.me.z;
    return dx * px + dz * pz > 0 && this.gap() < 2.25;
  }

  private announceShot() {
    this.shotOwner = this.side();
    this.shotResolved = false;
    this.swatted = false;
    const b = this.matchBall;
    this.send(
      {
        t: "shot",
        who: this.side(),
        ox: b.x,
        oy: b.y,
        oz: b.z,
        vx: b.vx,
        vy: b.vy,
        vz: b.vz,
        green: b.green,
        points: this.shotPoints,
      },
      true,
    );
  }

  private acceptShot(m: { who?: "host" | "guest"; ox?: number; oy?: number; oz?: number; vx?: number; vy?: number; vz?: number; green?: boolean; points?: number }) {
    if (!m.who || m.who === this.side()) return;
    const b = this.matchBall;
    b.x = m.ox ?? b.x;
    b.y = m.oy ?? b.y;
    b.z = m.oz ?? b.z;
    b.vx = m.vx ?? 0;
    b.vy = m.vy ?? 0;
    b.vz = m.vz ?? 0;
    b.held = false;
    b.green = !!m.green;
    b.age = 0;
    this.shotPoints = m.points === 3 ? 3 : 2;
    this.shotOwner = m.who;
    this.shotResolved = false;
    this.swatted = false;
    this.wasDunk = false;
    this.note = "";
  }

  private launch(ball: Ball, from: Guy, green: boolean, points = 2) {
    const dx = RIM.x - from.x;
    const dz = RIM.z - from.z;
    const dist = Math.hypot(dx, dz) || 0.2;
    const t = clamp(0.55 + dist * 0.07, 0.55, 1.15);
    ball.x = from.x;
    ball.y = 1.7 + from.lift;
    ball.z = from.z;
    let aimX = RIM.x;
    let aimZ = RIM.z;
    if (!green) {
      const side = Math.random() < 0.5 ? -1 : 1;
      aimX += (-dz / dist) * side * 0.55;
      aimZ += (dx / dist) * side * 0.55;
    }
    ball.vx = (aimX - ball.x) / t;
    ball.vz = (aimZ - ball.z) / t;
    ball.vy = (RIM.y + 0.15 - ball.y + 0.5 * GRAV * t * t) / t;
    ball.held = false;
    ball.green = green;
    ball.age = 0;
    this.shotPoints = points;
    from.anim = "jumper";
  }

  private fly(ball: Ball, dt: number, park: boolean) {
    if (ball.held) return;
    ball.age += dt;
    ball.vy -= GRAV * dt;
    ball.x += ball.vx * dt;
    ball.y += ball.vy * dt;
    ball.z += ball.vz * dt;
    const d = Math.hypot(ball.x - RIM.x, ball.z - RIM.z);
    if (ball.green && ball.y < RIM.y + 0.35 && ball.y > RIM.y - 0.45 && d < 0.7) {
      ball.x = RIM.x;
      ball.y = RIM.y - 0.05;
      ball.z = RIM.z + 0.02;
      ball.vx = 0;
      ball.vy = -3.2;
      ball.vz = 0.12;
      ball.green = false;
      ball.held = false;
      this.netDrop = 0.4;
      if (park) this.note = "";
      return;
    }
    if (ball.y < 0.16) {
      if (this.netDrop > 0) {
        ball.y = 0.2;
        ball.vy = 0;
        return;
      }
      ball.y = 0.16;
      ball.vy *= -0.35;
      ball.vx *= 0.6;
      ball.vz *= 0.6;
      if (Math.abs(ball.vy) < 1.2 || ball.age > 2.4) {
        ball.held = true;
        if (park) {
          this.me.ball = ball;
          this.me.face = ball.green ? "victory" : "confident";
          this.note = ball.green ? "Bucket." : "Off.";
        } else this.resolveFlight(false);
      }
    }
  }

  private resolveFlight(made: boolean) {
    if (this.shotResolved || !this.shotOwner) return;
    if (this.phase === "play" && !this.host) return;
    this.shotResolved = true;
    if (this.swatted) {
      this.note = "Blocked.";
      this.scorePoss(false);
    } else {
      this.scorePoss(made);
    }
    this.pushResult();
  }

  private scorePoss(made: boolean) {
    if (made && !this.swatted) {
      const pts = this.shotPoints;
      if (this.poss === "host") this.hostScore += pts;
      else this.guestScore += pts;
      this.note = pts === 3 ? "Three." : this.note === "Dunk." ? "Dunk." : "Bucket.";
      if (!this.rules.take) this.poss = this.poss === "host" ? "guest" : "host";
    } else {
      this.poss = this.poss === "host" ? "guest" : "host";
      if (!this.note) this.note = "Off.";
    }
    this.matchBall.held = true;
    const lead = this.hostScore - this.guestScore;
    const hi = Math.max(this.hostScore, this.guestScore);
    const by = Math.abs(lead);
    if (hi >= this.rules.target && (!this.rules.winBy2 || by >= 2)) {
      this.phase = "over";
      this.overLeft = 3.2;
      this.note = lead > 0 ? "Host wins." : "Guest wins.";
      this.hostReady = false;
      this.guestReady = false;
    }
  }

  private backToPark() {
    this.phase = "park";
    this.me.ball.held = true;
    this.note = "Shoot around.";
    if (this.host) this.send({ t: "park" }, true);
  }

  private startMatch() {
    this.beginLive();
    this.send({ t: "live" }, true);
  }

  private beginLive() {
    this.phase = "play";
    this.poss = "host";
    this.hostScore = 0;
    this.guestScore = 0;
    this.hostReady = false;
    this.guestReady = false;
    if (this.host) {
      this.me.x = -1.4;
      this.me.z = 6.4;
      this.me.yaw = 0;
      this.drawX = 1.5;
      this.drawZ = 8.6;
    } else {
      this.me.x = 1.5;
      this.me.z = 8.6;
      this.me.yaw = Math.PI;
      this.drawX = -1.4;
      this.drawZ = 6.4;
      this.them.x = -1.4;
      this.them.z = 6.4;
    }
    this.matchBall = ballAt(-1.4, 6.4);
    this.matchBall.held = true;
    this.seeX = -1.4;
    this.seeY = 1.05;
    this.seeZ = 6.4;
    this.seeReady = true;
    this.theirDunk = 0;
    this.shotOwner = null;
    this.shotResolved = true;
    this.swatted = false;
    this.note = "Check. Host has it.";
  }

  private pushResult() {
    const id = Math.floor(Math.random() * 1e9) + 1;
    this.resultN = id;
    this.send(
      {
        t: "result",
        id,
        phase: this.phase,
        poss: this.poss,
        hs: this.hostScore,
        gs: this.guestScore,
        note: this.note,
      },
      true,
    );
  }

  private jumpBlock() {
    this.blockCd = 0.65;
    this.me.lift = 1.05;
    this.me.anim = "block";
    this.me.face = "focused";
    if (this.host) this.applyBlock(this.me.x, this.me.z, this.side());
    else this.send({ t: "block", x: this.me.x, z: this.me.z, side: this.side() }, true);
  }

  private applyBlock(x: number, z: number, _by: "host" | "guest") {
    if (!this.host || this.phase !== "play" || this.shotResolved) return;
    const nearBall = !this.matchBall.held && this.matchBall.y > 1.2 && Math.hypot(this.matchBall.x - x, this.matchBall.z - z) < 3;
    const nearRim = Math.hypot(x - RIM.x, z - RIM.z) < 2.8 && (this.me.dunk > 0 || this.theirDunk > 0 || this.them.anim === "dunk");
    if (!nearBall && !nearRim) return;
    this.swatted = true;
    this.shotResolved = true;
    this.matchBall.held = true;
    this.matchBall.vx = this.matchBall.vy = this.matchBall.vz = 0;
    this.note = "Blocked.";
    this.scorePoss(false);
    this.note = "Blocked.";
    this.pushResult();
  }

  private takeSteal(x: number, z: number, by: "host" | "guest") {
    if (this.phase !== "play" || !this.mineHas() || !this.matchBall.held) return;
    if (by === this.side()) return;
    const reach = Math.hypot(this.me.x - x, this.me.z - z);
    const honest = Math.hypot(this.drawX - x, this.drawZ - z);
    if (reach > 2.15 || honest > 3) return;
    this.poss = by;
    this.matchBall.held = true;
    this.note = "Picked.";
    this.shotResolved = true;
    this.pushResult();
  }

  private trySteal() {
    if (this.mineHas() || this.stealCd > 0 || !this.matchBall.held) return;
    this.stealCd = 0.4;
    this.me.anim = "steal";
    this.send({ t: "steal", x: this.me.x, z: this.me.z, side: this.side() }, true);
  }

  private resolveGuest(kind: string, meter: number) {
    const theirs = this.poss === "guest";
    if (kind === "steal" && this.poss === "host") {
      const d = Math.hypot(this.me.x - this.them.x, this.me.z - this.them.z);
      if (d < 1.35) {
        this.poss = "guest";
        this.matchBall.held = true;
        this.note = "Picked.";
      }
      return;
    }
    if (!theirs) return;
    if (kind === "dunk" && this.distRim(this.them) <= 4.1) {
      this.scorePoss(true);
      return;
    }
    if (kind === "shot") {
      const green = meter > 0.62 && meter < 0.86;
      this.launch(this.matchBall, this.them, green);
    }
  }

  private distRim(g: Guy) {
    return Math.hypot(g.x - RIM.x, g.z - RIM.z);
  }

  view(): RunView {
    const mine = this.host ? this.hostScore : this.guestScore;
    const theirs = this.host ? this.guestScore : this.hostScore;
    const play = this.phase === "play";
    const ball = this.phase === "park" ? this.me.ball : this.host ? this.matchBall : { x: this.seeX, y: this.seeY, z: this.seeZ };
    const mateOn = this.phase === "park" && this.seenThem;
    const waiting = !this.connected
      ? `Code ${this.code}. Waiting on them.`
      : this.note ||
        (play
          ? `To ${this.rules.target}${this.rules.winBy2 ? ", win by 2" : ""}. ${this.rules.take ? "Make it take it." : "Loser checks."}`
          : this.host
            ? "They're in. Press E to start. Block and steal guard the ball."
            : "They're in. The host starts. Block and steal guard the ball.");
    let prompt = "";
    let sub = "";
    if (!play && this.connected && this.host) {
      prompt = "[ RUN IT ]";
      sub = "E starts";
    }
    return {
      me: { x: this.me.x, y: this.me.lift, z: this.me.z, yaw: this.me.yaw, anim: this.me.anim, animT: this.me.animT, face: this.me.face, hide: false, drag: false },
      other: {
        x: this.drawX,
        y: this.them.lift,
        z: this.drawZ,
        yaw: this.drawYaw,
        anim: this.them.anim,
        animT: this.them.animT,
        face: this.them.face,
        hide: !this.seenThem,
        drag: false,
      },
      ball: { x: ball.x, y: ball.y, z: ball.z },
      mate: { x: this.them.ball.x, y: this.them.ball.y, z: this.them.ball.z, on: mateOn },
      us: play || this.phase === "over" ? mine : 0,
      them: play || this.phase === "over" ? theirs : 0,
      marks: play ? [] : [SPOT],
      meter: this.me.metering ? this.meterRead() : -1,
      hint: waiting,
      prompt,
      sub,
      theirName: this.theirName,
    };
  }
}

export function roomCode() {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let out = "";
  for (let i = 0; i < 4; i++) out += alphabet[Math.floor(Math.random() * alphabet.length)];
  return out;
}
