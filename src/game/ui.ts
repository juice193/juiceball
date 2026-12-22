import { ACTIONS, ACTION_LABEL, bindLabel, padLabel, padSide, type Action, type Grade, type PadBinds } from "./types";

export type Hud = {
  us: number;
  them: number;
  clock: string;
  shot: string;
  target: string;
  stam: number;
  swag: number;
  hype: number;
  meter: number;
  skill: string;
  ult: string;
  heat: boolean;
  hint: string;
  clamp: boolean;
};

export class UI {
  shell: HTMLElement;
  private screens: Record<string, HTMLElement> = {};
  private focusIdx = 0;
  private floats: HTMLElement[] = [];
  onAction: ((id: string) => void) | null = null;
  onSkill: ((id: string) => void) | null = null;
  onFit: ((id: string) => void) | null = null;
  onCos: ((id: string) => void) | null = null;
  onBind: ((action: Action) => void) | null = null;
  onBindPad: ((action: Action) => void) | null = null;
  onResetBinds: (() => void) | null = null;
  onResetPad: (() => void) | null = null;
  onSetting: ((key: string, value: number | string | boolean) => void) | null = null;
  onName: ((name: string) => void) | null = null;
  onTouch: ((ax: number, ay: number, held: Partial<Record<Action, boolean>>) => void) | null = null;
  onTouchEdge: ((action: Action) => void) | null = null;
  touchHeld: Partial<Record<Action, boolean>> = {};

  constructor(root: HTMLElement) {
    root.innerHTML = "";
    this.shell = document.createElement("div");
    this.shell.className = "sl-shell";
    this.shell.innerHTML = `
      <div class="sl-screen" data-screen="intro">
        <p class="sl-kicker">Juicebox & Kerflooey present</p>
        <p class="sl-stamp">JB</p>
        <h1 class="sl-logo">JUICEBALL</h1>
        <p class="sl-tag">Style is the objective.</p>
        <p class="sl-skip">ANY KEY OR CLICK TO SKIP</p>
      </div>
      <div class="sl-screen" data-screen="menu">
        <div class="sl-menu-copy">
          <p class="sl-kicker" id="menu-kicker">1 ON 1</p>
          <p class="sl-stamp">JB</p>
          <h1 class="sl-logo sl-logo-sm">JUICEBALL</h1>
          <p class="sl-quote" id="menu-quote">"We ran one gym. The banners came later."</p>
        </div>
        <div class="sl-nav" id="menu-nav"></div>
      </div>
      <div class="sl-screen" data-screen="career">
        <div class="sl-story">
          <div class="sl-story-top">
            <p class="sl-kicker" id="career-kicker">TAPE 01</p>
            <button data-go="menu" class="sl-btn sl-story-street" type="button">Street</button>
          </div>
          <h2 id="career-now">LOCAL COURTS</h2>
          <p id="career-who" class="sl-story-who"></p>
          <p id="career-juice" class="sl-story-line sl-line-j"></p>
          <p id="career-kerf" class="sl-story-line sl-line-k"></p>
          <div id="career-pips" class="sl-pips"></div>
          <div class="sl-story-nav">
            <button data-go="circuit-prev" class="sl-btn" type="button">Prev</button>
            <button data-go="circuit-play" class="sl-btn sl-btn-hot" type="button">Tip off</button>
            <button data-go="circuit-next" class="sl-btn" type="button">Next</button>
          </div>
        </div>
      </div>
      <div class="sl-screen" data-screen="hub">
        <div class="sl-hub">
          <div class="sl-story-top">
            <p class="sl-kicker" id="hub-kicker">THE TROPHY ROOM</p>
            <button data-go="menu" class="sl-btn sl-story-street" type="button">Street</button>
          </div>
          <div class="sl-hub-meters">
            <label>MYTH <i id="hub-myth"></i></label>
            <label class="real">REALITY <i id="hub-real"></i></label>
          </div>
          <p class="sl-kicker" id="hub-where"></p>
          <h2 id="hub-title"></h2>
          <p id="hub-line" class="sl-body"></p>
          <div id="hub-actions" class="sl-nav"></div>
          <div id="hub-spots" class="sl-spots"></div>
        </div>
      </div>
      <div class="sl-screen sl-scroll" data-screen="brief">
        <p class="sl-kicker" id="brief-kicker"></p>
        <h2 id="brief-title"></h2>
        <p id="brief-body" class="sl-body"></p>
        <ul class="sl-how">
          <li>Hold shoot, release at the top of the meter. Green goes in.</li>
          <li>V dunks from within a step of the rim, the same distance every direction. Flip dunk uses that same range. Showtime and the other special finishes can take off from farther.</li>
          <li>X passes to Juicebox or Kerflooey. They hold it and the defender stays on you. Shoot for a cousin 1. Dunk for an alley-oop.</li>
        </ul>
        <div class="sl-row"><button data-go="tip" class="sl-btn sl-btn-hot">Tip off</button><button data-go="back" class="sl-btn">Back</button></div>
      </div>
      <div class="sl-screen" data-screen="two">
        <button data-go="two-back" class="sl-two-back" type="button">Back to Juiceball</button>
        <div class="sl-menu-copy">
          <p class="sl-kicker">THE OTHER COURT</p>
          <h1 class="sl-logo sl-logo-sm">JUICEBALL 2.0</h1>
          <p class="sl-quote" id="two-quote">Their court. Two main characters. Pick a mode.</p>
          <p class="sl-body" id="two-body">Shootaround is Crown and Lane. Pass, and you control whoever has the ball. Pulp and Kerflip are one mode, not the whole game.</p>
        </div>
        <div class="sl-nav">
          <button data-go="two-how" class="sl-btn" type="button">How 2.0 works</button>
          <button data-go="two-lane" class="sl-btn" type="button">Lane</button>
          <button data-go="two-challenge" class="sl-btn" type="button">Pulp & Kerflip</button>
          <button data-go="two-shoot" class="sl-btn sl-btn-hot" type="button">Shootaround</button>
        </div>
      </div>
      <div class="sl-screen sl-scroll" data-screen="quick">
        <h2>QUICK GAME</h2>
        <div id="quick-body"></div>
        <div class="sl-row"><button data-go="tip" class="sl-btn sl-btn-hot">Tip off</button><button data-go="menu" class="sl-btn">Back</button></div>
      </div>
      <div class="sl-screen" data-screen="loadout">
        <div class="sl-sheet">
          <h2>THE CROWN</h2>
          <label class="sl-field">Name <input id="name-input" maxlength="12" /></label>
          <p class="sl-body">Drag the court to turn.</p>
          <p class="sl-kicker" id="body-kicker">Body</p>
          <div id="body-row" class="sl-chips"></div>
          <div id="fit-row" class="sl-chips"></div>
          <div id="cos-row" class="sl-list"></div>
          <button data-go="menu" class="sl-btn">Back</button>
        </div>
      </div>
      <div class="sl-screen" data-screen="stance">
        <div class="sl-sheet">
          <h2>STANCES</h2>
          <p class="sl-body">Tap the gold hip dot and slide Squat. If the shoes go through the court, slide Lift to the right on the hips or on a knee. Drag empty court to turn.</p>
          <div id="stance-picks" class="sl-chips">
            <button data-go="stance-idle" class="sl-btn sl-btn-hot" type="button">Idle</button>
            <button data-go="stance-dribble" class="sl-btn" type="button">Dribble</button>
            <button data-go="stance-clamp" class="sl-btn" type="button">Clamp</button>
            <button data-go="stance-steal" class="sl-btn" type="button">Steal</button>
            <button data-go="stance-block" class="sl-btn" type="button">Block</button>
            <button data-go="stance-taunt" class="sl-btn" type="button">Taunt</button>
          </div>
          <div id="stance-sliders"></div>
          <button data-go="stance-save" class="sl-btn sl-btn-hot" type="button">Save</button>
          <button data-go="juice-stances" class="sl-btn" type="button">Juicebox poses</button>
          <button data-go="stance-revert" class="sl-btn" type="button">Revert</button>
          <button data-go="stance-reset" class="sl-btn" type="button">Reset this stance</button>
          <p class="sl-body">Reset this stance puts the draft back to the built-in pose. Save it if you want the game to use that. Settings also has Reset stances, which throws every saved pose out even if this screen is a mess.</p>
          <button data-go="stance-back" class="sl-btn" type="button">Back</button>
        </div>
      </div>
      <div class="sl-screen" data-screen="jumper">
        <div class="sl-sheet">
          <h2>JUMPSHOT</h2>
          <p class="sl-body">Ten forms. The one you pick is the jumper you shoot with. It plays on the court behind this list.</p>
          <div id="shot-list" class="sl-list"></div>
          <button data-go="jumper-back" class="sl-btn" type="button">Back</button>
        </div>
      </div>
      <div class="sl-screen" data-screen="dunks">
        <div class="sl-sheet">
          <h2>DUNK</h2>
          <p class="sl-body">The regular dunk, plus ten others. The ball stays in the hand until it is in the net. Range and timing do not change.</p>
          <div id="dunk-list" class="sl-list"></div>
          <button data-go="dunks-back" class="sl-btn" type="button">Back</button>
        </div>
      </div>
      <div class="sl-screen sl-scroll" data-screen="skills">
        <h2>SKILLS</h2>
        <p class="sl-body">Four actives, two passives, one ultimate. Stats are earned, never bought.</p>
        <div id="skill-list" class="sl-list"></div>
        <button data-go="menu" class="sl-btn">Back</button>
      </div>
      <div class="sl-screen sl-scroll" data-screen="runit">
        <h2>RUN IT UP</h2>
        <div id="runit-body"></div>
      </div>
      <div class="sl-screen sl-scroll" data-screen="music">
        <h2>MUSIC</h2>
        <p class="sl-body">Tracks play through, then the next one starts. Off The Heezy still changes the record courtside.</p>
        <div id="music-list" class="sl-list"></div>
        <button data-go="menu" class="sl-btn">Back</button>
      </div>
      <div class="sl-screen sl-scroll" data-screen="mixtape">
        <h2>THE MIXTAPE</h2>
        <div id="tape-list" class="sl-list"></div>
        <button data-go="menu" class="sl-btn">Back</button>
      </div>
      <div class="sl-screen sl-scroll" data-screen="how">
        <h2>HOW TO BALL</h2>
        <ul class="sl-how">
          <li>Story Mode is the trophy room, and you walk it. The Crown moves. Cousins, the board, witnesses, and memories are places. Press E to listen, read, or step through a gate. It is not a chapter list.</li>
          <li>Juiceball 2.0 is the other game at the end of the street. Pulp and Kerflip talk, then stand on the sideline. Shootaround is Crown and Lane: pass, and you control whoever has the ball. Pulp & Kerflip is the challenge mode. There is no story mode there yet.</li>
          <li>Hold Space or the left mouse to shoot. Release in the orange zone.</li>
          <li>Inside the arc is 2. Outside is 3. Logo bombs with the right skill are 4.</li>
          <li>V dunks from within a step of the rim, the same distance every direction. Flip dunk uses that same range. Other special finishes can leave from farther out.</li>
          <li>C crosses. E uses the equipped skill. Z cycles skills. Stepback opens a bigger green for 2 seconds. Fader leans back: tighter green, harder to block, and a logo make is 4. Slippin and Slidin drops, spins past them, then bursts the other way.</li>
          <li>Off the Heezy connects four times out of five. The miss is a turnover. Off the Glass is a soft toss — wait, then press V to catch it and slam.</li>
          <li>Behind the right baseline, just past the hoop, DJ Off The Heezy has been set up since before anyone kept score. Walk over between possessions and press E. You are not crossing a defender. You are crossfading the court. He scratches, the booth yells, and the record changes: Skate Rat, Armadillah Shells, XXX Beat, Jaskey, Drift Phonk.</li>
          <li>Q steals. F blocks. R is the ultimate, and it only works when HYPE is full. T taunts. G holds Clamp, a low guard. Sit in it and a cross cannot break your ankles, but you lose sprint, closeouts, and stamina. Snap G as the move lands and those ankle-break odds flip onto the ball handler. READ means you ate it. CLAMPED stumbles them off the dribble. PICKED CLEAN pops the ball. LOCKED takes it. Letting go sticks you for half a second.</li>
          <li>X passes to the booth. Shoot while they hold it and the cousin scores 1. You can jump and block that shot. Dunk while they hold it for an alley-oop.</li>
          <li>Showtime, from the paint, cycles windmill, 360, tomahawk, and cradle. Apex Catch, on defense, jumps the jumper and keeps the ball.</li>
          <li>First to the number. Make it, take it. Win by 2 until the mercy rule.</li>
          <li>SWAG is your confidence. Buckets, dunks, crosses, and swats raise it. Misses, blocks, and getting crossed drop it. Around 75 or higher you run a little faster, catch your breath faster, and the green is a bit easier. Under 30 you drag: slower, tighter green, slumped, with a heavy ring at your feet. Ice Grill cuts those drops about in half.</li>
          <li>HYPE is the crowd. It only goes up. Dunks, greens, and broken ankles fill it fastest. Ultimates only fire when the bar is full. Then the court stays hot for the rest of the game: more style, a little more speed, an easier green, and an orange score.</li>
          <li>Heat Check is a short green boost on your ultimate. It is not the same as a full HYPE bar. Both bars reset next game. Stamina comes back on its own and will not stick on empty.</li>
        </ul>
        <button data-go="menu" class="sl-btn">Back</button>
      </div>
      <div class="sl-screen sl-scroll" data-screen="settings">
        <h2>SETTINGS</h2>
        <div class="sl-tabs">
          <button data-tab="controls" class="sl-btn">Controls</button>
          <button data-tab="audio" class="sl-btn">Audio</button>
          <button data-tab="music" class="sl-btn">Music</button>
          <button data-tab="video" class="sl-btn">Video</button>
          <button data-tab="game" class="sl-btn">Game</button>
        </div>
        <div id="settings-body"></div>
        <button data-go="back" class="sl-btn">Back</button>
      </div>
      <div class="sl-screen sl-scroll" data-screen="credits">
        <h2>THE BOOTH</h2>
        <div class="sl-tabs">
          <button data-go="booth-tab:about" class="sl-btn" type="button">The Booth</button>
          <button data-go="booth-tab:tape" class="sl-btn" type="button">Mixtape</button>
        </div>
        <div id="booth-body"></div>
        <button data-go="menu" class="sl-btn">Back</button>
      </div>
      <div class="sl-screen sl-scroll" data-screen="pause">
        <h2>PAUSED</h2>
        <div class="sl-nav">
          <button data-go="resume" class="sl-btn sl-btn-hot">Resume</button>
          <button data-go="restart" class="sl-btn">Restart</button>
          <button data-go="how" class="sl-btn">How to ball</button>
          <button data-go="settings" class="sl-btn">Settings</button>
          <button data-go="quit" class="sl-btn">Quit to menu</button>
        </div>
      </div>
      <div class="sl-screen sl-scroll" data-screen="results">
        <p class="sl-kicker" id="res-kicker"></p>
        <h2 id="res-title"></h2>
        <p id="res-grade" class="sl-grade"></p>
        <p id="res-body" class="sl-body"></p>
        <div class="sl-row">
          <button data-go="rematch" class="sl-btn sl-btn-hot">Run it back</button>
          <button data-go="air" class="sl-btn sl-btn-hot" id="res-air" type="button" style="display:none">Air the Tape</button>
          <button data-go="bury" class="sl-btn" id="res-bury" type="button" style="display:none">Bury the Tape</button>
          <button data-go="next" class="sl-btn" id="res-next">Next</button>
          <button data-go="menu" class="sl-btn">Menu</button>
        </div>
      </div>
      <div class="sl-hud" data-screen="hud">
        <div class="sl-score">
          <span id="hud-us">0</span>
          <small id="hud-target">TO 11</small>
          <span id="hud-them">0</span>
        </div>
        <div class="sl-clocks"><span id="hud-shot">16</span><span id="hud-clock"></span></div>
        <div class="sl-bars">
          <label><span id="stam-name">STAM</span> <i id="bar-stam"></i></label>
          <label>SWAG <i id="bar-swag"></i></label>
          <label>HYPE <i id="bar-hype"></i></label>
        </div>
        <div class="sl-meter" id="meter"><b id="meter-fill"></b><em></em></div>
        <div class="sl-booth" id="booth"><strong id="booth-who"></strong><span id="booth-line"></span></div>
        <div class="sl-choices" id="story-choices"></div>
        <div class="sl-skills"><span id="hud-skill"></span><span id="hud-ult"></span></div>
        <p class="sl-hint" id="hud-hint"></p>
        <div class="sl-dj" id="dj-prompt"><b id="dj-label">[ OFF THE HEEZY ]</b><span id="dj-track"></span></div>
        <button class="sl-icon" id="btn-pause" type="button">Pause</button>
      </div>
      <div class="sl-touch" id="touch">
        <div class="sl-stick" id="stick"><i id="knob"></i></div>
        <div class="sl-pad">
          <button data-act="ultimate" type="button">ULT</button>
          <button data-act="block" type="button">BLOCK</button>
          <button data-act="skill" type="button">SKILL</button>
          <button data-act="shoot" type="button">SHOOT</button>
          <button data-act="dunk" type="button">DUNK</button>
          <button data-act="crossover" type="button">CROSS</button>
          <button data-act="steal" type="button">STEAL</button>
          <button data-act="clamp" type="button">CLAMP</button>
          <button data-act="pass" type="button">PASS</button>
          <button data-act="sprint" type="button">SPRINT</button>
        </div>
      </div>
      <div class="sl-floats" id="floats"></div>
      <p class="sl-toast" id="toast"></p>
      <div class="sl-veil" id="veil"><p class="sl-kicker" id="veil-kicker"></p><h2 id="veil-title"></h2></div>
    `;
    root.append(this.shell);
    const touchDevice =
      navigator.maxTouchPoints > 0 ||
      window.matchMedia("(pointer: coarse)").matches ||
      "ontouchstart" in window;
    this.shell.classList.toggle("has-touch", touchDevice);
    this.shell.querySelectorAll<HTMLElement>("[data-screen]").forEach((n) => {
      this.screens[n.dataset.screen!] = n;
    });
    this.shell.addEventListener("click", (e) => {
      const t = (e.target as HTMLElement).closest("button");
      if (!t) return;
      const go = t.dataset.go;
      const act = t.dataset.act;
      if (go) {
        if (t.closest("#touch")) return;
        const screen = t.closest<HTMLElement>(".sl-screen");
        if (screen && (screen.inert || !screen.classList.contains("on"))) return;
        this.onAction?.(go);
      }
      if (t.dataset.tab) this.onAction?.(`tab:${t.dataset.tab}`);
      if (t.dataset.skill) this.onSkill?.(t.dataset.skill);
      if (t.dataset.fit) this.onFit?.(t.dataset.fit);
      if (t.dataset.cos) this.onCos?.(t.dataset.cos);
      if (t.dataset.song) this.onAction?.(`song:${t.dataset.song}`);
      if (t.dataset.set) this.onSetting?.(t.dataset.set, t.dataset.val ?? "");
      if (t.dataset.bind) this.onBind?.(t.dataset.bind as Action);
      if (t.dataset.pad) this.onBindPad?.(t.dataset.pad as Action);
      if (t.id === "btn-pause") this.onAction?.("pause");
      if (t.dataset.reset) this.onResetBinds?.();
      if (t.dataset.resetPad) this.onResetPad?.();
      if (act && t.closest("#touch")) {
        /* press handled by pointer */
      }
    });
    const name = this.shell.querySelector<HTMLInputElement>("#name-input")!;
    name.addEventListener("change", () => this.onName?.(name.value));
    this.bindTouch();
    this.show("intro");
  }

  setTouchHidden(hidden: boolean) {
    this.shell.classList.toggle("no-touch", hidden);
    this.shell.querySelector("#touch")?.classList.toggle("is-hidden", hidden);
  }

  screenOn(name: string) {
    return this.screens[name]?.classList.contains("on") ?? false;
  }

  show(name: string) {
    for (const [id, el] of Object.entries(this.screens)) {
      const on = id === name || (name === "hud" && id === "hud");
      el.classList.toggle("on", on);
      if (id === "hud") el.classList.toggle("on", name === "hud" || name === "pause");
    }
    this.shell.classList.toggle("menu-up", name !== "hud" && name !== "pause");
    for (const el of Object.values(this.screens)) {
      el.inert = !el.classList.contains("on");
    }
    const ae = document.activeElement;
    if (ae instanceof HTMLElement && ae !== document.body) {
      const screen = ae.closest<HTMLElement>("[data-screen]");
      if (!ae.closest("#touch") && (!screen || screen.inert || !screen.classList.contains("on"))) ae.blur();
    }
    this.focusIdx = 0;
    const buttons = this.menuButtons();
    if (buttons.length) this.markPad(buttons);
    else document.querySelectorAll(".sl-pad-on").forEach((el) => el.classList.remove("sl-pad-on"));
  }

  menu(items: { id: string; label: string }[], quote: string, kicker: string) {
    this.shell.querySelector("#menu-quote")!.textContent = quote;
    this.shell.querySelector("#menu-kicker")!.textContent = kicker;
    const nav = this.shell.querySelector("#menu-nav")!;
    nav.innerHTML = items.map((it) => `<button data-go="${it.id}" class="sl-btn${it.id === "park" || it.id === "story" || it.id === "quick" ? " sl-btn-hot" : ""}">${it.label}</button>`).join("");
    this.show("menu");
  }

  twoHome(line: string) {
    const quote = this.shell.querySelector("#two-quote");
    if (quote) quote.textContent = line;
    const body = this.shell.querySelector("#two-body");
    if (body) body.textContent = "Same moves as Juiceball. Pass throws to the other ballhandler, and you control whoever catches it. On defense in the challenge, that button switches. Lane has his own shop.";
    this.show("two");
    this.focusGo("two-shoot");
  }

  focusGo(go: string) {
    const buttons = this.menuButtons();
    const i = buttons.findIndex((b) => b.dataset.go === go);
    if (i >= 0) this.focusIdx = i;
    if (buttons.length) this.markPad(buttons);
  }

  career(opts: {
    index: number;
    total: number;
    unlocked: number;
    title: string;
    who: string;
    juice: string;
    kerf: string;
    aim: string;
  }) {
    const kicker = this.shell.querySelector("#career-kicker");
    const title = this.shell.querySelector("#career-now");
    const who = this.shell.querySelector("#career-who");
    const juice = this.shell.querySelector("#career-juice");
    const kerf = this.shell.querySelector("#career-kerf");
    if (kicker) kicker.textContent = `MEMORY ${String(opts.index + 1).padStart(2, "0")} / ${String(opts.total).padStart(2, "0")}`;
    if (title) title.textContent = opts.title;
    if (who) who.textContent = `${opts.who} · ${opts.aim}`;
    if (juice) juice.textContent = `JUICEBOX: ${opts.juice}`;
    if (kerf) kerf.textContent = `KERFLOOEY: ${opts.kerf}`;
    const pips = this.shell.querySelector("#career-pips");
    if (pips) {
      pips.innerHTML = Array.from({ length: opts.total }, (_, i) => {
        const on = i === opts.index ? " on" : "";
        const locked = i > opts.unlocked;
        return `<button data-go="ch-${i}" class="sl-pip${on}" type="button" ${locked ? "disabled" : ""}>${String(i + 1)}</button>`;
      }).join("");
    }
    const prev = this.shell.querySelector<HTMLButtonElement>("[data-go='circuit-prev']");
    const next = this.shell.querySelector<HTMLButtonElement>("[data-go='circuit-next']");
    if (prev) prev.disabled = opts.index <= 0;
    if (next) next.disabled = opts.index >= opts.unlocked;
    this.show("career");
    this.shell.querySelector<HTMLButtonElement>("[data-go='circuit-play']")?.focus();
  }

  hub(opts: {
    kicker: string;
    myth: number;
    reality: number;
    where: string;
    title: string;
    line: string;
    spots: { id: string; label: string; on: boolean }[];
    actions: { id: string; label: string }[];
  }) {
    const text = (sel: string, value: string) => {
      const el = this.shell.querySelector(sel);
      if (el) el.textContent = value;
    };
    text("#hub-kicker", opts.kicker);
    text("#hub-where", opts.where);
    text("#hub-title", opts.title);
    text("#hub-line", opts.line);
    const myth = this.shell.querySelector<HTMLElement>("#hub-myth");
    const real = this.shell.querySelector<HTMLElement>("#hub-real");
    if (myth) myth.style.width = `${opts.myth}%`;
    if (real) real.style.width = `${opts.reality}%`;
    const actions = this.shell.querySelector("#hub-actions");
    if (actions) {
      actions.innerHTML = opts.actions
        .map((a, i) => `<button data-go="act:${a.id}" class="sl-btn${i === 0 ? " sl-btn-hot" : ""}" type="button">${a.label}</button>`)
        .join("");
    }
    const spots = this.shell.querySelector("#hub-spots");
    if (spots) {
      spots.innerHTML = opts.spots
        .map((s) => `<button data-go="spot:${s.id}" class="sl-btn${s.on ? " sl-btn-hot" : ""}" type="button">${s.label}</button>`)
        .join("");
    }
    this.show("hub");
  }

  brief(kicker: string, title: string, body: string) {
    this.shell.querySelector("#brief-kicker")!.textContent = kicker;
    this.shell.querySelector("#brief-title")!.textContent = title;
    this.shell.querySelector("#brief-body")!.textContent = body;
    this.show("brief");
  }

  quick(html: string) {
    this.shell.querySelector("#quick-body")!.innerHTML = html;
    this.show("quick");
    this.shell.querySelectorAll("#quick-body button").forEach((b) => {
      b.addEventListener("click", () => {
        const key = (b as HTMLElement).dataset.set;
        const val = (b as HTMLElement).dataset.val;
        if (!key || !val) return;
        this.onSetting?.(key, val);
        b.parentElement?.querySelectorAll("button").forEach((sib) => {
          if ((sib as HTMLElement).dataset.set === key) sib.classList.remove("sl-btn-hot");
        });
        b.classList.add("sl-btn-hot");
      });
    });
  }

  loadout(name: string, fits: string, cos: string) {
    const input = this.shell.querySelector<HTMLInputElement>("#name-input")!;
    const sheet = this.shell.querySelector<HTMLElement>(".sl-sheet");
    const keep = sheet?.scrollTop ?? 0;
    if (document.activeElement !== input) input.value = name;
    this.shell.querySelector("#fit-row")!.innerHTML = fits;
    this.shell.querySelector("#cos-row")!.innerHTML = cos;
    this.show("loadout");
    if (sheet) {
      sheet.scrollTop = keep;
      requestAnimationFrame(() => {
        sheet.scrollTop = keep;
      });
    }
  }

  skills(html: string) {
    this.shell.querySelector("#skill-list")!.innerHTML = html;
    this.show("skills");
  }

  runit(html: string) {
    this.shell.querySelector("#runit-body")!.innerHTML = html;
    this.show("runit");
  }

  music(html: string) {
    this.shell.querySelector("#music-list")!.innerHTML = html;
    this.show("music");
  }

  mixtape(lines: string[]) {
    const el = this.shell.querySelector("#tape-list")!;
    el.innerHTML = lines.length ? lines.map((l) => `<p class="sl-tape">${l}</p>`).join("") : `<p class="sl-body">Play a game. The cousins will fill the tape.</p>`;
    this.show("mixtape");
  }

  settings(html: string) {
    this.shell.querySelector("#settings-body")!.innerHTML = html;
    this.show("settings");
    this.shell.querySelectorAll("#settings-body input").forEach((node) => {
      node.addEventListener("input", () => {
        const el = node as HTMLInputElement;
        if (el.type === "checkbox") this.onSetting?.(el.name, el.checked);
        else if (el.type === "range") this.onSetting?.(el.name, Number(el.value));
      });
    });
  }

  results(kicker: string, title: string, grade: Grade | string, body: string, showNext: boolean, showEnding = false) {
    this.shell.querySelector("#res-kicker")!.textContent = kicker;
    this.shell.querySelector("#res-title")!.textContent = title;
    this.shell.querySelector("#res-grade")!.textContent = String(grade);
    this.shell.querySelector("#res-body")!.textContent = body;
    const next = this.shell.querySelector<HTMLElement>("#res-next")!;
    next.style.display = showNext ? "" : "none";
    const air = this.shell.querySelector<HTMLElement>("#res-air");
    const bury = this.shell.querySelector<HTMLElement>("#res-bury");
    if (air) air.style.display = showEnding ? "" : "none";
    if (bury) bury.style.display = showEnding ? "" : "none";
    this.show("results");
  }

  private hudKey = "";

  hud(h: Hud) {
    const key = `${h.us}|${h.them}|${h.target}|${h.shot}|${h.clock}|${h.stam.toFixed(0)}|${h.swag.toFixed(0)}|${h.hype.toFixed(0)}|${h.meter < 0 ? "-" : (h.meter * 40).toFixed(0)}|${h.skill}|${h.ult}|${h.hint}|${h.clamp ? 1 : 0}|${h.heat ? 1 : 0}`;
    if (key === this.hudKey) return;
    this.hudKey = key;
    const q = (id: string) => this.shell.querySelector(id)!;
    q("#hud-us").textContent = String(h.us);
    q("#hud-them").textContent = String(h.them);
    q("#hud-target").textContent = h.target;
    q("#hud-shot").textContent = h.shot;
    q("#hud-clock").textContent = h.clock;
    (q("#bar-stam") as HTMLElement).style.width = `${h.stam}%`;
    (q("#bar-swag") as HTMLElement).style.width = `${h.swag}%`;
    (q("#bar-hype") as HTMLElement).style.width = `${h.hype}%`;
    const meter = q("#meter") as HTMLElement;
    meter.classList.toggle("on", h.meter >= 0);
    (q("#meter-fill") as HTMLElement).style.height = `${Math.max(0, h.meter) * 100}%`;
    q("#hud-skill").textContent = h.skill;
    q("#hud-ult").textContent = h.ult;
    q("#hud-hint").textContent = h.hint;
    q("#stam-name").textContent = h.clamp ? "CLAMP" : "STAM";
    q(".sl-hud").classList.toggle("heat", h.heat);
    q(".sl-hud").classList.toggle("clamped", h.clamp);
  }

  dj(on: boolean, track: string) {
    this.prompt(on, "[ OFF THE HEEZY ]", on ? track : "");
  }

  prompt(on: boolean, label: string, sub = "") {
    const el = this.shell.querySelector("#dj-prompt") as HTMLElement;
    el.classList.toggle("on", on && !!this.screens.hud?.classList.contains("on"));
    const lab = this.shell.querySelector("#dj-label");
    if (lab) lab.textContent = label;
    this.shell.querySelector("#dj-track")!.textContent = sub;
  }

  choices(actions: { id: string; label: string }[]) {
    const el = this.shell.querySelector("#story-choices");
    if (!el) return;
    el.innerHTML = actions
      .map((a, i) => `<button data-go="act:${a.id}" class="sl-btn${i === 0 ? " sl-btn-hot" : ""}" type="button">${a.label}</button>`)
      .join("");
  }

  veil(kicker: string, title: string) {
    const el = this.shell.querySelector("#veil");
    if (!el) return;
    el.classList.toggle("on", !!title);
    const k = this.shell.querySelector("#veil-kicker");
    const h = this.shell.querySelector("#veil-title");
    if (k) k.textContent = kicker;
    if (h) h.textContent = title;
  }

  booth(who: string, text: string) {
    const el = this.shell.querySelector("#booth")!;
    el.classList.toggle("on", text.length > 0);
    this.shell.querySelector("#booth-who")!.textContent = who;
    this.shell.querySelector("#booth-line")!.textContent = text;
  }

  float(text: string, good: boolean) {
    const el = document.createElement("b");
    el.className = good ? "good" : "bad";
    el.textContent = text;
    this.shell.querySelector("#floats")!.append(el);
    this.floats.push(el);
    setTimeout(() => el.remove(), 900);
  }

  toast(text: string) {
    const t = this.shell.querySelector("#toast")!;
    t.textContent = text;
    t.classList.add("on");
    setTimeout(() => t.classList.remove("on"), 1600);
  }

  keyNav(e: KeyboardEvent, screen: string) {
    if (screen === "hud" || screen === "intro") return;
    const root = this.screens[screen];
    if (!root) return;
    const buttons = [...root.querySelectorAll<HTMLButtonElement>("button:not(:disabled)")];
    if (!buttons.length) return;
    if (e.code === "ArrowDown" || e.code === "KeyS") this.focusIdx = (this.focusIdx + 1) % buttons.length;
    if (e.code === "ArrowUp" || e.code === "KeyW") this.focusIdx = (this.focusIdx - 1 + buttons.length) % buttons.length;
    if (e.code === "ArrowDown" || e.code === "ArrowUp" || e.code === "KeyS" || e.code === "KeyW") this.markPad(buttons);
    if (e.code === "Enter") buttons[this.focusIdx]?.click();
  }

  padMove(dir: number) {
    const buttons = this.menuButtons();
    if (!buttons.length) return;
    this.focusIdx = (this.focusIdx + dir + buttons.length) % buttons.length;
    this.markPad(buttons);
  }

  padConfirm() {
    const buttons = this.menuButtons();
    if (!buttons.length) return;
    if (this.focusIdx >= buttons.length) this.focusIdx = 0;
    if (buttons[this.focusIdx]?.dataset.go === "two-back") return;
    buttons[this.focusIdx]?.click();
  }

  padBack() {
    const buttons = this.menuButtons();
    if (buttons[this.focusIdx]?.dataset.go === "two-back") buttons[this.focusIdx].click();
  }

  private menuButtons() {
    const root = Object.values(this.screens).find((el) => el.classList.contains("on") && el.dataset.screen !== "hud");
    if (!root) return [];
    return [...root.querySelectorAll<HTMLButtonElement>("button:not(:disabled)")].filter((b) => b.offsetParent !== null);
  }

  private markPad(buttons: HTMLButtonElement[]) {
    document.querySelectorAll(".sl-pad-on").forEach((el) => el.classList.remove("sl-pad-on"));
    const b = buttons[this.focusIdx];
    if (!b) return;
    b.classList.add("sl-pad-on");
    b.scrollIntoView({ block: "nearest" });
  }

  private bindTouch() {
    const stick = this.shell.querySelector("#stick") as HTMLElement;
    const knob = this.shell.querySelector("#knob") as HTMLElement;
    let pid = -1;
    let ax = 0;
    let ay = 0;
    const push = () => this.onTouch?.(ax, ay, this.touchHeld);
    const move = (e: PointerEvent) => {
      if (e.pointerId !== pid) return;
      const r = stick.getBoundingClientRect();
      const dx = e.clientX - (r.left + r.width / 2);
      const dy = e.clientY - (r.top + r.height / 2);
      const m = Math.hypot(dx, dy) || 1;
      const c = Math.min(36, m);
      knob.style.transform = `translate(${(dx / m) * c}px, ${(dy / m) * c}px)`;
      ax = Math.max(-1, Math.min(1, dx / 42));
      ay = Math.max(-1, Math.min(1, -dy / 42));
      push();
    };
    stick.addEventListener("pointerdown", (e) => {
      pid = e.pointerId;
      stick.setPointerCapture(pid);
      move(e);
    });
    stick.addEventListener("pointermove", move);
    const end = () => {
      pid = -1;
      ax = 0;
      ay = 0;
      knob.style.transform = "translate(0,0)";
      push();
    };
    stick.addEventListener("pointerup", end);
    stick.addEventListener("pointercancel", end);
    window.addEventListener("pointerup", (e) => {
      if (e.pointerId === pid) end();
    });
    window.addEventListener("pointercancel", (e) => {
      if (e.pointerId === pid) end();
    });
    const captured = new Map<number, Action>();
    const releaseAct = (id: number) => {
      const act = captured.get(id);
      if (!act) return;
      captured.delete(id);
      if (!this.touchHeld[act]) return;
      this.touchHeld[act] = false;
      push();
    };
    this.shell.querySelectorAll<HTMLButtonElement>("#touch button").forEach((btn) => {
      const act = btn.dataset.act as Action;
      btn.addEventListener("pointerdown", (e) => {
        e.preventDefault();
        captured.set(e.pointerId, act);
        try { btn.setPointerCapture(e.pointerId); } catch { /* iOS can refuse capture */ }
        this.touchHeld[act] = true;
        this.onTouchEdge?.(act);
        push();
      });
      btn.addEventListener("pointerup", (e) => releaseAct(e.pointerId));
      btn.addEventListener("pointercancel", (e) => releaseAct(e.pointerId));
    });
    window.addEventListener("pointerup", (e) => releaseAct(e.pointerId));
    window.addEventListener("pointercancel", (e) => releaseAct(e.pointerId));
  }
}

export function bindRows(binds: Record<Action, string[]>, capturing: Action | null) {
  return ACTIONS.map((a) => {
    const label = binds[a].map(bindLabel).join(" / ") || "unbound";
    const hot = capturing === a ? " …press a key" : "";
    return `<button data-bind="${a}" class="sl-card"><b>${ACTION_LABEL[a]}</b><span>${label}${hot}</span></button>`;
  }).join("") + `<button data-reset="1" class="sl-btn">Reset defaults</button>`;
}

export function padRows(pad: PadBinds, capturing: Action | null) {
  return ACTIONS.map((a) => {
    const extra = pad[a].map((i) => {
      const other = ACTIONS.find((o) => o !== a && pad[o].includes(i));
      return other ? `${padLabel(i)} with ${ACTION_LABEL[other]}` : padLabel(i);
    });
    const move = a === "up" || a === "down" || a === "left" || a === "right";
    const bits = move ? ["Left stick", ...extra] : extra;
    const label = bits.join(" / ") || "unbound";
    const side = padSide(a) === "off" ? "Offense" : padSide(a) === "def" ? "Defense" : "";
    const hot = capturing === a ? " …press a button" : "";
    return `<button data-pad="${a}" class="sl-card"><b>${ACTION_LABEL[a]}${side ? ` · ${side}` : ""}</b><span>${label}${hot}</span></button>`;
  }).join("");
}
