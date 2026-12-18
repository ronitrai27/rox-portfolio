/**
 * Small isometric illustrations for the chat's starter questions, drawn from
 * boxes so they share one light direction and one palette.
 */

type Vec = [number, number, number];
type Shade = readonly [top: string, left: string, right: string];

const LIME: Shade = ["#d4f25a", "#b4d929", "#93b519"];
const DARK: Shade = ["#2f5a43", "#1f4331", "#143024"];
const PAPER: Shade = ["#ffffff", "#eceee8", "#d9ddd4"];
const MIST: Shade = ["#f1f3ee", "#dfe3da", "#cbd1c5"];

const COS = Math.cos(Math.PI / 6);

/** World (x right-down, y left-down, z up) to screen. */
function project([x, y, z]: Vec) {
  return `${((x - y) * COS).toFixed(2)},${((x + y) * 0.5 - z).toFixed(2)}`;
}

const points = (list: Vec[]) => list.map(project).join(" ");

function Box({
  at: [x, y, z],
  size: [w, d, h],
  shade,
}: {
  at: Vec;
  size: Vec;
  shade: Shade;
}) {
  const t = z + h;
  return (
    <g strokeLinejoin="round">
      <polygon
        points={points([
          [x, y + d, z],
          [x + w, y + d, z],
          [x + w, y + d, t],
          [x, y + d, t],
        ])}
        fill={shade[1]}
      />
      <polygon
        points={points([
          [x + w, y, z],
          [x + w, y + d, z],
          [x + w, y + d, t],
          [x + w, y, t],
        ])}
        fill={shade[2]}
      />
      <polygon
        points={points([
          [x, y, t],
          [x + w, y, t],
          [x + w, y + d, t],
          [x, y + d, t],
        ])}
        fill={shade[0]}
      />
    </g>
  );
}

/** A circle lying in a plane, as a polygon. */
function Disc({
  center: [cx, cy, cz],
  radius,
  plane,
  fill,
}: {
  center: Vec;
  radius: number;
  plane: "top" | "front";
  fill: string;
}) {
  const ring: Vec[] = [];
  for (let i = 0; i < 20; i++) {
    const a = (i / 20) * Math.PI * 2;
    const u = Math.cos(a) * radius;
    const v = Math.sin(a) * radius;
    ring.push(plane === "top" ? [cx + u, cy + v, cz] : [cx + u, cy, cz + v]);
  }
  return <polygon points={points(ring)} fill={fill} />;
}

/** A line on the front (y = const) face. */
function Rule({
  y,
  z,
  from,
  to,
  color,
  width = 2.2,
}: {
  y: number;
  z: number;
  from: number;
  to: number;
  color: string;
  width?: number;
}) {
  const [x1, y1] = project([from, y, z]).split(",");
  const [x2, y2] = project([to, y, z]).split(",");
  return (
    <line
      x1={x1}
      y1={y1}
      x2={x2}
      y2={y2}
      stroke={color}
      strokeWidth={width}
      strokeLinecap="round"
    />
  );
}

const Shadow = ({ r = 26 }: { r?: number }) => (
  <Disc center={[0, 0, 0]} radius={r} plane="top" fill="rgba(20,48,36,0.08)" />
);

function Art({
  viewBox,
  children,
}: {
  viewBox: string;
  children: React.ReactNode;
}) {
  return (
    <svg
      viewBox={viewBox}
      aria-hidden="true"
      className="h-full w-auto overflow-visible transition-transform duration-300 ease-out group-hover:-translate-y-1"
    >
      {children}
    </svg>
  );
}

/** A profile card standing on a plinth. */
export function ProfileArt() {
  return (
    <Art viewBox="-46 -50 92 80">
      <Shadow r={30} />
      <Box at={[-22, -22, 0]} size={[44, 44, 6]} shade={MIST} />
      <Box at={[-14, 0, 6]} size={[28, 4, 36]} shade={PAPER} />
      <Disc center={[0, 4, 31]} radius={6} plane="front" fill={LIME[1]} />
      <Disc center={[0, 4, 14]} radius={10} plane="front" fill={DARK[1]} />
      <Box at={[12, -18, 20]} size={[8, 8, 8]} shade={LIME} />
    </Art>
  );
}

/** A little city of blocks: things he shipped. */
export function ProjectsArt() {
  return (
    <Art viewBox="-50 -50 100 82">
      <Shadow r={34} />
      <Box at={[-26, -26, 0]} size={[52, 52, 4]} shade={MIST} />
      <Box at={[-21, -21, 4]} size={[16, 16, 30]} shade={DARK} />
      <Box at={[1, -21, 4]} size={[18, 14, 16]} shade={LIME} />
      <Box at={[-21, 1, 4]} size={[14, 18, 12]} shade={PAPER} />
      <Box at={[3, 3, 4]} size={[16, 16, 22]} shade={PAPER} />
      <Rule y={19} z={20} from={6} to={16} color={LIME[2]} />
      <Rule y={19} z={14} from={6} to={16} color={MIST[2]} />
      <Box at={[-17, -17, 34]} size={[8, 8, 8]} shade={LIME} />
    </Art>
  );
}

/** Three layers of a stack. */
export function StackArt() {
  return (
    <Art viewBox="-46 -54 92 82">
      <Shadow r={30} />
      <Box at={[-21, -21, 0]} size={[42, 42, 7]} shade={DARK} />
      <Box at={[-21, -21, 14]} size={[42, 42, 7]} shade={PAPER} />
      <Box at={[-21, -21, 28]} size={[42, 42, 7]} shade={LIME} />
      <Box at={[-8, -8, 35]} size={[16, 16, 5]} shade={DARK} />
    </Art>
  );
}

/** An envelope with the resume lifting out of it. */
export function ResumeArt() {
  return (
    <Art viewBox="-46 -58 92 86">
      <Shadow r={28} />
      <Box at={[-24, -16, 0]} size={[48, 32, 7]} shade={PAPER} />
      <polygon
        points={points([
          [-24, -16, 7],
          [24, -16, 7],
          [0, 6, 7],
        ])}
        fill={LIME[0]}
      />
      <Box at={[-13, -6, 16]} size={[26, 3, 34]} shade={PAPER} />
      <Rule y={-3} z={43} from={-8} to={6} color={LIME[2]} width={3} />
      <Rule y={-3} z={36} from={-8} to={8} color={MIST[2]} />
      <Rule y={-3} z={30} from={-8} to={8} color={MIST[2]} />
      <Rule y={-3} z={24} from={-8} to={3} color={MIST[2]} />
    </Art>
  );
}

/** A speech bubble with a message waiting in it. */
export function MessageArt() {
  return (
    <Art viewBox="-46 -56 92 84">
      <Shadow r={24} />
      <polygon
        points={points([
          [-12, 6, 15],
          [-3, 6, 15],
          [-15, 6, 5],
        ])}
        fill={DARK[1]}
      />
      <Box at={[-20, -12, 15]} size={[40, 18, 26]} shade={DARK} />
      <Disc center={[-9, 6, 28]} radius={3} plane="front" fill={LIME[0]} />
      <Disc center={[1, 6, 28]} radius={3} plane="front" fill={LIME[0]} />
      <Disc center={[11, 6, 28]} radius={3} plane="front" fill={LIME[0]} />
      <Box at={[16, -22, 40]} size={[8, 8, 8]} shade={LIME} />
    </Art>
  );
}
