import * as THREE from "three";
import { AudioBus, MIXTAPES } from "./audio";
import { levelInfo, DJ_SPOT, DUNKS, FITS, SHOTS, STANCE_KEYS, emptySave, emptyStory, dunkHold, COURT, TWOS_GATE, TWOS_PATH, TWOS_RIM, type Action, type BallId, type DunkId, type EyeId, type FitId, type Grade, type HairId, type HatId, type MoodId, type ShotId, type SkillId, type StanceId, type TrimId } from "./types";
import { World, JUICE_STANCES, nudgeStance, setDunk, setJumpshot, setStanceBook, previewStance, stanceDefault, stanceNow } from "./gfx";
import { Input } from "./input";
import { loadSave, writeSave } from "./save";
import { MatchSim, type MatchCfg } from "./sim";
import { CHAPTERS, COURTS, RIVALS, SHOP, SKILLS, coinReward, courtById, rivalById, shopById, skillById, unlockedSkills, xpReward, type ShopItem } from "./content";
import { UI, bindRows, padRows } from "./ui";
import { RunIt, roomCode } from "./online";
import { anchors, applyMemory, beliefCount, interact, legendOf, look as roomLook, memoryDoors, mythSet, pendingWitness, refreshStory, spots, type Spot, type StoryEffect } from "./story";

const QUOTES = [
  "We ran one gym. The banners came later.",
  "He invented the eurostep in ninety-six. Before the sandwich did.",
  "Add ten percent. The truth can take it.",
  "The mascot applauded. Out of respect. That's his story.",
  "Silence is for the tape. Everything else gets a cousin.",
];

export function startStreetball(root: HTMLElement, canvas?: HTMLCanvasElement) {
  const save = loadSave();
  const audio = new AudioBus();
  audio.setSettings(save.settings);
  const input = new Input(save.binds, save.padBinds);
  const world = new World();
  world.setPlayerLook(save.loadout);
  world.setBody(save.settings.body);
  setStanceBook(save.stances);
  setJumpshot(save.shot);
  setDunk(save.dunk);
  const sim = new MatchSim(save.heard);
  const ui = new UI(root);
  ui.setTouchHidden(save.settings.hideTouch);
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: false,
    powerPreference: "high-performance",
  });
  renderer.setPixelRatio(save.settings.quality === "low" ? 0.75 : save.settings.quality === "medium" ? 1 : Math.min(navigator.maxTouchPoints > 0 ? 1 : 1.25, window.devicePixelRatio || 1));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = save.settings.quality !== "low" && navigator.maxTouchPoints === 0;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.14;
  renderer.shadowMap.type = THREE.BasicShadowMap;
  renderer.domElement.className = "sl-canvas";
  if (renderer.domElement.parentElement !== root.parentElement && root.parentElement) {
    root.parentElement.prepend(renderer.domElement);
  } else if (!renderer.domElement.parentElement) {
    root.prepend(renderer.domElement);
  }
  const camera = new THREE.PerspectiveCamera(68, window.innerWidth / window.innerHeight, 0.1, 200);
  const timer = new THREE.Timer();

  let mode = "intro";
  let backMode = "menu";
  let introT = 0;
  let acc = 0;
  let camOff = 0;
  let autoYaw = 0;
  let pitch = 0.38;
  let shake = 0;
  let shakeT = 0;
  let slowT = 0;
  let hit = 0;
  let orbit = 0.4;
  let loadoutYaw = 0.4;
  let spinOn = false;
  let spinX = 0;
  let settingsTab = "controls";
  let pending: MatchCfg | null = null;
  let careerPick = 0;
  let hubSpot: Spot = "cousins";
  let hubBeat = 0;
  let talkSpot: Spot | null = null;
  let talkBeat = 0;
  let storyLeft = 0;
  let barkLeft = 0;
  let veilLeft = 0;
  let veilJob: (() => void) | null = null;
  let pausedFrom: "hud" | "roam" | "twos" = "hud";
  let twoDoor = false;
  let menuPull = 0;
  let controlLock = 0;
  const pressed = new Set<string>();
  let editing: "crown" | "lane" = "crown";
  let shownHands: "crown" | "lane" = "crown";
  let shopSpot: { x: number; z: number } | null = null;
  let stanceId: StanceId = "idle";
  let stanceDraft = stanceNow("idle");
  let stanceGrip: string | null = null;
  const camPos = new THREE.Vector3(4, 3, 16);
  const look = new THREE.Vector3();
  const qa = new URLSearchParams(location.search).has("qa");

  const probe = {
    getYaw: () => sim.player.yaw,
    getSpeed: () => sim.player.speed,
    getPos: () => ({ x: sim.player.x, y: sim.player.lift, z: sim.player.z }),
    setKeys: (codes: string[]) => input.setKeys(codes),
    warp: (x: number, z: number) => {
      sim.player.x = x;
      sim.player.z = z;
      sim.player.vx = sim.player.vz = 0;
      sim.shotClock = 16;
    },
    peek: (x: number, z: number) => {
      sim.lookX = x;
      sim.lookZ = z;
      sim.lookLock = 12;
    },
    skipTape: () => audio.heez(),
    getDebug: () => ({
      phase: sim.phase,
      hasBall: sim.player.hasBall,
      metering: sim.player.metering,
      meter: Number(sim.player.meter.toFixed(2)),
      anim: sim.player.anim,
      ball: sim.ball.mode,
      by: Number(sim.ball.y.toFixed(2)),
      act: sim.player.act?.kind ?? "",
      shoot: input.binds.shoot.join(","),
      score: `${sim.playerScore}-${sim.cpuScore}`,
      mode,
      hands: sim.hands,
    }),
  };
  (window as unknown as { __controlsTest?: typeof probe }).__controlsTest = probe;

  const level = () => levelInfo(save.xp).level;
  const skillsNow = () => unlockedSkills(level(), save.giftCrown, save.myths);

  function persist() {
    save.heard = sim.booth.heard;
    save.binds = input.binds;
    save.padBinds = input.padBinds;
    writeSave(save);
  }

  function pruneEquip() {
    const have = new Set(skillsNow());
    save.actives = save.actives.filter((id) => have.has(id) && id !== "apex").slice(0, 4);
    save.passives = save.passives.filter((id) => have.has(id)).slice(0, 2);
    if (save.ultimate && !have.has(save.ultimate)) save.ultimate = null;
    if (!save.actives.length && have.has("euro")) save.actives = ["euro"];
  }

  function cfgFrom(partial: Partial<MatchCfg> & Pick<MatchCfg, "mode" | "court" | "rival" | "target">): MatchCfg {
    pruneEquip();
    return {
      seconds: 0,
      winBy2: save.settings.winBy2,
      chapter: 0,
      streak: 0,
      skills: skillsNow(),
      actives: save.actives,
      selected: save.selected,
      ultimate: save.ultimate,
      passives: save.passives,
      level: level(),
      ...partial,
    };
  }

  function applyQuality() {
    const touch = navigator.maxTouchPoints > 0;
    const cap = touch ? 1 : 1.25;
    renderer.setPixelRatio(save.settings.quality === "low" ? 0.75 : save.settings.quality === "medium" ? 1 : Math.min(cap, window.devicePixelRatio || 1));
    renderer.shadowMap.enabled = save.settings.quality !== "low" && !touch;
    audio.setSettings(save.settings);
  }

  function tip(cfg: MatchCfg) {
    pending = cfg;
    const rival = rivalById(cfg.rival);
    const court = courtById(cfg.court);
    world.setCourt(court);
    world.setRival(rival.name, rival.fit, rival.skin, rival.height, rival.bulk, rival.id);
    const ch = cfg.mode === "career" ? CHAPTERS[cfg.chapter] : undefined;
    const tale = ch ? `Juicebox: "${ch.juice}" Kerflooey: "${ch.kerf}" ${ch.aim}` : rival.blurb;
    ui.brief(
      court.name,
      cfg.mode === "park" ? "SHOOTAROUND" : rival.name,
      cfg.mode === "park"
        ? "This is the hub. Shoot, or walk the lit street off the right sideline. That road is Juiceball 2.0."
        : `${tale} First to ${cfg.target}${cfg.winBy2 ? ", win by 2" : ""}. ${rival.blurb}`,
    );
    mode = "brief";
    backMode = "menu";
    sim.placeShow();
  }

  function begin(cfg: MatchCfg) {
    storyLeft = 0;
    ui.choices([]);
    ui.veil("", "");
    world.setMarks([]);
    audio.unlock();
    audio.setMode("game");
    world.setCircuit(false);
    world.setHub(false);
    world.setDistort(false);
    world.setCourt(courtById(cfg.court));
    const rival = rivalById(cfg.rival);
    world.setRival(rival.name, rival.fit, rival.skin, rival.height, rival.bulk, rival.id);
    world.setPlayerLook(save.loadout);
    sim.start(cfg);
    if (cfg.mode === "park") menuPull = 1.4;
    mode = "hud";
    ui.show("hud");
    (document.activeElement as HTMLElement | null)?.blur?.();
  }


  function startTwo(kind: "shoot" | "challenge") {
    (document.activeElement as HTMLElement | null)?.blur?.();
    const cfg = cfgFrom({
      mode: "squad",
      squad: kind,
      court: "rust",
      rival: "ollie",
      target: kind === "shoot" ? 0 : save.settings.target || 11,
      winBy2: kind === "challenge" && save.settings.winBy2,
      seconds: 0,
    });
    sim.start(cfg);
    shownHands = "crown";
    dressSquad();
    mode = "twos";
    pausedFrom = "twos";
    controlLock = 0.35;
    ui.show("hud");
    (document.activeElement as HTMLElement | null)?.blur?.();
    audio.setMode("game");
    if (kind === "shoot") world.sendBrothersHome();
  }

  const TWO_INTRO: [string, string][] = [
    ["PULP", "You walked. That's the audition. Most people stop at the first court."],
    ["KERFLIP", "We don't do welcome mats. We do welcome problems."],
    ["PULP", "I'm Pulp. Juicebox got the slogan. I got the aftertaste."],
    ["KERFLIP", "Kerflip. The fork stays in. It's not a bit. It's structural."],
    ["PULP", "Shoot around with Crown and Lane. Pass it. Whoever has the ball, plays."],
    ["KERFLIP", "Or pick us. We will be mean, and we will be funny about it."],
    ["PULP", "We're going to the sideline. Same spot the cousins use. Worse opinions."],
  ];
  let twoIntroI = 0;
  let twoIntroT = 0;
  let twoIntroWalk = false;

  function startTwoIntro() {
    mode = "twoIntro";
    twoDoor = true;
    twoIntroI = 0;
    twoIntroT = 0;
    twoIntroWalk = false;
    sim.player.vx = 0;
    sim.player.vz = 0;
    dressSquad();
    world.meetBrothers();
    ui.show("hud");
    ui.booth(TWO_INTRO[0][0], TWO_INTRO[0][1]);
    audio.sfx("talk");
    audio.setMode("menu");
  }

  function openTwoMenu(done: boolean) {
    mode = "twoMenu";
    twoDoor = true;
    if (sim.cfg?.mode === "squad" && sim.player.x < 20) {
      sim.player.x = TWOS_RIM.x - 0.35;
      sim.player.z = 11.15;
      sim.player.yaw = 0;
      sim.player.vx = sim.player.vz = 0;
      sim.player.lift = 0;
      sim.player.act = null;
      sim.player.metering = false;
      sim.player.hasBall = true;
      sim.ball.mode = "carry";
      sim.ball.x = sim.player.x;
      sim.ball.y = 1.05;
      sim.ball.z = sim.player.z;
      sim.cpu.x = 40;
      sim.cpu.z = 40;
      sim.cpu.hasBall = false;
      sim.hands = "crown";
    }
    sim.player.vx = 0;
    sim.player.vz = 0;
    dressSquad();
    world.sendBrothersHome();
    ui.booth("", "");
    ui.twoHome(done ? `Final ${sim.playerScore} — ${sim.cpuScore}. They're back on the sideline.` : "Their court. Pick a mode.");
    audio.setMode("menu");
  }

  function worn() {
    return editing === "lane" ? save.lane : save.loadout;
  }

  function dressSquad() {
    const crown = save.loadout;
    const lane = save.lane;
    if (sim.hands === "lane") {
      world.setPlayerLook(lane);
      world.setAllyLook(crown);
    } else {
      world.setPlayerLook(crown);
      world.setAllyLook(lane);
    }
  }

  let net: RunIt | null = null;
  let netRival = "";

  function openRunit() {
    net?.close();
    net = null;
    world.setMate(0, -6, 0, false);
    ui.runit(`<p class="sl-body">Host a court and read them the code, or type theirs and join. You each get a ball until you both walk into the center circle and ready up.</p>
      <p class="sl-kicker">Court</p>
      <div class="sl-chips">${COURTS.map((c) => `<button data-go="court-${c.id}" class="sl-btn${c.id === runCourt ? " sl-btn-hot" : ""}" type="button">${c.name}</button>`).join("")}</div>
      <div class="sl-row"><button data-go="online-host" class="sl-btn sl-btn-hot" type="button">Host a court</button></div>
      <div class="sl-row"><input id="run-code" maxlength="4" placeholder="CODE" /><button data-go="online-join" class="sl-btn" type="button">Join</button></div>
      <button data-go="menu" class="sl-btn" type="button">Back</button>`);
    mode = "runit";
    audio.setMode("menu");
  }

  function enterCourt(host: boolean, code: string) {
    const clean = code.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 4);
    if (clean.length < 4) {
      ui.toast("Need a 4 letter code");
      return;
    }
    net?.close();
    net = new RunIt(clean, host, save.loadout.name || "CROWN");
    net.join();
    netRival = "";
    world.setHub(false);
    world.setCircuit(false);
    world.setCourt(courtById(runCourt) ?? COURTS[0]);
    world.setPlayerLook(save.loadout);
    world.setRival("THEM", "midnight", 2, 1, 1, "crown");
    mode = "online";
    ui.show("hud");
    audio.setMode("game");
    ui.toast(host ? `Code ${clean}` : `Joined ${clean}`);
  }

  function rulesCard() {
    if (!net) return;
    const r = net.rules;
    const chip = (id: string, label: string, on: boolean) =>
      `<button data-go="${id}" class="sl-btn${on ? " sl-btn-hot" : ""}" type="button">${label}</button>`;
    const rules = net.host
      ? `<div class="sl-row">${chip("rule-7", "To 7", r.target === 7)}${chip("rule-11", "To 11", r.target === 11)}${chip("rule-21", "To 21", r.target === 21)}</div>
         <div class="sl-row">${chip("rule-by2", r.winBy2 ? "Win by 2" : "First to it", r.winBy2)}${chip("rule-take", r.take ? "Make it take it" : "Check on the miss", r.take)}</div>`
      : `<p class="sl-body">To ${r.target}. ${r.winBy2 ? "Win by 2." : "First to the number."} ${r.take ? "Make it, take it." : "A miss checks it over."}</p>`;
    ui.runit(`<p class="sl-kicker">COURT ${net.code}</p>${rules}
      <p class="sl-body">Both of you stand in the circle and hit Ready. The game starts when you both have.</p>
      <div class="sl-row"><button data-go="online-ready" class="sl-btn sl-btn-hot" type="button">Ready</button>
      <button data-go="online-hud" class="sl-btn" type="button">Back</button></div>
      <button data-go="online-leave" class="sl-btn" type="button">Leave court</button>`);
  }

  function openMenu() {
    const lv = levelInfo(save.xp);
    const items = [
      { id: "park", label: "The Block" },
      { id: "story", label: "Story Mode" },
      { id: "quick", label: "Quick game" },
      { id: "king", label: "King of the court" },
      { id: "online", label: "Run it up" },
      { id: "loadout", label: "The Crown" },
      { id: "jumper", label: "Jumpshot" },
      { id: "dunks", label: "Dunk" },
      { id: "stance", label: "Stances" },
      { id: "music", label: "Music" },
      { id: "skills", label: "Skills" },
      { id: "mixtape", label: "Mixtape" },
      { id: "how", label: "How to ball" },
      { id: "settings", label: "Settings" },
      { id: "credits", label: "The booth" },
    ];
    ui.menu(items, QUOTES[Math.floor(sim.time) % QUOTES.length], `LV ${lv.level}  ·  ${save.coins} CARTONS`);
    mode = "menu";
    audio.setMode("menu");
    world.setCircuit(false);
    world.setHub(false);
    sim.placeShow();
    world.setCourt(COURTS[Math.min(save.cleared, COURTS.length - 1)]);
    world.setPlayerLook(save.loadout);
  }

  function openCareer(pick = Math.min(save.cleared, CHAPTERS.length - 1)) {
    careerPick = Math.max(0, Math.min(pick, CHAPTERS.length - 1, save.cleared));
    const ch = CHAPTERS[careerPick];
    const rival = rivalById(ch.rival);
    const court = courtById(ch.court);
    const nights: Record<string, string> = {
      rust: "#12060c",
      laundry: "#0a1018",
      skate: "#0c1218",
      roof: "#14080e",
      park: "#0a1012",
      arcade: "#120816",
      arena: "#07070e",
    };
    world.setCourt(court);
    world.setRival(rival.name, rival.fit, rival.skin, rival.height, rival.bulk, rival.id);
    world.setCircuit(true, ch.title, nights[court.id] ?? "#05070d", court.accent, ch.banner);
    sim.placeShowdown();
    const grade = save.grades[ch.id];
    ui.career({
      index: careerPick,
      total: CHAPTERS.length,
      unlocked: Math.min(save.cleared, CHAPTERS.length - 1),
      title: ch.title,
      who: rival.name,
      juice: ch.juice,
      kerf: ch.kerf,
      aim: careerPick < save.cleared ? `${ch.aim} · grade ${grade ?? "—"}` : `${ch.aim} · first to ${ch.target}`,
    });
    mode = "career";
    audio.setMode("menu");
  }

  function openHub(spot?: Spot, toast?: string) {
    refreshStory(save.story);
    const roomSpots = spots(save.story);
    if (!roomSpots.some((s) => s.id === hubSpot)) hubSpot = "cousins";
    if (spot) hubSpot = spot;
    const view = roomLook(save.story, hubSpot, hubBeat);
    const legend = legendOf(save.story);
    ui.hub({
      kicker: `THE TROPHY ROOM  ·  LEGEND ${legend}`,
      myth: save.story.myth,
      reality: save.story.reality,
      where: view.where,
      title: view.title,
      line: view.line,
      spots: spots(save.story).map((s) => ({ ...s, on: s.id === hubSpot })),
      actions: view.actions,
    });
    mode = "hub";
    audio.setMode("menu");
    world.setCircuit(false);
    world.setCourt(courtById("rust"));
    world.setHub(true, save.story.room);
    world.setDistort(false);
    sim.placeExhibit();
    const wait = pendingWitness(save.story);
    if (hubSpot === "witness" && wait) {
      const who =
        wait === "europe" ? "spin" : wait === "pass" ? "ollie" : wait === "slide" ? "antenna" : wait === "fade" ? "meter" : wait === "line" ? "coin" : "mike";
      const rival = rivalById(who);
      world.setRival(rival.name, rival.fit, rival.skin, rival.height, rival.bulk, rival.id);
      sim.previewRival = true;
      sim.cpu.x = 0.35;
      sim.cpu.z = 7.5;
      sim.cpu.yaw = Math.atan2(-(sim.player.x - sim.cpu.x), -(sim.player.z - sim.cpu.z));
    } else if (hubSpot === "light" && save.story.light) {
      const rival = rivalById("light");
      world.setRival(rival.name, rival.fit, rival.skin, rival.height, rival.bulk, rival.id);
      sim.previewRival = true;
      sim.cpu.x = 0;
      sim.cpu.z = 4.3;
      sim.cpu.yaw = 0;
    }
    world.setPlayerLook(save.loadout);
    if (toast) ui.toast(toast);
  }

  function storySay(who: string, text: string, seconds: number) {
    ui.booth(who, text);
    storyLeft = seconds;
  }

  function veilTo(kicker: string, title: string, job: () => void) {
    ui.veil(kicker, title);
    veilLeft = 0.9;
    veilJob = job;
    mode = "veil";
    audio.setMode("menu");
  }

  function parkWitness() {
    const wait = pendingWitness(save.story);
    if (wait) {
      const who =
        wait === "europe" ? "spin" : wait === "pass" ? "ollie" : wait === "slide" ? "antenna" : wait === "fade" ? "meter" : wait === "line" ? "coin" : "mike";
      const rival = rivalById(who);
      world.setRival(rival.name, rival.fit, rival.skin, rival.height, rival.bulk, rival.id);
      sim.previewRival = true;
      sim.cpu.x = 0.35;
      sim.cpu.z = 7.45;
      sim.cpu.yaw = Math.PI;
      return;
    }
    if (save.story.light && !save.story.legacy && !save.story.fragments.includes("light")) {
      const rival = rivalById("light");
      world.setRival(rival.name, rival.fit, rival.skin, rival.height, rival.bulk, rival.id);
      sim.previewRival = true;
      sim.cpu.x = 0.05;
      sim.cpu.z = 4.35;
      sim.cpu.yaw = Math.PI;
      return;
    }
    sim.previewRival = false;
    sim.cpu.x = 40;
    sim.cpu.z = 40;
  }

  function showSpot(spot: Spot, beat: number) {
    talkSpot = spot;
    talkBeat = beat;
    const view = roomLook(save.story, spot, beat);
    const hold = view.actions.length ? 8 : 4.2;
    storySay(view.where || view.title, view.line, hold);
    ui.choices(view.actions);
    persist();
  }

  function enterStoryAction(action: string) {
    const step = interact(save.story, talkSpot ?? "cousins", talkBeat, action);
    talkBeat = step.beat;
    const effect = step.effect;
    if (effect?.t === "enter") {
      ui.choices([]);
      const court = courtById(effect.court);
      veilTo(effect.goal.id === "light" ? "NO MYTH" : "LOADING A MEMORY", court.name, () => beginMemory(effect));
      return;
    }
    if (effect?.t === "legacy") {
      const keep = effect.kind === "air" ? "tape" : "unfilmed";
      const drop = effect.kind === "air" ? "unfilmed" : "tape";
      save.myths = save.myths.filter((s) => s !== drop);
      if (!save.myths.includes(keep)) save.myths.push(keep);
      if (save.ultimate === drop) save.ultimate = null;
      save.passives = save.passives.filter((s) => s !== drop);
      save.ending = effect.kind;
      save.giftCrown = true;
      if (!save.ownedFits.includes("varsity")) save.ownedFits.push("varsity");
      pruneEquip();
      persist();
      ui.choices([]);
      storySay("THE ROOM", effect.kind === "air" ? "The plaque matches the tape." : "The tape stays in the case.", 4.2);
      return;
    }
    persist();
    if (effect?.t === "toast") {
      ui.choices([]);
      talkSpot = null;
      storySay("THE ROOM", effect.text, 4.2);
      return;
    }
    if (talkSpot) showSpot(talkSpot, talkBeat);
  }

  function nearest<T extends { x: number; z: number }>(list: T[], reach: number) {
    let best: T | null = null;
    let bestD = reach;
    for (const item of list) {
      const d = Math.hypot(sim.player.x - item.x, sim.player.z - item.z);
      if (d < bestD) {
        best = item;
        bestD = d;
      }
    }
    return best;
  }

  function roamInteract() {
    const gate = nearest(memoryDoors(save.story), 1.4);
    if (gate) {
      talkSpot = "cousins";
      enterStoryAction(gate.action);
      return;
    }
    const spot = nearest(anchors(save.story), 1.6);
    if (!spot) return;
    if (talkSpot !== spot.id) {
      showSpot(spot.id, 0);
      return;
    }
    const view = roomLook(save.story, spot.id, talkBeat);
    if (view.actions.some((a) => a.id === "beat")) {
      enterStoryAction("beat");
      return;
    }
    if (view.actions.length === 1) enterStoryAction(view.actions[0].id);
  }

  function openRoam(line?: string) {
    refreshStory(save.story);
    talkSpot = null;
    talkBeat = 0;
    ui.choices([]);
    world.setCircuit(false);
    world.setCourt(courtById("rust"));
    world.setHub(true, save.story.room);
    world.setDistort(false);
    world.setMarks([]);
    sim.placeRoam();
    parkWitness();
    world.setPlayerLook(save.loadout);
    ui.show("hud");
    mode = "roam";
    audio.setMode("menu");
    if (line) storySay("THE ROOM", line, 4.2);
    else storySay("THE CROWN", "Walk. The room will tell you who is lying.", 3.2);
  }

  function beginMemory(effect?: StoryEffect) {
    if (!effect || effect.t !== "enter") return;
    const myth = mythSet();
    let actives = [...save.actives];
    let passives = [...save.passives];
    let ultimate = save.ultimate;
    if (effect.strip) {
      actives = actives.filter((id) => !myth.has(id));
      passives = passives.filter((id) => !myth.has(id));
      if (ultimate && myth.has(ultimate)) ultimate = null;
    } else if (effect.skill && !actives.includes(effect.skill)) {
      actives = [effect.skill, ...actives].slice(0, 4);
    }
    begin(
      cfgFrom({
        mode: "career",
        court: effect.court as MatchCfg["court"],
        rival: effect.rival,
        target: effect.goal.goal === "score" ? effect.goal.need : 99,
        winBy2: false,
        chapter: 0,
        actives,
        passives,
        ultimate,
        selected: 0,
        story: effect.goal,
      }),
    );
  }

  let runCourt: MatchCfg["court"] = "rust";

  function openMatch(kind: "quick" | "king" | "park") {
    const chip = (key: string, val: string, label: string, on: boolean) =>
      `<button data-set="${key}" data-val="${val}" class="sl-btn${on ? " sl-btn-hot" : ""}">${label}</button>`;
    const courts = COURTS;
    const rivals = RIVALS.filter((r) => r.id !== "demon");
    const parts: string[] = [];
    if (kind === "king") parts.push(`<p class="sl-body">First to 7. Win by 2. Every court is open.</p>`);
    if (kind === "park") parts.push(`<p class="sl-body">The hub. No score. Walk the lit street off the right sideline. That is Juiceball 2.0.</p>`);
    if (kind === "quick") {
      parts.push(`<p class="sl-kicker">Target</p>`);
      parts.push(`<div class="sl-chips">${[7, 11, 15, 21].map((n) => chip("target", String(n), `To ${n}`, save.settings.target === n)).join("")}</div>`);
      parts.push(`<p class="sl-kicker">Clock</p>`);
      parts.push(`<div class="sl-chips">${chip("seconds", "0", "None", true)}${chip("seconds", "120", "2 min", false)}${chip("seconds", "180", "3 min", false)}</div>`);
    }
    parts.push(`<p class="sl-kicker">Court</p>`);
    parts.push(`<div class="sl-chips">${courts.map((c, i) => chip("court", c.id, c.name, i === 0)).join("")}</div>`);
    if (kind === "quick") {
      parts.push(`<p class="sl-kicker">Rival</p>`);
      parts.push(`<div class="sl-chips">${rivals.map((r, i) => chip("rival", r.id, r.nick, i === 0)).join("")}</div>`);
    }
    ui.quick(parts.join(""));
    mode = "quick";
    const court = courts[0].id;
    pending = cfgFrom({
      mode: kind,
      court,
      rival: kind === "king" ? rivals[Math.min(save.cleared, rivals.length - 1)].id : rivals[0].id,
      target: kind === "park" ? 0 : kind === "king" ? 7 : save.settings.target,
      winBy2: kind === "king",
      seconds: 0,
    });
    world.setCourt(courtById(court));
  }

  function cosOn(item: ShopItem) {
    const L = worn();
    switch (item.slot) {
      case "toggle":
        if (item.id === "chain") return L.chain;
        if (item.id === "phones") return L.phones;
        if (item.id === "wrist") return L.wrist;
        if (item.id === "goggles") return L.goggles;
        if (item.id === "sleeve") return L.sleeve;
        if (item.id === "backpack") return L.backpack;
        if (item.id === "shellpack") return L.shellpack;
        if (item.id === "mask-juice") return L.mask === "juice";
        if (item.id === "mask-kerf") return L.mask === "kerf";
        if (item.id === "halo") return L.halo;
        if (item.id === "tail") return L.tail;
        if (item.id === "socks") return L.socks;
        return false;
      case "hat":
        return L.hat === item.value;
      case "hair":
        return L.hair === item.value;
      case "eyes":
        return L.eyes === item.value;
      case "mood":
        return L.mood === item.value;
      case "ball":
        return L.ball === item.value;
      case "trim":
        return L.trim === item.value;
    }
  }

  function openLoadout() {
    const fits = FITS.map((f) => {
      const owned = save.ownedFits.includes(f.id);
      const on = worn().fit === f.id;
      const label = owned ? f.name : `${f.name} · ${f.price}`;
      return `<button data-fit="${f.id}" class="sl-btn${on ? " sl-btn-hot" : ""}">${label}</button>`;
    }).join("");
    const groups = [...new Set(SHOP.map((s) => s.group))];
    const cos = groups
      .map((group) => {
        const cards = SHOP.filter((s) => s.group === group)
          .map((item) => {
            const owned = item.price === 0 || save.owned.includes(item.id);
            const on = cosOn(item);
            const state = on ? "Equipped" : owned ? "Owned" : `${item.price} cartons`;
            return `<button data-cos="${item.id}" class="sl-card${on ? " on" : ""}"><b>${item.name}</b><span>${state} — ${item.blurb}</span></button>`;
          })
          .join("");
        return `<p class="sl-kicker">${group}</p>${cards}`;
      })
      .join("");
    ui.loadout(worn().name, fits, cos);
    const bodyRow = document.querySelector("#body-row");
    const bodyKicker = document.querySelector<HTMLElement>("#body-kicker");
    const human = save.settings.body === "human";
    if (bodyKicker) bodyKicker.hidden = editing === "lane";
    if (bodyRow) {
      bodyRow.innerHTML = editing === "lane" ? "" : `<button data-set="body" data-val="carton" class="sl-btn${human ? "" : " sl-btn-hot"}" type="button">Carton</button><button data-set="body" data-val="human" class="sl-btn${human ? " sl-btn-hot" : ""}" type="button">Humanoid</button>`;
    }
    const title = document.querySelector('[data-screen="loadout"] h2');
    if (title) title.textContent = editing === "lane" ? "LANE" : "THE CROWN";
    const shopBack = document.querySelector<HTMLButtonElement>('[data-screen="loadout"] [data-go="menu"]');
    if (shopBack) shopBack.textContent = editing === "lane" ? "Back to 2.0" : "Back";
    mode = "loadout";
    world.setPlayerLook(worn(), editing !== "lane");
  }


  function openJumper(from: "menu" | "settings" = "menu") {
    backMode = from === "settings" ? "settings" : "menu";
    const html = SHOTS.map(
      (s) => `<button data-go="shot:${s.id}" class="sl-card${save.shot === s.id ? " on" : ""}" type="button"><b>${s.name}</b><span>${save.shot === s.id ? "Equipped" : "Equip"} — ${s.blurb}</span></button>`,
    ).join("");
    const list = document.querySelector("#shot-list");
    if (list) list.innerHTML = html;
    sim.player.x = 0;
    sim.player.z = 8;
    sim.player.yaw = 0.35;
    sim.player.vx = sim.player.vz = 0;
    sim.player.lift = 0;
    sim.player.hasBall = false;
    sim.cpu.x = 30;
    ui.show("jumper");
    mode = "jumper";
  }

  function openDunks(from: "menu" | "settings" = "menu") {
    backMode = from === "settings" ? "settings" : "menu";
    const html = DUNKS.map(
      (d) => `<button data-go="dunk:${d.id}" class="sl-card${save.dunk === d.id ? " on" : ""}" type="button"><b>${d.name}</b><span>${save.dunk === d.id ? "Equipped" : "Equip"} — ${d.blurb}</span></button>`,
    ).join("");
    const list = document.querySelector("#dunk-list");
    if (list) list.innerHTML = html;
    sim.player.x = 0;
    sim.player.z = 8;
    sim.player.yaw = 0.2;
    sim.player.vx = sim.player.vz = 0;
    sim.cpu.x = 30;
    ui.show("dunks");
    mode = "dunks";
  }

  function renderSliders() {
    const box = document.querySelector("#stance-sliders");
    if (!box) return;
    const labels: Record<string, string> = { hipY: "Squat", lT: "Left knee", rT: "Right knee", lTZ: "Left foot", rTZ: "Right foot", lAP: "Left arm", rAP: "Right arm" };
    const keys = ["hipY", "lT", "rT", "lTZ", "rTZ", "lAP", "rAP"].filter((k) => (STANCE_KEYS as readonly string[]).includes(k));
    box.innerHTML = keys
      .map((k) => {
        const v = Number((stanceDraft as unknown as Record<string, number>)[k] ?? 0);
        return `<label class="sl-field">${labels[k] ?? k}<input data-stance="${k}" type="range" min="-2.2" max="2.2" step="0.01" value="${v}" /></label>`;
      })
      .join("");
    box.querySelectorAll<HTMLInputElement>("input[data-stance]").forEach((input) => {
      input.addEventListener("input", () => {
        const key = input.dataset.stance ?? "";
        (stanceDraft as unknown as Record<string, number>)[key] = Number(input.value);
        previewStance(stanceId, stanceDraft);
      });
    });
  }

  function openStance() {
    backMode = "menu";
    stanceId = "idle";
    stanceDraft = stanceNow("idle");
    previewStance(stanceId, stanceDraft);
    sim.player.x = 0;
    sim.player.z = 8;
    sim.player.hasBall = false;
    sim.cpu.x = 30;
    ui.show("stance");
    mode = "stance";
    renderSliders();
    world.focusGrip(null);
  }

  function openSkills() {
    const have = new Set(skillsNow());
    const html = SKILLS.map((s) => {
      const on = save.actives.includes(s.id) || save.passives.includes(s.id) || save.ultimate === s.id;
      const locked = !have.has(s.id);
      return `<button data-skill="${s.id}" class="sl-card${on ? " on" : ""}" ${locked ? "disabled" : ""}><b>${s.name}</b><span>${s.kind} · ${s.rare}${locked ? (s.level >= 90 ? " · a memory" : ` · LV ${s.level}`) : on ? " · equipped" : ""} — ${s.blurb}</span></button>`;
    }).join("");
    ui.skills(html);
    mode = "skills";
  }

  function openSettings() {
    const s = save.settings;
    let html = "";
    if (settingsTab === "controls") {
      html = `<p class="sl-kicker">Keyboard</p>${bindRows(input.binds, input.capturing)}
        <p class="sl-kicker">Controller</p>
        <p class="sl-body">Left stick always moves. Offense and defense can share a button: bind Dunk, then bind Steal to that same button. With the ball it dunks. Without it, it steals. Sprint, skill, pause, and the ultimate still take the button for themselves.</p>
        <label class="sl-field"><input name="hideTouch" type="checkbox" ${s.hideTouch ? "checked" : ""}/> Hide touch buttons</label>
        <label class="sl-field"><input name="padMenus" type="checkbox" ${s.padMenus ? "checked" : ""}/> Controller menus</label>
        ${padRows(input.padBinds, input.capturingPad)}
        <button data-reset-pad="1" class="sl-btn">Reset controller</button>`;
    }
    if (settingsTab === "audio") {
      html = `<label class="sl-field">Master <input name="master" type="range" min="0" max="1" step="0.01" value="${s.master}" /></label>
        <label class="sl-field">Music <input name="music" type="range" min="0" max="1" step="0.01" value="${s.music}" /></label>
        <label class="sl-field">SFX <input name="sfx" type="range" min="0" max="1" step="0.01" value="${s.sfx}" /></label>
        <label class="sl-field"><input name="mute" type="checkbox" ${s.mute ? "checked" : ""}/> Mute</label>`;
    }
    if (settingsTab === "video") {
      html = `<label class="sl-field">Shake <input name="shake" type="range" min="0" max="1" step="0.05" value="${s.shake}" /></label>
        <label class="sl-field">Camera distance <input name="camDist" type="range" min="6" max="12" step="0.1" value="${s.camDist}" /></label>
        <label class="sl-field">Look sensitivity <input name="sens" type="range" min="0.4" max="2" step="0.05" value="${s.sens}" /></label>
        <div class="sl-chips">
          <button data-set="quality" data-val="low" class="sl-btn${s.quality === "low" ? " sl-btn-hot" : ""}">Low</button>
          <button data-set="quality" data-val="medium" class="sl-btn${s.quality === "medium" ? " sl-btn-hot" : ""}">Med</button>
          <button data-set="quality" data-val="high" class="sl-btn${s.quality === "high" ? " sl-btn-hot" : ""}">High</button>
        </div>
        <label class="sl-field"><input name="invertY" type="checkbox" ${s.invertY ? "checked" : ""}/> Invert look</label>`;
    }
    if (settingsTab === "game") {
      html = `<label class="sl-field"><input name="winBy2" type="checkbox" ${s.winBy2 ? "checked" : ""}/> Win by 2</label>
        <label class="sl-field"><input name="meter" type="checkbox" ${s.meter ? "checked" : ""}/> Shot meter</label>
        <p class="sl-body">Default quick-game target is ${s.target}. Change it on the quick-game screen.</p>
        <button data-go="reset-story" class="sl-btn" type="button">Reset Story Mode</button>
        <p class="sl-body">Clears the trophy room. Memories, beliefs, clues, and the tape go back to the start. Cartons, fits, and quick-game stats stay.</p>
        <button data-go="reset-cartons" class="sl-btn" type="button">Reset cartons</button>
        <p class="sl-body">Sets cartons back to 0. Fits you already own stay owned.</p>
        <button data-go="reset-all" class="sl-btn" type="button">Restart all progress</button>
        <p class="sl-body">Level, cartons, fits, skills, story, and records go back to a new game. Settings and button binds stay.</p>
        <button data-go="max-gold" class="sl-btn" type="button">Max cartons</button>
        <p class="sl-body">Sets cartons to 9999 so you can try every fit, hat, and hairstyle.</p>`;
    }
    ui.settings(html);
    mode = "settings";
  }

  function finishMatch() {
    const story = sim.cfg?.story;
    if (story) {
      const win = sim.winner === "player";
      const note = applyMemory(save.story, story, win);
      if (win && note.skill && !save.myths.includes(note.skill)) save.myths.push(note.skill);
      pruneEquip();
      persist();
      hubBeat = 0;
      veilTo("THE TROPHY ROOM", "Back from the memory", () => openRoam(note.line));
      return;
    }
    const res = sim.result();
    const first = res.mode === "career" && res.win && res.chapter === save.cleared;
    const xp = xpReward(res.playerScore, res.style, res.win, res.grade);
    const coins = coinReward(res.playerScore, res.grade, res.win, first);
    save.xp += xp;
    save.coins += coins;
    save.stats.points += res.playerScore;
    save.stats.threes += res.threes;
    save.stats.dunks += res.dunks;
    save.stats.posters += res.posters;
    save.stats.greens += res.greens;
    save.stats.ankles += res.ankles;
    save.stats.blocks += res.blocks;
    save.stats.steals += res.steals;
    save.stats.bestStyle = Math.max(save.stats.bestStyle, res.style);
    if (res.win) save.stats.wins += 1;
    else save.stats.losses += 1;
    if (res.mode === "king") save.stats.bestKing = Math.max(save.stats.bestKing, res.kingStreak);
    if (res.mode === "park") save.stats.bestPark = Math.max(save.stats.bestPark, res.parkStreak);
    if (res.mode === "career" && res.win) {
      const prev = save.grades[res.chapter];
      if (!prev || "DCBAS".indexOf(res.grade) > "DCBAS".indexOf(prev)) save.grades[res.chapter] = res.grade;
      if (first) {
        save.cleared = res.chapter + 1;
        const myth = CHAPTERS[res.chapter]?.myth;
        if (myth && !save.myths.includes(myth)) save.myths.push(myth);
        if (res.chapter === 2 && !save.ownedFits.includes("sunset")) save.ownedFits.push("sunset");
        if (res.chapter === 4 && !save.ownedFits.includes("midnight")) save.ownedFits.push("midnight");
        if (res.chapter === CHAPTERS.length - 1) {
          save.giftCrown = true;
          if (!save.ownedFits.includes("varsity")) save.ownedFits.push("varsity");
        }
      }
    }
    pruneEquip();
    persist();
    audio.setMode("menu");
    audio.sfx(res.win ? "coin" : "groan");
    const lv = levelInfo(save.xp);
    const mythName = res.mode === "career" && res.win && first ? CHAPTERS[res.chapter]?.myth : null;
    const remembered = mythName ? ` Remembered ${skillById(mythName).name}.` : "";
    const last = res.mode === "career" && res.win && res.chapter === CHAPTERS.length - 1;
    ui.results(
      res.win ? "W" : "L",
      res.mode === "king" ? `STREAK ${res.kingStreak}` : `${res.playerScore} — ${res.cpuScore}`,
      res.grade,
      `${res.rival}. Style ${res.style}. +${xp} xp, +${coins} cartons. Level ${lv.level}. Greens ${res.greens}, dunks ${res.dunks}, threes ${res.threes}.${remembered}${last ? " The cousins go quiet. Air the tape, or bury it." : ""}`,
      res.mode === "career" && res.win && res.chapter < CHAPTERS.length - 1,
      last,
    );
    mode = "results";
  }

  ui.onAction = (id) => {
    audio.unlock();
    audio.sfx("click");
    if (id === "menu" || id === "quit") {
      if (editing === "lane") {
        editing = "crown";
        world.setPlayerLook(save.loadout);
        if (shopSpot) {
          sim.player.x = shopSpot.x;
          sim.player.z = shopSpot.z;
          shopSpot = null;
        }
        openTwoMenu(false);
        return;
      }
      if ((pausedFrom === "twos" || mode === "twos" || mode === "twoMenu") && id === "quit") {
        world.sendBrothersHome();
        openTwoMenu(false);
        return;
      }
      if (id === "quit" && sim.cfg?.mode === "park") {
        const xp = 20 + sim.bestPark * 8;
        save.xp += xp;
        save.coins += 8 + sim.parkStreak;
        save.stats.bestPark = Math.max(save.stats.bestPark, sim.bestPark);
        persist();
        ui.toast(`Park +${xp} xp`);
      }
      openMenu();
      return;
    }
    if (id === "air" || id === "bury") {
      const keep = id === "air" ? "tape" : "unfilmed";
      const drop = id === "air" ? "unfilmed" : "tape";
      save.myths = save.myths.filter((s) => s !== drop);
      if (!save.myths.includes(keep)) save.myths.push(keep);
      if (save.ultimate === drop) save.ultimate = null;
      save.passives = save.passives.filter((s) => s !== drop);
      save.ending = id === "air" ? "air" : "bury";
      pruneEquip();
      persist();
      ui.toast(id === "air" ? "Remembered: The Actual Tape" : "Remembered: They Never Filmed This");
      openMenu();
      return;
    }
    if (id === "story") {
      veilTo("THE TROPHY ROOM", "You are The Crown", () => openRoam());
      return;
    }
    if (id.startsWith("spot:")) {
      hubSpot = id.slice(5) as Spot;
      hubBeat = 0;
      openHub();
      return;
    }
    if (id.startsWith("act:")) {
      if (mode === "roam") {
        enterStoryAction(id.slice(4));
        return;
      }
      const step = interact(save.story, hubSpot, hubBeat, id.slice(4));
      hubBeat = step.beat;
      const effect = step.effect;
      if (effect?.t === "enter") {
        beginMemory(effect);
        return;
      }
      if (effect?.t === "legacy") {
        const keep = effect.kind === "air" ? "tape" : "unfilmed";
        const drop = effect.kind === "air" ? "unfilmed" : "tape";
        save.myths = save.myths.filter((s) => s !== drop);
        if (!save.myths.includes(keep)) save.myths.push(keep);
        if (save.ultimate === drop) save.ultimate = null;
        save.passives = save.passives.filter((s) => s !== drop);
        save.ending = effect.kind;
        save.giftCrown = true;
        if (!save.ownedFits.includes("varsity")) save.ownedFits.push("varsity");
        pruneEquip();
        persist();
        openHub(undefined, effect.kind === "air" ? "The plaque matches the tape." : "The tape stays in the case.");
        return;
      }
      persist();
      openHub(undefined, effect?.t === "toast" ? effect.text : undefined);
      return;
    }
    if (id === "continue" || id === "career" || id === "next") {
      veilTo("THE TROPHY ROOM", "You are The Crown", () => openRoam());
      return;
    }
    if (id.startsWith("ch-")) {
      const n = Number(id.slice(3));
      const ch = CHAPTERS[n];
      if (!ch || ch.id > save.cleared) return;
      openCareer(n);
      return;
    }
    if (id === "circuit-play") {
      const ch = CHAPTERS[careerPick];
      if (!ch || ch.id > save.cleared) return;
      begin(cfgFrom({ mode: "career", court: ch.court, rival: ch.rival, target: ch.target, chapter: ch.id }));
      return;
    }
    if (id === "circuit-prev") {
      openCareer(careerPick - 1);
      return;
    }
    if (id === "circuit-next") {
      openCareer(careerPick + 1);
      return;
    }
    if (id === "quick") {
      openMatch("quick");
      return;
    }
    if (id === "king") {
      openMatch("king");
      return;
    }
    if (id === "park") {
      openMatch("park");
      return;
    }
    if (id.startsWith("court-")) {
      runCourt = id.slice(6) as MatchCfg["court"];
      world.setCourt(courtById(runCourt));
      openRunit();
      return;
    }
    if (id === "online") {
      openRunit();
      return;
    }
    if (id === "online-host") {
      enterCourt(true, roomCode());
      return;
    }
    if (id === "online-join") {
      const typed = (ui.shell.querySelector("#run-code") as HTMLInputElement | null)?.value ?? "";
      enterCourt(false, typed);
      return;
    }
    if (id === "online-leave") {
      net?.close();
      net = null;
      world.setMate(0, -6, 0, false);
      openMenu();
      return;
    }
    if (id === "online-hud") {
      if (net) {
        mode = "online";
        ui.show("hud");
      }
      return;
    }
    if (id === "online-ready") {
      net?.toggleReady();
      rulesCard();
      return;
    }
    if (id === "rule-7" || id === "rule-11" || id === "rule-21") {
      net?.setRules({ target: Number(id.slice(5)) as 7 | 11 | 21 });
      rulesCard();
      return;
    }
    if (id === "rule-by2") {
      if (net) net.setRules({ winBy2: !net.rules.winBy2 });
      rulesCard();
      return;
    }
    if (id === "rule-take") {
      if (net) net.setRules({ take: !net.rules.take });
      rulesCard();
      return;
    }
    if (id === "tip") {
      const cfg = pending ?? cfgFrom({ mode: "quick", court: "rust", rival: "mike", target: save.settings.target });
      begin(cfg);
      return;
    }
    if (id === "music" || id.startsWith("song:")) {
      if (id.startsWith("song:")) audio.pick(Number(id.slice(5)));
      const html = MIXTAPES.map(
        (t, i) => `<button data-song="${i}" class="sl-card${i === audio.track ? " on" : ""}"><b>${t.name}</b><span>${i === audio.track ? "Playing" : "Play"}</span></button>`,
      ).join("");
      ui.music(html);
      mode = "music";
      return;
    }
    if (id === "loadout") {
      openLoadout();
      return;
    }
    if (id === "skills") {
      openSkills();
      return;
    }
    if (id === "mixtape") {
      ui.mixtape(save.heard.slice().reverse().map((l) => l.replace("juice:", "JUICEBOX — ").replace("kerf:", "KERFLOOEY — ").replace("none:", "")));
      mode = "mixtape";
      return;
    }
    if (id === "how") {
      ui.show("how");
      mode = "how";
      return;
    }
    if (id === "settings") {
      backMode = mode === "hud" ? "pause" : mode === "pause" ? "pause" : "menu";
      openSettings();
      return;
    }
    if (id.startsWith("tab:")) {
      settingsTab = id.slice(4);
      openSettings();
      return;
    }
    if (id === "credits") {
      ui.show("credits");
      mode = "credits";
      return;
    }
    if (id === "back") {
      if (editing === "lane") {
        editing = "crown";
        world.setPlayerLook(save.loadout);
        if (shopSpot) {
          sim.player.x = shopSpot.x;
          sim.player.z = shopSpot.z;
          shopSpot = null;
        }
        openTwoMenu(false);
        return;
      }
      if (mode === "twoMenu") return;
      if (backMode === "pause") {
        ui.show("pause");
        mode = "pause";
      } else openMenu();
      return;
    }
    if (id === "two-shoot" || id === "two-challenge" || id === "two-lane" || id === "two-how" || id === "two-back") {
      if (mode !== "twoMenu") return;
    }
    if (id === "two-shoot") {
      startTwo("shoot");
      return;
    }
    if (id === "two-challenge") {
      startTwo("challenge");
      return;
    }
    if (id === "two-lane") {
      editing = "lane";
      shopSpot = { x: sim.player.x, z: sim.player.z };
      sim.player.x = 0.2;
      sim.player.z = 8.2;
      sim.player.vx = sim.player.vz = 0;
      openLoadout();
      return;
    }
    if (id === "two-back") {
      editing = "crown";
      shownHands = "crown";
      world.setPlayerLook(save.loadout);
      const backX = TWOS_GATE - 2.8;
      begin(cfgFrom({ mode: "park", court: "rust", rival: "mike", target: 0, winBy2: false, seconds: 0 }));
      sim.player.x = backX;
      sim.player.z = 7.2;
      sim.player.vx = 0;
      sim.player.vz = 0;
      sim.player.hasBall = true;
      sim.ball.mode = "carry";
      twoDoor = false;
      return;
    }
    if (id === "two-how") {
      ui.toast("Same moves as Juiceball. Pass throws to your teammate. On defense in the challenge, that button switches. Lane has his own shop.");
      return;
    }
    if (id === "jumper") {
      openJumper("menu");
      return;
    }
    if (id === "dunks") {
      openDunks("menu");
      return;
    }
    if (id === "stance") {
      openStance();
      return;
    }
    if (id.startsWith("shot:")) {
      save.shot = id.slice(5) as ShotId;
      setJumpshot(save.shot);
      persist();
      openJumper(backMode === "settings" ? "settings" : "menu");
      return;
    }
    if (id.startsWith("dunk:")) {
      save.dunk = id.slice(5) as DunkId;
      setDunk(save.dunk);
      persist();
      openDunks(backMode === "settings" ? "settings" : "menu");
      return;
    }
    if (id.startsWith("stance-") && id !== "stance-back" && id !== "stance-save" && id !== "stance-revert" && id !== "stance-reset") {
      const next = id.slice(7) as StanceId;
      stanceId = next;
      stanceDraft = stanceNow(next);
      previewStance(stanceId, stanceDraft);
      renderSliders();
      document.querySelectorAll("#stance-picks button").forEach((b) => b.classList.toggle("sl-btn-hot", (b as HTMLElement).dataset.go === id));
      return;
    }
    if (id === "stance-save") {
      save.stances = { ...save.stances, [stanceId]: { ...stanceDraft } };
      setStanceBook(save.stances);
      previewStance(null);
      persist();
      ui.toast("Stance saved");
      return;
    }
    if (id === "juice-stances") {
      save.stances = { ...JUICE_STANCES };
      setStanceBook(save.stances);
      stanceDraft = stanceNow(stanceId);
      previewStance(stanceId, stanceDraft);
      renderSliders();
      persist();
      ui.toast("Juicebox poses");
      return;
    }
    if (id === "stance-revert") {
      stanceDraft = stanceNow(stanceId);
      previewStance(stanceId, stanceDraft);
      renderSliders();
      return;
    }
    if (id === "stance-reset") {
      stanceDraft = stanceDefault(stanceId);
      previewStance(stanceId, stanceDraft);
      renderSliders();
      return;
    }
    if (id === "stance-back" || id === "jumper-back" || id === "dunks-back") {
      previewStance(null);
      if (backMode === "pause") {
        ui.show("pause");
        mode = "pause";
      } else if (backMode === "settings") openSettings();
      else openMenu();
      return;
    }
    if (id === "pause") {
      if (mode === "hud" || mode === "roam" || mode === "twos") {
        pausedFrom = mode === "roam" ? "roam" : mode === "twos" ? "twos" : "hud";
        ui.show("pause");
        mode = "pause";
        audio.setMode("menu");
      }
      return;
    }
    if (id === "resume") {
      ui.show("hud");
      mode = pausedFrom === "roam" ? "roam" : pausedFrom === "twos" ? "twos" : "hud";
      if (mode === "hud" || mode === "twos") audio.setMode(sim.heatT > 0 ? "heat" : "game");
      else audio.setMode("menu");
      return;
    }
    if (id === "restart") {
      if (pausedFrom === "twos") {
        startTwo(sim.cfg?.squad === "shoot" ? "shoot" : "challenge");
        return;
      }
      if (sim.cfg) begin(sim.cfg);
      return;
    }
    if (id === "rematch") {
      if (sim.cfg) begin({ ...sim.cfg, streak: sim.cfg.mode === "king" ? 0 : sim.cfg.streak });
      return;
    }
    if (id === "reset-story") {
      save.story = emptyStory();
      save.ending = null;
      const kept = new Set(CHAPTERS.filter((ch) => ch.id < save.cleared && ch.myth).map((ch) => ch.myth!));
      save.myths = save.myths.filter((m) => kept.has(m));
      pruneEquip();
      persist();
      openSettings();
      ui.toast("Story Mode reset");
      return;
    }
    if (id === "reset-cartons") {
      save.coins = 0;
      persist();
      openSettings();
      ui.toast("Cartons reset");
      return;
    }
    if (id === "reset-all") {
      const settings = { ...save.settings };
      const binds = structuredClone(input.binds);
      const pad = structuredClone(input.padBinds);
      Object.assign(save, emptySave());
      save.settings = settings;
      save.binds = binds;
      save.padBinds = pad;
      input.binds = binds;
      input.padBinds = pad;
      sim.booth.heard = [];
      world.setPlayerLook(save.loadout);
      persist();
      openMenu();
      ui.toast("Progress restarted");
      return;
    }
    if (id === "max-gold") {
      save.coins = 9999;
      persist();
      openSettings();
      ui.toast("9999 cartons");
      return;
    }
  };

  ui.onSetting = (key, value) => {
    if (key === "target") save.settings.target = Number(value);
    else if (key === "seconds" && pending) pending.seconds = Number(value);
    else if (key === "court") {
      const id = String(value) as MatchCfg["court"];
      if (pending) pending.court = id;
      runCourt = id;
      world.setCourt(courtById(id));
    }
    else if (key === "rival" && pending) pending.rival = String(value);
    else if (key === "quality") save.settings.quality = value as "low" | "medium" | "high";
    else if (key === "body") {
      save.settings.body = value === "human" ? "human" : "carton";
      world.setBody(save.settings.body);
      if (mode === "loadout") openLoadout();
    }
    else if (key === "mute" || key === "invertY" || key === "winBy2" || key === "meter" || key === "hideTouch" || key === "padMenus") {
      (save.settings as unknown as Record<string, boolean | number>)[key] = Boolean(value);
      if (key === "hideTouch") {
        ui.setTouchHidden(Boolean(value));
        input.ignoreTouch = Boolean(value);
        input.setTouch(0, 0, {});
      }
    } else if (key === "master" || key === "music" || key === "sfx" || key === "shake" || key === "camDist" || key === "sens") {
      (save.settings as unknown as Record<string, number>)[key] = Number(value);
    }
    applyQuality();
    persist();
  };

  ui.onFit = (id) => {
    const fit = FITS.find((f) => f.id === id);
    if (!fit) return;
    if (!save.ownedFits.includes(fit.id)) {
      if (save.coins < fit.price) {
        ui.toast("Not enough cartons");
        return;
      }
      save.coins -= fit.price;
      save.ownedFits.push(fit.id);
      audio.sfx("coin");
    }
    worn().fit = fit.id as FitId;
    persist();
    openLoadout();
  };

  ui.onCos = (id) => {
    const item = shopById(id);
    if (!item) return;
    const owned = item.price === 0 || save.owned.includes(id);
    if (!owned) {
      if (save.coins < item.price) {
        ui.toast("Not enough cartons");
        return;
      }
      save.coins -= item.price;
      save.owned.push(id);
      audio.sfx("coin");
    }
    const L = worn();
    if (item.slot === "toggle") {
      if (id === "chain") L.chain = !L.chain;
      if (id === "phones") L.phones = !L.phones;
      if (id === "wrist") L.wrist = !L.wrist;
      if (id === "goggles") L.goggles = !L.goggles;
      if (id === "sleeve") L.sleeve = !L.sleeve;
      if (id === "backpack") {
        L.backpack = !L.backpack;
        if (L.backpack) L.shellpack = false;
      }
      if (id === "shellpack") {
        L.shellpack = !L.shellpack;
        if (L.shellpack) L.backpack = false;
      }
      if (id === "mask-juice") L.mask = L.mask === "juice" ? "none" : "juice";
      if (id === "mask-kerf") L.mask = L.mask === "kerf" ? "none" : "kerf";
      if (id === "halo") L.halo = !L.halo;
      if (id === "tail") L.tail = !L.tail;
      if (id === "socks") L.socks = !L.socks;
    } else if (item.value) {
      const equipped = cosOn(item);
      if (item.slot === "hat") {
        const next = equipped ? "none" : (item.value as HatId);
        L.hat = next;
        L.beanie = next === "crown" || next === "plain" || next === "band" ? next : L.beanie;
      } else if (item.slot === "hair") L.hair = equipped ? "bald" : (item.value as HairId);
      else if (item.slot === "eyes") L.eyes = equipped && item.value !== "normal" ? "normal" : (item.value as EyeId);
      else if (item.slot === "mood") L.mood = equipped && item.value !== "cool" ? "cool" : (item.value as MoodId);
      else if (item.slot === "ball") L.ball = equipped && item.value !== "classic" ? "classic" : (item.value as BallId);
      else if (item.slot === "trim") L.trim = equipped && item.value !== "stock" ? "stock" : (item.value as TrimId);
    }
    persist();
    openLoadout();
  };

  ui.onSkill = (id) => {
    const def = skillById(id as SkillId);
    if (!skillsNow().includes(def.id)) return;
    const toggle = (arr: SkillId[], max: number) => {
      if (arr.includes(def.id)) return arr.filter((x) => x !== def.id);
      if (arr.length >= max) arr[arr.length - 1] = def.id;
      else arr.push(def.id);
      return arr;
    };
    if (def.kind === "active") save.actives = toggle([...save.actives], 4);
    if (def.kind === "passive") save.passives = toggle([...save.passives], 2);
    if (def.kind === "ultimate") save.ultimate = save.ultimate === def.id ? null : def.id;
    persist();
    openSkills();
  };

  ui.onName = (name) => {
    const L = worn();
    L.name = name.slice(0, 12).toUpperCase() || (editing === "lane" ? "LANE" : "CROWN");
    persist();
    world.setPlayerLook(L, editing !== "lane");
  };

  ui.onBind = (action: Action) => {
    input.startCapture(action);
    openSettings();
    ui.toast(`Press a key for ${action}`);
  };
  ui.onBindPad = (action: Action) => {
    input.startPadCapture(action);
    openSettings();
    ui.toast("Press a controller button");
  };
  ui.onResetBinds = () => {
    input.resetBinds();
    save.binds = input.binds;
    persist();
    openSettings();
  };
  ui.onResetPad = () => {
    input.resetPad();
    save.padBinds = input.padBinds;
    persist();
    openSettings();
  };
  input.onCapture = (action, code, conflict) => {
    save.binds = input.binds;
    persist();
    ui.toast(conflict ? `Took that key from ${conflict}` : `${action} set`);
    openSettings();
  };
  input.onCapturePad = (action, index, conflict, shared) => {
    save.padBinds = input.padBinds;
    persist();
    ui.toast(conflict ? `Took that button from ${conflict}` : shared ? `Shares with ${shared}` : `${action} set`);
    void index;
    openSettings();
  };

  ui.onTouch = (ax, ay, held) => {
    input.setTouch(ax, ay, held);
  };
  ui.onTouchEdge = (act) => input.note(act);

  const onKey = (e: KeyboardEvent) => {
    if (mode === "intro") {
      openMenu();
      audio.unlock();
      return;
    }
    if ((e.code === "Escape" || e.code === "KeyP") && mode === "online") {
      if (ui.screenOn("runit")) ui.show("hud");
      else rulesCard();
      return;
    }
    if ((e.code === "Escape" || e.code === "KeyP") && (mode === "hud" || mode === "roam")) ui.onAction?.("pause");
    else if (e.code === "Escape" && mode === "pause") ui.onAction?.("resume");
    else if (e.code === "Escape" && mode === "stance") ui.onAction?.("stance-back");
    else if (e.code === "Escape" && mode === "jumper") ui.onAction?.("jumper-back");
    else if (e.code === "Escape" && mode === "dunks") ui.onAction?.("dunks-back");
    else if (e.code === "Escape" && mode === "twos") ui.onAction?.("pause");
    else if (e.code === "Escape" && editing === "lane" && (mode === "loadout" || mode === "twoMenu")) ui.onAction?.("back");
    else if (mode === "twoMenu" && (e.code === "Space" || e.code === "Enter")) {
      e.preventDefault();
      ui.padConfirm();
    } else if (mode === "career" && (e.code === "ArrowLeft" || e.code === "ArrowRight")) {
      openCareer(careerPick + (e.code === "ArrowRight" ? 1 : -1));
    } else if (mode !== "hud" && mode !== "roam" && mode !== "veil" && mode !== "twos" && mode !== "twoIntro") ui.keyNav(e, mode === "twoMenu" ? "two" : mode);
  };
  window.addEventListener("keydown", onKey);
  root.addEventListener("pointerdown", () => {
    audio.unlock();
    if (mode === "intro") openMenu();
  });
  const onResize = () => {
    camera.aspect = window.innerWidth / Math.max(1, window.innerHeight);
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  };
  window.addEventListener("resize", onResize);
  window.addEventListener("pointerdown", (e) => {
    const t = e.target as HTMLElement;
    if (t.closest(".sl-sheet, button, input, a")) return;
    if (mode === "loadout" || mode === "jumper" || mode === "dunks" || mode === "stance") {
      if (mode === "stance") {
        const hit = world.pickGrip(e.clientX, e.clientY, camera, renderer.domElement);
        if (hit) {
          stanceGrip = hit;
          world.focusGrip(hit);
          return;
        }
      }
      spinOn = true;
      spinX = e.clientX;
    }
  });
  window.addEventListener("pointermove", (e) => {
    if (mode === "stance" && stanceGrip) {
      stanceDraft = nudgeStance(stanceDraft, stanceGrip, e.movementX, e.movementY);
      previewStance(stanceId, stanceDraft);
      return;
    }
    if (!spinOn) return;
    loadoutYaw += (e.clientX - spinX) * 0.012;
    spinX = e.clientX;
  });
  window.addEventListener("pointerup", () => {
    spinOn = false;
    stanceGrip = null;
  });
  window.addEventListener("pointercancel", () => {
    spinOn = false;
    stanceGrip = null;
  });

  let padNavDir = 0;
  let padNavHold = 0;
  let padNavReady = false;
  let padNavMode = "";
  const padMenuDown = new Set<number>();
  function pollPadMenu(dt: number) {
    if (!save.settings.padMenus) return;
    if (mode === "hud" || mode === "roam" || mode === "online" || mode === "intro" || mode === "veil" || mode === "twos" || mode === "twoIntro") return;
    if (input.capturingPad) return;
    const active = document.activeElement;
    if (active instanceof HTMLInputElement || active instanceof HTMLTextAreaElement) return;
    if (mode !== padNavMode) {
      padNavMode = mode;
      padNavReady = false;
      padNavDir = 0;
    }
    const pads = navigator.getGamepads?.();
    let pad: Gamepad | null = null;
    if (pads) for (const gp of pads) if (gp?.connected) pad = gp;
    if (!pad) return;
    const down = (i: number) => {
      const b = pad?.buttons[i];
      return !!b && (b.pressed || b.value >= 0.55);
    };
    const hit = (i: number) => down(i) && !padMenuDown.has(i);
    const ly = pad.axes[1] ?? 0;
    const lx = pad.axes[0] ?? 0;
    const menuTwo = mode === "twoMenu";
    let dir = 0;
    if (down(13)) dir = 1;
    else if (down(12)) dir = -1;
    else if (!menuTwo && (ly > 0.5 || down(15) || lx > 0.55)) dir = 1;
    else if (!menuTwo && (ly < -0.5 || down(14) || lx < -0.55)) dir = -1;
    else if (menuTwo && down(15)) dir = 1;
    else if (menuTwo && down(14)) dir = -1;
    if (dir === 0) {
      padNavDir = 0;
      padNavHold = 0;
      padNavReady = true;
    } else if (padNavReady && (dir !== padNavDir || padNavHold <= 0)) {
      ui.padMove(dir);
      padNavHold = padNavDir === dir ? 0.18 : 0.32;
      padNavDir = dir;
    } else if (padNavReady) padNavHold -= dt;
    if (hit(0)) ui.padConfirm();
    if (hit(1)) {
      if (mode === "twoMenu") ui.padBack();
      else if (mode === "pause") ui.onAction?.("resume");
      else if (mode === "stance") ui.onAction?.("stance-back");
      else if (mode === "jumper") ui.onAction?.("jumper-back");
      else if (mode === "dunks") ui.onAction?.("dunks-back");
      else if (mode !== "menu") ui.onAction?.("back");
    }
    padMenuDown.clear();
    for (let i = 0; i < pad.buttons.length; i++) if (down(i)) padMenuDown.add(i);
  }

  if (qa) {
    begin(cfgFrom({ mode: "quick", court: "rust", rival: "mike", target: 11, chapter: 0 }));
  }

  function frame(stamp: number) {
    timer.update(stamp);
    const dt = Math.min(timer.getDelta(), 0.05);
    pollPadMenu(dt);
    updateAutoYaw();
    if (mode === "intro") {
      introT += dt;
      if (introT > 8) openMenu();
    }
    if (mode === "veil") {
      veilLeft -= dt;
      if (veilLeft <= 0 && veilJob) {
        const job = veilJob;
        veilJob = null;
        ui.veil("", "");
        job();
      }
    }
    audio.tick(dt);
    const b = sim.ball;
    const onOffense =
      mode === "online" && net
        ? net.offense()
        : sim.player.hasBall || b.mode === "booth" || b.mode === "glass" || (b.shooter === "player" && (b.mode === "pass" || b.mode === "shot"));
    const frameIn = input.snapshot(onOffense);
    const live = mode === "hud" || mode === "roam" || mode === "twos";
    if (live) {
      for (const key in frameIn.down) if (frameIn.down[key as keyof typeof frameIn.down]) pressed.add(key);
    } else pressed.clear();
    if (hit > 0) hit -= dt;
    if (slowT > 0) slowT -= dt;
    const playing = live && hit <= 0;
    if (playing) {
      const scale = slowT > 0 ? 0.4 : 1;
      acc += dt * scale;
      let edge = true;
      let n = 0;
      const locked = controlLock > 0;
      if (locked) {
        controlLock = Math.max(0, controlLock - dt);
        pressed.clear();
      }
      const down: Record<string, boolean> = locked ? {} : { ...frameIn.down };
      if (!locked && acc >= 1 / 60) {
        for (const key of pressed) down[key] = true;
        pressed.clear();
      }
      while (acc >= 1 / 60 && n < 5) {
        sim.step(
          1 / 60,
          locked ? 0 : frameIn.ax,
          locked ? 0 : frameIn.ay,
          locked ? false : frameIn.held.sprint || !!down.sprint,
          locked ? false : frameIn.held.shoot || !!down.shoot,
          edge ? down : {},
          cameraYaw(),
          edge,
          locked ? false : frameIn.held.clamp || !!down.clamp,
        );
        edge = false;
        acc -= 1 / 60;
        n += 1;
      }
    } else if (mode !== "pause" && mode !== "online" && mode !== "stance" && mode !== "jumper" && mode !== "dunks" && mode !== "twos" && mode !== "twoIntro" && mode !== "twoMenu") {
      sim.step(dt, 0, 0, false, false, {}, 0, false);
    }
    if (mode === "twoIntro") {
      twoIntroT += dt;
      const hold = twoIntroWalk ? 1.7 : 2.7;
      if (twoIntroT >= hold) {
        twoIntroT = 0;
        twoIntroI += 1;
        if (!twoIntroWalk && twoIntroI >= TWO_INTRO.length) {
          twoIntroWalk = true;
          world.sendBrothersHome();
          ui.booth("KERFLIP", "Sideline. Don't clap. We're still talking.");
          audio.sfx("talk");
        } else if (twoIntroWalk) {
          ui.booth("", "");
          openTwoMenu(false);
        } else {
          ui.booth(TWO_INTRO[twoIntroI][0], TWO_INTRO[twoIntroI][1]);
          audio.sfx("talk");
        }
      }
    }
    if (mode === "stance") {
      sim.player.anim = stanceId;
      sim.player.animT += dt;
      sim.player.yaw = loadoutYaw;
      sim.player.x = 0;
      sim.player.z = 8;
      sim.player.lift = 0;
      sim.player.vx = sim.player.vz = 0;
      sim.player.hasBall = false;
      sim.cpu.x = 30;
    }
    if (mode === "jumper") {
      sim.player.anim = "jumper";
      sim.player.animT += dt;
      if (sim.player.animT > 1.15) sim.player.animT = 0;
      sim.player.x = 0;
      sim.player.z = 8;
      sim.player.yaw = loadoutYaw;
      sim.player.lift = 0;
      sim.player.vx = sim.player.vz = 0;
      sim.player.hasBall = false;
      sim.cpu.x = 30;
      sim.ball.y = -4;
    }
    if (mode === "dunks") {
      sim.player.anim = "dunk";
      sim.player.animT += dt;
      if (sim.player.animT > 0.78) sim.player.animT = 0;
      sim.player.x = 0;
      sim.player.z = 8;
      sim.player.lift = Math.sin((sim.player.animT / 0.78) * Math.PI) * 1.16;
      sim.player.vx = sim.player.vz = 0;
      sim.player.hasBall = false;
      sim.cpu.x = 30;
    }
    if (mode === "roam" && frameIn.down.skill) roamInteract();
    if (mode === "online" && net) {
      const card = ui.screenOn("runit");
      if (card) net.step(dt, 0, 0, false, false, {}, cameraYaw());
      else net.step(dt, frameIn.ax, frameIn.ay, frameIn.held.sprint, frameIn.held.shoot, frameIn.down, cameraYaw());
      if (!card && frameIn.down.skill && net.phase === "park") {
        if (net.meAtSpot()) rulesCard();
        else ui.toast("Walk to the center circle");
      }
    }
    for (const ev of sim.pull()) {
      if (ev.t === "sfx") {
        audio.sfx(ev.id);
        if (ev.id === "dunk") {
          const ox = mode === "twos" ? TWOS_RIM.x : 0;
          world.cueDj("bang", 0.85);
          world.popCrowd(0.7);
          audio.spike(0.42);
          world.dunkPop(sim.ball.x + ox, Math.max(1.6, sim.ball.y), sim.ball.z);
        } else if (ev.id === "cheer") {
          world.popCrowd(0.2);
          audio.spike(0.1);
        } else if (ev.id === "green") audio.spike(0.12);
      }
      if (ev.t === "talk") audio.sfx("talk");
      if (ev.t === "float") {
        ui.float(ev.text, ev.good);
        const big = ev.text === "LOCKED" || ev.text === "CROWN";
        if (ev.text === "ANKLE BREAKER") {
          world.cueDj("static", 0.42, "evil");
          audio.spike(0.24);
          world.popCrowd(0.35);
        } else if (ev.text === "READ" || ev.text === "CLAMPED" || ev.text === "PICKED CLEAN") {
          world.cueDj("shock", ev.text === "PICKED CLEAN" ? 0.9 : 0.65);
          audio.spike(ev.text === "PICKED CLEAN" ? 0.3 : 0.16);
          world.popCrowd(0.25);
        } else if (big) {
          world.cueDj("crown", 1.15);
          audio.spike(0.4);
          world.popCrowd(0.55);
        } else if (ev.text === "DUNK" || ev.text === "POSTER" || ev.text === "SWAT") {
          world.cueDj(ev.text === "SWAT" ? "xd" : "bang", 0.8);
          audio.spike(0.2);
        }
      }
      if (ev.t === "shake") {
        shake = ev.n * save.settings.shake;
        shakeT = 0.28;
      }
      if (ev.t === "fx") {
        const ox = mode === "twos" ? TWOS_RIM.x : 0;
        world.burst(ev.x + ox, ev.y, ev.z, ev.kind);
      }
      if (ev.t === "slow") slowT = Math.max(slowT, ev.n);
      if (ev.t === "stop") hit = Math.max(hit, ev.n);
      if (ev.t === "over") {
        if (sim.cfg?.mode === "squad") {
          openTwoMenu(true);
        } else {
          world.cueDj("crown", 1.3);
          audio.spike(0.45);
          finishMatch();
        }
      }
      if (ev.t === "dj") {
        const name = audio.heez();
        world.scratchDj();
        world.popCrowd(0.7);
        ui.toast(name);
      }
      if (ev.t === "king") {
        ui.toast(`King streak ${sim.kingStreak}. Next: ${sim.rival.name}`);
        world.setRival(sim.rival.name, sim.rival.fit, sim.rival.skin, sim.rival.height, sim.rival.bulk, sim.rival.id);
      }
      if (ev.t === "demon") {
        const demon = rivalById("demon");
        world.setRival(demon.name, demon.fit, demon.skin, demon.height, demon.bulk, demon.id);
      }
      if (ev.t === "bark") {
        barkLeft = 3.6;
        ui.booth(ev.who, ev.text);
        audio.sfx("talk");
      }
    }
    if (sim.heatT > 0 && mode === "hud") audio.setMode("heat");
    else if (mode === "hud") audio.setMode("game");
    audio.setHype(mode === "hud" ? sim.hype : 22);
    world.setDjWarp(audio.warps());
    if (mode === "roam") {
      const gates = memoryDoors(save.story);
      const spotsHere = anchors(save.story);
      world.setMarks(gates.map((g) => ({ x: g.x, z: g.z })));
      const gate = nearest(gates, 1.4);
      const spot = nearest(spotsHere, 1.6);
      if (gate) ui.prompt(true, `[ ${gate.label.toUpperCase()} ]`, "E");
      else if (spot) ui.prompt(true, `[ ${spot.verb} ]`, "E");
      else ui.prompt(false, "[ OFF THE HEEZY ]", "");
      if (storyLeft > 0) storyLeft -= dt;
      else if (!ui.shell.querySelector("#story-choices")?.childElementCount) {
        ui.booth("", "");
        talkSpot = null;
      }
    } else {
      world.setMarks([]);
      ui.dj(mode === "hud" && sim.decksNear(), audio.trackName());
      if (
        mode === "hud" &&
        sim.cfg?.mode === "park" &&
        sim.demonPhase === "away" &&
        sim.player.x > TWOS_GATE &&
        sim.player.z > TWOS_PATH.minZ &&
        sim.player.z < TWOS_PATH.maxZ &&
        !twoDoor
      ) {
        startTwoIntro();
      } else if (sim.player.x < TWOS_GATE - 3) twoDoor = false;
      if (mode === "twoIntro" || mode === "twoMenu" || mode === "twos") {
        if (barkLeft > 0) barkLeft -= dt;
      } else if (storyLeft > 0) storyLeft -= dt;
      else if (barkLeft > 0) barkLeft -= dt;
      else {
        const line = sim.booth.current();
        if (barkLeft <= 0 && line && storyLeft <= 0) {
          const who = line.speaker === "juice" ? "JUICEBOX" : line.speaker === "kerf" ? "KERFLOOEY" : "";
          ui.booth(who, line.text);
        }
      }
    }
    shakeT = Math.max(0, shakeT - dt);
    camera.clearViewOffset();
    const p = sim.player;
    const yaw = cameraYaw();
    orbit += dt * 0.18;
    const portrait = window.innerHeight > window.innerWidth;
    if (mode === "intro") {
      camera.position.set(Math.sin(introT * 0.3) * 8, 4.5 - introT * 0.2, 14 - introT);
      camera.lookAt(0, 1.2, 7);
    } else if (mode === "career") {
      camPos.lerp(new THREE.Vector3(portrait ? 1.6 : 8.4, portrait ? 4.6 : 2.9, portrait ? -0.4 : 4.4), 1 - Math.exp(-3.2 * dt));
      look.set(portrait ? 0.1 : 0.1, portrait ? 0.85 : 1.85, portrait ? 8.2 : 9.2);
      camera.position.copy(camPos);
      camera.lookAt(look);
    } else if (mode === "hub") {
      const shot: Record<Spot, [number, number, number, number, number, number]> = {
        trophy: [0.8, 2.3, 6.1, 0, 1.15, 9.3],
        cousins: [-2.4, 2.05, 7.2, -6.2, 1.3, 10.3],
        board: [2.6, 1.85, 6.3, 5.3, 1.6, 8.15],
        witness: [2.1, 1.75, 5.4, 0.3, 1.25, 7.5],
        tape: [1.4, 1.7, 9.0, 3.55, 0.7, 11.15],
        light: [0.5, 2.15, 7.6, 0, 1.45, 4.3],
      };
      const s = shot[hubSpot] ?? shot.trophy;
      const yLift = portrait ? 0.45 : 0;
      camPos.lerp(new THREE.Vector3(s[0], s[1] + yLift, s[2] - (portrait ? 0.6 : 0)), 1 - Math.exp(-4 * dt));
      look.set(s[3], s[4], s[5]);
      camera.position.copy(camPos);
      camera.lookAt(look);
    } else if (mode === "stance" || mode === "loadout" || mode === "jumper" || mode === "dunks") {
      sim.player.yaw = loadoutYaw;
      if (mode === "loadout") sim.player.anim = "dribble";
      if (mode === "loadout") {
        sim.player.hasBall = true;
        sim.ball.mode = "carry";
      }
      if (mode === "dunks") {
        const hold = dunkHold(save.dunk, sim.player.animT, 0.78);
        const face = sim.player.yaw;
        const fx = -Math.sin(face);
        const fz = -Math.cos(face);
        sim.ball.mode = "shot";
        sim.ball.x = sim.player.x + fx * hold.forward + fz * hold.side;
        sim.ball.z = sim.player.z + fz * hold.forward - fx * hold.side;
        sim.ball.y = sim.player.lift + hold.y;
        sim.ball.vx = sim.ball.vy = sim.ball.vz = 0;
      }
      const px = sim.player.x;
      const pz = sim.player.z;
      const w = window.innerWidth;
      const h = window.innerHeight;
      if (portrait) {
        camera.setViewOffset(w, h, 0, Math.round(h * 0.16), w, h);
        camPos.lerp(new THREE.Vector3(px, 1.12, pz - 3.05), 1 - Math.exp(-6 * dt));
      } else {
        camera.setViewOffset(w, h, Math.round(-w * 0.12), 0, w, h);
        camPos.lerp(new THREE.Vector3(px + 0.05, 1.28, pz - 3.15), 1 - Math.exp(-6 * dt));
      }
      look.set(px, 1.05, pz);
      camera.position.copy(camPos);
      camera.lookAt(look);
    } else if (mode === "online" && net) {
      const me = net.me;
      const yaw = cameraYaw();
      const dist = save.settings.camDist * 0.7;
      const fx = -Math.sin(yaw);
      const fz = -Math.cos(yaw);
      camPos.lerp(new THREE.Vector3(me.x - fx * dist, me.lift + 2.4, me.z - fz * dist), 1 - Math.exp(-5 * dt));
      look.set(me.x * 0.42, 1.4 + me.lift * 0.3, me.z * 0.34 + 1.45 * 0.66);
      camera.position.copy(camPos);
      camera.lookAt(look);
    } else {
      const twosOn = mode === "twos" || mode === "twoMenu" || mode === "twoIntro";
      const shift = mode === "twos" ? TWOS_RIM.x : 0;
      const bx = p.x + shift;
      const bz = p.z;
      const menu = mode !== "hud" && mode !== "pause" && mode !== "roam" && !twosOn;
      const farRim = twosOn || (sim.cfg?.mode === "park" && p.x > 18);
      const dist = menu ? 2.85 : save.settings.camDist * 0.7;
      const height = menu ? 1.42 : 2.2 + pitch * 2.4;
      const fx = -Math.sin(menu ? orbit : yaw);
      const fz = -Math.cos(menu ? orbit : yaw);
      const focusY = menu ? sim.player.lift : p.lift;
      const tx = bx - fx * dist + (shakeT > 0 ? (Math.random() - 0.5) * shake : 0);
      const ty = focusY + height;
      const tz = bz - fz * dist;
      let lookX = menu ? bx : farRim ? bx * 0.28 + TWOS_RIM.x * 0.72 : bx * 0.42;
      let lookY = menu ? 1.05 : 1.45 + p.lift * 0.25;
      let lookZ = menu ? bz : farRim ? bz * 0.28 + TWOS_RIM.z * 0.72 : bz * 0.34 + 1.45 * 0.66;
      let camX = tx;
      let camY = ty;
      let camZ = tz;
      const flying =
        !menu &&
        (p.anim === "dunk" ||
          p.anim === "flip" ||
          p.anim === "poster" ||
          p.anim === "crown" ||
          p.anim === "mill" ||
          p.anim === "whirl" ||
          p.anim === "hawk" ||
          p.anim === "cradle" ||
          p.anim === "ascension" ||
          p.anim === "selfoop");
      if (flying) {
        lookY = 2.15 + p.lift * 0.82;
        camY = ty + Math.min(2.1, p.lift * 0.62);
        camZ = tz - fz * 0.8;
        camX = tx - fx * 0.35;
      }
      if (!menu && mode !== "twos" && mode !== "twoMenu" && mode !== "twoIntro" && sim.lookLock <= 0) {
        const dd = Math.hypot(p.x - DJ_SPOT.x, p.z - DJ_SPOT.z);
        const depth = Math.min(1, Math.max(0, (0.95 - p.z) / 0.55));
        const near = dd < 1.15 ? 1 : dd > 2.7 ? 0 : (2.7 - dd) / 1.55;
        const u = depth * near;
        if (u > 0) {
          lookX = lookX * (1 - u) + DJ_SPOT.x * u;
          lookY = lookY * (1 - u) + 1.15 * u;
          lookZ = lookZ * (1 - u) + (DJ_SPOT.z + 0.45) * u;
          camX = camX * (1 - u) + (DJ_SPOT.x + 0.35) * u;
          camY = camY * (1 - u) + 2.15 * u;
          camZ = camZ * (1 - u) + 2.95 * u;
        }
      }
      if (!menu && sim.lookLock > 0) {
        const u = Math.min(1, sim.lookLock / 0.45);
        const ox = mode === "twos" ? TWOS_RIM.x : 0;
        camX = tx * (1 - u) + (sim.lookX + ox + 2.35) * u;
        camY = ty * (1 - u) + 1.28 * u;
        camZ = tz * (1 - u) + (sim.lookZ + 3.05) * u;
        lookX = lookX * (1 - u) + (sim.lookX + ox) * u;
        lookY = lookY * (1 - u) + 1.05 * u;
        lookZ = lookZ * (1 - u) + sim.lookZ * u;
      }
      camPos.lerp(new THREE.Vector3(camX, camY, camZ), 1 - Math.exp(-5 * dt));
      look.set(lookX, lookY, lookZ);
      camera.position.copy(camPos);
      camera.lookAt(look);
    }
    if (mode === "online" && net) {
      const v = net.view();
      if (v.theirName !== netRival) {
        netRival = v.theirName;
        world.setRival(v.theirName || "THEM", "midnight", 2, 1, 1, "crown");
      }
      world.setDistort(false);
      world.setNameplates(true);
      world.sync(v.me, v.other, v.ball, dt, 36, null, false, 0);
      world.setMate(v.mate.x, v.mate.y, v.mate.z, v.mate.on);
      world.paintScore(v.us, v.them);
      world.setMarks(v.marks);
      ui.hud({
        us: v.us,
        them: v.them,
        clock: net.code,
        shot: net.phase === "play" ? "LIVE" : "PARK",
        target: net.phase === "play" ? `TO ${net.rules.target}` : "OPEN",
        stam: 100,
        swag: 80,
        hype: net.connected ? 70 : 20,
        meter: v.meter,
        skill: "Run it",
        ult: net.connected ? v.theirName : "Waiting",
        heat: false,
        hint: v.hint,
        clamp: false,
      });
      ui.prompt(!!v.prompt, v.prompt, v.sub);
    } else if (mode === "twos") {
      const ox = TWOS_RIM.x;
      const ball = { x: sim.ball.x + ox, y: sim.ball.y, z: sim.ball.z };
      const holdDunk = !!sim.player.act && sim.player.act.kind === "dunk" && sim.player.act.t < sim.player.act.dur * 0.5;
      world.setDistort(false);
      world.setNameplates(true);
      if (sim.hands !== shownHands) {
        shownHands = sim.hands;
        dressSquad();
      }
      world.sync(
        {
          x: sim.player.x + ox,
          y: sim.player.lift,
          z: sim.player.z,
          yaw: sim.player.yaw,
          anim: sim.player.anim,
          animT: sim.player.animT,
          face: sim.player.face,
          hide: false,
          drag: sim.player.swagger < 28,
          form: holdDunk ? save.dunk : null,
          possess: holdDunk,
        },
        { x: 40, y: 0, z: 40, yaw: 0, anim: "idle", animT: 0, face: "confident", hide: true, drag: false },
        ball,
        dt,
        sim.hype,
        null,
        sim.player.anim === "crown" || sim.heatT > 0,
        sim.react,
      );
      world.setSquad(
        {
          x: sim.mateX + ox,
          y: 0,
          z: sim.mateZ,
          yaw: sim.mateYaw,
          anim: sim.mateAnim,
          animT: sim.mateAnimT,
          face: "confident",
          hide: false,
          drag: false,
        },
        null,
        ball,
      );
      world.paintScore(sim.playerScore, sim.cfg?.squad === "shoot" ? 0 : sim.cpuScore);
      world.setMate(0, -6, 0, false);
      if (sim.cfg?.squad === "challenge") {
        world.placeBrothers(
          { x: sim.cpu.x + ox, y: sim.cpu.lift, z: sim.cpu.z, yaw: sim.cpu.yaw, anim: sim.cpu.anim, animT: sim.cpu.animT, face: sim.cpu.face, hide: false, drag: false },
          { x: sim.wingX + ox, y: 0, z: sim.wingZ, yaw: sim.wingYaw, anim: sim.wingAnim, animT: sim.wingAnimT, face: "confident", hide: false, drag: false },
        );
      } else world.tickBrothers(dt);
    } else {
    world.setDistort(mode === "hud" && !!sim.cfg?.story?.distort);
    world.setNameplates(mode !== "loadout");
    world.sync(
      { x: p.x, y: p.lift, z: p.z, yaw: p.yaw, anim: p.anim, animT: p.animT, face: p.face, hide: false, drag: p.swagger < 28 },
      {
        x: sim.cpu.x,
        y: sim.cpu.lift,
        z: sim.cpu.z,
        yaw: sim.cpu.yaw,
        anim: sim.cpu.anim,
        animT: sim.cpu.animT,
        face: sim.cpu.face,
        hide: (sim.cfg?.mode === "park" && sim.demonPhase === "away") || (sim.phase === "show" && !sim.previewRival) || sim.cpu.x > 20,
        drag: sim.cpu.swagger < 28,
      },
      sim.ball,
      dt,
      sim.hype,
      sim.ghost(),
      p.anim === "crown" || sim.heatT > 0,
      sim.react,
    );
    world.paintScore(sim.playerScore, sim.cpuScore);
    world.setMate(0, -6, 0, false);
    if (mode === "twoMenu" || mode === "twoIntro") {
      world.setSquad(
        { x: TWOS_RIM.x - 0.3, y: 0, z: 11.1, yaw: 0, anim: "idle", animT: sim.time, face: "confident", hide: false, drag: false },
        null,
        { x: 0, y: -4, z: 0 },
      );
    } else world.setSquad(null, null, sim.ball);
    world.tickBrothers(dt);
    }
    if (mode === "hud" || mode === "pause" || mode === "roam" || mode === "twos") {
      const story = sim.cfg?.story;
      const got = !story
        ? 0
        : story.goal === "blocks"
          ? sim.blocks
          : story.goal === "ankles"
            ? sim.ankles
            : story.goal === "dunks"
              ? sim.dunks
              : story.goal === "deep"
                ? sim.threes + sim.bombs
                : sim.playerScore;
      const clock = sim.cfg?.seconds ? fmt(sim.clock) : sim.ot ? "OT" : "";
      ui.hud({
        us: mode === "roam" ? save.story.fragments.length : sim.playerScore,
        them: mode === "roam" ? beliefCount(save.story) : sim.cfg?.mode === "park" || (mode === "twos" && sim.cfg?.squad === "shoot") ? (sim.cfg?.mode === "park" ? sim.parkStreak : 0) : sim.cpuScore,
        clock,
        shot: mode === "twos" ? (sim.cfg?.squad === "shoot" ? "OPEN" : String(Math.max(0, Math.ceil(sim.shotClock)))) : mode === "roam" ? "ROOM" : story && story.goal !== "score" ? `${got}/${story.need}` : sim.demonPhase === "live" ? `${Math.max(0, 3 - sim.demonPoss)} LEFT` : sim.cfg?.mode === "park" ? "OPEN" : String(Math.max(0, Math.ceil(sim.shotClock))),
        target: mode === "twos" ? (sim.cfg?.squad === "shoot" ? "2.0" : `TO ${sim.cfg?.target ?? 11}`) : mode === "roam" ? "LEGEND" : story ? (story.goal === "score" ? `TO ${story.need}` : "MEMORY") : sim.cfg?.mode === "park" ? "STREAK" : sim.cfg?.mode === "king" ? `KING ${sim.kingStreak}` : `TO ${sim.cfg?.target ?? 11}`,
        stam: sim.player.stamina,
        swag: mode === "roam" ? save.story.myth : sim.player.swagger,
        hype: mode === "roam" ? save.story.reality : sim.hype,
        meter: save.settings.meter ? sim.meterRead() : -1,
        skill: mode === "roam" ? "Walk" : (story ? sim.cfg?.actives[0] : save.actives[save.selected]) ? skillById((story ? sim.cfg!.actives[0] : save.actives[save.selected])!).name : "Crossover",
        ult: mode === "roam" ? "E talks" : save.ultimate ? skillById(save.ultimate).name : "No ultimate",
        heat: sim.heatT > 0,
        hint: mode === "twos"
          ? sim.cfg?.squad === "shoot"
            ? "Same moves as The Block. Pass throws it to Lane or Crown. You control whoever catches it."
            : "Same moves. Pass throws to your teammate. On defense that button switches who you control."
          : mode === "roam"
          ? "X puts a ball in your hand. X again puts it away. Shoot and dunk around. E still listens."
          : sim.demonPhase === "live"
            ? `Blacktop Demon. ${Math.max(0, 3 - sim.demonPoss)} possessions left.`
            : sim.demonPhase === "walkin"
              ? "Blacktop Demon just walked on."
              : story
          ? story.id === "line"
            ? "The line is moving. Dunk it."
            : story.id === "light"
              ? "No myth. No bent line. Just basketball."
              : story.id === "tape"
                ? "The tape is ordinary. Play it straight."
                : story.goal === "blocks"
                  ? "Stop the shot. This is the memory, not a game."
                  : story.goal === "ankles"
                    ? "Break him. Make the story true."
                    : story.goal === "dunks"
                      ? "Finish at the rim. E can throw it off the glass if that's the story."
                      : "Score from deep."
          : "Space shoots · G clamps · booth shoot is 1 · V dunks · E skill · F blocks",
        clamp: sim.player.clamping,
      });
    }
    const offCourt = sim.cfg?.mode === "park" && sim.demonPhase !== "live" && sim.player.x > COURT.maxX + 0.35;
    const onBlock = offCourt && (mode === "hud" || mode === "pause" || mode === "twoMenu" || mode === "twoIntro");
    const twosView = mode === "twos" || mode === "twoMenu" || mode === "twoIntro";
    const bridging = offCourt && !twosView;
    world.setLiveCourt(twosView ? "twos" : bridging ? "bridge" : "block");
    world.setWalkFog(mode === "twos" || mode === "twoMenu" || mode === "twoIntro" || onBlock);
    renderer.render(sceneSafe(), camera);
  }

  function updateAutoYaw() {
    const onPath = mode !== "twos" && (mode === "twoMenu" || mode === "twoIntro" || (sim.cfg?.mode === "park" && sim.player.x > 18));
    const px = sim.player.x - (onPath ? TWOS_RIM.x : 0);
    const pz = sim.player.z - (onPath ? TWOS_RIM.z : 0);
    const dx = -px;
    const dz = 1.45 - pz;
    if (dx * dx + dz * dz < 0.04) return;
    const next = Math.atan2(-dx, -dz);
    let delta = next - autoYaw;
    while (delta > Math.PI) delta -= Math.PI * 2;
    while (delta < -Math.PI) delta += Math.PI * 2;
    const near = dx * dx + dz * dz < 4.84 || pz < 2.15;
    if (near && Math.abs(delta) > 0.5) return;
    autoYaw = next;
  }

  function cameraYaw() {
    return autoYaw + camOff;
  }

  function sceneSafe() {
    return world.scene;
  }

  const lookLoop = () => {
    /* mouse look applied below via input in frame — stored after snapshot */
  };
  void lookLoop;

  const prevFrame = frame;
  const wrapped = (stamp: number) => {
    const before = input.snapshot;
    prevFrame(stamp);
    void before;
  };
  void wrapped;

  renderer.setAnimationLoop((stamp) => {
    frame(stamp);
  });

  // Mouse look: Input.snapshot consumes look deltas. frame() also calls snapshot.
  // Patch frame's first lines are the only snapshot. Apply look inside frame by editing...
  // We'll hook by wrapping snapshot once.
  input.ignoreTouch = save.settings.hideTouch;
  const rawSnap = input.snapshot.bind(input);
  input.snapshot = (offense?: boolean) => {
    const f = rawSnap(!!offense);
    const sens = 0.0021 * save.settings.sens;
    if (mode === "hud" || mode === "twos") {
      camOff += f.lookX * sens;
      pitch += f.lookY * sens * (save.settings.invertY ? -1 : 1) * 0.35;
      pitch = Math.max(0.2, Math.min(0.85, pitch));
      if (Math.abs(f.lookX) < 0.5) camOff *= 0.92;
    }
    return f;
  };

  function fmt(s: number) {
    const m = Math.max(0, Math.floor(s / 60));
    const r = Math.max(0, Math.floor(s % 60));
    return `${m}:${r.toString().padStart(2, "0")}`;
  }

  return () => {
    renderer.setAnimationLoop(null);
    window.removeEventListener("keydown", onKey);
    window.removeEventListener("resize", onResize);
    input.dispose();
    audio.dispose();
    world.dispose();
    renderer.dispose();
  };
}