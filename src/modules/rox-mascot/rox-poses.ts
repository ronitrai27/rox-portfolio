/**
 * Rox's body language. A pose is a flat set of numbers: hands and feet are
 * positions (the rig works out elbows and knees), everything else is an angle
 * or an amount. Each gesture is a function from elapsed seconds to a pose; the
 * engine eases from whatever he is doing now towards it, so any gesture can
 * interrupt any other.
 */

export const REST = {
  /** Whole-body height above the ground, for hops. */
  lift: 0,
  pelvis: 0.89,
  torsoX: 0,
  torsoY: 0,
  torsoZ: 0,
  headX: 0,
  headY: 0,
  headZ: 0,
  // Hands, relative to the hips
  leftX: 0.49,
  leftY: 0.0,
  leftZ: 0.09,
  rightX: -0.49,
  rightY: 0.0,
  rightZ: 0.09,
  // Feet, relative to the ground; P is the pitch of the shoe
  footLX: 0.19,
  footLY: 0,
  footLZ: 0,
  footLP: 0,
  footRX: -0.19,
  footRY: 0,
  footRZ: 0,
  footRP: 0,
  eyes: 1,
  lookX: 0,
  lookY: 0,
  /** Closes his left eye only. */
  wink: 0,
  /** Past one half the eyes become two happy arcs. */
  joy: 0,
  brows: 0,
  /** Raises one brow and drops the other. */
  browSkew: 0,
  /** Positive is worried, negative is determined. */
  browTilt: 0,
  /** Negative turns the corners of his mouth down. */
  smile: 0.5,
  mouth: 0,
  mug: 0,
  sip: 0,
  /** Size of the laptop on his lap, 0 when he has none. */
  laptop: 0,
};

export type Pose = typeof REST;
export type Gesture =
  | "idle"
  | "wave"
  | "point"
  | "sip"
  | "think"
  | "cheer"
  | "talk"
  | "laugh"
  | "shrug"
  | "wink"
  | "lookout"
  | "yawn"
  | "flex"
  | "dance"
  | "spin"
  | "nod"
  | "read"
  | "whoa"
  | "type"
  | "crouch"
  | "fly";

/** How long each gesture lasts, in seconds, when he picks it on his own. */
export const DURATION: Record<Gesture, number> = {
  idle: 3,
  wave: 2.6,
  point: 3.4,
  sip: 5.2,
  think: 4.2,
  cheer: 1.3,
  talk: 3,
  laugh: 2.4,
  shrug: 2,
  wink: 1.9,
  lookout: 3.8,
  yawn: 3.4,
  flex: 2.8,
  dance: 4.8,
  spin: 1.1,
  nod: 1.4,
  read: 3,
  whoa: 0.7,
  type: 8,
  crouch: 0.26,
  fly: 0.7,
};

const { sin, cos, max, min, PI } = Math;
/** 0 → 1 → 0 between `from` and `to`, with soft shoulders. */
const during = (t: number, from: number, to: number, ease = 0.35) =>
  max(0, min(1, (t - from) / ease, (to - t) / ease));

function breathe(p: Pose, t: number) {
  const breath = sin(t * 2.1);
  p.pelvis += breath * 0.008;
  p.leftY += breath * 0.012;
  p.rightY += breath * 0.012;
  p.torsoZ += sin(t * 0.8) * 0.02;
  p.headZ += sin(t * 0.8 + 1) * 0.03;
}

/** Swaps the legs of any gesture for ones dangling over an edge. */
function seat(p: Pose, t: number, laptop = false) {
  const swing = sin(t * 2.6);
  p.lift = 0;
  p.pelvis = REST.pelvis;
  p.footLX = 0.2;
  p.footRX = -0.2;
  p.footLY = 0.36 + swing * 0.03;
  p.footRY = 0.36 - swing * 0.03;
  p.footLZ = 0.42 + swing * 0.12;
  p.footRZ = 0.42 - swing * 0.12;
  p.footLP = -0.1 - swing * 0.2;
  p.footRP = -0.1 + swing * 0.2;
  // Idle hands hold on to the edge, or rest on the laptop when he has one
  if (p.leftY < 0.12) {
    Object.assign(
      p,
      laptop
        ? { leftX: 0.24, leftY: 0.29, leftZ: 0.34 }
        : { leftX: 0.5, leftY: -0.04, leftZ: 0.14 },
    );
  }
  if (p.rightY < 0.12) {
    Object.assign(
      p,
      laptop
        ? { rightX: -0.24, rightY: 0.29, rightZ: 0.34 }
        : { rightX: -0.5, rightY: -0.04, rightZ: 0.14 },
    );
  }
}

function waving(p: Pose, t: number) {
  const swing = sin(t * 11);
  p.rightX = -0.66 + swing * 0.13;
  p.rightY = 1.2 - Math.abs(swing) * 0.03;
  p.rightZ = 0.22;
  p.torsoZ += 0.05;
  p.headZ -= 0.12;
  p.smile = 1;
  p.brows = 0.8;
  p.eyes = 1.15;
}

const GESTURES: Record<Gesture, (p: Pose, t: number) => void> = {
  idle(p, t) {
    breathe(p, t);
    // Small changes of expression, so that he never looks frozen
    p.browSkew = during(t, 1.2, 2.2, 0.2) * 0.5;
    p.smile = 0.5 + sin(t * 0.9) * 0.35;
  },
  wave(p, t) {
    breathe(p, t);
    waving(p, t);
  },
  point(p, t) {
    // Arm out towards the tab, glancing from it to the visitor and back
    const poke = max(0, sin(t * 7)) * 0.06;
    breathe(p, t);
    p.leftX = 0.98 + poke;
    p.leftY = 0.72;
    p.leftZ = 0.2;
    p.torsoZ -= 0.07;
    p.torsoY = 0.12;
    p.headY = t % 2 < 0.9 ? 0.55 : 0;
    p.brows = 0.9;
    p.smile = 0.9;
  },
  sip(p, t) {
    const raise = during(t, 1.1, 2.7) + during(t, 3.3, 4.3);
    breathe(p, t);
    p.mug = min(1, t * 4, max(0, (DURATION.sip - t) * 5));
    p.rightX = -0.24 + raise * 0.16;
    p.rightY = 0.42 + raise * 0.5;
    p.rightZ = 0.46 + raise * 0.06;
    p.sip = raise;
    p.headX = raise * -0.02 + (1 - raise) * 0.08;
    p.eyes = 1 - raise * 0.85;
    p.brows = raise * 0.5;
    p.smile = 0.3 + (t > 4.2 ? 0.7 : 0);
  },
  think(p, t) {
    // The hand-on-chin from the hero photo
    breathe(p, t);
    p.rightX = -0.1;
    p.rightY = 0.9 + sin(t * 3) * 0.012;
    p.rightZ = 0.52;
    p.leftX = -0.04;
    p.leftY = 0.36;
    p.leftZ = 0.42;
    p.headZ = 0.14 + sin(t * 1.3) * 0.04;
    p.headX = -0.04;
    p.headY = 0.12;
    p.lookX = sin(t * 1.3) * 0.7;
    p.lookY = 0.9;
    p.brows = 0.7;
    p.smile = 0.1;
    p.eyes = 1.1;
  },
  cheer(p, t) {
    const jump = max(0, sin(min(1, max(0, (t - 0.16) / 0.5)) * PI));
    const squash = during(t, 0, 0.2, 0.1) + during(t, 0.64, 0.9, 0.12);
    p.lift = jump * 0.42;
    p.pelvis -= squash * 0.16;
    p.footLP = jump * 0.6;
    p.footRP = jump * 0.6;
    p.leftX = 0.6;
    p.leftY = 1.2 - squash * 0.3;
    p.leftZ = 0.12;
    p.rightX = -0.6;
    p.rightY = 1.2 - squash * 0.3;
    p.rightZ = 0.12;
    p.mouth = 0.9;
    p.brows = 1;
    p.smile = 1;
    p.eyes = 1.2;
  },
  talk(p, t) {
    breathe(p, t);
    const beat = sin(t * 3.4);
    p.rightX = -0.4 - beat * 0.06;
    p.rightY = 0.42 + beat * 0.12;
    p.rightZ = 0.42;
    p.leftX = 0.42 + beat * 0.05;
    p.leftY = 0.4 - beat * 0.12;
    p.leftZ = 0.4;
    p.headX = sin(t * 4.7) * 0.05;
    p.headZ = sin(t * 2.3) * 0.06;
    p.mouth = max(0, sin(t * 13) * 0.5 + sin(t * 7.3) * 0.45);
    p.brows = 0.5 + sin(t * 2.3) * 0.4;
    p.smile = 0.8;
  },
  crouch(p) {
    p.pelvis = 0.64;
    p.torsoX = 0.3;
    p.leftZ = -0.35;
    p.rightZ = -0.35;
    p.headX = -0.2;
  },
  fly(p) {
    p.footLY = 0.1;
    p.footRY = 0.22;
    p.footLZ = -0.12;
    p.footRZ = 0.2;
    p.footLP = 0.6;
    p.footRP = 0.2;
    p.leftX = 0.6;
    p.leftY = 1.1;
    p.rightX = -0.6;
    p.rightY = 1.1;
    p.eyes = 1.25;
    p.brows = 1;
    p.mouth = 0.6;
  },
  laugh(p, t) {
    const shake = sin(t * 17);
    breathe(p, t);
    p.joy = 1;
    p.mouth = 0.75 + shake * 0.2;
    p.smile = 1;
    p.brows = 1;
    p.torsoX = -0.08 + shake * 0.025;
    p.headX = -0.16 + shake * 0.04;
    p.pelvis += shake * 0.012;
    // One hand on the belly
    p.rightX = -0.06;
    p.rightY = 0.28 + shake * 0.02;
    p.rightZ = 0.42;
  },
  shrug(p, t) {
    const up = during(t, 0.1, 1.7, 0.25);
    breathe(p, t);
    p.leftX = 0.49 + up * 0.2;
    p.rightX = -0.49 - up * 0.2;
    p.leftY = up * 0.56;
    p.rightY = up * 0.56;
    p.leftZ = 0.09 + up * 0.26;
    p.rightZ = 0.09 + up * 0.26;
    p.headZ = up * 0.2;
    p.brows = up;
    p.browTilt = up * 0.7;
    p.smile = 0.5 - up * 0.95;
  },
  wink(p, t) {
    // Finger gun and a wink
    const aim = during(t, 0.1, 1.7, 0.2);
    breathe(p, t);
    p.rightX = -0.49 + aim * 0.1;
    p.rightY = aim * 0.74;
    p.rightZ = 0.09 + aim * 0.56;
    p.wink = during(t, 0.6, 1.25, 0.08);
    p.headZ = -aim * 0.16;
    p.browSkew = -aim * 0.8;
    p.smile = 1;
  },
  lookout(p, t) {
    // Hand shading his eyes, scanning the page
    breathe(p, t);
    p.rightX = -0.26;
    p.rightY = 1.36;
    p.rightZ = 0.56;
    p.headY = sin(t * 1.9) * 0.4;
    p.torsoY = sin(t * 1.9) * 0.4;
    p.torsoX = 0.1;
    p.eyes = 0.75;
    p.browTilt = -0.5;
    p.lookX = sin(t * 1.9);
    p.smile = 0.1;
  },
  yawn(p, t) {
    const stretch = during(t, 0.2, 2.5, 0.6);
    breathe(p, t);
    p.leftX = 0.49 + stretch * 0.1;
    p.rightX = -0.49 - stretch * 0.1;
    p.leftY = stretch * 1.34;
    p.rightY = stretch * 1.34;
    p.torsoX = -stretch * 0.12;
    p.torsoZ = sin(t * 1.4) * 0.1 * stretch;
    p.headX = -stretch * 0.24;
    p.eyes = 1 - stretch * 0.93;
    p.mouth = during(t, 0.6, 2.3, 0.4);
    p.brows = stretch * 0.8;
    p.browTilt = stretch * 0.6;
  },
  flex(p, t) {
    const pump = sin(t * 6) * 0.05;
    breathe(p, t);
    p.leftX = 0.6;
    p.rightX = -0.6;
    p.leftY = 1.02 + pump;
    p.rightY = 1.02 + pump;
    p.leftZ = 0.1;
    p.rightZ = 0.1;
    p.headY = t % 1.6 < 0.8 ? 0.4 : -0.4;
    p.browTilt = -0.9;
    p.smile = 0.9;
    p.torsoX = -0.06;
  },
  dance(p, t) {
    const beat = t * 7.4;
    const side = sin(beat / 2);
    const bounce = Math.abs(cos(beat / 2));
    p.pelvis -= 0.03 + bounce * 0.07;
    p.torsoZ = side * 0.16;
    p.torsoY = side * 0.3;
    p.headZ = -side * 0.2;
    p.leftX = 0.5 + side * 0.12;
    p.leftY = 0.62 + side * 0.4;
    p.leftZ = 0.34;
    p.rightX = -0.5 + side * 0.12;
    p.rightY = 0.62 - side * 0.4;
    p.rightZ = 0.34;
    p.footLY = max(0, side) * 0.13;
    p.footRY = max(0, -side) * 0.13;
    p.footLX = 0.22;
    p.footRX = -0.22;
    p.joy = t > 1 && t < 4 ? 1 : 0;
    p.mouth = 0.35;
    p.brows = 0.8;
    p.smile = 1;
  },
  spin(p, t) {
    // The turn itself is done by the engine
    const jump = max(0, sin(min(1, max(0, (t - 0.12) / 0.75)) * PI));
    p.lift = jump * 0.3;
    p.pelvis -= during(t, 0, 0.16, 0.08) * 0.12;
    p.leftX = 0.24;
    p.leftY = 0.5;
    p.leftZ = 0.34;
    p.rightX = -0.24;
    p.rightY = 0.5;
    p.rightZ = 0.34;
    p.joy = 1;
    p.smile = 1;
    p.brows = 1;
  },
  nod(p, t) {
    breathe(p, t);
    p.headX = sin(t * 9) * 0.16;
    p.smile = 1;
    p.joy = t > 0.3 ? 1 : 0;
    p.brows = 0.6;
  },
  read(p, t) {
    // Leaning over to see what is being typed
    breathe(p, t);
    p.torsoX = 0.16;
    p.headX = 0.34;
    p.headY = sin(t * 1.6) * 0.18;
    p.lookX = sin(t * 3.2) * 0.8;
    p.lookY = -1;
    p.browSkew = 0.7;
    p.smile = 0.6;
  },
  type(p, t) {
    // Hammering away at the laptop, now and then glancing up at the visitor
    const glance = t % 3.4 > 2.7 ? 1 : 0;
    const left = max(0, sin(t * 21)) * (1 - glance);
    const right = max(0, sin(t * 17 + 2)) * (1 - glance);
    breathe(p, t);
    p.laptop = 1;
    p.leftX = 0.2 + sin(t * 1.7) * 0.03;
    p.leftY = 0.3 + left * 0.05;
    p.leftZ = 0.36;
    p.rightX = -0.2 + sin(t * 1.3) * 0.03;
    p.rightY = 0.3 + right * 0.05;
    p.rightZ = 0.36;
    p.torsoX = 0.08;
    p.headX = glance ? 0.02 : 0.26;
    p.headY = glance ? 0.1 : sin(t * 0.9) * 0.06;
    p.lookX = glance ? 0.3 : sin(t * 2.4) * 0.5;
    p.lookY = glance ? 0 : -0.9;
    p.brows = glance ? 0.6 : 0.15;
    p.browTilt = glance ? 0 : -0.3;
    p.smile = glance ? 0.9 : 0.45;
  },
  whoa(p, t) {
    const flap = sin(t * 22) * 0.14;
    p.leftX = 0.72;
    p.leftY = 0.92 + flap;
    p.rightX = -0.72;
    p.rightY = 0.92 - flap;
    p.mouth = 1;
    p.eyes = 1.3;
    p.brows = 1.4;
    p.browTilt = 0.5;
  },
};

/** Half a stride in world units: the feet swing this far either way. */
export const STRIDE = 0.27;

function walking(p: Pose, phase: number, run: number) {
  const stride = STRIDE * (1 + run * 0.25);
  const left = cos(phase);
  const right = -left;
  p.footLZ = left * stride;
  p.footRZ = right * stride;
  p.footLY = max(0, -sin(phase)) * (0.15 + run * 0.1);
  p.footRY = max(0, sin(phase)) * (0.15 + run * 0.1);
  p.footLX = 0.13;
  p.footRX = -0.13;
  p.footLP = left > 0 ? -left * 0.35 : -left * 0.5;
  p.footRP = right > 0 ? -right * 0.35 : -right * 0.5;
  p.pelvis += -0.035 + Math.abs(sin(phase)) * 0.045;
  p.torsoX = 0.05 + run * 0.12;
  p.torsoY = left * 0.1;
  p.torsoZ = sin(phase) * 0.04;
  p.leftZ = 0.08 + right * (0.28 + run * 0.1);
  p.rightZ = 0.08 + left * (0.28 + run * 0.1);
  p.leftY = 0.05 + run * 0.25;
  p.rightY = 0.05 + run * 0.25;
  p.headZ = -sin(phase) * 0.03;
  p.smile = 0.8;
}

/** Does everything the other way round, for things on his right. */
function mirror(p: Pose) {
  [p.leftX, p.rightX] = [-p.rightX, -p.leftX];
  [p.leftY, p.rightY] = [p.rightY, p.leftY];
  [p.leftZ, p.rightZ] = [p.rightZ, p.leftZ];
  p.torsoY *= -1;
  p.torsoZ *= -1;
  p.headY *= -1;
  p.headZ *= -1;
  p.lookX *= -1;
}

interface PoseOptions {
  seated?: boolean;
  mirrored?: boolean;
  /** Keeps the laptop on his lap whatever the gesture. */
  laptop?: boolean;
}

/** Writes the target pose for a gesture into `out`. */
export function poseFor(
  out: Pose,
  gesture: Gesture,
  t: number,
  { seated, mirrored, laptop }: PoseOptions = {},
) {
  Object.assign(out, REST);
  GESTURES[gesture](out, t);
  if (mirrored) mirror(out);
  if (seated) seat(out, t, laptop);
  if (laptop && seated) out.laptop = 1;
  else if (!seated) out.laptop = 0;
}

export function walkPose(out: Pose, phase: number, run: number) {
  Object.assign(out, REST);
  walking(out, phase, run);
}

/**
 * Going up or down a ladder, seen from behind: one hand reaches for the next
 * rung while the other foot steps up, then the other pair.
 */
export function climbPose(out: Pose, phase: number) {
  Object.assign(out, REST);
  const reach = sin(phase);
  out.leftX = 0.34;
  out.rightX = -0.34;
  out.leftY = 1.02 + reach * 0.18;
  out.rightY = 1.02 - reach * 0.18;
  out.leftZ = 0.3;
  out.rightZ = 0.3;
  out.footLX = 0.16;
  out.footRX = -0.16;
  out.footLY = max(0, -reach) * 0.3;
  out.footRY = max(0, reach) * 0.3;
  out.footLZ = 0.1 + max(0, -reach) * 0.1;
  out.footRZ = 0.1 + max(0, reach) * 0.1;
  out.footLP = -max(0, -reach) * 0.3;
  out.footRP = -max(0, reach) * 0.3;
  out.pelvis -= 0.02;
  out.torsoX = 0.08;
  out.torsoZ = reach * 0.03;
  out.smile = 0.7;
}
