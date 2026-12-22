export type Speaker = "juice" | "kerf";

type Pair = [string, string];

const BOOK: Record<string, Pair[]> = {
  tip: [
    ["Check ball. Make the asphalt respect the decision.", "I respected a ball once. It still owes me lunch."],
    ["First to the number. Winner keeps the rock.", "I kept a rock for twenty years. It grew a backboard."],
    ["Don't shoot scared. The rim can smell it.", "I smelled a rim from the parking lot. It flinched."],
    ["Local rules. Style counts, even if the book doesn't.", "My book has one page. It is a dunk."],
  ],
  green: [
    ["That's not a shot. That's a lease with the net.", "I signed one from a fire escape. The escape co-signed."],
    ["Clean. The meter never had a chance to argue.", "I argued with a meter. It apologized in swishes."],
    ["Right in the paint of the window.", "I painted a window once. The glass scored."],
    ["He let it go like the ball already knew.", "My ball knew my childhood. It still calls."],
  ],
  two: [
    ["Bucket. Ordinary only if you blink.", "I blinked and the rim filed taxes."],
    ["Two the honest way.", "Honesty is a layup I invented and then seasoned."],
    ["In. The net did the little nod.", "I nodded at a net and it curtsied into next week."],
  ],
  three: [
    ["From the logo. The arc paid rent.", "I paid rent with an arc. The landlord dunked the receipt."],
    ["That's three. The defense guarded a rumor.", "I guarded a rumor. It crossed me over."],
    ["Deep and rude, which is the correct depth.", "I shot from a zip code that doesn't exist yet."],
    ["Splash. Leave the backboard out of the group chat.", "I removed a backboard. The sky banked in."],
  ],
  bomb: [
    ["FOUR. From the parking philosophy.", "I scored four from a county over. The county moved closer."],
    ["He typed the whole zip code into the release.", "My zip code is just the sound of a net."],
    ["Half-court and a receipt.", "I heaved from a rooftop. A pigeon kept the stat."],
  ],
  brick: [
    ["That one hit every part of the rim except the idea.", "I've seen a sandwich find the hoop cleaner."],
    ["Front iron. The ball asked for directions.", "Directions asked me for a ball. I ate the map."],
    ["So close the net got nervous and then relieved.", "I made a rim nervous from the bus stop."],
  ],
  air: [
    ["That miss just applied for a new credit score.", "I've seen GPS systems miss less."],
    ["Airball. You don't shoot that. You apologize to that.", "I apologized to a shot. It scored out of guilt."],
    ["Not short. Not long. A third category: elsewhere.", "Elsewhere is where I keep my extra dunks."],
    ["The hoop was a suggestion and he declined.", "I declined a planet once. It bounced back."],
  ],
  layup_miss: [
    ["That's the kinda miss that changes your credit score.", "I've seen GPS systems miss less."],
    ["Wide open and the layup took a personal day.", "My layups work holidays. They unionized the rim."],
    ["You had the whole paint and invited nobody.", "I invited a paint. It brought potato salad and a poster."],
  ],
  dunk: [
    ["OH HE TORE A HOLE IN THE AFTERNOON.", "I used to dunk higher."],
    ["He tore a hole in the afternoon.", "You never touched rim."],
    ["Hang time with a mortgage.", "I hung long enough for the building to pay me."],
    ["That's a magazine cover. Somebody frame the chalk.", "I framed a dunk. The frame dunked back."],
  ],
  poster: [
    ["POSTER. The defender is now a commemorative plate.", "I posterized a mascot. He applauded. Out of respect."],
    ["Contact, and the contact lost.", "I made contact with a Tuesday. Wednesday still limps."],
    ["He mailed him. No return address.", "My return address is above the square."],
  ],
  crown: [
    ["…", "…"],
  ],
  ankle: [
    ["ANKLES. The defender is reviewing a film that hates him.", "I broke a pair of ankles and the shoes filed a claim."],
    ["He sold that move like a mixtape out of a trunk.", "I sold a crossover. The buyer still spins."],
    ["That's not a dribble. That's a disappearance.", "I disappeared a defender. He reappeared as a fan."],
    ["Crossed. The stance stayed. The man did not.", "My stance once crossed a river. The river sat down."],
  ],
  yerrrt: [
    ["YERRRT. RUN THAT NEXT ONE.", "He doesn't have a real name. The cord doesn't have a real outlet."],
    ["YERRRT. RUN THAT NEXT ONE.", "I asked Off The Heezy his name once. The record skipped and I apologized."],
    ["YERRRT. RUN THAT NEXT ONE.", "Every court has him. None of them remember him arriving."],
  ],
  steal: [
    ["Pockets picked clean. The dribble and the confidence.", "I stole a crossover and a lunch. Ate both."],
    ["Reach-in that the rulebook pretends not to see.", "I reached into next week's dribble."],
    ["Turnover. The rock wanted a new zip code.", "I am a zip code. Ask the ball."],
  ],
  clamp: [
    ["CLAMPED. The move showed up and sat down.", "I clamped a crossover. It asked if it could stay."],
    ["He tried to write with his feet. The pencil stayed.", "My stance once collected rent from a dribble."],
  ],
  picked: [
    ["PICKED CLEAN. The rock left the conversation.", "I picked a pocket and the pocket applauded."],
    ["The cross came in hot and left as a rumor.", "I sent a dribble to the crowd. They kept it."],
  ],
  locked: [
    ["LOCKED. That was not a steal. That was a verdict.", "I locked a move in a drawer. The drawer took the ball."],
    ["He crossed into a door that was already shut.", "I closed on a crossover and the ball changed families."],
  ],
  tax: [
    ["Property tax. He took the ball and the legs.", "I taxed a man's stamina and his snack."],
    ["Invoice delivered. Stamina due on receipt.", "My invoices dunk."],
  ],
  block: [
    ["SENT IT. The shot has a new itinerary.", "I blocked a shot into a different legend."],
    ["Get that out of here.", "I sent one to the moon. The moon traveled."],
    ["Hands are a no-fly zone for the next few seconds.", "My hands have their own airspace."],
    ["Rejected. The ball needs a note from its parents.", "I am the note. I am also the parent. I am also the swat."],
  ],
  goaltend: [
    ["He goaltended that and the crowd promoted him.", "Illegal everywhere except this exact square of earth."],
    ["The whistle stayed in its pocket out of respect.", "I goaltended a memory. The memory thanked me."],
  ],
  nofly: [
    ["No fly zone. That dunk retired on the way up.", "I closed a sky. It paid a cover charge."],
  ],
  rebound: [
    ["Second chance. Don't waste the apology.", "I rebound with my elbows and my appetite."],
    ["Loose ball, tight plans.", "I once grabbed a rebound and a whole barbecue."],
  ],
  turnover: [
    ["That's a gift with a receipt.", "I gift-wrapped a live dribble. It unwrapped me."],
    ["Cough it up and the legend gets a cold.", "I don't get colds. I get fast breaks."],
  ],
  clock: [
    ["Shot clock is a courtesy. He declined.", "I let a clock expire. It aged into a fan."],
    ["Too much dribbling, not enough crime.", "My dribble is a misdemeanor in six courts."],
  ],
  hype: [
    ["THE COURT IS A MIXTAPE AND IT JUST HIT THE HOOK.", "I was the hook. The hook had a jumper."],
    ["Hype meter buried. Even the sodium lights are leaning in.", "I leaned in and the building leaned back."],
    ["Crowd's inventing words. That's the correct volume.", "I invented a word. It was dunk, but louder."],
  ],
  heat: [
    ["Heat check signed by the entire bleacher.", "I heat-checked the sun. It passed out of respect."],
    ["For a few seconds the rim owes him money.", "The rim owes me a childhood. We're even if it blinks."],
  ],
  clutch: [
    ["This is the part they lie about later. Make it true.", "I was clutch before the word had a wristband."],
    ["Next bucket smells like a story.", "My stories score in overtime. The overtime is permanent."],
    ["Win by two if you're rude enough.", "I win by two and a sandwich."],
  ],
  taunt: [
    ["He's performing for the cheap seats. The seats paid.", "I taunted a backboard. It started the wave."],
    ["A little shake. The defender felt it in his property taxes.", "I shook the air. The air crossed its ankles."],
  ],
  win: [
    ["Game. Put a sticker on it.", "I put a sticker on a city. The city peeled into a parade."],
    ["That's the win. Don't let anybody shrink it later.", "Nobody shrinks me. I tried. I got taller."],
    ["Check the tape. Then add ten percent. He can take it.", "I add twenty. The extra ten is food."],
  ],
  loss: [
    ["Not the fairy tale. The asphalt keeps the real score.", "I lost once. The scoreboard apologized and I refused."],
    ["They got this one. The decision, not the person. Run it back.", "I run it back so hard the sequel has a prequel."],
    ["Tough stamp. The mixtape needed a sad track.", "My sad tracks still dunk."],
  ],
  idle: [
    ["You ever notice he dribbles like the beat owes him?", "The beat owes me groceries."],
    ["I invented the eurostep in ninety-six.", "Before Europe knew."],
    ["Ninety-six. Europe knew. You knew a church league.", "The church had a mezzanine. I dunked from it."],
    ["Tell them about the championship jacket.", "The league folded before the final. The jacket did not."],
    ["That jacket has a patch from a season that never happened.", "The patch plays better defense than you did."],
    ["Remember the mascot.", "He became a mascot later, out of respect. I posterized the respect."],
    ["Don't bring up the bowling trophy.", "It was heavy."],
    ["It was a bowling trophy.", "Bowling trophies can be basketball if you believe and also jump."],
  ],
  lastlight: [
    ["…", "That's a stop you don't decorate."],
    ["Leave it. Some stops don't need a cousin.", "…"],
  ],
  mythic_after: [
    ["Alright. I did that in slippers.", "You did that in a story."],
    ["The slippers were regulation.", "Regulation for a league that folded. Add ten percent."],
    ["I have done that exact dunk.", "You have done that exact sentence."],
  ],
  tale0: [["One gym. A Tuesday. The other side was short two plans.", "I remember banners."]],
  tale1: [["He says he invented the eurostep in ninety-six.", "Before the move had a name. The name was a sandwich."]],
  tale2: [["Free-throw line. He'll tell you it was downhill.", "The line moved. I didn't."]],
  tale3: [["Do not say mascot.", "I posterized a man who later became a mascot. He applauded."]],
  tale4: [["Laundromat roof. Wet shirt came down with the ball.", "The shirt had better form than the defense."]],
  tale5: [["Parked car. In gear.", "I dunked off the hood and the car finished the break. It parallel parked the assist."]],
  tale6: [["This is the fire escape one. Do not downgrade it to the free-throw line.", "The escape dunked me back. We're even. We're not even."]],
};

const TAPE: { speaker: Speaker | "none"; text: string }[] = [
  { speaker: "juice", text: "Alright. Tape's on. Don't blink." },
  { speaker: "kerf", text: "We ran this city." },
  { speaker: "juice", text: "We ran one gym. On a Tuesday. They were short two cousins and a plan." },
  { speaker: "kerf", text: "I remember banners." },
  { speaker: "juice", text: "You remember a folding table. The trophy was from a league that folded before the engraving." },
  { speaker: "kerf", text: "The trophy was heavy." },
  { speaker: "juice", text: "It was a bowling trophy. I checked." },
  { speaker: "none", text: "…" },
  { speaker: "juice", text: "We kept talking anyway. That's the whole legend. We didn't stop." },
  { speaker: "kerf", text: "I still dunked on the mascot." },
  { speaker: "juice", text: "The mascot was a folding chair." },
  { speaker: "kerf", text: "It folded. Out of respect." },
];

export class Booth {
  queue: { speaker: Speaker | "none"; text: string; id: string }[] = [];
  heard: string[];
  last: Speaker = "kerf";
  age = 0;
  hold = 3;
  quiet = 0;
  chapter = 0;
  used = new Set<string>();
  pending: string | null = null;
  tape: typeof TAPE | null = null;
  tapeI = 0;

  constructor(heard: string[]) {
    this.heard = heard.slice(-240);
  }

  private push(speaker: Speaker | "none", text: string, id: string) {
    this.queue.push({ speaker, text, id });
    if (text && text !== "…") {
      const key = `${speaker}:${text}`;
      if (!this.heard.includes(key)) this.heard.push(key);
      if (this.heard.length > 240) this.heard.splice(0, this.heard.length - 240);
    }
  }

  private pair(id: string, setup: string, payoff: string) {
    const first: Speaker = this.last === "juice" ? "kerf" : "juice";
    const second: Speaker = first === "juice" ? "kerf" : "juice";
    this.push(first, setup, id);
    this.push(second, payoff, id);
    this.last = second;
    this.quiet = 0;
    if (this.queue.length === 2) this.age = 0;
  }

  cue(id: string, chapter = this.chapter) {
    this.chapter = chapter;
    if (id === "silence") {
      this.queue = [{ speaker: "none", text: "…", id: "silence" }];
      this.age = 0;
      this.hold = 1.25;
      this.quiet = 0;
      return;
    }
    const list = BOOK[id];
    if (!list?.length) return;
    const live = !id.startsWith("tale") && id !== "tip";
    if (live && !this.tape) {
      this.queue = [];
      this.age = 0;
    }
    let idx = 0;
    for (let i = 0; i < list.length; i++) {
      const key = `${id}:${i}`;
      if (!this.used.has(key)) {
        idx = i;
        break;
      }
    }
    this.used.add(`${id}:${idx}`);
    if (this.used.size > 70) this.used.clear();
    const [a, b] = list[idx];
    if (a === "…" && b === "…") {
      this.cue("silence");
      this.pending = "mythic_after";
      return;
    }
    if (a === "…") {
      this.queue = [{ speaker: "none", text: "…", id }];
      this.age = 0;
      this.hold = 1.15;
      this.pending = null;
      this.push(this.last === "juice" ? "kerf" : "juice", b, id);
      return;
    }
    this.pair(id, a, b);
    this.hold = Math.min(4.4, 2.4 + b.length * 0.012);
  }

  silenceThen(id: string) {
    this.cue("silence");
    this.pending = id;
  }

  tipoff(chapter: number) {
    this.chapter = chapter;
    this.cue(`tale${chapter}`, chapter);
    this.cue("tip", chapter);
  }

  startTape() {
    this.tape = TAPE;
    this.tapeI = 0;
    this.queue = [];
    this.age = 0;
    this.hold = 3.2;
    this.showTape();
  }

  private showTape() {
    if (!this.tape) return;
    const line = this.tape[this.tapeI];
    if (!line) return;
    this.queue = [{ speaker: line.speaker, text: line.text, id: "tape" }];
    this.age = 0;
    this.hold = line.speaker === "none" ? 1.4 : 3.3;
    if (line.text !== "…") this.heard.push(`${line.speaker}:${line.text}`);
  }

  tick(dt: number) {
    this.age += dt;
    this.quiet += dt;
    if (this.tape) {
      if (this.age >= this.hold) {
        this.tapeI += 1;
        this.age = 0;
        if (this.tapeI >= this.tape.length) {
          this.tape = null;
          this.queue = [];
        } else this.showTape();
      }
      return;
    }
    if (this.queue.length && this.age >= this.hold) {
      this.queue.shift();
      this.age = 0;
      if (!this.queue.length && this.pending) {
        const id = this.pending;
        this.pending = null;
        this.cue(id);
      }
    }
  }

  bark(chapter: number) {
    if (this.tape) return;
    if (this.quiet > 14 && !this.queue.length && !this.pending) this.cue("idle", chapter);
  }

  current() {
    return this.queue[0] ?? null;
  }
}

export const TAPE_LENGTH = TAPE.length;
