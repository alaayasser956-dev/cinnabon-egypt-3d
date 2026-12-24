import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

/*
  One Cinnabon, built from a single strip of dough.

  The strip is described by its arc length s. Anything already rolled (s < S) sits on an
  Archimedean spiral; anything still flat lies along +x. The spiral is moved rigidly so its
  open end always meets the flat part, which is exactly how a real roll travels up a sheet.

  Geometry space: the spiral lives in x/y and the width of the strip runs along z.
*/

const TAU = Math.PI * 2;
const TURNS = 4.15;
const R0 = 0.05;
const PITCH = 0.172;
const A = PITCH / TAU;
const TH_MAX = TURNS * TAU;
const arc = (t) => R0 * t + (A * t * t) / 2;
export const LENGTH = arc(TH_MAX);
const thetaAt = (s) => (-R0 + Math.sqrt(R0 * R0 + 2 * A * s)) / A;
const tangentAngle = (t) => Math.atan2(A * Math.sin(t) + (R0 + A * t) * Math.cos(t), A * Math.cos(t) - (R0 + A * t) * Math.sin(t));
const ANG_END = tangentAngle(TH_MAX);

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const lerp = (a, b, t) => a + (b - a) * t;
const spow = (v, e) => Math.sign(v) * Math.pow(Math.abs(v), e);

const hash = (x, y) => { const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return n - Math.floor(n); };
export function noise(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  return lerp(lerp(hash(xi, yi), hash(xi + 1, yi), u), lerp(hash(xi, yi + 1), hash(xi + 1, yi + 1), u), v);
}

export const growth = (bake) => 1 + 0.34 * bake;
const halfHeight = (bake) => lerp(0.29, 0.37, bake);
export const HALF_HEIGHT = halfHeight(1);
export const RADIUS = growth(1) * (R0 + A * TH_MAX) + 0.13;

const RAW = [0.86, 0.68, 0.42];
const GOLD = [0.66, 0.29, 0.065];
const CRUST = [0.27, 0.075, 0.014];
const PALE = [0.84, 0.5, 0.19];

/* ---------- strip (dough and filling share the same sweep) ---------- */

class Strip {
  constructor(segs, prof, kind) {
    this.segs = segs; this.prof = prof; this.kind = kind;
    const n = (segs + 1) * (prof + 1);
    const g = (this.geometry = new THREE.BufferGeometry());
    this.pos = new Float32Array(n * 3); this.nor = new Float32Array(n * 3); this.col = new Float32Array(n * 3);
    const uv = new Float32Array(n * 2);
    const idx = [];
    for (let i = 0; i <= segs; i++) for (let j = 0; j <= prof; j++) {
      const k = i * (prof + 1) + j, psi = (j / prof) * TAU;
      uv[k * 2] = (i / segs) * LENGTH * 0.8;
      uv[k * 2 + 1] = kind === 'fill' ? spow(Math.sin(psi), 0.5) * 0.24 : (j / prof) * 0.75;
      if (i < segs && j < prof) { const a = k, b = k + prof + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
    }
    g.setIndex(idx);
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('normal', new THREE.BufferAttribute(this.nor, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('color', new THREE.BufferAttribute(this.col, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  }

  update(S, bake) {
    const { segs, prof, pos, nor, col, kind } = this;
    const fill = kind === 'fill';
    const grow = growth(bake), pitch = PITCH * grow, hh = halfHeight(bake);
    const rolled = S * LENGTH, tS = thetaAt(rolled), rot = -tangentAngle(tS);
    const cr = Math.cos(rot), sr = Math.sin(rot), rS = grow * (R0 + A * tS);
    // where the spiral's own centre lands once its open end touches the sheet
    const ex = rS * Math.cos(tS), ey = rS * Math.sin(tS);
    const cx = rolled - (ex * cr - ey * sr), cy = -(ex * sr + ey * cr);
    const keep = 1 - smooth(0, 1, S);
    const ox = lerp(cx, LENGTH * 0.46, keep), oy = cy * smooth(0, 1, S);
    this.oy = oy;
    const e = 2 / lerp(4.6, 2.7, bake);
    const Rout = RADIUS;
    for (let i = 0; i <= segs; i++) {
      const s = (i / segs) * LENGTH;
      let px, py, ux, uy, r;
      if (s < rolled) {
        const t = thetaAt(s); r = grow * (R0 + A * t);
        const x = r * Math.cos(t), y = r * Math.sin(t);
        px = x * cr - y * sr + cx; py = x * sr + y * cr + cy;
        const ta = tangentAngle(t) + rot; ux = Math.cos(ta); uy = Math.sin(ta);
      } else { px = s; py = 0; ux = 1; uy = 0; r = Rout; }
      px -= ox; py -= oy;
      const u = i / segs, nx = -uy, ny = ux; // n points towards the centre of the roll
      // the loose end is pressed into the side; no layer is a perfect circle
      const tuck = smooth(0.95, 1, u) * smooth(0.9, 1, S) * pitch * 0.42 + bake * 0.05 * (noise(s * 0.9, 21) - 0.5);
      px += nx * tuck; py += ny * tuck;
      const cap = Math.sqrt(clamp(Math.min(u / 0.012, (1 - u) / 0.05), 0.02, 1));
      const wob = noise(s * 1.7, 3.1) - 0.5, wob2 = noise(s * 4.3, 9.7) - 0.5;
      const dome = 1 + bake * (0.2 * (1 - Math.pow(Math.min(r / Rout, 1), 2)) + 0.1 * wob);
      const ht = fill ? (0.018 + 0.016 * wob2 + 0.026 * bake) * grow * cap : pitch * lerp(0.5, 0.6, bake) * (1 + 0.1 * wob2) * cap;
      const zh = fill ? hh * dome * lerp(0.86, 0.9 + 0.14 * wob2, bake) : hh * dome * (0.75 + 0.25 * cap);
      const off = fill ? pitch * 0.49 : 0;
      for (let j = 0; j <= prof; j++) {
        const k = (i * (prof + 1) + j) * 3, psi = (j / prof) * TAU;
        const c = Math.cos(psi), si = Math.sin(psi);
        const n = ht * spow(c, e) + off, z = zh * spow(si, e);
        // settle the base so the roll sits flat
        pos[k] = px + nx * n; pos[k + 1] = py + ny * n; pos[k + 2] = z < 0 ? Math.max(z, -hh * 0.94) : z;
        let gn = spow(c, 2 - e) / ht, gz = spow(si, 2 - e) / zh; const gl = Math.hypot(gn, gz) || 1; gn /= gl; gz /= gl;
        nor[k] = nx * gn; nor[k + 1] = ny * gn; nor[k + 2] = gz;
        if (fill) { const d = 0.75 + 0.5 * noise(s * 9, z * 14); col[k] = d; col[k + 1] = d; col[k + 2] = d; continue; }
        const zz = z / zh, blot = noise(s * 3.1, zz * 2 + 5) - 0.5;
        const fleck = noise(s * 17, zz * 9) - 0.5;
        const crest = smooth(0.2, 1.05, zz + blot * 0.6 + fleck * 0.22), low = smooth(-0.35, -0.95, zz + blot * 0.3);
        for (let q = 0; q < 3; q++) {
          let b = lerp(GOLD[q], CRUST[q], crest * 0.92);
          b = lerp(b, PALE[q], (1 - crest) * (1 - low) * 0.55);
          b = lerp(b, CRUST[q], low * 0.5);
          col[k + q] = lerp(RAW[q] * (0.97 + blot * 0.06), b, smooth(0, 1, bake));
        }
      }
    }
    const g = this.geometry;
    g.attributes.position.needsUpdate = g.attributes.normal.needsUpdate = g.attributes.color.needsUpdate = true;
    g.computeBoundingSphere();
  }
}

/* ---------- frosting ---------- */

const rng = (seed) => () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
const DRIPS = (() => {
  const r = rng(77), out = [];
  for (let i = 0; i < 13; i++) out.push({ a: (i / 13) * TAU + (r() - 0.5) * 0.34, w: 0.085 + r() * 0.09, l: 0.12 + r() * r() * 0.5 });
  return out;
})();
const wrap = (a) => { a = (a + Math.PI) % TAU; if (a < 0) a += TAU; return a - Math.PI; };
const dripAt = (phi) => {
  let d = 0.035 + 0.05 * noise(Math.cos(phi) * 2 + 7, Math.sin(phi) * 2 + 3);
  for (const k of DRIPS) { const x = wrap(phi - k.a) / k.w; d = Math.max(d, k.l * Math.exp(-x * x * x * x * 0.8 - x * x * 0.35)); }
  return d;
};
const G1 = growth(1);
const outerAt = (phi) => {
  const back = (((TH_MAX - (phi + ANG_END)) % TAU) + TAU) % TAU; // 0 at the open end
  const step = back / TAU;
  const s = 1 - smooth(0.86, 1, step);
  return G1 * (R0 + A * (TH_MAX - TAU * step * s)) + 0.155;
};
const RC = 0.125;
const zTop = (rho) => HALF_HEIGHT * (1 + 0.2 * (1 - Math.pow(Math.min(rho / RADIUS, 1), 2))) - 0.02;

/* a point on the frosted surface: phi around, t = distance travelled out from the centre */
export function surface(phi, t, lift, out) {
  const Rm = outerAt(phi), flat = Rm - RC, bend = RC * Math.PI * 0.5;
  let rho, z, nr, nz; out.g = 1;
  if (t < flat) {
    rho = t;
    const phase = (rho / G1 - R0) / PITCH - (phi + ANG_END) / TAU;
    const g = Math.cos(phase * TAU) * smooth(0.02, 0.22, rho) * (1 - smooth(flat - 0.12, flat, rho) * 0.6);
    z = zTop(rho) + 0.05 * g * (0.55 + 0.9 * noise(Math.cos(phi) * 1.6 + 30, Math.sin(phi) * 1.6 + rho * 2)) + 0.05 * (noise(Math.cos(phi) * rho * 3.2 + 11, Math.sin(phi) * rho * 3.2 + 4) - 0.5);
    nr = 0; nz = 1; out.g = g;
  } else if (t < flat + bend) {
    const a = (t - flat) / RC;
    rho = flat + RC * Math.sin(a); z = zTop(flat) - RC * (1 - Math.cos(a)); nr = Math.sin(a); nz = Math.cos(a);
  } else { rho = Rm; z = zTop(flat) - RC - (t - flat - bend); nr = 1; nz = 0; }
  rho += nr * lift; z += nz * lift;
  out.set(rho * Math.cos(phi), rho * Math.sin(phi), z);
  out.nr = nr; out.nz = nz;
  return out;
}
const pathLength = (phi) => outerAt(phi) - RC + RC * Math.PI * 0.5 + dripAt(phi);

class Frosting {
  constructor(nphi, nv) {
    this.nphi = nphi; this.nv = nv;
    const n = (nphi + 1) * (nv + 1), idx = [];
    const g = (this.geometry = new THREE.BufferGeometry());
    this.pos = new Float32Array(n * 3); this.col = new Float32Array(n * 3).fill(1);
    const uv = new Float32Array(n * 2);
    for (let i = 0; i <= nphi; i++) for (let j = 0; j <= nv; j++) {
      const k = i * (nv + 1) + j; uv[k * 2] = (i / nphi) * 2; uv[k * 2 + 1] = j / nv;
      if (i < nphi && j < nv) { const b = k + nv + 1; idx.push(k, k + 1, b, b, k + 1, b + 1); }
    }
    g.setIndex(idx);
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.BufferAttribute(this.col, 3));
    this.phis = Array.from({ length: nphi + 1 }, (_, i) => { const p = (i / nphi) * TAU; return { p, len: pathLength(p), d: dripAt(p), wob: noise(Math.cos(p) * 1.8 + 5, Math.sin(p) * 1.8 + 5) }; });
    this.mean = this.phis.reduce((a, q) => a + q.len - q.d, 0) / nphi;
    this.phis[nphi] = { ...this.phis[0], p: TAU };
  }

  update(f) {
    const { nphi, nv, pos } = this, v3 = new THREE.Vector3();
    const reach = Math.pow(f, 0.62), thick = 0.085 * smooth(0, 0.35, f) + 0.001;
    for (let i = 0; i <= nphi; i++) {
      const { p, len, d, wob } = this.phis[i];
      // slow drips arrive after the pool has spread
      const L = lerp(this.mean * reach * (0.78 + 0.44 * wob), len, smooth(0.45, 1, f));
      for (let j = 0; j <= nv; j++) {
        const v = Math.pow(j / nv, 0.85);
        const edge = Math.pow(Math.max(0, 1 - Math.pow(v, 9)), 0.5);
        const bead = 0.035 * Math.exp(-Math.pow((v - 0.93) / 0.05, 2)) * smooth(0.1, 0.45, d) * f;
        surface(p, L * v, (thick * lerp(1, 0.6, smooth(0.6, 0.9, v)) + bead) * edge - 0.02 * (1 - edge), v3);
        const k = (i * (nv + 1) + j) * 3; pos[k] = v3.x; pos[k + 1] = v3.y; pos[k + 2] = v3.z;
        // light warms and falls off in the grooves
        const sh = (1 - v3.g) * 0.5 * smooth(0, 0.12, v); this.col[k] = 1 - 0.07 * sh; this.col[k + 1] = 1 - 0.2 * sh; this.col[k + 2] = 1 - 0.4 * sh;
      }
    }
    const g = this.geometry;
    g.attributes.position.needsUpdate = g.attributes.color.needsUpdate = true;
    g.computeVertexNormals();
    // close the seam and the pole
    const N = g.attributes.normal, w = nv + 1; let ax = 0, ay = 0, az = 0;
    for (let j = 0; j <= nv; j++) {
      const a = j, b = nphi * w + j, x = N.getX(a) + N.getX(b), y = N.getY(a) + N.getY(b), z = N.getZ(a) + N.getZ(b), l = Math.hypot(x, y, z) || 1;
      N.setXYZ(a, x / l, y / l, z / l); N.setXYZ(b, x / l, y / l, z / l);
    }
    for (let i = 0; i <= nphi; i++) { ax += N.getX(i * w); ay += N.getY(i * w); az += N.getZ(i * w); }
    const l = Math.hypot(ax, ay, az) || 1; for (let i = 0; i <= nphi; i++) N.setXYZ(i * w, ax / l, ay / l, az / l);
    g.computeBoundingSphere();
  }
}

/* ---------- chocolate syrup ---------- */

function drizzleGeometry(tubular, radial) {
  const pts = [], v = new THREE.Vector3(), rows = 8;
  const put = (x, y) => {
    const phi = Math.atan2(y, x), rho = Math.hypot(x, y);
    const max = pathLength(phi) - 0.1;
    const at = Math.min(rho, max); surface(phi, at, lerp(0.09, 0.062, smooth(0.55, 0.95, at / pathLength(phi))), v); pts.push(v.clone());
  };
  for (let i = 0; i <= rows; i++) {
    const y0 = lerp(-0.82, 0.82, i / rows), y1 = lerp(-0.82, 0.82, Math.min(1, (i + 0.8) / rows));
    const dir = i % 2 ? -1 : 1, half = Math.sqrt(Math.max(0, 1.28 - y0 * y0)) * (0.98 + 0.1 * hash(i, 4));
    const steps = 34;
    for (let k = 0; k <= steps; k++) {
      const q = k / steps, x = dir * lerp(-half, half, q), y = lerp(y0, y1, q) + 0.035 * Math.sin(q * 7 + i * 2);
      put(x * 0.92 + y * 0.38, y * 0.92 - x * 0.38);
    }
  }
  const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal');
  const g = new THREE.TubeGeometry(curve, tubular, 0.0235, radial, false);
  // syrup thickens and thins as the hand moves
  const p = g.attributes.position, c = new THREE.Vector3(), q = new THREE.Vector3();
  for (let i = 0; i <= tubular; i++) {
    curve.getPointAt(i / tubular, c); const k = 0.7 + 0.75 * noise(i * 0.09, 1.3);
    for (let j = 0; j <= radial; j++) { const id = i * (radial + 1) + j; q.fromBufferAttribute(p, id).sub(c).multiplyScalar(k).add(c); p.setXYZ(id, q.x, q.y, q.z); }
  }
  g.computeVertexNormals();
  return g;
}

/* ---------- pecans ---------- */

function pecanGeometry(detail) {
  const g = new THREE.SphereGeometry(1, detail * 2, detail), p = g.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const groove = Math.exp(-Math.pow(v.y / 0.16, 2)) * (v.z > 0 ? 0.42 : 0);
    const ridge = 1 + 0.07 * Math.sin(v.y * 13 + v.x * 3) + 0.06 * (noise(v.x * 5 + 9, v.y * 5) - 0.5);
    p.setXYZ(i, v.x * (1 - 0.12 * v.y * v.y) * ridge, v.y * 0.6 * ridge, (v.z > 0 ? v.z * 0.5 * (1 - groove) : v.z * 0.16) * ridge);
  }
  g.computeVertexNormals();
  return g;
}
export const PECANS = (() => {
  const r = rng(4021), out = [], v = new THREE.Vector3();
  let guard = 0;
  while (out.length < 21 && guard++ < 900) {
    const phi = r() * TAU, t = Math.sqrt(r()) * 0.86, size = 0.1 + r() * 0.055;
    surface(phi, t, 0.088 + size * 0.1, v);
    if (out.some((o) => o.p.distanceTo(v) < (o.s + size) * 0.92)) continue;
    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler((r() - 0.5) * 0.9, (r() - 0.5) * 0.9, r() * TAU));
    out.push({ p: v.clone(), q, s: size, d: r() });
  }
  return out;
})();

/* ---------- the assembled roll ---------- */

export class Roll {
  constructor(q) {
    this.dough = new Strip(q.segs, q.prof, 'dough');
    this.fill = new Strip(q.segs, Math.max(8, q.prof - 8), 'fill');
    this.frosting = new Frosting(q.phi, q.v);
    this.drizzle = drizzleGeometry(q.tube, q.radial);
    this.pecan = pecanGeometry(q.pecan);
    this.update(1, 1); this.frosting.update(1);
  }
  update(S, bake) { this.dough.update(S, bake); this.fill.update(S, bake); this.oy = this.dough.oy; }
  mergedPecans() {
    const m = new THREE.Matrix4();
    return mergeGeometries(PECANS.map((n) => this.pecan.clone().applyMatrix4(m.compose(n.p, n.q, new THREE.Vector3(n.s, n.s, n.s)))));
  }
}
