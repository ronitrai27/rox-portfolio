import {
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  DynamicDrawUsage,
  NearestFilter,
  NormalBlending,
  OrthographicCamera,
  Points,
  Scene,
  ShaderMaterial,
  Vector2,
  Vector4,
  WebGLRenderer,
} from "three";

/**
 * Renders a cut-out photo as a grid of square tiles. At rest every tile sits on
 * whole device pixels and shows its own slice of the photo, so the portrait is
 * identical to the original image. Tiles near the pointer are flung away and
 * sprung back home.
 */

/** Width (in CSS px) of the portrait at the hero design size (824px tall screen). */
const DESIGN_WIDTH = 646;
/** Tiles across the portrait. More = finer pixels, but a heavier simulation. */
const COLUMNS = 230;
const MAX_DPR = 2;
/** Pointer radius and push, in design px. */
const RADIUS = 92;
const PUSH = 5200;

const VERTEX = /* glsl */ `
  attribute vec2 aOffset;
  attribute vec4 aRand;
  uniform vec2 uRes;
  uniform vec4 uImg;
  uniform float uCell;
  uniform float uScale;
  uniform float uAssemble;
  uniform float uDissolve;
  varying vec2 vTile;
  varying float vAlpha;
  varying float vTint;

  void main() {
    vec2 home = position.xy;
    vec2 unit = (home - uImg.xy) / uImg.zw;
    vec2 offset = aOffset;

    // Entrance: tiles swirl in, bottom of the portrait first.
    float delay = (1.0 - unit.y) * 0.4 + aRand.x * 0.2;
    float t = clamp((uAssemble - delay) / 0.4, 0.0, 1.0);
    float away = pow(1.0 - t, 3.0);
    float angle = aRand.y * 6.2832 + away * 2.5;
    offset += (vec2(cos(angle), sin(angle)) * (90.0 + aRand.z * 380.0)
      + vec2(0.0, 160.0)) * away * uScale;
    vAlpha = smoothstep(0.0, 0.5, t);

    // Scroll: tiles drift off to the upper right.
    float gone = clamp((uDissolve - 0.08 - aRand.w * 0.35 - (1.0 - unit.x) * 0.2) / 0.37, 0.0, 1.0);
    gone *= gone;
    offset += vec2(0.5 + aRand.y, -0.3 - aRand.z) * gone * 320.0 * uScale;
    vAlpha *= 1.0 - gone;

    float moved = clamp(length(offset) / (46.0 * uScale), 0.0, 1.0);
    vTint = step(0.84, aRand.w) * moved;
    vTile = home - uImg.xy - uCell * 0.5;

    vec2 clip = (home + offset) / uRes * 2.0 - 1.0;
    gl_Position = vec4(clip.x, -clip.y, 0.0, 1.0);
    gl_PointSize = uCell * mix(1.0, 0.5 + aRand.z * 0.9, moved);
  }
`;

const FRAGMENT = /* glsl */ `
  uniform sampler2D uMap;
  uniform vec4 uImg;
  uniform float uCell;
  varying vec2 vTile;
  varying float vAlpha;
  varying float vTint;

  void main() {
    vec4 color = texture2D(uMap, (vTile + gl_PointCoord * uCell) / uImg.zw);
    color.rgb = mix(color.rgb, vec3(0.773, 0.922, 0.208) * color.a, vTint);
    gl_FragColor = color * vAlpha;
  }
`;

export interface PixelPortraitEngine {
  /** Position in viewport (client) coordinates, or null once it has left. */
  setPointer(point: { x: number; y: number } | null): void;
  /** 0 = scattered and invisible, 1 = fully assembled. */
  setAssemble(value: number): void;
  /** 0 = intact, 1 = blown away. */
  setDissolve(value: number): void;
  /** Re-reads the layout; call when the container size changes. */
  layout(): void;
  dispose(): void;
}

export function createPixelPortrait(
  container: HTMLElement,
  box: HTMLElement,
  image: HTMLImageElement,
): PixelPortraitEngine {
  const renderer = new WebGLRenderer({
    alpha: true,
    antialias: false,
    depth: false,
    stencil: false,
  });
  const canvas = renderer.domElement;
  canvas.setAttribute("aria-hidden", "true");
  canvas.style.cssText = "position:absolute;left:0;top:0;pointer-events:none";
  container.appendChild(canvas);

  const uniforms = {
    uRes: { value: new Vector2(1, 1) },
    uImg: { value: new Vector4(0, 0, 1, 1) },
    uMap: { value: null as CanvasTexture | null },
    uCell: { value: 1 },
    uScale: { value: 1 },
    uAssemble: { value: 0 },
    uDissolve: { value: 0 },
  };
  const material = new ShaderMaterial({
    uniforms,
    vertexShader: VERTEX,
    fragmentShader: FRAGMENT,
    transparent: true,
    premultipliedAlpha: true,
    blending: NormalBlending,
    depthTest: false,
    depthWrite: false,
  });
  const scene = new Scene();
  const camera = new OrthographicCamera();
  const points = new Points(new BufferGeometry(), material);
  points.frustumCulled = false;
  scene.add(points);

  let dpr = 1;
  let scale = 1;
  let count = 0;
  let home = new Float32Array(0);
  let rand = new Float32Array(0);
  let offset = new Float32Array(0);
  let velocity = new Float32Array(0);
  let offsetAttribute = new BufferAttribute(offset, 2);

  let pointer: { x: number; y: number } | null = null;
  let previous: { x: number; y: number } | null = null;
  let frame = 0;
  let lastTime = 0;

  function layout() {
    const width = container.clientWidth;
    const height = container.clientHeight;
    if (!width || !height || !image.naturalWidth) return;

    dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR);
    const resX = Math.round(width * dpr);
    const resY = Math.round(height * dpr);
    renderer.setSize(resX, resY, false);
    canvas.style.width = `${resX / dpr}px`;
    canvas.style.height = `${resY / dpr}px`;

    // Same placement as `object-contain object-bottom` inside the box.
    const aspect = image.naturalWidth / image.naturalHeight;
    const imgW = Math.round(
      Math.min(box.offsetWidth, box.offsetHeight * aspect) * dpr,
    );
    const imgH = Math.round(imgW / aspect);
    const outer = container.getBoundingClientRect();
    const inner = box.getBoundingClientRect();
    const centerX = (inner.left + inner.width / 2 - outer.left) * dpr;
    const bottom = Math.round((inner.bottom - outer.top) * dpr);

    const cell = Math.max(2, Math.round(imgW / COLUMNS));
    const cols = Math.ceil(imgW / cell);
    const rows = Math.ceil(imgH / cell);
    const originX = Math.round(centerX - imgW / 2);
    const originY = bottom - rows * cell;
    scale = imgW / DESIGN_WIDTH;

    // Pre-scale the photo to device pixels so tiles map 1:1 onto the screen.
    const source = document.createElement("canvas");
    source.width = cols * cell;
    source.height = rows * cell;
    const context = source.getContext("2d");
    if (!context) return;
    context.imageSmoothingQuality = "high";
    context.drawImage(image, 0, rows * cell - imgH, imgW, imgH);
    const pixels = context.getImageData(0, 0, source.width, source.height).data;

    const homes: number[] = [];
    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < cols; col++) {
        let visible = false;
        for (let y = 0; y < cell && !visible; y++) {
          const line = (row * cell + y) * source.width + col * cell;
          for (let x = 0; x < cell; x++) {
            if (pixels[(line + x) * 4 + 3] > 4) {
              visible = true;
              break;
            }
          }
        }
        if (visible) {
          homes.push(
            originX + (col + 0.5) * cell,
            originY + (row + 0.5) * cell,
            0,
          );
        }
      }
    }

    count = homes.length / 3;
    home = new Float32Array(homes);
    rand = new Float32Array(count * 4);
    for (let i = 0; i < rand.length; i++) rand[i] = Math.random();
    offset = new Float32Array(count * 2);
    velocity = new Float32Array(count * 2);
    offsetAttribute = new BufferAttribute(offset, 2);
    offsetAttribute.setUsage(DynamicDrawUsage);

    const geometry = new BufferGeometry();
    geometry.setAttribute("position", new BufferAttribute(home, 3));
    geometry.setAttribute("aRand", new BufferAttribute(rand, 4));
    geometry.setAttribute("aOffset", offsetAttribute);
    points.geometry.dispose();
    points.geometry = geometry;

    const texture = new CanvasTexture(source);
    texture.flipY = false;
    texture.premultiplyAlpha = true;
    texture.generateMipmaps = false;
    texture.minFilter = NearestFilter;
    texture.magFilter = NearestFilter;
    uniforms.uMap.value?.dispose();
    uniforms.uMap.value = texture;
    uniforms.uRes.value.set(resX, resY);
    uniforms.uImg.value.set(originX, originY, cols * cell, rows * cell);
    uniforms.uCell.value = cell;
    uniforms.uScale.value = scale;

    // Resizing clears the canvas, so repaint before the browser does.
    renderer.render(scene, camera);
    wake();
  }

  /** Advances the springs; returns true while anything is still moving. */
  function step(dt: number, time: number) {
    let moving = false;
    const from = previous ?? pointer;
    const segX = pointer && from ? pointer.x - from.x : 0;
    const segY = pointer && from ? pointer.y - from.y : 0;
    const segLengthSq = segX * segX + segY * segY;
    const limit = 1400 * scale;
    const sweepX = Math.max(-limit, Math.min(limit, segX / dt));
    const sweepY = Math.max(-limit, Math.min(limit, segY / dt));
    const rest = 0.06;

    for (let i = 0; i < count; i++) {
      const i2 = i * 2;
      const i4 = i * 4;
      const r0 = rand[i4];
      const r1 = rand[i4 + 1];
      const r2 = rand[i4 + 2];
      let ox = offset[i2];
      let oy = offset[i2 + 1];
      let vx = velocity[i2];
      let vy = velocity[i2 + 1];
      let pushed = false;

      const stiffness = 26 + r0 * 44;
      const damping = 2 * Math.sqrt(stiffness) * (0.5 + r1 * 0.35);
      let ax = -stiffness * ox - damping * vx;
      let ay = -stiffness * oy - damping * vy;

      if (pointer && from) {
        // Distance to the path travelled this frame, so fast flicks don't skip.
        const hx = home[i * 3];
        const hy = home[i * 3 + 1];
        let along = 0;
        if (segLengthSq > 0) {
          along = ((hx - from.x) * segX + (hy - from.y) * segY) / segLengthSq;
          along = Math.max(0, Math.min(1, along));
        }
        const dx = hx - (from.x + segX * along);
        const dy = hy - (from.y + segY * along);
        const reach = RADIUS * scale * (0.55 + r2 * 0.6);
        const distSq = dx * dx + dy * dy;
        if (distSq < reach * reach) {
          const dist = Math.sqrt(distSq) || 1;
          const strength = 1 - dist / reach;
          const wander = r1 * 6.2832 + Math.sin(time * 1.6 + r0 * 20) * 0.7;
          const force = PUSH * scale * strength * (0.35 + r2);
          ax += (dx / dist + Math.cos(wander)) * force;
          ay += (dy / dist + Math.sin(wander)) * force;
          vx += sweepX * strength * r0 * 0.22;
          vy += sweepY * strength * r0 * 0.22;
          pushed = true;
        }
      }

      vx += ax * dt;
      vy += ay * dt;
      ox += vx * dt;
      oy += vy * dt;

      if (
        !pushed &&
        Math.abs(ox) < rest &&
        Math.abs(oy) < rest &&
        Math.abs(vx) < 2 &&
        Math.abs(vy) < 2
      ) {
        // Snap home exactly, otherwise hairline gaps show between tiles.
        ox = oy = vx = vy = 0;
      } else {
        moving = true;
      }
      offset[i2] = ox;
      offset[i2 + 1] = oy;
      velocity[i2] = vx;
      velocity[i2 + 1] = vy;
    }
    previous = pointer;
    return moving;
  }

  function tick(now: number) {
    frame = 0;
    const dt = Math.min(Math.max((now - lastTime) / 1000, 1 / 240), 1 / 30);
    lastTime = now;
    const moving = step(dt, now / 1000);
    offsetAttribute.needsUpdate = true;
    renderer.render(scene, camera);
    // Nothing to draw once the portrait has fully dissolved behind the overlay.
    if (moving && uniforms.uDissolve.value < 1) {
      frame = requestAnimationFrame(tick);
    }
  }

  function wake() {
    if (frame) return;
    lastTime = performance.now();
    frame = requestAnimationFrame(tick);
  }

  layout();

  return {
    setPointer(point) {
      if (!point) {
        pointer = previous = null;
        return;
      }
      const rect = container.getBoundingClientRect();
      pointer = {
        x: (point.x - rect.left) * dpr,
        y: (point.y - rect.top) * dpr,
      };
      wake();
    },
    setAssemble(value) {
      uniforms.uAssemble.value = value;
      wake();
    },
    setDissolve(value) {
      uniforms.uDissolve.value = value;
      wake();
    },
    layout,
    dispose() {
      cancelAnimationFrame(frame);
      points.geometry.dispose();
      uniforms.uMap.value?.dispose();
      material.dispose();
      renderer.dispose();
      // Release the GPU context now; browsers cap live WebGL contexts (~16) and
      // un-released ones from remounts/HMR get the page blocked from making more.
      renderer.forceContextLoss();
      canvas.remove();
    },
  };
}
