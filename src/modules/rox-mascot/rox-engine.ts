import { MathUtils, WebGLRenderer } from "three";
import {
  createRoxCharacter,
  GROUND,
  HEIGHT,
  VIEW_HEIGHT,
  VIEW_WIDTH,
} from "./rox-character";
import {
  climbPose,
  DURATION,
  type Gesture,
  type Pose,
  poseFor,
  REST,
  STRIDE,
  walkPose,
} from "./rox-poses";

/**
 * Rox's brain and renderer. He lives in a canvas just big enough for him, and
 * the canvas itself is moved around the page with a CSS transform, so the cost
 * per frame stays the same however large the screen is.
 *
 * He has two homes: a spot on the page, and the top edge of the chat dialog,
 * where he sits for as long as it is open. On the page he can also have a
 * perch: a line of big type he climbs up to with a ladder and sits on.
 */

/** What the assistant is doing while the chat is open. */
export type RoxMood = "listening" | "reading" | "thinking" | "talking";

/**
 * Wanderers stroll around their spot, greeters stay put and wave, and coders
 * sit on the first letter of their perch heading, typing on a laptop.
 */
export type RoxRole = "wander" | "greet" | "laptop";

interface RoxEngineOptions {
  /** Click-through layer he moves in while he is on the page. */
  layer: HTMLElement;
  /** Click-through layer above the chat dialog, covering the screen. */
  stage: HTMLElement;
  /** Moves with him. Receives the canvas. */
  actor: HTMLElement;
  shadow: HTMLElement;
  /**
   * Invisible box that says where he lives: he stands on its bottom edge, is
   * as tall as it is, and walks no further than its sides.
   */
  stand: HTMLElement;
  /**
   * Big heading he likes to sit on, reached with a ladder. Wanderers only, and
   * only where it sits up and to the left of his stand.
   */
  perch?: HTMLElement | null;
  role: RoxRole;
  reducedMotion: boolean;
  onSay: (line: string | null) => void;
  onContextLost: () => void;
}

export interface RoxEngine {
  layout: () => void;
  /** Pass the chat dialog when it opens, null when it closes. */
  setChat: (panel: HTMLElement | null) => void;
  setMood: (mood: RoxMood) => void;
  lookAt: (x: number, y: number) => void;
  greet: () => void;
  poke: () => void;
  dispose: () => void;
}

interface Spot {
  x: number;
  y: number;
}

/** In layer coordinates. */
interface Perch {
  /** Top of the capital letters. */
  top: number;
  seatX: number;
  ladderX: number;
}

type Task =
  | { kind: "walk"; to: Spot; run: boolean }
  | {
      kind: "jump";
      /** Read every frame, as the dialog may be moving. */
      to: () => Spot;
      from: Spot;
      onLand: () => void;
    }
  | { kind: "climb"; to: number }
  /** Sitting down on the perch, or getting up from it. */
  | { kind: "sit"; down: boolean }
  | {
      kind: "gesture";
      gesture: Gesture;
      duration: number;
      say?: string;
      mirrored?: boolean;
    };

const WALK_SPEED = 1.05;
const RUN_SPEED = 2.7;
/** Height of his seat above his feet, in world units. */
const SEAT = 0.72;
/** Where on the dialog he sits, from its left to its right edge. */
const SEAT_AT = 0.6;
/** Gap between the rungs of his ladder, in world units. */
const RUNG = 0.34;
const CLIMB_SPEED = 0.95;
const SIT_TIME = 0.45;
const POSE_KEYS = Object.keys(REST) as (keyof Pose)[];
const FAST_KEYS = new Set<keyof Pose>(
  POSE_KEYS.filter(
    (key) => key.startsWith("foot") || key === "lift" || key === "wink",
  ),
);

const INVITES = [
  "Ask me anything!",
  "Click me, let's chat!",
  "Got a question?",
];
const WANDERINGS = [
  "stroll",
  "stroll",
  "invite",
  "sip",
  "think",
  "dance",
  "lookout",
  "yawn",
  "wink",
  "spin",
  "laugh",
  "flex",
  "shrug",
] as const;
const GREETINGS = ["mail", "wink", "cheer", "dance", "spin", "laugh"] as const;
/** Breaks between bouts of typing. */
const AT_DESK = [
  "invite",
  "sip",
  "think",
  "wink",
  "lookout",
  "laugh",
  "yawn",
] as const;
const PERCHED = [
  "idle",
  "idle",
  "invite",
  "sip",
  "wink",
  "lookout",
  "laugh",
  "yawn",
  "think",
] as const;

const pick = <T>(items: readonly T[]) =>
  items[Math.floor(Math.random() * items.length)];
const gesture = (name: Gesture, say?: string, mirrored = false): Task => ({
  kind: "gesture",
  gesture: name,
  duration: DURATION[name],
  say,
  mirrored,
});

/** The page element showing at a point, ignoring everything in `except`. */
function elementAt(x: number, y: number, except: (Element | null)[]) {
  return document
    .elementsFromPoint(x, y)
    .find((element) => !except.some((skip) => skip?.contains(element)));
}

export function createRoxEngine(options: RoxEngineOptions): RoxEngine {
  const { layer, stage, actor, shadow, stand, role, reducedMotion } = options;

  const renderer = new WebGLRenderer({
    alpha: true,
    antialias: true,
    powerPreference: "low-power",
  });
  renderer.setClearColor(0x000000, 0);
  const canvas = renderer.domElement;
  canvas.style.display = "block";
  canvas.setAttribute("aria-hidden", "true");
  actor.prepend(canvas);
  canvas.addEventListener("webglcontextlost", options.onContextLost);

  const character = createRoxCharacter();

  // Modest machines start on the cheap settings; others drop to them if slow
  let frugal = (navigator.hardwareConcurrency || 8) <= 4;
  /** The canvas is small, so even a slow GPU can afford some sharpness. */
  const pixelRatio = () => Math.min(window.devicePixelRatio, frugal ? 1.5 : 2);

  /** Layer he is in right now; `position` is relative to it. */
  let host = layer;
  const home: Spot = { x: 0, y: 0 };
  const position: Spot = { x: 0, y: 0 };
  let minX = 0;
  let maxX = 0;
  let unit = 60;
  let width = 0;
  let height = 0;

  const pose: Pose = { ...REST };
  const target: Pose = { ...REST };
  const drawn: Pose = { ...REST };
  let yaw = 0;
  /** Extra turn for twirls, on top of the way he is facing. */
  let twirl = 0;
  let phase = 0;

  let task: Task | null = null;
  let elapsed = 0;
  let queue: Task[] = [];
  let introduced = false;
  let lastPick: string | null = null;

  let panel: HTMLElement | null = null;
  let seated = false;
  let mood: RoxMood = "listening";
  let celebrated = false;
  let sway = 0;

  let perch: Perch | null = null;
  /** Where his feet are when he is not on the ladder. */
  let level: "ground" | "perch" = "ground";
  let layoutKey = "";

  let pointer: Spot | null = null;
  let nextBlink = 2;
  let clock = 0;

  /* --------------------------------------------------------------- places */

  const moveTo = (next: HTMLElement) => {
    if (host === next) return;
    const before = host.getBoundingClientRect();
    const after = next.getBoundingClientRect();
    position.x += before.left - after.left;
    position.y += before.top - after.top;
    host = next;
    next.appendChild(actor);
  };

  const seatSpot = (): Spot => {
    const rect = (panel as HTMLElement).getBoundingClientRect();
    return {
      x: rect.left + rect.width * SEAT_AT,
      y: rect.top + SEAT * unit,
    };
  };

  /** Where he sits on the perch, his feet hanging over the edge. */
  const perchSeat = (): Spot =>
    perch ? { x: perch.seatX, y: perch.top + SEAT * unit } : { ...home };

  /** His spot on the page, in screen coordinates. */
  const homeOnScreen = (): Spot => {
    const rect = layer.getBoundingClientRect();
    return { x: rect.left + home.x, y: rect.top + home.y };
  };

  /* --------------------------------------------------------------- ladder */

  const ladder = document.createElement("div");
  ladder.setAttribute("aria-hidden", "true");
  ladder.style.cssText =
    "position:absolute;top:0;left:0;display:none;pointer-events:none";
  layer.prepend(ladder);

  /** Finds the top of the last word of the perch heading, and its end. */
  const measurePerch = (): Perch | null => {
    const heading = options.perch;
    if (!heading || role !== "wander") return null;
    const bounds = layer.getBoundingClientRect();
    const range = document.createRange();
    range.selectNodeContents(heading);
    const lines = range.getClientRects();
    const line = lines[lines.length - 1];
    const context = document.createElement("canvas").getContext("2d");
    const word = heading.textContent?.trim().split(/\s+/).pop() ?? "";
    if (!line?.width || !context || word.length < 2) return null;

    const style = getComputedStyle(heading);
    context.font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
    const metrics = context.measureText(word);
    const top =
      line.top -
      bounds.top +
      metrics.fontBoundingBoxAscent -
      metrics.actualBoundingBoxAscent;
    const right = line.right - bounds.left;
    const lastLetter = context.measureText(word.slice(-1)).width;
    const letterBefore = context.measureText(word.slice(-2, -1)).width;
    const box = stand.getBoundingClientRect();

    // Only where the heading is up and to the left, with room for the ladder
    const isBeside =
      box.left - bounds.left > line.left - bounds.left + line.width / 2;
    const isAbove = home.y - top > HEIGHT * unit * 0.9;
    const ladderX = right + unit * 0.62;
    if (!isBeside || !isAbove || ladderX + unit > bounds.width) return null;
    return {
      top,
      seatX: right - lastLetter - letterBefore * 0.5,
      ladderX,
    };
  };

  /** Top and middle of the first letter of the perch, for coders. */
  const measureDesk = (): Perch | null => {
    const word = options.perch;
    const text = word?.firstChild;
    const context = document.createElement("canvas").getContext("2d");
    if (!word || !(text instanceof Text) || !text.data.trim() || !context) {
      return null;
    }
    const at = text.data.search(/\S/);
    const range = document.createRange();
    range.setStart(text, at);
    range.setEnd(text, at + 1);
    const letter = range.getBoundingClientRect();
    if (!letter.width) return null;

    const style = getComputedStyle(word);
    context.font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
    const metrics = context.measureText(text.data[at]);
    const bounds = layer.getBoundingClientRect();
    const seatX = letter.left - bounds.left + letter.width / 2;
    return {
      top:
        letter.top -
        bounds.top +
        metrics.fontBoundingBoxAscent -
        metrics.actualBoundingBoxAscent,
      seatX,
      ladderX: seatX,
    };
  };

  /** Up only while he needs it: it appears for the climb and falls after. */
  let ladderUp = false;
  let ladderTimer: ReturnType<typeof setTimeout> | undefined;
  let ladderAt = "";

  const drawLadder = () => {
    if (!perch) {
      hideLadder();
      return;
    }
    const w = unit * 0.95;
    const top = perch.top - unit * 0.5;
    const h = home.y - top;
    const rail = Math.max(3, unit * 0.1);
    let rungs = "";
    for (let y = h - unit * 0.28; y > unit * 0.2; y -= RUNG * unit) {
      rungs += `<rect x="${rail * 0.6}" y="${(y - rail * 0.4).toFixed(1)}" width="${(w - rail * 1.2).toFixed(1)}" height="${(rail * 0.8).toFixed(1)}" rx="${rail * 0.3}" fill="#b47b43"/>`;
    }
    const railAt = (x: number) =>
      `<rect x="${x.toFixed(1)}" y="0" width="${rail.toFixed(1)}" height="${h.toFixed(1)}" rx="${(rail / 2).toFixed(1)}" fill="#c98f55" stroke="#93602f" stroke-width="1"/>`;
    ladder.innerHTML = `<svg width="${w.toFixed(1)}" height="${(h + rail).toFixed(1)}" style="overflow:visible;display:block"><ellipse cx="${w / 2}" cy="${h}" rx="${w * 0.62}" ry="${rail * 0.9}" fill="rgba(0,0,0,0.14)"/>${rungs}${railAt(0)}${railAt(w - rail)}</svg>`;
    ladderAt = `translate3d(${perch.ladderX - w / 2}px, ${top}px, 0)`;
    if (ladderUp) ladder.style.transform = ladderAt;
  };

  const hideLadder = () => {
    clearTimeout(ladderTimer);
    ladderUp = false;
    ladder.style.display = "none";
    ladder.style.transition = "none";
  };

  /** Drops in from above, ready for him to climb. */
  const showLadder = () => {
    if (!perch || ladderUp) return;
    clearTimeout(ladderTimer);
    drawLadder();
    ladderUp = true;
    Object.assign(ladder.style, {
      display: "block",
      transition: "none",
      transformOrigin: "50% 100%",
      opacity: "0",
      transform: `${ladderAt} translateY(-40px)`,
    });
    // Next frame, so the transition has a start to go from
    requestAnimationFrame(() => {
      Object.assign(ladder.style, {
        transition:
          "transform 0.45s cubic-bezier(0.34,1.4,0.64,1), opacity 0.25s",
        opacity: "1",
        transform: ladderAt,
      });
    });
  };

  /** Once he is up, the ladder tips over, fades and is gone. */
  const dropLadder = () => {
    if (!ladderUp) return;
    Object.assign(ladder.style, {
      transition:
        "transform 0.75s cubic-bezier(0.55,0,0.9,0.45), opacity 0.35s 0.5s",
      transform: `${ladderAt} rotate(78deg)`,
      opacity: "0",
    });
    ladderTimer = setTimeout(hideLadder, 900);
  };

  /** Over to the ladder, up it, along the top and down onto the seat. */
  const climbUp = (): Task[] => {
    if (!perch) return [];
    showLadder();
    return [
      { kind: "walk", to: { x: perch.ladderX, y: home.y }, run: false },
      { kind: "climb", to: perch.top },
      { kind: "walk", to: { x: perch.seatX, y: perch.top }, run: false },
      { kind: "sit", down: true },
    ];
  };

  /** Runs a list of tasks, starting now. */
  const sequence = (tasks: Task[], then: Task[] = []): Task => {
    const [first, ...rest] = tasks;
    queue = [...rest, ...then];
    return first ?? gesture("idle");
  };

  const settleOnPerch = () => {
    Object.assign(position, perchSeat());
    seated = true;
    level = "perch";
    dropLadder();
  };

  /** A coder in his seat on the page, rather than on the chat. */
  const atDesk = () => role === "laptop" && host === layer;

  const isShowing = (spot: Spot) => {
    const bounds = layer.getBoundingClientRect();
    const x = MathUtils.clamp(
      spot.x,
      Math.max(0, bounds.left) + 1,
      Math.min(bounds.right, document.documentElement.clientWidth) - 2,
    );
    const top = elementAt(x, spot.y - unit * 1.4, [panel, stage]);
    return Boolean(top && layer.parentElement?.contains(top));
  };

  const layout = () => {
    const bounds = layer.getBoundingClientRect();
    const box = stand.getBoundingClientRect();
    if (!bounds.width || !box.height) return;

    unit = box.height / HEIGHT;
    const left = box.left - bounds.left;
    minX = left + unit * 0.7;
    maxX = Math.max(minX, left + box.width - unit * 0.7);
    home.x = role === "greet" ? (minX + maxX) / 2 : maxX;
    home.y = box.bottom - bounds.top;
    perch = role === "laptop" ? measureDesk() : measurePerch();
    if (role !== "laptop") drawLadder();

    width = VIEW_WIDTH * unit;
    height = VIEW_HEIGHT * unit;
    actor.style.width = `${width}px`;
    actor.style.height = `${height}px`;
    renderer.setPixelRatio(pixelRatio());
    renderer.setSize(width, height);

    // Coders never leave their seat, so their home is the seat itself
    if (role === "laptop") {
      Object.assign(home, perchSeat());
      if (host === layer && task?.kind !== "jump") {
        Object.assign(position, home);
        seated = true;
        level = "perch";
      }
      if (reducedMotion) drawStill();
      place();
      return;
    }

    // Observers fire for changes that move nothing, like a scrollbar coming
    // and going: keep his plans unless his places really moved
    const key = [
      box.left - bounds.left,
      box.width,
      home.y,
      perch?.top,
      perch?.seatX,
    ]
      .map((n) => Math.round(n ?? -1))
      .join();
    const isSame = key === layoutKey;
    layoutKey = key;
    if (isSame && introduced && !reducedMotion) {
      place();
      return;
    }
    const wasUp = level === "perch" || task?.kind === "climb";
    if (reducedMotion) {
      if (perch) settleOnPerch();
      else Object.assign(position, home);
      drawStill();
    } else if (!introduced) {
      position.x = bounds.width + unit;
      position.y = home.y;
    } else if (host === layer) {
      // Anything planned before the resize is out of date
      queue = [];
      if (perch && wasUp) {
        settleOnPerch();
        task = null;
      } else {
        level = "ground";
        seated = false;
        // Straight back up to his seat
        position.x = MathUtils.clamp(position.x, minX, maxX);
        position.y = home.y;
        if (task?.kind !== "gesture" && task?.kind !== "jump") task = null;
      }
    }
    place();
  };

  const place = () => {
    const left = position.x - width / 2;
    const top = position.y - height + GROUND * unit;
    actor.style.transform = `translate3d(${left}px, ${top}px, 0)`;
  };

  /* ---------------------------------------------------------------- brain */

  const nextOnDialog = (): Task => {
    const forever = (name: Gesture): Task => ({
      kind: "gesture",
      gesture: name,
      duration: Number.POSITIVE_INFINITY,
    });
    if (mood === "thinking") return forever("think");
    if (mood === "talking") return forever("talk");
    if (mood === "reading") return forever("read");
    if (!celebrated) {
      celebrated = true;
      return gesture("wave", "Hi! What's up?");
    }
    const choice = pick(
      (
        ["idle", "idle", "sip", "wink", "lookout", "laugh", "yawn"] as const
      ).filter((name) => name !== lastPick),
    );
    lastPick = choice;
    return gesture(choice);
  };

  /** Up on the perch: mostly sitting about, now and then going for a walk. */
  const nextOnPerch = (): Task => {
    if (!seated) return { kind: "sit", down: true };
    const choice = pick(PERCHED.filter((name) => name !== lastPick));
    lastPick = choice;
    if (choice === "invite") return gesture("wave", pick(INVITES));
    return gesture(choice);
  };

  /** At the laptop: long bouts of typing, with a short break in between. */
  const nextAtDesk = (): Task => {
    if (!introduced) {
      introduced = true;
      queue = [
        gesture("type"),
        gesture("wink", "Shipping something cool…"),
      ];
      return gesture("wave", "Hey, I'm Rox!");
    }
    if (lastPick !== "type") {
      lastPick = "type";
      return {
        kind: "gesture",
        gesture: "type",
        duration: 6 + Math.random() * 6,
      };
    }
    const choice = pick(AT_DESK);
    lastPick = choice;
    if (choice === "invite") return gesture("wave", pick(INVITES));
    return gesture(choice);
  };

  const nextTask = (): Task => {
    if (seated && panel) return nextOnDialog();
    if (role === "laptop") return nextAtDesk();
    if (!introduced) {
      introduced = true;
      if (role === "greet") {
        queue = [gesture("wave", "You made it!"), gesture("wave")];
      } else if (perch) {
        queue = [
          gesture("wave", "Hey, I'm Rox!"),
          ...climbUp(),
          gesture("cheer", "Best seat in the house!"),
          gesture("wink", INVITES[0]),
        ];
      } else {
        queue = [gesture("wave", "Hey, I'm Rox!"), gesture("wink", INVITES[0])];
      }
      return { kind: "walk", to: { ...home }, run: false };
    }

    if (perch && level === "perch") return nextOnPerch();
    if (perch) {
      // The type may have moved since: measure again before going up
      perch = measurePerch() ?? perch;
      drawLadder();
      return sequence(climbUp(), [gesture("cheer", "Best seat in the house!")]);
    }

    if (role === "greet") {
      // Mostly waving, with something else in between
      if (lastPick !== "wave") {
        lastPick = "wave";
        return gesture("wave", pick(["Say hi!", "Let's talk!", INVITES[0]]));
      }
      lastPick = pick(GREETINGS);
      return lastPick === "mail"
        ? gesture("point", "That's my inbox!", true)
        : gesture(lastPick as Gesture);
    }

    // Wandering about: never the same thing twice in a row
    const room = maxX - minX;
    const choice = pick(
      WANDERINGS.filter(
        (name) => name !== lastPick && !(name === "stroll" && room < unit),
      ),
    );
    lastPick = choice;
    if (choice === "invite") return gesture("wave", pick(INVITES));
    if (choice !== "stroll") {
      queue = [gesture("idle")];
      return gesture(choice);
    }
    // Aim for the far side so that the walk is worth it
    const far = (position.x - minX) / room > 0.5 ? 0 : 0.6;
    queue = [gesture("idle")];
    return {
      kind: "walk",
      to: { x: minX + room * (far + Math.random() * 0.4), y: home.y },
      run: Math.random() < 0.25,
    };
  };

  const begin = (next: Task) => {
    task = next;
    elapsed = 0;
    options.onSay(next.kind === "gesture" ? (next.say ?? null) : null);
  };

  const jump = (to: () => Spot, onLand: () => void) => {
    const inTheAir = task?.kind === "jump" && elapsed > DURATION.crouch;
    queue = [];
    begin({ kind: "jump", to, from: { ...position }, onLand });
    if (inTheAir) elapsed = DURATION.crouch;
  };

  const facing = (): number => {
    if (!task || task.kind === "gesture") return 0;
    if (task.kind === "jump" || task.kind === "sit") return 0;
    // Back to us, facing the ladder
    if (task.kind === "climb") return Math.PI;
    const dx = task.to.x - position.x;
    return Math.abs(dx) < 2 ? 0 : Math.sign(dx) * 1.12;
  };

  /** Stays on the dialog while it is dragged, and has feelings about it. */
  const rideDialog = (dt: number) => {
    const spot = seatSpot();
    const dx = spot.x - position.x;
    const speed = Math.hypot(dx, spot.y - position.y) / dt;
    Object.assign(position, spot);
    sway = MathUtils.lerp(sway, MathUtils.clamp(dx / dt / 1200, -1, 1), 0.25);
    if (speed < 260) return;
    if (task?.kind === "gesture" && task.gesture === "whoa") {
      elapsed = Math.min(elapsed, 0.3);
    } else {
      begin(gesture("whoa", pick(["Whoa!", "Wheee!", "Easy!"])));
    }
  };

  const think = (dt: number) => {
    if (seated && panel) rideDialog(dt);
    else sway *= 0.9;
    if (!task) begin(queue.shift() ?? nextTask());
    const current = task as Task | null;
    if (!current) return;
    elapsed += dt;
    twirl = 0;

    if (current.kind === "walk") {
      const dx = current.to.x - position.x;
      const dy = current.to.y - position.y;
      const left = Math.hypot(dx, dy);
      const run = current.run ? 1 : 0;
      const speed = current.run ? RUN_SPEED : WALK_SPEED;
      const step = Math.min(left, speed * unit * dt);
      if (left > 0) {
        position.x += (dx / left) * step;
        position.y += (dy / left) * step;
      }
      // Steps are tied to distance covered, so his feet do not slide
      phase += (Math.PI * step) / (2 * STRIDE * (1 + run * 0.25) * unit);
      walkPose(target, phase, run);
      if (left - step < 0.5) task = null;
    } else if (current.kind === "climb") {
      if (!perch) {
        task = null;
        return;
      }
      const dy = current.to - position.y;
      const step = Math.min(Math.abs(dy), CLIMB_SPEED * unit * dt);
      position.y += Math.sign(dy) * step;
      position.x += (perch.ladderX - position.x) * 0.3;
      // One rung per half step, hands and feet in turn
      phase += (Math.PI * step) / (RUNG * unit);
      climbPose(target, phase);
      if (Math.abs(dy) - step < 0.5) {
        task = null;
        level = dy < 0 ? "perch" : "ground";
        if (level === "perch") dropLadder();
      }
    } else if (current.kind === "sit") {
      if (!perch) {
        task = null;
        return;
      }
      if (!current.down) seated = false;
      const t = MathUtils.smootherstep(elapsed / SIT_TIME, 0, 1);
      const low = perch.top + SEAT * unit;
      position.y = current.down
        ? MathUtils.lerp(perch.top, low, t)
        : MathUtils.lerp(low, perch.top, t);
      poseFor(target, "idle", elapsed, {
        seated: current.down ? t > 0.35 : t < 0.5,
      });
      if (elapsed >= SIT_TIME) {
        task = null;
        if (current.down) settleOnPerch();
      }
    } else if (current.kind === "jump") {
      const t = MathUtils.clamp(
        (elapsed - DURATION.crouch) / DURATION.fly,
        0,
        1,
      );
      if (t === 0) {
        poseFor(target, "crouch", elapsed, { seated });
        return;
      }
      seated = false;
      const { from } = current;
      const to = current.to();
      position.x = MathUtils.lerp(from.x, to.x, t);
      position.y = MathUtils.lerp(from.y, to.y, t) - unit * 5.5 * t * (1 - t);
      twirl = MathUtils.smootherstep(t, 0.1, 0.85) * Math.PI * 2;
      poseFor(target, "fly", elapsed);
      if (t === 1) {
        task = null;
        current.onLand();
      }
    } else {
      const { gesture: name, mirrored } = current;
      poseFor(target, name, elapsed, { seated, mirrored, laptop: atDesk() });
      if (name === "spin") {
        twirl = MathUtils.smootherstep(elapsed, 0.12, 0.9) * Math.PI * 2;
      }
      lookAround(name);
      if (elapsed >= current.duration) task = null;
    }

    // Lag behind the dialog like a passenger
    target.torsoZ += sway * 0.35;
    target.headZ += sway * 0.25;
    target.footLX -= sway * 0.22;
    target.footRX -= sway * 0.22;
  };

  /** Eyes and head follow the pointer while he is not busy with something. */
  const lookAround = (current: Gesture) => {
    const isFree = ["idle", "wave", "wink", "sip", "talk"].includes(current);
    if (!pointer || !isFree) return;
    const bounds = host.getBoundingClientRect();
    const dx = pointer.x - bounds.left - position.x;
    const dy = pointer.y - bounds.top - (position.y - 2 * unit);
    const turn = MathUtils.clamp(dx / 450, -1, 1);
    const nod = MathUtils.clamp(dy / 450, -1, 1);
    target.headY += turn * 0.6;
    target.headX += nod * 0.24;
    target.lookX = turn;
    target.lookY = -nod;
  };

  /* ------------------------------------------------------------ rendering */

  const render = () => {
    character.apply(drawn, yaw + twirl);
    renderer.render(character.scene, character.camera);
  };

  const drawStill = () => {
    poseFor(drawn, "wave", 0.4, { seated, laptop: atDesk() });
    render();
  };

  const update = (dt: number) => {
    clock += dt;
    think(dt);

    const slow = 1 - Math.exp(-13 * dt);
    const fast = 1 - Math.exp(-28 * dt);
    for (const key of POSE_KEYS) {
      const ease = FAST_KEYS.has(key) ? fast : slow;
      pose[key] += (target[key] - pose[key]) * ease;
    }
    yaw += (facing() - yaw) * (1 - Math.exp(-9 * dt));

    Object.assign(drawn, pose);
    if (clock > nextBlink) {
      drawn.eyes = 0.06;
      if (clock > nextBlink + 0.13) nextBlink = clock + 2 + Math.random() * 3;
    }

    place();
    const isGrounded =
      host === layer &&
      level === "ground" &&
      task?.kind !== "jump" &&
      task?.kind !== "climb";
    shadow.style.opacity = isGrounded ? `${1 - drawn.lift * 1.4}` : "0";
    render();
  };

  let frame = 0;
  let last = 0;
  let slowFrames = 0;

  const tick = (now: number) => {
    frame = requestAnimationFrame(tick);
    // On the dialog he has to keep up with the pointer that drags it
    const isMoving = task?.kind !== "gesture" || (seated && panel !== null);
    const interval = isMoving && !frugal ? 1000 / 60 : 1000 / 30;
    const gap = now - last;
    if (gap < interval - 3) {
      if (seated && panel) {
        Object.assign(position, seatSpot());
        place();
      }
      return;
    }
    last = now;

    // Too slow for too long: fewer pixels and half the frame rate for good
    if (!frugal && isMoving && gap < 500) {
      slowFrames = gap > 30 ? slowFrames + 1 : Math.max(0, slowFrames - 1);
      if (slowFrames > 25) {
        frugal = true;
        renderer.setPixelRatio(pixelRatio());
      }
    }
    update(Math.min(gap / 1000, 0.06));
  };

  const isVisible = () => {
    if (host === stage) return true;
    const bounds = layer.getBoundingClientRect();
    return isShowing({
      x: bounds.left + position.x,
      y: bounds.top + position.y,
    });
  };

  const syncRunning = () => {
    const shouldRun = !document.hidden && isVisible();
    if (shouldRun && !frame) {
      last = performance.now();
      frame = requestAnimationFrame(tick);
    } else if (!shouldRun && frame) {
      cancelAnimationFrame(frame);
      frame = 0;
    }
  };

  layout();
  // Sections slide over each other here, so "on screen" is not "visible":
  // look twice a second whether something covers him, and sleep if so
  const watch = reducedMotion ? undefined : setInterval(syncRunning, 500);
  if (!reducedMotion) syncRunning();

  return {
    layout,
    setChat(next) {
      if (panel === next || reducedMotion) return;
      if (next) {
        panel = next;
        introduced = true;
        celebrated = false;
        moveTo(stage);
        level = "ground";
        jump(seatSpot, () => {
          seated = true;
          sway = 0;
        });
      } else {
        // If his spot has been scrolled away he drops out of the screen
        const goesHome = isShowing(homeOnScreen());
        panel = null;
        jump(
          () =>
            goesHome
              ? homeOnScreen()
              : { x: position.x, y: window.innerHeight + height },
          () => {
            moveTo(layer);
            // Lands on the ground; nextTask then takes the ladder back up
            Object.assign(position, home);
            // Coders land straight back in their seat
            level = role === "laptop" ? "perch" : "ground";
            seated = role === "laptop";
          },
        );
      }
      syncRunning();
    },
    setMood(next) {
      if (mood === next) return;
      const isDone = mood === "talking" && next === "listening";
      mood = next;
      if (!seated || !panel || task?.kind !== "gesture") return;
      queue = isDone ? [gesture("nod")] : [];
      celebrated = true;
      task = null;
    },
    lookAt(x, y) {
      pointer = { x, y };
    },
    greet() {
      // Stops him mid-walk too, so he is never a moving target for a click
      if (host === stage || !introduced) return;
      if (task?.kind === "jump" || task?.kind === "climb") return;
      if (task?.kind === "sit") return;
      if (task?.kind === "gesture" && task.gesture === "wave") return;
      // Carry on with the way somewhere afterwards
      if (task?.kind === "walk") queue.unshift(task);
      begin(gesture("wave", INVITES[0]));
    },
    poke() {
      if (seated) begin(gesture("laugh", "Hehe, that tickles!"));
    },
    dispose() {
      clearInterval(watch);
      cancelAnimationFrame(frame);
      clearTimeout(ladderTimer);
      ladder.remove();
      // React expects to find it where it was rendered
      layer.appendChild(actor);
      canvas.removeEventListener("webglcontextlost", options.onContextLost);
      character.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove();
    },
  };
}
