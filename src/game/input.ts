import { ACTIONS, padSide, type Action, type Binds, type PadBinds, DEFAULT_BINDS, DEFAULT_PAD } from "./types";

export type Frame = {
  ax: number;
  ay: number;
  held: Record<Action, boolean>;
  down: Record<Action, boolean>;
  lookX: number;
  lookY: number;
};

const EMPTY_HELD = () => Object.fromEntries(ACTIONS.map((a) => [a, false])) as Record<Action, boolean>;

export class Input {
  binds: Binds = structuredClone(DEFAULT_BINDS);
  padBinds: PadBinds = structuredClone(DEFAULT_PAD);
  heldKeys = new Set<string>();
  forced: Set<string> | null = null;
  lookX = 0;
  lookY = 0;
  capturing: Action | null = null;
  capturingPad: Action | null = null;
  onCapture: ((action: Action, code: string, conflict: Action | null) => void) | null = null;
  onCapturePad: ((action: Action, index: number, conflict: Action | null, shared: Action | null) => void) | null = null;
  private prev = new Set<string>();
  private prevPad = new Set<number>();

  constructor(binds?: Binds, pad?: PadBinds) {
    if (binds) this.binds = structuredClone(binds);
    if (pad) this.padBinds = structuredClone(pad);
    this.onKeyDown = this.onKeyDown.bind(this);
    this.onKeyUp = this.onKeyUp.bind(this);
    this.onMouseDown = this.onMouseDown.bind(this);
    this.onMouseUp = this.onMouseUp.bind(this);
    this.onMove = this.onMove.bind(this);
    this.onBlur = this.onBlur.bind(this);
    window.addEventListener("keydown", this.onKeyDown);
    window.addEventListener("keyup", this.onKeyUp);
    window.addEventListener("mousedown", this.onMouseDown);
    window.addEventListener("mouseup", this.onMouseUp);
    window.addEventListener("mousemove", this.onMove);
    window.addEventListener("blur", this.onBlur);
    this.padTimer = window.setInterval(() => this.watchPad(), 16);
  }

  setBinds(binds: Binds) {
    this.binds = structuredClone(binds);
  }

  setPad(pad: PadBinds) {
    this.padBinds = structuredClone(pad);
  }

  setKeys(codes: string[]) {
    this.forced = new Set(codes);
  }

  private codeActive(code: string) {
    if (this.forced) return this.forced.has(code);
    return this.heldKeys.has(code);
  }

  private onKeyDown(e: KeyboardEvent) {
    if (this.capturing && !e.repeat) {
      e.preventDefault();
      this.assign(this.capturing, e.code);
      return;
    }
    const tag = (e.target as HTMLElement | null)?.tagName;
    if (tag === "INPUT" || tag === "TEXTAREA") return;
    this.heldKeys.add(e.code);
    if (!e.repeat) this.queuedCodes.add(e.code);
    if (["Space", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(e.code)) e.preventDefault();
  }

  private onKeyUp(e: KeyboardEvent) {
    this.heldKeys.delete(e.code);
  }

  private onMouseDown(e: MouseEvent) {
    const code = `Mouse${e.button}`;
    if (this.capturing) {
      e.preventDefault();
      this.assign(this.capturing, code);
      return;
    }
    this.heldKeys.add(code);
    this.queuedCodes.add(code);
  }

  private onMouseUp(e: MouseEvent) {
    this.heldKeys.delete(`Mouse${e.button}`);
  }

  private onMove(e: MouseEvent) {
    if (this.forced) return;
    this.lookX += e.movementX;
    this.lookY += e.movementY;
  }

  private onBlur() {
    this.heldKeys.clear();
  }

  private assign(action: Action, code: string) {
    let conflict: Action | null = null;
    for (const a of ACTIONS) {
      if (a !== action && this.binds[a].includes(code)) conflict = a;
    }
    if (conflict) this.binds[conflict] = this.binds[conflict].filter((c) => c !== code);
    this.binds[action] = [code];
    this.capturing = null;
    this.onCapture?.(action, code, conflict);
  }

  private assignPad(action: Action, index: number) {
    let conflict: Action | null = null;
    const mine = padSide(action);
    for (const a of ACTIONS) {
      if (a === action || !this.padBinds[a].includes(index)) continue;
      const theirs = padSide(a);
      if (mine !== "any" && theirs !== "any" && mine !== theirs) continue;
      conflict = a;
    }
    if (conflict) this.padBinds[conflict] = this.padBinds[conflict].filter((n) => n !== index);
    this.padBinds[action] = [index];
    const shared = ACTIONS.find((a) => a !== action && this.padBinds[a].includes(index)) ?? null;
    this.capturingPad = null;
    this.onCapturePad?.(action, index, conflict, shared);
  }

  private connectedPad() {
    const list = navigator.getGamepads?.();
    if (!list) return null;
    for (const pad of list) {
      if (pad && pad.connected) return pad;
    }
    return null;
  }

  startCapture(action: Action) {
    this.capturing = action;
    this.capturingPad = null;
  }

  startPadCapture(action: Action) {
    this.capturingPad = action;
    this.capturing = null;
  }

  resetBinds() {
    this.binds = structuredClone(DEFAULT_BINDS);
  }

  resetPad() {
    this.padBinds = structuredClone(DEFAULT_PAD);
  }

  setTouch(ax: number, ay: number, held: Partial<Record<Action, boolean>>) {
    this.touchAx = ax;
    this.touchAy = ay;
    this.touchHeld = held;
  }

  touchAx = 0;
  touchAy = 0;
  touchHeld: Partial<Record<Action, boolean>> = {};
  ignoreTouch = false;
  private prevTouch: Partial<Record<Action, boolean>> = {};
  private queued = new Set<Action>();
  private queuedCodes = new Set<string>();
  private queuedPad = new Set<number>();
  private padWatch = new Set<number>();
  private padTimer = 0;

  note(action: Action) {
    this.queued.add(action);
  }

  snapshot(offense = false): Frame {
    const held = EMPTY_HELD();
    const down = EMPTY_HELD();
    const active = new Set<string>();
    for (const a of ACTIONS) {
      const touched = !this.ignoreTouch && !!this.touchHeld[a];
      const on = this.binds[a].some((c) => this.codeActive(c)) || touched;
      held[a] = on;
      const was = this.prev.has(a) || (!this.ignoreTouch && !!this.prevTouch[a]);
      down[a] = on && !was;
      if (on) active.add(a);
    }
    this.applyQueued(held, down, active, offense);
    let ax = (held.right ? 1 : 0) - (held.left ? 1 : 0);
    let ay = (held.up ? 1 : 0) - (held.down ? 1 : 0);
    ax = Math.max(-1, Math.min(1, ax + this.touchAx));
    ay = Math.max(-1, Math.min(1, ay + this.touchAy));
    const pad = this.connectedPad();
    const pressed = new Set<number>();
    if (pad) {
      for (let i = 0; i < pad.buttons.length; i++) {
        const button = pad.buttons[i];
        if (button && (button.pressed || button.value >= 0.55)) pressed.add(i);
      }
    }
    if (pad && this.capturingPad) {
      for (const i of pressed) {
        if (!this.prevPad.has(i)) {
          this.assignPad(this.capturingPad, i);
          break;
        }
      }
    } else if (pad && !this.forced) {
      const dz = 0.18;
      const lx = Math.abs(pad.axes[0] ?? 0) > dz ? pad.axes[0] : 0;
      const ly = Math.abs(pad.axes[1] ?? 0) > dz ? -pad.axes[1] : 0;
      ax = Math.max(-1, Math.min(1, ax + lx));
      ay = Math.max(-1, Math.min(1, ay + ly));
      for (const a of ACTIONS) {
        if (!this.padBinds[a].some((i) => pressed.has(i))) continue;
        const kind = padSide(a);
        if (kind !== "any" && kind !== (offense ? "off" : "def")) continue;
        if (!held[a]) down[a] = !this.prev.has(a);
        held[a] = true;
        active.add(a);
      }
      if (held.up) ay = Math.max(ay, 1);
      if (held.down) ay = Math.min(ay, -1);
      if (held.left) ax = Math.min(ax, -1);
      if (held.right) ax = Math.max(ax, 1);
    }
    this.prev = active;
    this.prevPad = pressed;
    this.prevTouch = { ...this.touchHeld };
    this.queued.clear();
    this.queuedCodes.clear();
    this.queuedPad.clear();
    const frame = { ax, ay, held, down, lookX: this.lookX, lookY: this.lookY };
    this.lookX = 0;
    this.lookY = 0;
    return frame;
  }

  private applyQueued(held: Record<Action, boolean>, down: Record<Action, boolean>, active: Set<string>, offense: boolean) {
    const hit = (a: Action) => {
      if (!held[a]) down[a] = true;
      held[a] = true;
      active.add(a);
    };
    for (const a of ACTIONS) {
      if (this.queued.has(a) || this.binds[a].some((c) => this.queuedCodes.has(c))) hit(a);
    }
    if (!this.forced && this.queuedPad.size) {
      for (const a of ACTIONS) {
        if (!this.padBinds[a].some((i) => this.queuedPad.has(i))) continue;
        const kind = padSide(a);
        if (kind !== "any" && kind !== (offense ? "off" : "def")) continue;
        hit(a);
      }
    }
  }

  private watchPad() {
    const pad = this.connectedPad();
    if (!pad) return;
    for (let i = 0; i < pad.buttons.length; i++) {
      const button = pad.buttons[i];
      const on = !!button && (button.pressed || button.value >= 0.55);
      if (on && !this.padWatch.has(i) && !this.capturingPad && !this.forced) this.queuedPad.add(i);
      if (on) this.padWatch.add(i);
      else this.padWatch.delete(i);
    }
  }

  dispose() {
    window.removeEventListener("keydown", this.onKeyDown);
    window.removeEventListener("keyup", this.onKeyUp);
    window.removeEventListener("mousedown", this.onMouseDown);
    window.removeEventListener("mouseup", this.onMouseUp);
    window.removeEventListener("mousemove", this.onMove);
    window.removeEventListener("blur", this.onBlur);
    window.clearInterval(this.padTimer);
  }
}
