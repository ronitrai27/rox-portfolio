import {
  BoxGeometry,
  BufferAttribute,
  type BufferGeometry,
  CanvasTexture,
  CapsuleGeometry,
  CatmullRomCurve3,
  Color,
  CylinderGeometry,
  DirectionalLight,
  Group,
  HemisphereLight,
  LatheGeometry,
  MathUtils,
  Matrix4,
  Mesh,
  MeshStandardMaterial,
  PerspectiveCamera,
  Quaternion,
  Scene,
  Shape,
  ShapeGeometry,
  SphereGeometry,
  SRGBColorSpace,
  TorusGeometry,
  TubeGeometry,
  Vector2,
  Vector3,
} from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { Pose } from "./rox-poses";

/**
 * Rox, modelled entirely in code: there is no model file to download. Every
 * part that moves as one is merged into a single mesh and they all share one
 * vertex-coloured material, which keeps the whole character at about twenty
 * draw calls.
 *
 * Units: he is 3 units tall, stands at y = 0 and faces +z. "Left" is his own
 * left (+x), which is the right-hand side of the screen when he faces us.
 */

/** Height of the visible area, in world units. He is 3 tall; the rest is headroom. */
export const VIEW_HEIGHT = 4;
export const VIEW_WIDTH = 3.5;
/** World height of the ground line above the bottom of the canvas. */
export const GROUND = 0.3;
export const HEIGHT = 3;

const SKIN = "#dfa47c";
const BLUSH = "#d8795f";
const HAIR = "#1d1714";
const BEARD = "#2b211c";
const TEE = "#17181a";
const PANTS = "#b48a4f";
const SHOE = "#fbfaf6";
const LEMON = "#c5eb35";
const FRAME = "#57503f";
const STEEL = "#c9ccd1";

const SHOULDER = new Vector3(0.335, 0.66, 0);
const HIP_X = 0.17;
const UPPER_ARM = 0.37;
const FOREARM = 0.37;
const THIGH = 0.4;
const SHIN = 0.4;
const ANKLE = 0.12;
const DOWN = new Vector3(0, -1, 0);

type Vec3 = [number, number, number];

/* ---------------------------------------------------------------- geometry */

function paint(geometry: BufferGeometry, color: string) {
  const { r, g, b } = new Color(color);
  const count = geometry.attributes.position.count;
  const colors = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) colors.set([r, g, b], i * 3);
  geometry.setAttribute("color", new BufferAttribute(colors, 3));
  return geometry;
}

function ball(color: string, radii: Vec3, at: Vec3 = [0, 0, 0], segments = 16) {
  const geometry = new SphereGeometry(1, segments, Math.ceil(segments * 0.7));
  return paint(geometry.scale(...radii).translate(...at), color);
}

/** A limb segment running from the origin down to -length. */
function limb(color: string, top: number, bottom: number, length: number) {
  const tube = new CylinderGeometry(top, bottom, length, 14, 1, true);
  return mergeGeometries([
    paint(tube.translate(0, -length / 2, 0), color),
    ball(color, [top, top, top], [0, 0, 0], 14),
    ball(color, [bottom, bottom, bottom], [0, -length, 0], 14),
  ]);
}

function wire(
  color: string,
  points: Vec3[],
  radius: number,
  closed = false,
  segments = 24,
) {
  const curve = new CatmullRomCurve3(
    points.map((point) => new Vector3(...point)),
    closed,
    "centripetal",
  );
  return paint(new TubeGeometry(curve, segments, radius, 6, closed), color);
}

/** Point on the skull for a direction given as azimuth (0 = nose) and elevation. */
function skull(azimuth: number, elevation: number, scale = 1) {
  const x = Math.sin(azimuth) * Math.cos(elevation);
  const y = Math.sin(elevation);
  const z = Math.cos(azimuth) * Math.cos(elevation);
  // A slightly squared ellipsoid that narrows towards the chin
  const n = 2.35;
  const norm =
    (Math.abs(x) ** n + Math.abs(y) ** n + Math.abs(z) ** n) ** (1 / n);
  const k = scale / norm;
  const jaw = y < 0 ? y * y : 0;
  return new Vector3(
    x * k * 0.55 * (1 - 0.16 * jaw),
    y * k * 0.52,
    z * k * 0.5 * (1 - 0.04 * jaw),
  );
}

/**
 * A skin over the skull whose thickness varies with direction. Where the
 * thickness is negative it sinks into the head, so the outline of hair and
 * beard is simply where the two surfaces cross.
 */
function shell(
  color: string,
  columns: number,
  rows: number,
  thickness: (azimuth: number, elevation: number) => number,
) {
  // Turned so the seam of the sphere ends up at the back of the head
  const geometry = new SphereGeometry(1, columns, rows).rotateY(-Math.PI / 2);
  const position = geometry.attributes.position;
  for (let i = 0; i < position.count; i++) {
    const elevation = Math.asin(MathUtils.clamp(position.getY(i), -1, 1));
    const azimuth = Math.atan2(position.getX(i), position.getZ(i));
    const point = skull(azimuth, elevation, 1 + thickness(azimuth, elevation));
    position.setXYZ(i, point.x, point.y, point.z);
  }
  geometry.computeVertexNormals();
  return paint(geometry, color);
}

/** Piecewise-linear lookup through [input, output] pairs. */
function lookup(table: [number, number][], value: number) {
  for (let i = 1; i < table.length; i++) {
    if (value <= table[i][0]) {
      const [x0, y0] = table[i - 1];
      const [x1, y1] = table[i];
      return MathUtils.lerp(y0, y1, MathUtils.smoothstep(value, x0, x1));
    }
  }
  return table[table.length - 1][1];
}

const HAIRLINE: [number, number][] = [
  [0, 0.6],
  [0.6, 0.56],
  [0.98, 0.36],
  [1.2, 0],
  [1.36, -0.05],
  [1.6, 0.18],
  [1.95, -0.4],
  [Math.PI, -0.5],
];

const BEARD_LINE: [number, number][] = [
  [0, -0.62],
  [0.2, -0.61],
  [0.33, -0.45],
  [0.6, -0.6],
  [0.95, -0.46],
  [1.2, -0.05],
  [1.34, 0.08],
  [1.55, -0.6],
  [Math.PI, -1.2],
];

function hairThickness(azimuth: number, elevation: number) {
  const edge = elevation - lookup(HAIRLINE, Math.abs(azimuth));
  const mask = MathUtils.clamp(edge / 0.13, -1, 1);
  if (mask < 0) return mask * 0.06;
  // Tight at the sides, tall on top, with a quiff swept up over the forehead
  const top = MathUtils.smoothstep(elevation, 0.25, 1.15);
  const front = Math.cos(azimuth) * 0.5 + 0.5;
  const waves =
    Math.sin(azimuth * 5 + elevation * 6) * 0.022 +
    Math.sin(azimuth * 9 - elevation * 5 + 1) * 0.013;
  return mask * (0.055 + top * (0.15 + front * 0.15) + waves * (0.4 + top));
}

function buildHead() {
  const face = shell(SKIN, 28, 22, () => 0);
  // Warm cheeks
  const colors = face.attributes.color;
  const position = face.attributes.position;
  const skin = new Color(SKIN);
  const blush = new Color(BLUSH);
  const mixed = new Color();
  for (let i = 0; i < position.count; i++) {
    const azimuth = Math.abs(Math.atan2(position.getX(i), position.getZ(i)));
    const distance = Math.hypot(
      (azimuth - 0.68) * 1.1,
      (position.getY(i) + 0.12) * 2.6,
    );
    const amount = 1 - MathUtils.smoothstep(distance, 0.05, 0.42);
    mixed.lerpColors(skin, blush, amount * 0.45);
    colors.setXYZ(i, mixed.r, mixed.g, mixed.b);
  }

  // Thick locks combed up and back, so the outline is not a smooth cap
  const locks: [number, number, number, number][] = [
    // azimuth, elevation, length, twist
    [-0.78, 0.66, 0.2, 0.5],
    [-0.42, 0.74, 0.25, 0.4],
    [-0.02, 0.78, 0.28, 0.3],
    [0.4, 0.75, 0.26, 0.15],
    [0.8, 0.68, 0.2, -0.2],
    [-0.7, 1.12, 0.24, 0.5],
    [0.15, 1.2, 0.28, 0.3],
    [1.1, 1.05, 0.22, -0.3],
  ];
  const basis = new Matrix4();
  const hairParts = locks.map(([azimuth, elevation, length, twist]) => {
    const at = skull(azimuth, elevation, 1.2);
    const out = at.clone().normalize();
    const back = skull(azimuth, elevation + 0.1, 1.2)
      .sub(at)
      .normalize();
    const side = new Vector3().crossVectors(out, back).normalize();
    back.crossVectors(side, out);
    const lock = new SphereGeometry(1, 12, 9)
      .scale(0.125, 0.09, length)
      .rotateY(twist)
      .applyMatrix4(basis.makeBasis(side, out, back));
    return paint(lock.translate(at.x, at.y, at.z), HAIR);
  });

  const beard = shell(BEARD, 44, 30, (azimuth, elevation) => {
    const edge = lookup(BEARD_LINE, Math.abs(azimuth)) - elevation;
    return MathUtils.clamp(edge * 0.3, -0.05, 0.035);
  });

  const moustache = [-1, 1].map((side) => {
    const at = skull(side * 0.16, -0.335, 1.02);
    const half = new CapsuleGeometry(0.036, 0.11, 4, 10)
      .rotateZ(side * (Math.PI / 2 - 0.36))
      .translate(at.x, at.y, at.z);
    return paint(half, BEARD);
  });

  const ears = [-1, 1].flatMap((side) => [
    ball(SKIN, [0.07, 0.125, 0.095], [side * 0.565, -0.04, -0.02]),
    ball(BLUSH, [0.03, 0.07, 0.05], [side * 0.61, -0.04, 0.01], 10),
  ]);

  const nose = skull(0, -0.17, 1.03);
  return mergeGeometries([
    face,
    shell(HAIR, 40, 28, hairThickness),
    ...hairParts,
    beard,
    ...moustache,
    ...ears,
    ball("#d3936b", [0.058, 0.052, 0.055], [nose.x, nose.y, nose.z], 12),
    buildGlasses(),
  ]);
}

function buildGlasses() {
  const parts: BufferGeometry[] = [];
  const z = 0.545;
  for (const side of [-1, 1]) {
    const cx = side * 0.205;
    const w = 0.168;
    const h = 0.138;
    // Squared aviators, wrapping back slightly at the temples
    const rim: Vec3[] = [
      [-0.7, 1],
      [0.7, 1],
      [1, 0.72],
      [0.95, -0.45],
      [0.6, -1],
      [-0.45, -1],
      [-0.9, -0.5],
      [-1, 0.72],
    ].map(([x, y]) => [
      cx + side * x * w,
      0.005 + y * h,
      z - Math.max(0, x) * 0.035,
    ]);
    parts.push(
      wire(FRAME, rim, 0.0135, true, 36),
      wire(
        FRAME,
        [
          [cx + side * w, 0.07, z - 0.035],
          [side * 0.5, 0.06, 0.36],
          [side * 0.585, 0.03, 0.02],
        ],
        0.0125,
        false,
        10,
      ),
    );
  }
  parts.push(
    wire(
      FRAME,
      [
        [-0.05, 0.07, z],
        [0, 0.085, z + 0.01],
        [0.05, 0.07, z],
      ],
      0.0125,
      false,
      6,
    ),
  );
  return mergeGeometries(parts);
}

/** Lower part of a disc, for that half-lidded look, with a lash line on top. */
function buildEyes() {
  return [-1, 1].map((side) => {
    const at = skull(side * 0.4, -0.02, 1.004);
    const iris = new SphereGeometry(1, 16, 10, 0, Math.PI * 2, 1.15, 2)
      .scale(0.082, 0.112, 0.03)
      .translate(0, -0.005, 0);
    const geometry = mergeGeometries([
      paint(iris, "#15110f"),
      ball("#15110f", [0.1, 0.016, 0.03], [0, 0.04, 0.004], 12),
      ball("#ffffff", [0.022, 0.022, 0.012], [0.028, 0.006, 0.028], 8),
    ]);
    return { geometry, at, turn: side * 0.3 };
  });
}

const TORSO_PROFILE: [number, number][] = [
  [0.0, -0.1],
  [0.36, -0.1],
  [0.4, -0.07],
  [0.405, 0.06],
  [0.39, 0.3],
  [0.385, 0.52],
  [0.35, 0.68],
  [0.27, 0.78],
  [0.17, 0.84],
  [0.14, 0.85],
];
const TORSO_DEPTH = 0.74;

function buildTorso() {
  const outline = TORSO_PROFILE.map(([r, y]) => new Vector2(r, y));
  const shirt = new LatheGeometry(outline, 28).scale(1, 1, TORSO_DEPTH);
  const collar = new TorusGeometry(0.15, 0.026, 8, 24)
    .rotateX(Math.PI / 2 + 0.12)
    .translate(0, 0.848, 0.005);
  const neck = new CylinderGeometry(0.115, 0.125, 0.3, 14).translate(
    0,
    0.93,
    0,
  );
  return mergeGeometries([
    paint(shirt, TEE),
    paint(collar, "#26282b"),
    paint(neck, "#cf9069"),
  ]);
}

/** "Rox" printed on a patch that hugs the front of the shirt. */
function buildPrint() {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 128;
  const context = canvas.getContext("2d");
  if (context) {
    context.fillStyle = LEMON;
    context.font = "800 118px Inter, Arial, sans-serif";
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.fillText("Rox", 128, 68, 240);
  }
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 4;

  const rows = 6;
  const outline: Vector2[] = [];
  for (let i = 0; i <= rows; i++) {
    const y = MathUtils.lerp(0.24, 0.58, i / rows);
    const next = TORSO_PROFILE.findIndex(([, height]) => height >= y);
    const [r0, y0] = TORSO_PROFILE[next - 1];
    const [r1, y1] = TORSO_PROFILE[next];
    const r = MathUtils.lerp(r0, r1, (y - y0) / (y1 - y0));
    outline.push(new Vector2(r + 0.008, y));
  }
  const arc = 2;
  const geometry = new LatheGeometry(outline, 14, -arc / 2, arc).scale(
    1,
    1,
    TORSO_DEPTH,
  );
  const material = new MeshStandardMaterial({
    map: texture,
    transparent: true,
    roughness: 0.8,
  });
  return new Mesh(geometry, material);
}

function buildUpperArm() {
  const sleeve = new CylinderGeometry(0.135, 0.165, 0.25, 16, 1, true);
  const inside = new CylinderGeometry(0.163, 0.09, 0.004, 16);
  return mergeGeometries([
    limb(SKIN, 0.09, 0.082, UPPER_ARM),
    ball(TEE, [0.136, 0.13, 0.136]),
    paint(sleeve.translate(0, -0.125, 0), TEE),
    paint(inside.translate(0, -0.248, 0), "#0d0e0f"),
  ]);
}

function buildForearm(side: number) {
  const parts = [
    limb(SKIN, 0.082, 0.066, FOREARM),
    ball(SKIN, [0.095, 0.115, 0.088], [0, -FOREARM - 0.05, 0]),
    ball(
      SKIN,
      [0.034, 0.062, 0.036],
      [-side * 0.07, -FOREARM - 0.02, 0.055],
      10,
    ),
  ];
  if (side > 0) {
    // The steel watch from the photo
    const strap = new TorusGeometry(0.076, 0.021, 8, 20).rotateX(Math.PI / 2);
    const dial = new CylinderGeometry(0.05, 0.05, 0.03, 16).rotateZ(
      Math.PI / 2,
    );
    parts.push(
      paint(strap.translate(0, -FOREARM + 0.06, 0), STEEL),
      paint(dial.translate(0.092, -FOREARM + 0.06, 0), "#f1f2f4"),
    );
  }
  return mergeGeometries(parts);
}

function buildShoe() {
  return mergeGeometries([
    ball(SHOE, [0.115, 0.1, 0.185], [0, -0.015, 0.065]),
    ball("#26282b", [0.085, 0.05, 0.07], [0, 0.05, -0.02], 12),
    ball(LEMON, [0.122, 0.034, 0.192], [0, -0.08, 0.065]),
  ]);
}

function buildMug() {
  const body = new CylinderGeometry(0.105, 0.1, 0.2, 18);
  const coffee = new CylinderGeometry(0.088, 0.088, 0.005, 18);
  const handle = new TorusGeometry(0.056, 0.018, 8, 16);
  return mergeGeometries([
    paint(body, LEMON),
    paint(coffee.translate(0, 0.1, 0), "#4a2c1b"),
    paint(handle.translate(-0.125, 0, 0), LEMON),
  ]);
}

/** Lid opening, leaning away from him, in radians from upright. */
const LID_TILT = 0.32;

/**
 * A laptop for his lap. The base runs forward from his belly, the hinge is at
 * the far edge, so we see the back of the lid with its lemon logo.
 */
function buildLaptop() {
  const lid = (geometry: BufferGeometry) =>
    geometry.rotateX(LID_TILT).translate(0, 0.02, 0.64);
  return mergeGeometries([
    paint(new BoxGeometry(0.64, 0.036, 0.42).translate(0, 0, 0.43), "#a7aab0"),
    paint(
      new BoxGeometry(0.54, 0.008, 0.2).translate(0, 0.021, 0.5),
      "#5b5f66",
    ),
    paint(
      new BoxGeometry(0.2, 0.006, 0.11).translate(0, 0.02, 0.3),
      "#8d9097",
    ),
    paint(lid(new BoxGeometry(0.64, 0.42, 0.026).translate(0, 0.21, 0)), "#a7aab0"),
    paint(
      lid(new BoxGeometry(0.57, 0.35, 0.004).translate(0, 0.215, -0.014)),
      "#dff7a6",
    ),
    paint(lid(buildAppleLogo().translate(0, 0.215, 0.0145)), "#ffffff"),
  ]);
}

/** A bitten apple with its leaf, flat and facing +z, about 0.12 tall. */
function buildAppleLogo() {
  const body = new Shape();
  body.moveTo(0, 30);
  body.bezierCurveTo(-10, 38, -42, 40, -44, 8);
  body.bezierCurveTo(-46, -22, -26, -48, -12, -46);
  body.bezierCurveTo(-6, -45, 6, -45, 12, -46);
  body.bezierCurveTo(24, -48, 38, -30, 42, -16);
  // The bite
  body.bezierCurveTo(26, -10, 24, 16, 40, 22);
  body.bezierCurveTo(30, 40, 10, 38, 0, 30);
  const leaf = new Shape();
  leaf.moveTo(1, 40);
  leaf.bezierCurveTo(3, 54, 13, 62, 22, 63);
  leaf.bezierCurveTo(22, 50, 14, 41, 1, 40);
  return new ShapeGeometry([body, leaf], 10)
    .translate(0, -8, 0)
    .scale(0.0013, 0.0013, 1);
}

/* --------------------------------------------------------------------- rig */

interface Limb {
  upper: Mesh;
  lower: Mesh;
  upperLength: number;
  lowerLength: number;
}

const reach = new Vector3();
const bend = new Vector3();
const joint = new Vector3();
const lowerDirection = new Vector3();

/** Two-bone IK: aims a limb at `target`, bending towards `pole`. */
function solveLimb(chain: Limb, root: Vector3, target: Vector3, pole: Vector3) {
  const { upper, lower, upperLength, lowerLength } = chain;
  reach.subVectors(target, root);
  const distance = MathUtils.clamp(
    reach.length(),
    0.05,
    (upperLength + lowerLength) * 0.999,
  );
  reach.normalize();
  const along =
    (upperLength ** 2 - lowerLength ** 2 + distance ** 2) / (2 * distance);
  const away = Math.sqrt(Math.max(0, upperLength ** 2 - along ** 2));
  bend.copy(pole).addScaledVector(reach, -pole.dot(reach)).normalize();
  joint.copy(reach).multiplyScalar(along).addScaledVector(bend, away);

  upper.position.copy(root);
  upper.quaternion.setFromUnitVectors(
    DOWN,
    lowerDirection.copy(joint).normalize(),
  );
  lower.position.copy(root).add(joint);
  lowerDirection.copy(reach).multiplyScalar(distance).sub(joint).normalize();
  lower.quaternion.setFromUnitVectors(DOWN, lowerDirection);
}

export interface RoxCharacter {
  scene: Scene;
  camera: PerspectiveCamera;
  apply: (pose: Pose, yaw: number) => void;
  dispose: () => void;
}

export function createRoxCharacter(): RoxCharacter {
  const scene = new Scene();
  const material = new MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.68,
  });
  const part = (geometry: BufferGeometry, parent: Group) => {
    const mesh = new Mesh(geometry, material);
    parent.add(mesh);
    return mesh;
  };

  scene.add(new HemisphereLight("#ffffff", "#b5a794", 2));
  const key = new DirectionalLight("#fff4e6", 2.6);
  key.position.set(-2.5, 4, 5);
  const rim = new DirectionalLight("#f3ffd0", 2.4);
  rim.position.set(3, 3, -3);
  scene.add(key, rim);

  const root = new Group();
  const torso = new Group();
  const head = new Group();
  const skullGroup = new Group();
  scene.add(root);
  root.add(torso);
  torso.add(head);
  head.add(skullGroup);

  const pelvis = part(ball(PANTS, [0.365, 0.2, 0.27], [0, 0.02, 0]), root);
  part(buildTorso(), torso);
  const print = buildPrint();
  torso.add(print);

  head.position.set(0, 0.93, 0.01);
  skullGroup.position.y = 0.5;
  part(buildHead(), skullGroup);

  const eyes = buildEyes().map(({ geometry, at, turn }) => {
    const open = part(geometry, skullGroup);
    const happy = part(
      wire(
        "#15110f",
        [
          [-0.085, -0.035, -0.01],
          [0, 0.045, 0.012],
          [0.085, -0.035, -0.01],
        ],
        0.019,
        false,
        12,
      ),
      skullGroup,
    );
    for (const mesh of [open, happy]) {
      mesh.position.copy(at);
      mesh.rotation.y = turn;
    }
    return { open, happy, at };
  });
  const brows = [-1, 1].map((side) => {
    const at = skull(side * 0.39, 0.37, 1.025);
    const brow = new CapsuleGeometry(0.027, 0.15, 4, 8)
      .rotateZ(side * (Math.PI / 2 - 0.1))
      .rotateY(side * 0.36);
    const mesh = part(paint(brow, HAIR), skullGroup);
    mesh.position.copy(at);
    return { mesh, at, side };
  });
  const lip = skull(0, -0.47, 1.02);
  const smile = part(
    wire(
      "#8a3f33",
      [
        [-0.085, 0.022, -0.018],
        [0, -0.012, 0],
        [0.085, 0.022, -0.018],
      ],
      0.014,
      false,
      10,
    ),
    skullGroup,
  );
  smile.position.copy(lip);
  const mouth = part(
    mergeGeometries([
      ball("#5c201c", [0.105, 0.085, 0.035]),
      ball("#ffffff", [0.075, 0.022, 0.024], [0, 0.046, 0.016], 10),
    ]),
    skullGroup,
  );
  mouth.position.copy(lip);

  const makeArm = (side: number): Limb => ({
    upper: part(buildUpperArm(), torso),
    lower: part(buildForearm(side), torso),
    upperLength: UPPER_ARM,
    lowerLength: FOREARM,
  });
  const makeLeg = (): Limb => ({
    upper: part(limb(PANTS, 0.19, 0.183, THIGH), root),
    lower: part(
      mergeGeometries([
        ball(PANTS, [0.183, 0.183, 0.183]),
        paint(
          new CylinderGeometry(0.183, 0.195, SHIN + 0.02, 16).translate(
            0,
            -SHIN / 2,
            0,
          ),
          PANTS,
        ),
      ]),
      root,
    ),
    upperLength: THIGH,
    lowerLength: SHIN,
  });
  const leftArm = makeArm(1);
  const rightArm = makeArm(-1);
  const leftLeg = makeLeg();
  const rightLeg = makeLeg();
  const leftShoe = part(buildShoe(), root);
  const rightShoe = part(buildShoe(), root);
  const mug = part(buildMug(), torso);
  const laptop = part(buildLaptop(), root);

  // A long lens keeps the proportions toy-like
  const fov = 14;
  const distance = VIEW_HEIGHT / 2 / Math.tan(MathUtils.degToRad(fov / 2));
  const camera = new PerspectiveCamera(fov, VIEW_WIDTH / VIEW_HEIGHT, 1, 40);
  const middle = VIEW_HEIGHT / 2 - GROUND;
  camera.position.set(0, middle + distance * 0.09, distance);
  camera.lookAt(0, middle, 0);

  const rootPoint = new Vector3();
  const target = new Vector3();
  const pole = new Vector3();
  const tilt = new Quaternion();
  const SIDE = new Vector3(1, 0, 0);

  const placeLeg = (
    chain: Limb,
    shoe: Mesh,
    side: number,
    pelvisY: number,
    x: number,
    y: number,
    z: number,
    pitch: number,
  ) => {
    rootPoint.set(side * HIP_X, pelvisY, 0);
    target.set(x, y + ANKLE, z);
    solveLimb(chain, rootPoint, target, pole.set(side * 0.12, 0, 1));
    // The shoe follows the leg even when the target is out of reach
    shoe.position
      .copy(chain.lower.position)
      .addScaledVector(
        target.set(0, -1, 0).applyQuaternion(chain.lower.quaternion),
        SHIN,
      );
    shoe.quaternion.copy(tilt.setFromAxisAngle(SIDE, pitch));
  };

  const apply = (p: Pose, yaw: number) => {
    root.rotation.y = yaw;
    root.position.y = p.lift;
    pelvis.position.y = p.pelvis;
    pelvis.rotation.z = p.torsoZ * 0.5;
    torso.position.y = p.pelvis;
    torso.rotation.set(p.torsoX, p.torsoY, p.torsoZ);
    head.rotation.set(p.headX, p.headY, p.headZ);

    const isHappy = p.joy > 0.5;
    eyes.forEach(({ open, happy, at }, index) => {
      const lid = index === 1 ? 1 - p.wink : 1;
      open.visible = !isHappy;
      happy.visible = isHappy;
      open.position.set(at.x + p.lookX * 0.03, at.y + p.lookY * 0.025, at.z);
      open.scale.y = Math.max(0.08, p.eyes * lid);
    });
    for (const { mesh, at, side } of brows) {
      mesh.position.y = at.y + p.brows * 0.05 + side * p.browSkew * 0.04;
      mesh.rotation.z = -side * p.browTilt * 0.55;
    }
    const open = MathUtils.clamp(p.mouth, 0, 1);
    mouth.visible = open > 0.08;
    mouth.scale.set(0.8 + open * 0.2, open, 1);
    smile.visible = !mouth.visible;
    // The same curve upside down is a frown
    const curve = p.smile * 1.5;
    smile.scale.set(
      0.8 + Math.abs(p.smile) * 0.4,
      Math.abs(curve) < 0.15 ? 0.15 : curve,
      1,
    );

    for (const [chain, side, x, y, z] of [
      [leftArm, 1, p.leftX, p.leftY, p.leftZ],
      [rightArm, -1, p.rightX, p.rightY, p.rightZ],
    ] as const) {
      rootPoint.copy(SHOULDER);
      rootPoint.x *= side;
      target.set(x, y, z);
      // Elbows point out when the hand is up, and back when it hangs
      const raised = MathUtils.smoothstep(y, 0.2, 1);
      pole.set(side * (0.5 + raised), -0.5, -0.6 + raised * 0.5);
      solveLimb(chain, rootPoint, target, pole);
    }

    placeLeg(
      leftLeg,
      leftShoe,
      1,
      p.pelvis,
      p.footLX,
      p.footLY,
      p.footLZ,
      p.footLP,
    );
    placeLeg(
      rightLeg,
      rightShoe,
      -1,
      p.pelvis,
      p.footRX,
      p.footRY,
      p.footRZ,
      p.footRP,
    );

    mug.visible = p.mug > 0.02;
    if (mug.visible) {
      mug.position
        .copy(rightArm.lower.position)
        .addScaledVector(
          target.set(0, -1, 0).applyQuaternion(rightArm.lower.quaternion),
          FOREARM + 0.07,
        );
      mug.position.z += 0.09;
      mug.position.x += 0.05;
      mug.rotation.x = -p.sip * 0.75;
      mug.scale.setScalar(p.mug);
    }

    // Resting on his thighs, growing out of nothing when he gets it out
    laptop.visible = p.laptop > 0.02;
    if (laptop.visible) {
      laptop.position.set(0, p.pelvis + 0.2, 0.43 * (1 - p.laptop));
      laptop.scale.setScalar(p.laptop);
    }
  };

  const dispose = () => {
    scene.traverse((object) => {
      if (object instanceof Mesh) object.geometry.dispose();
    });
    material.dispose();
    print.material.map?.dispose();
    print.material.dispose();
  };

  return { scene, camera, apply, dispose };
}
