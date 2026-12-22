import type { Settings } from "./types";

type Mode = "silent" | "menu" | "game" | "heat";

const BASE = import.meta.env.BASE_URL || "/";

export const MIXTAPES = [
  { id: "summer", name: "Skate Rat", src: `${BASE}music/skate-rat.mp3` },
  { id: "asphalt", name: "Armadillah Shells", src: `${BASE}music/armadillah-shells.mp3` },
  { id: "tournament", name: "XXX Beat", src: `${BASE}music/xxx-beat.mp3` },
  { id: "crown", name: "Jaskey", src: `${BASE}music/jaskey.mp3` },
  { id: "blacktop", name: "Drift Phonk", src: `${BASE}music/drift-phonk.mp3` },
] as const;

export type MixtapeId = (typeof MIXTAPES)[number]["id"];

export class AudioBus {
  ctx: AudioContext | null = null;
  master: GainNode | null = null;
  music: GainNode | null = null;
  sfxGain: GainNode | null = null;
  settings: Settings | null = null;
  mode: Mode = "silent";
  timer = 0;
  step = 0;
  noise: AudioBuffer | null = null;
  alive = true;
  track = 0;
  energy = 0.28;
  private hype = 20;
  private surge = 0;
  private scratch = 0;
  crowdGain: GainNode | null = null;
  private decks: HTMLAudioElement[] = [];
  private deckGains: GainNode[] = [];
  private deckBus: GainNode | null = null;
  private color: BiquadFilterNode | null = null;
  private wired = false;
  private playing = -1;
  private retire: { i: number; left: number } | null = null;

  unlock() {
    if (this.ctx) {
      if (this.ctx.state === "suspended") void this.ctx.resume();
      return;
    }
    const ctx = new AudioContext();
    this.ctx = ctx;
    this.master = ctx.createGain();
    this.music = ctx.createGain();
    this.sfxGain = ctx.createGain();
    this.music.connect(this.master);
    this.sfxGain.connect(this.master);
    this.crowdGain = ctx.createGain();
    this.crowdGain.gain.value = 0;
    this.crowdGain.connect(this.master);
    this.master.connect(ctx.destination);
    const n = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = n.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    this.noise = n;
    this.wireDecks();
    this.primeDecks();
    this.apply();
    if (this.mode === "silent") this.mode = "menu";
  }

  /** Gesture-unlock every record so a later crossfade is allowed to start. */
  private primeDecks() {
    for (const el of this.decks) {
      void el.play().then(() => {
        if (this.playing >= 0 && this.decks[this.playing] === el) return;
        el.pause();
        try { el.currentTime = 0; } catch { /* not seekable yet */ }
      }).catch(() => {});
    }
  }

  private wireDecks() {
    if (this.wired || !this.ctx || !this.music) return;
    const ctx = this.ctx;
    this.deckBus = ctx.createGain();
    this.deckBus.gain.value = 0.85;
    this.color = ctx.createBiquadFilter();
    this.color.type = "lowpass";
    this.color.frequency.value = 18000;
    this.color.Q.value = 0.4;
    this.deckBus.connect(this.color);
    this.color.connect(this.music);
    for (const tape of MIXTAPES) {
      const el = new Audio(tape.src);
      el.loop = false;
      el.preload = "none";
      const src = ctx.createMediaElementSource(el);
      const g = ctx.createGain();
      g.gain.value = 0;
      src.connect(g);
      g.connect(this.deckBus);
      this.decks.push(el);
      this.deckGains.push(g);
    }
    this.wired = true;
  }

  /** Drop or resume a record. Does not restart a song that is already up. */
  private spinTo(index: number, drop: boolean) {
    this.wireDecks();
    if (!this.ctx || !this.decks[index]) return;
    if (this.playing === index && !drop) {
      const same = this.decks[index];
      if (same.paused) void same.play().catch(() => {});
      return;
    }
    const now = this.ctx.currentTime;
    const next = this.decks[index];
    if (drop) {
      try { next.currentTime = 0; } catch { /* ignore */ }
    }
    const g = this.deckGains[index].gain;
    g.cancelScheduledValues(now);
    g.setValueAtTime(0.0001, now);
    g.linearRampToValueAtTime(1, now + (drop ? 0.38 : 0.22));
    void next.play().catch(() => {});
    if (this.playing >= 0 && this.playing !== index) {
      const prev = this.playing;
      const pg = this.deckGains[prev].gain;
      pg.cancelScheduledValues(now);
      pg.setValueAtTime(Math.max(0.0001, pg.value), now);
      pg.linearRampToValueAtTime(0.0001, now + 0.24);
      this.retire = { i: prev, left: 0.3 };
    }
    this.playing = index;
    if (this.color) {
      const f = this.color.frequency;
      f.cancelScheduledValues(now);
      if (drop) {
        f.setValueAtTime(680, now);
        f.exponentialRampToValueAtTime(17500, now + 0.5);
      } else {
        f.setValueAtTime(17500, now);
      }
    }
  }

  setSettings(s: Settings) {
    this.settings = s;
    this.apply();
  }

  private apply() {
    if (!this.master || !this.music || !this.sfxGain || !this.settings) return;
    const m = this.settings.mute ? 0 : this.settings.master;
    this.master.gain.value = m;
    this.music.gain.value = this.settings.music;
    this.sfxGain.gain.value = this.settings.sfx;
  }

  setMode(mode: Mode) {
    this.unlock();
    this.mode = mode;
    if (mode === "silent") {
      for (const el of this.decks) el.pause();
      return;
    }
    this.spinTo(this.track, false);
  }

  trackName() {
    return MIXTAPES[this.track]?.name ?? "Skate Rat";
  }

  trackId(): MixtapeId {
    return MIXTAPES[this.track]?.id ?? "summer";
  }

  warps() {
    return (this.mode === "game" || this.mode === "heat") && this.trackId() === "blacktop";
  }

  setHype(h: number) {
    this.hype = h;
  }

  spike(n: number) {
    this.surge = Math.min(1, this.surge + n);
  }

  pick(index: number) {
    this.unlock();
    this.track = ((index % MIXTAPES.length) + MIXTAPES.length) % MIXTAPES.length;
    this.spinTo(this.track, true);
    return this.trackName();
  }

  /** Crossfade. The decks, not a menu. */
  heez() {
    this.unlock();
    this.track = (this.track + 1) % MIXTAPES.length;
    this.scratch = 0.42;
    this.surge = Math.min(1, this.surge + 0.22);
    this.sfx("scratch");
    this.spinTo(this.track, true);
    return this.trackName();
  }

  tick(dt: number) {
    if (!this.ctx || !this.music || this.mode === "silent" || this.settings?.mute) {
      if (this.settings?.mute) for (const el of this.decks) if (!el.paused) el.pause();
      return;
    }
    const base = 0.14 + (this.hype / 100) * 0.5 + (this.mode === "heat" ? 0.16 : 0);
    this.surge = Math.max(0, this.surge - dt * 0.2);
    const goal = Math.min(1, base + this.surge);
    this.energy += (goal - this.energy) * (1 - Math.exp(-1.8 * dt));
    if (this.crowdGain) this.crowdGain.gain.value = this.energy * 0.05 * (this.settings?.music ?? 1);
    if (this.retire) {
      this.retire.left -= dt;
      if (this.retire.left <= 0) {
        this.decks[this.retire.i]?.pause();
        this.retire = null;
      }
    }
    const el = this.decks[this.track];
    if (el?.ended) {
      this.track = (this.track + 1) % MIXTAPES.length;
      this.spinTo(this.track, true);
    } else if (this.playing !== this.track || el?.paused) this.spinTo(this.track, false);
    if (this.deckBus) {
      const menu = this.mode === "menu" ? 0.72 : this.mode === "heat" ? 0.96 : 0.84;
      const target = Math.min(1, menu + this.energy * 0.06);
      this.deckBus.gain.setTargetAtTime(target, this.ctx.currentTime, 0.35);
    }
    if (this.scratch > 0) {
      const prev = this.scratch;
      this.scratch = Math.max(0, this.scratch - dt);
      if (Math.floor(prev * 8) !== Math.floor(this.scratch * 8)) this.skrrrt();
    }
  }

  private skrrrt() {
    this.noiseBurst(420 + (0.42 - this.scratch) * 4200, 0.045, 2.4, 0.05, "sfx");
  }

  private noiseBurst(freq: number, dur: number, q: number, gain: number, dest: "sfx" | "music" | "crowd" = "music") {
    if (!this.ctx || !this.noise || !this.sfxGain || !this.music) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noise;
    const f = this.ctx.createBiquadFilter();
    f.type = "bandpass";
    f.frequency.value = freq;
    f.Q.value = q;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(gain, this.ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, this.ctx.currentTime + dur);
    src.connect(f);
    f.connect(g);
    const out = dest === "sfx" ? this.sfxGain : dest === "crowd" ? this.crowdGain : this.music;
    if (!out) return;
    g.connect(out);
    src.start();
    src.stop(this.ctx.currentTime + dur + 0.02);
  }

  sfx(id: string) {
    this.unlock();
    if (!this.ctx || !this.sfxGain || this.settings?.mute) return;
    const t = this.ctx.currentTime;
    const blip = (freq: number, dur: number, type: OscillatorType, gain: number) => {
      const o = this.ctx!.createOscillator();
      const g = this.ctx!.createGain();
      o.type = type;
      o.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(gain, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g);
      g.connect(this.sfxGain!);
      o.start(t);
      o.stop(t + dur + 0.02);
    };
    switch (id) {
      case "dribble":
        this.noiseBurst(140, 0.07, 0.7, 0.2, "sfx");
        break;
      case "squeak":
        this.noiseBurst(2400, 0.05, 4, 0.06, "sfx");
        break;
      case "swish":
        this.noiseBurst(3200, 0.18, 0.6, 0.12, "sfx");
        break;
      case "green":
        blip(740, 0.07, "sine", 0.07);
        blip(1180, 0.1, "sine", 0.06);
        blip(1560, 0.16, "triangle", 0.05);
        this.noiseBurst(2400, 0.12, 0.4, 0.05, "sfx");
        break;
      case "ankle":
        this.noiseBurst(160, 0.14, 1.1, 0.24, "sfx");
        blip(92, 0.16, "square", 0.09);
        blip(180, 0.08, "triangle", 0.05);
        break;
      case "swat":
        this.noiseBurst(520, 0.09, 2.4, 0.22, "sfx");
        blip(240, 0.1, "sawtooth", 0.08);
        blip(90, 0.14, "sine", 0.1);
        break;
      case "block":
        blip(150, 0.18, "triangle", 0.12);
        this.noiseBurst(280, 0.16, 1.5, 0.18, "sfx");
        blip(420, 0.06, "square", 0.04);
        break;
      case "pass":
        this.noiseBurst(980, 0.1, 0.7, 0.1, "sfx");
        blip(640, 0.06, "sine", 0.04);
        break;
      case "rim":
        blip(420, 0.14, "square", 0.07);
        this.noiseBurst(900, 0.12, 2, 0.12, "sfx");
        break;
      case "board":
        blip(180, 0.16, "triangle", 0.1);
        this.noiseBurst(400, 0.14, 1, 0.14, "sfx");
        break;
      case "dunk":
        blip(90, 0.28, "sine", 0.22);
        this.noiseBurst(200, 0.22, 0.5, 0.25, "sfx");
        break;
      case "cheer":
        this.noiseBurst(800, 0.4, 0.4, 0.1, "sfx");
        this.noiseBurst(1600, 0.35, 0.3, 0.06, "sfx");
        break;
      case "groan":
        this.noiseBurst(300, 0.3, 0.5, 0.07, "sfx");
        break;
      case "whistle":
        blip(1480, 0.18, "sine", 0.06);
        blip(1760, 0.16, "sine", 0.04);
        break;
      case "buzzer":
        blip(140, 0.45, "sawtooth", 0.05);
        break;
      case "click":
        blip(660, 0.05, "square", 0.04);
        break;
      case "hover":
        blip(520, 0.03, "sine", 0.02);
        break;
      case "whoosh":
        this.noiseBurst(1200, 0.16, 0.5, 0.08, "sfx");
        break;
      case "steal":
        blip(240, 0.1, "square", 0.07);
        break;
      case "plant":
        this.noiseBurst(180, 0.06, 1.4, 0.12, "sfx");
        this.noiseBurst(900, 0.04, 2.2, 0.05, "sfx");
        break;
      case "snap":
        blip(980, 0.04, "square", 0.06);
        blip(1460, 0.07, "triangle", 0.05);
        this.noiseBurst(2200, 0.05, 3.2, 0.08, "sfx");
        break;
      case "scratch":
        this.noiseBurst(300, 0.08, 1.2, 0.12, "sfx");
        this.noiseBurst(1800, 0.16, 4, 0.1, "sfx");
        blip(140, 0.12, "sawtooth", 0.05);
        break;
      case "coin":
        blip(880, 0.08, "square", 0.05);
        blip(1320, 0.12, "square", 0.04);
        break;
      case "talk":
        blip(300 + Math.random() * 80, 0.05, "square", 0.02);
        break;
      default:
        break;
    }
  }

  dispose() {
    this.alive = false;
    void this.ctx?.close();
  }
}
