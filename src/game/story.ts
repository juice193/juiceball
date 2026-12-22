import type { SkillId, StoryGoal, StoryState, StoryVoice, TrailId } from "./types";

export type Spot = "trophy" | "cousins" | "board" | "witness" | "tape" | "light";

const ORDER: TrailId[] = ["goaltend", "europe", "pass", "slide", "fade", "line"];

const MYTHS = new Set<SkillId>(["reject", "border", "service", "crowd", "claim", "tape", "unfilmed"]);

const FRAGMENT: Partial<Record<TrailId, SkillId>> = {
  goaltend: "reject",
  europe: "border",
  pass: "service",
  slide: "slip",
  fade: "fader",
  line: "claim",
  tape: "crowd",
};

const WITNESS: Partial<Record<TrailId, { id: string; name: string }>> = {
  goaltend: { id: "mike", name: "Mailbox Mike" },
  europe: { id: "spin", name: "Spin Cycle" },
  pass: { id: "ollie", name: "Ollie" },
  slide: { id: "antenna", name: "Antenna" },
  fade: { id: "meter", name: "Meter Maid" },
  line: { id: "coin", name: "Insert Coin" },
};

type Clip = { id: string; title: string; text: string; show: (s: StoryState) => boolean };

const CLIPS: Clip[] = [
  {
    id: "whistle",
    title: "Lane called. No whistle.",
    text: "The clipping never names a foul. It also never names a make.",
    show: () => true,
  },
  {
    id: "laundry",
    title: "Open after midnight.",
    text: "The laundromat let them use the back lot. Nobody wrote down a new move.",
    show: (s) => has(s, "goaltend"),
  },
  {
    id: "film",
    title: "Three seconds of skatepark.",
    text: "A lob. A cut. No floor. The film is too short to argue with, which is why they argue.",
    show: (s) => has(s, "europe"),
  },
  {
    id: "roof",
    title: "Roof closed for rain.",
    text: "The sign says the roof was wet. Antenna says his shoes were dry.",
    show: (s) => has(s, "pass"),
  },
  {
    id: "ticket",
    title: "One parking ticket.",
    text: "Same night as the four-point story. The meter maid wrote a two.",
    show: (s) => has(s, "pass"),
  },
  {
    id: "paint",
    title: "Line repainted. Or not.",
    text: "Facilities has no work order. The cousins both remember fresh paint.",
    show: (s) => has(s, "slide") && has(s, "fade"),
  },
  {
    id: "label",
    title: "A label newer than the tape.",
    text: "LAST LIGHT, in a pen that wasn't sold twenty years ago.",
    show: (s) => has(s, "line"),
  },
];

function has(s: StoryState, id: TrailId) {
  return s.fragments.includes(id);
}

function heard(s: StoryState, id: TrailId, voice: StoryVoice) {
  return (s.heard[id] ?? []).includes(voice);
}

function hear(s: StoryState, id: TrailId, voice: StoryVoice) {
  const list = s.heard[id] ?? [];
  if (!list.includes(voice)) s.heard[id] = [...list, voice];
}

export function beliefCount(s: StoryState) {
  return Object.keys(s.belief).length;
}

export function pendingWitness(s: StoryState): TrailId | null {
  for (const id of ORDER) {
    if (has(s, id) && !s.belief[id] && WITNESS[id]) return id;
  }
  return null;
}

function resolved(s: StoryState, id: TrailId) {
  return has(s, id) && !!s.belief[id];
}

export function refreshStory(s: StoryState) {
  s.myth = clamp(s.myth);
  s.reality = clamp(s.reality);
  if (has(s, "line")) s.room = s.room < 1 ? 1 : s.room;
  if (s.tape === "locked" && resolved(s, "line") && beliefCount(s) >= 3) s.tape = "found";
  if (s.tape === "watched") {
    s.light = true;
    s.room = 2;
  }
  if (s.legacy) s.room = 2;
}

function clamp(n: number) {
  return Math.max(0, Math.min(100, Math.round(n)));
}

function shift(s: StoryState, voice: StoryVoice) {
  if (voice === "juice") s.myth += 14;
  else if (voice === "kerf") {
    s.myth += 8;
    s.reality += 4;
  } else if (voice === "witness") s.reality += 14;
  else {
    s.myth += 6;
    s.reality += 6;
  }
  refreshStory(s);
}

export type SpotInfo = { id: Spot; label: string };

export function spots(s: StoryState): SpotInfo[] {
  refreshStory(s);
  const list: SpotInfo[] = [
    { id: "trophy", label: "The Cup" },
    { id: "cousins", label: "The Cousins" },
    { id: "board", label: "The Board" },
  ];
  if (pendingWitness(s)) list.push({ id: "witness", label: "Who Was There" });
  if (s.tape !== "locked") list.push({ id: "tape", label: "The Tape" });
  if (s.light && !s.legacy) list.push({ id: "light", label: "Last Light" });
  return list;
}

type Line = { who: string; text: string };
type View = { where: string; title: string; line: string; actions: { id: string; label: string }[] };

function say(lines: Line[], beat: number, actions: View["actions"]): View {
  const i = Math.min(beat, lines.length - 1);
  const cur = lines[i];
  const more = beat < lines.length - 1;
  return {
    where: cur.who,
    title: "",
    line: cur.text,
    actions: more ? [{ id: "beat", label: "Listen" }] : actions,
  };
}

function cousinLines(s: StoryState): { lines: Line[]; actions: View["actions"]; hear?: TrailId } {
  if (s.legacy === "air") {
    return {
      lines: [
        { who: "JUICEBOX", text: "The plaque matches the tape." },
        { who: "KERFLOOEY", text: "Good is a kind of myth. I still hate how quiet it is." },
      ],
      actions: [],
    };
  }
  if (s.legacy === "bury") {
    return {
      lines: [
        { who: "KERFLOOEY", text: "By morning the neighborhood will be telling it taller." },
        { who: "JUICEBOX", text: "Nothing on the tape can disprove a story we don't play." },
      ],
      actions: [],
    };
  }
  if (s.light && has(s, "light")) {
    return {
      lines: [
        { who: "JUICEBOX", text: "He stripped the story off the floor. You were still standing." },
        { who: "KERFLOOEY", text: "So. Air the tape, or bury it. Both of us are done voting." },
      ],
      actions: [
        { id: "air", label: "Air the Tape" },
        { id: "bury", label: "Bury the Tape" },
      ],
    };
  }
  if (s.light) {
    return {
      lines: [
        { who: "JUICEBOX", text: "He's under the rim." },
        { who: "KERFLOOEY", text: "He didn't come to argue. Don't bring him a myth." },
      ],
      actions: [],
    };
  }
  if (s.tape === "found") {
    return {
      lines: [
        { who: "JUICEBOX", text: "The deck in the corner is warm." },
        { who: "KERFLOOEY", text: "Don't ask us what it shows. Watch it." },
      ],
      actions: [],
    };
  }
  if (has(s, "line") && s.tape === "locked") {
    return {
      lines: [
        { who: "JUICEBOX", text: "The tape is in the building. It will not play for a room this unfinished." },
        { who: "KERFLOOEY", text: "Talk to the people who were there. Three of them. Then the deck wakes up." },
      ],
      actions: [],
    };
  }
  const wait = pendingWitness(s);
  if (!has(s, "goaltend")) {
    return {
      lines: [
        { who: "JUICEBOX", text: "Before me, they respected the line." },
        { who: "KERFLOOEY", text: "You slapped it into traffic." },
        { who: "JUICEBOX", text: "Get in the memory. See it my way." },
        { who: "KERFLOOEY", text: "Or mine. Mike isn't here to lie yet." },
      ],
      hear: "goaltend",
      actions: [
        { id: "enter:goaltend:juice", label: "Follow Juicebox" },
        { id: "enter:goaltend:kerf", label: "Follow Kerflooey" },
      ],
    };
  }
  if (wait && !resolved(s, wait) && wait === "goaltend") {
    return { lines: [{ who: "KERFLOOEY", text: "Mike's at the board. He says we lied. Hear him before the next story." }], actions: [] };
  }
  if (!resolved(s, "goaltend")) {
    return { lines: [{ who: "JUICEBOX", text: "You have the fragment. You don't have a version yet." }], actions: [] };
  }
  if (!has(s, "europe")) {
    return {
      lines: [
        { who: "JUICEBOX", text: "I invented the step before Europe." },
        { who: "KERFLOOEY", text: "Europe was already there. You crossed one guy by a dryer." },
      ],
      hear: "europe",
      actions: [
        { id: "enter:europe:juice", label: "Follow Juicebox" },
        { id: "enter:europe:kerf", label: "Follow Kerflooey" },
      ],
    };
  }
  if (wait === "europe") {
    return { lines: [{ who: "JUICEBOX", text: "Spin Cycle is here. He folds stories the way he folds shirts." }], actions: [] };
  }
  if (!resolved(s, "europe")) {
    return { lines: [{ who: "KERFLOOEY", text: "Pick a version of Europe before you invent another country." }], actions: [] };
  }
  if (!has(s, "pass")) {
    return {
      lines: [
        { who: "KERFLOOEY", text: "Three surfaces. Glass, floor, then you." },
        { who: "JUICEBOX", text: "That did not happen. It was a lob." },
      ],
      hear: "pass",
      actions: [
        { id: "enter:pass:kerf", label: "Follow Kerflooey" },
        { id: "enter:pass:juice", label: "Follow Juicebox" },
      ],
    };
  }
  if (wait === "pass") {
    return { lines: [{ who: "KERFLOOEY", text: "Ollie says he caught a lob. He did not catch a floor." }], actions: [] };
  }
  if (!resolved(s, "pass")) {
    return { lines: [{ who: "JUICEBOX", text: "Settle the pass before the night splits in two." }], actions: [] };
  }
  if (!has(s, "slide") || !has(s, "fade")) {
    const lines: Line[] = [];
    const actions: View["actions"] = [];
    if (!has(s, "slide")) {
      lines.push({ who: "KERFLOOEY", text: "The roof was wet. His feet stayed. His future left." });
      actions.push({ id: "enter:slide:kerf", label: "Follow the roof" });
    }
    if (!has(s, "fade")) {
      lines.push({ who: "JUICEBOX", text: "He was falling the whole time. It still counted four." });
      actions.push({ id: "enter:fade:juice", label: "Follow the fade" });
    }
    if (wait === "slide" || wait === "fade") {
      lines.push({ who: "JUICEBOX", text: "Someone from that night is at the board. You can still take the other story." });
    }
    return { lines, actions, hear: !has(s, "slide") ? "slide" : "fade" };
  }
  if (wait === "slide" || wait === "fade") {
    return { lines: [{ who: "KERFLOOEY", text: "Both nights happened, according to us. According to them, go listen." }], actions: [] };
  }
  if (!resolved(s, "slide") || !resolved(s, "fade")) {
    return { lines: [{ who: "JUICEBOX", text: "You played both. You haven't decided what either one was." }], actions: [] };
  }
  if (!has(s, "line")) {
    return {
      lines: [
        { who: "JUICEBOX", text: "I dunked from the free-throw line." },
        { who: "KERFLOOEY", text: "The line moved. I watched it." },
        { who: "JUICEBOX", text: "The room is already believing one of us. Step in before it settles." },
      ],
      hear: "line",
      actions: [
        { id: "enter:line:juice", label: "Follow Juicebox" },
        { id: "enter:line:kerf", label: "Follow Kerflooey" },
      ],
    };
  }
  if (wait === "line") {
    return { lines: [{ who: "KERFLOOEY", text: "Insert Coin was in the crowd. He says the line never moved. The crowd did." }], actions: [] };
  }
  return {
    lines: [{ who: "JUICEBOX", text: "That's every story we were willing to tell out loud." }],
    actions: [],
  };
}

function witnessLines(s: StoryState, id: TrailId): Line[] {
  const name = WITNESS[id]?.name ?? "Witness";
  const text: Record<TrailId, string[]> = {
    goaltend: ["That ain't how it happened.", "You got a piece of the ball. The whistle stayed in the pocket because nobody blew it. Not because it was legal."],
    europe: ["There was no Europe.", "There was a dryer, a bad crossover, and a cousin who needed a passport."],
    pass: ["I caught a lob.", "I did not catch a floor. Three surfaces is a kitchen, not a pass."],
    slide: ["My feet moved.", "The roof was dry. Somebody wants a slip so the story has weather."],
    fade: ["It was a long two.", "Nobody in the lot wrote four. The ticket is still a two."],
    line: ["The line never moved.", "The crowd did. That's the whole trick, and it was enough."],
    tape: [],
    light: [],
  };
  return (text[id] ?? ["I was there."]).map((t, i) => ({ who: i === 0 ? name.toUpperCase() : name.toUpperCase(), text: t }));
}

export function look(s: StoryState, spot: Spot, beat: number): View {
  refreshStory(s);
  if (spot === "trophy") {
    const n = s.fragments.length;
    const title = n === 0 ? "One trophy. One tournament." : `${n} fragment${n === 1 ? "" : "s"} in the cup.`;
    const line = s.legacy
      ? s.legacy === "air"
        ? "The plaque says what the tape says. The cousins have not touched it."
        : "The plaque is a story again. The tape is not in the case."
      : s.room >= 2
        ? "Half the room remembers a dynasty. Half remembers a Tuesday."
        : s.room === 1
          ? "The photos on the wall are not the photos that were here an hour ago."
          : n === 0
            ? "The plaque doesn't say who The Crown was. That's why you're here."
            : "The plaque has been scratched out and written over.";
    return { where: "THE CUP", title, line, actions: [] };
  }
  if (spot === "cousins") {
    const pack = cousinLines(s);
    if (pack.hear && beat >= pack.lines.length - 1) hear(s, pack.hear, "juice"), hear(s, pack.hear, "kerf");
    const view = say(pack.lines, beat, pack.actions);
    view.title = "Juicebox and Kerflooey";
    return view;
  }
  if (spot === "board") {
    const clips = CLIPS.filter((c) => c.show(s));
    const unread = clips.filter((c) => !s.evidence.includes(c.id));
    const actions = unread.slice(0, 3).map((c) => ({ id: `read:${c.id}`, label: c.title }));
    const last = clips.filter((c) => s.evidence.includes(c.id)).at(-1);
    const wait = pendingWitness(s);
    const versions = wait ? (s.heard[wait]?.length ?? 0) : 0;
    return {
      where: "THE BOARD",
      title: last ? last.title : "Pins, not chapters.",
      line: last
        ? last.text
        : wait
          ? `${WITNESS[wait]?.name ?? "Someone"} is standing right here.`
          : versions
            ? "Versions live on the board after someone says them out loud."
            : "One clipping. A lane, and no whistle. Start with the cousins.",
      actions,
    };
  }
  if (spot === "witness") {
    const id = pendingWitness(s);
    if (!id) return { where: "WHO WAS THERE", title: "Empty", line: "Nobody new is waiting.", actions: [] };
    const lines = witnessLines(s, id);
    if (beat >= lines.length - 1) hear(s, id, "witness");
    const view = say(lines, beat, [
      { id: `believe:juice:${id}`, label: "Trust Juicebox" },
      { id: `believe:kerf:${id}`, label: "Trust Kerflooey" },
      { id: `believe:witness:${id}`, label: `Trust ${WITNESS[id]?.name ?? "them"}` },
      { id: `believe:own:${id}`, label: "Write it yourself" },
    ]);
    view.title = WITNESS[id]?.name ?? "Witness";
    const count = (s.heard[id] ?? []).length;
    view.line = `${view.line}  ${count} version${count === 1 ? "" : "s"} in the room.`;
    return view;
  }
  if (spot === "tape") {
    if (s.tape === "watched") {
      return {
        where: "THE TAPE",
        title: "Already watched.",
        line: "It was ordinary. The room has not recovered.",
        actions: [],
      };
    }
    return {
      where: "THE TAPE",
      title: "The deck is warm.",
      line: "No bent rims. No chanting. Just the night they keep talking over.",
      actions: [{ id: "enter:tape:witness", label: "Watch it" }],
    };
  }
  return {
    where: "LAST LIGHT",
    title: "No nickname bigger than the stop.",
    line: s.fragments.includes("light")
      ? "He already played you clean. The cousins are waiting on the tape."
      : "He is the part of the story that does not move when the room does. No myth. No bent line.",
    actions: s.fragments.includes("light") ? [] : [{ id: "enter:light:witness", label: "Play him clean" }],
  };
}

export type StoryEffect =
  | { t: "enter"; goal: StoryGoal; skill: SkillId | null; strip: boolean; court: string; rival: string }
  | { t: "toast"; text: string }
  | { t: "legacy"; kind: "air" | "bury" };

export function interact(s: StoryState, spot: Spot, beat: number, action: string): { beat: number; effect?: StoryEffect } {
  refreshStory(s);
  if (action === "beat") return { beat: beat + 1 };
  if (action.startsWith("read:")) {
    const id = action.slice(5);
    const clip = CLIPS.find((c) => c.id === id);
    if (clip && !s.evidence.includes(id)) {
      s.evidence.push(id);
      s.reality += 4;
      refreshStory(s);
      return { beat: 0, effect: { t: "toast", text: clip.title } };
    }
    return { beat };
  }
  if (action.startsWith("believe:")) {
    const [, voice, id] = action.split(":") as [string, StoryVoice, TrailId];
    if (!s.belief[id]) {
      s.belief[id] = voice;
      hear(s, id, voice);
      shift(s, voice);
      refreshStory(s);
      const leaned = s.myth === s.reality ? "You kept both." : s.myth > s.reality ? "The room leans myth." : "The room leans fact.";
      return { beat: 0, effect: { t: "toast", text: leaned } };
    }
    return { beat: 0 };
  }
  if (action === "air" || action === "bury") {
    s.legacy = action;
    if (action === "air") {
      s.reality += 16;
      s.myth = Math.max(0, s.myth - 8);
    } else {
      s.myth += 16;
      s.reality = Math.max(0, s.reality - 6);
    }
    refreshStory(s);
    return { beat: 0, effect: { t: "legacy", kind: action } };
  }
  if (action.startsWith("enter:")) {
    const [, id, voice] = action.split(":") as [string, TrailId, StoryVoice];
    const goal = goalFor(s, id, voice);
    return { beat, effect: goal };
  }
  return { beat };
}

function goalFor(s: StoryState, id: TrailId, voice: StoryVoice): StoryEffect & { t: "enter" } {
  const distort = id === "tape" || id === "light" ? false : id === "line" ? true : voice === "juice" || voice === "kerf" || s.myth > s.reality + 6;
  const spec: Record<TrailId, { court: string; rival: string; goal: StoryGoal["goal"]; need: number; failAt: number; skill: SkillId | null }> = {
    goaltend: { court: "rust", rival: "mike", goal: "blocks", need: 1, failAt: 3, skill: "apex" },
    europe: { court: "laundry", rival: "spin", goal: "ankles", need: 2, failAt: 4, skill: null },
    pass: { court: "skate", rival: "ollie", goal: "dunks", need: 1, failAt: 4, skill: "service" },
    slide: { court: "roof", rival: "antenna", goal: "ankles", need: 1, failAt: 4, skill: "slip" },
    fade: { court: "park", rival: "meter", goal: "deep", need: 1, failAt: 4, skill: "fader" },
    line: { court: "arcade", rival: "coin", goal: "dunks", need: 1, failAt: 4, skill: null },
    tape: { court: "rust", rival: "mike", goal: "score", need: 7, failAt: 0, skill: null },
    light: { court: "arena", rival: "light", goal: "score", need: 11, failAt: 0, skill: null },
  };
  const row = spec[id];
  return {
    t: "enter",
    court: row.court,
    rival: row.rival,
    skill: row.skill,
    strip: id === "light",
    goal: {
      id,
      goal: row.goal,
      need: row.need,
      failAt: row.failAt,
      distort,
      voice,
    },
  };
}

export function applyMemory(s: StoryState, goal: StoryGoal, win: boolean): { skill: SkillId | null; line: string; spot: Spot } {
  if (!win) {
    return { skill: null, line: "That wasn't the story. The room is still here.", spot: "cousins" };
  }
  const skill = FRAGMENT[goal.id] ?? null;
  if (!has(s, goal.id)) s.fragments.push(goal.id);
  if (goal.id === "tape") s.tape = "watched";
  refreshStory(s);
  if (goal.id === "light") {
    return { skill: null, line: "No myth on the floor. The cousins are waiting on the tape.", spot: "cousins" };
  }
  if (goal.id === "tape") {
    return { skill, line: "The tape was ordinary. The room split anyway.", spot: "trophy" };
  }
  const who = pendingWitness(s);
  return {
    skill,
    line: who ? `A fragment is in the cup. ${WITNESS[who]?.name ?? "Someone"} says that isn't how it happened.` : "A fragment is in the cup.",
    spot: who ? "witness" : "trophy",
  };
}

export type Gate = { x: number; z: number; label: string; action: string; kicker: string };

export function memoryDoors(s: StoryState): Gate[] {
  refreshStory(s);
  const gates: Gate[] = [];
  cousinLines(s)
    .actions.filter((a) => a.id.startsWith("enter:"))
    .forEach((a, i) => {
      const left = i % 2 === 0;
      gates.push({
        x: left ? -3.6 : 3.6,
        z: 3.35,
        label: a.label,
        action: a.id,
        kicker: "A MEMORY",
      });
    });
  if (s.tape === "found") {
    gates.push({ x: 3.55, z: 11.05, label: "Watch the tape", action: "enter:tape:witness", kicker: "THE TAPE" });
  }
  if (s.light && !s.legacy && !s.fragments.includes("light")) {
    gates.push({ x: 0.05, z: 4.35, label: "Play him clean", action: "enter:light:witness", kicker: "LAST LIGHT" });
  }
  return gates;
}

export function anchors(s: StoryState): { id: Spot; x: number; z: number; verb: string }[] {
  refreshStory(s);
  const list: { id: Spot; x: number; z: number; verb: string }[] = [
    { id: "trophy", x: 0, z: 9.15, verb: "READ THE CUP" },
    { id: "cousins", x: -6.15, z: 9.7, verb: "LISTEN" },
    { id: "board", x: 5.15, z: 8.05, verb: "CHECK THE BOARD" },
  ];
  if (pendingWitness(s)) list.push({ id: "witness", x: 0.35, z: 7.45, verb: "TALK" });
  return list;
}

export function mythSet() {
  return MYTHS;
}

export function legendOf(s: StoryState) {
  return s.fragments.length;
}
