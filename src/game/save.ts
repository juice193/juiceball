import { DEFAULT_BINDS, DEFAULT_PAD, DUNKS, SHOTS, STANCE_KEYS, emptySave, emptyStory, type Binds, type DunkId, type HatId, type PadBinds, type SaveData, type Settings, type Loadout, type ShotId, type StanceBook, type StoryState, type StoryVoice, type TrailId } from "./types";

const KEY = "juiceball-v1";

function mergePad(raw: Partial<PadBinds> | undefined): PadBinds {
  const base = structuredClone(DEFAULT_PAD);
  if (!raw) return base;
  for (const k of Object.keys(base) as (keyof PadBinds)[]) {
    const v = raw[k];
    if (Array.isArray(v)) base[k] = v.filter((n) => typeof n === "number" && n >= 0 && n < 24);
  }
  return base;
}

function mergeBinds(raw: Partial<Binds> | undefined): Binds {
  const base = structuredClone(DEFAULT_BINDS);
  if (!raw) return base;
  for (const k of Object.keys(base) as (keyof Binds)[]) {
    const v = raw[k];
    if (Array.isArray(v) && v.length) base[k] = v.filter((x) => typeof x === "string");
  }
  return base;
}

function cleanStances(raw: unknown): StanceBook {
  const out: StanceBook = {};
  if (!raw || typeof raw !== "object") return out;
  const src = raw as StanceBook;
  for (const id of ["idle", "dribble", "clamp", "steal", "block", "taunt"] as const) {
    const pose = src[id];
    if (!pose || typeof pose !== "object") continue;
    const tune: StanceBook["idle"] = {};
    for (const key of STANCE_KEYS) {
      const n = pose[key];
      if (typeof n === "number" && Number.isFinite(n)) tune[key] = n;
    }
    if (Object.keys(tune).length) out[id] = tune;
  }
  return out;
}

export function loadSave(): SaveData {
  const fresh = emptySave();
  try {
    const text = localStorage.getItem(KEY);
    if (!text) return fresh;
    const raw = JSON.parse(text) as Partial<SaveData>;
    if (!raw || raw.version !== 1) return fresh;
    const loadout = { ...fresh.loadout, ...raw.loadout };
    const legacy = raw.loadout as { beanie?: HatId; hat?: HatId } | undefined;
    if (legacy && !legacy.hat && legacy.beanie) loadout.hat = legacy.beanie;
    const lane = { ...fresh.lane, ...raw.lane };
    return {
      ...fresh,
      ...raw,
      version: 1,
      loadout,
      lane,
      settings: { ...fresh.settings, ...raw.settings },
      binds: mergeBinds(raw.binds),
      padBinds: mergePad(raw.padBinds),
      stats: { ...fresh.stats, ...raw.stats },
      ownedFits: raw.ownedFits?.length ? raw.ownedFits : fresh.ownedFits,
      owned: raw.owned?.length ? raw.owned : fresh.owned,
      actives: raw.actives?.length ? raw.actives : fresh.actives,
      passives: raw.passives?.length ? raw.passives : fresh.passives,
      grades: raw.grades ?? [],
      heard: raw.heard ?? [],
      giftCrown: !!raw.giftCrown,
      myths: Array.isArray(raw.myths) ? raw.myths.filter((id): id is SaveData["myths"][number] => typeof id === "string") : [],
      ending: raw.ending === "air" || raw.ending === "bury" ? raw.ending : null,
      story: mergeStory(raw.story),
      stances: cleanStances(raw.stances),
      shot: SHOTS.some((s) => s.id === raw.shot) ? (raw.shot as ShotId) : "set",
      dunk: DUNKS.some((d) => d.id === raw.dunk) ? (raw.dunk as DunkId) : "two",
    };
  } catch {
    return fresh;
  }
}

function mergeStory(raw: Partial<StoryState> | undefined): StoryState {
  const fresh = emptyStory();
  if (!raw) return fresh;
  const trails: TrailId[] = ["goaltend", "europe", "pass", "slide", "fade", "line", "tape", "light"];
  const fragments = Array.isArray(raw.fragments) ? raw.fragments.filter((id): id is TrailId => trails.includes(id as TrailId)) : [];
  const heard: StoryState["heard"] = {};
  if (raw.heard && typeof raw.heard === "object") {
    for (const id of trails) {
      const list = raw.heard[id];
      if (Array.isArray(list)) heard[id] = list.filter((v): v is StoryVoice => v === "juice" || v === "kerf" || v === "witness" || v === "own");
    }
  }
  const belief: StoryState["belief"] = {};
  if (raw.belief && typeof raw.belief === "object") {
    for (const id of trails) {
      const v = raw.belief[id];
      if (v === "juice" || v === "kerf" || v === "witness" || v === "own") belief[id] = v;
    }
  }
  return {
    ...fresh,
    ...raw,
    myth: typeof raw.myth === "number" ? raw.myth : fresh.myth,
    reality: typeof raw.reality === "number" ? raw.reality : fresh.reality,
    fragments,
    heard,
    belief,
    evidence: Array.isArray(raw.evidence) ? raw.evidence.filter((id) => typeof id === "string") : [],
    tape: raw.tape === "found" || raw.tape === "watched" ? raw.tape : "locked",
    light: !!raw.light,
    legacy: raw.legacy === "air" || raw.legacy === "bury" ? raw.legacy : null,
    room: raw.room === 1 || raw.room === 2 ? raw.room : 0,
  };
}

export function writeSave(data: SaveData) {
  localStorage.setItem(KEY, JSON.stringify(data));
}

export function patchSettings(data: SaveData, patch: Partial<Settings>) {
  data.settings = { ...data.settings, ...patch };
  writeSave(data);
}

export function patchLoadout(data: SaveData, patch: Partial<Loadout>) {
  data.loadout = { ...data.loadout, ...patch };
  writeSave(data);
}
