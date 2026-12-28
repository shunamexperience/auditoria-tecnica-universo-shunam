// Modelado paramétrico: cada pieza del catálogo se construye aquí con geometría propia, a escala real (metros).
// Un constructor pinta por «partes»; todo lo de una misma parte se funde en una sola malla para que la escena sea ligera.
import * as THREE from 'three';
import { poligonos, suavizar } from './vector.js';
import { fuente, limites, coloresArmado } from './datos.js';

const { PI, sin, cos, sqrt, abs, max, min, ceil, floor, hypot } = Math, TAU = PI * 2;
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), ARRIBA = V(0, 1, 0);
export function azar(s = 1) { return () => { s |= 0; s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

class Obra {
  constructor(sem = 7) { this.s = {}; this.inst = []; this.luces = []; this.rnd = azar(sem); }
  /** Suma una geometría a una parte. m: matriz o {x,y,z,rx,ry,rz,e(escala)}. t: tono (multiplica el color). */
  pon(parte, g, m, t = 1) {
    const o = (this.s[parte] ||= { p: [], n: [], u: [], c: [], i: [] });
    if (m && !m.isMatrix4) { const e = m.e ?? 1; M.compose(V(m.x || 0, m.y || 0, m.z || 0), Q.setFromEuler(E.set(m.rx || 0, m.ry || 0, m.rz || 0)), Array.isArray(e) ? V(...e) : V(e, e, e)); m = M; }
    const base = o.p.length / 3, P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv, C = g.attributes.color, v = V();
    const nm = m && new THREE.Matrix3().getNormalMatrix(m);
    for (let i = 0; i < P.count; i++) {
      v.fromBufferAttribute(P, i); if (m) v.applyMatrix4(m); o.p.push(v.x, v.y, v.z);
      v.fromBufferAttribute(N, i); if (nm) v.applyMatrix3(nm).normalize(); o.n.push(v.x, v.y, v.z);
      o.u.push(U ? U.getX(i) : 0, U ? U.getY(i) : 0);
      o.c.push((C ? C.getX(i) : 1) * t, (C ? C.getY(i) : 1) * t, (C ? C.getZ(i) : 1) * t);
    }
    if (g.index) for (let i = 0; i < g.index.count; i++) o.i.push(base + g.index.getX(i)); else for (let i = 0; i < P.count; i++) o.i.push(base + i);
    return this;
  }
  caja(p, w, h, d, x = 0, y = 0, z = 0, r = {}) { return this.pon(p, new THREE.BoxGeometry(w, h, d), { x, y, z, ...r }); }
  /** Caja con cantos suaves, apoyada en y. */
  bloque(p, w, h, d, x = 0, y = 0, z = 0, b = 0.02, r = {}) {
    b = min(b, w / 2.01, h / 2.01, d / 2.01); const s = new THREE.Shape(), a = w / 2 - b, c = d / 2 - b, k = b * 0.8;
    s.moveTo(-a, -c - k * 0); s.absarc(a - k, -c + k, k, -PI / 2, 0); s.absarc(a - k, c - k, k, 0, PI / 2); s.absarc(-a + k, c - k, k, PI / 2, PI); s.absarc(-a + k, -c + k, k, PI, PI * 1.5);
    const g = new THREE.ExtrudeGeometry(s, { depth: h - 2 * b, bevelSize: b, bevelThickness: b, bevelSegments: 3, curveSegments: 4 }); g.rotateX(-PI / 2); g.translate(0, b, 0);
    return this.pon(p, g, { x, y, z, ...r });
  }
  cil(p, r1, r2, h, x = 0, y = 0, z = 0, seg = 16, r = {}) { const g = new THREE.CylinderGeometry(r1, r2, h, seg); g.translate(0, h / 2, 0); return this.pon(p, g, { x, y, z, ...r }); }
  barra(p, a, b, r = 0.012, seg = 8) { const d = V().subVectors(b, a), l = d.length(); const g = new THREE.CylinderGeometry(r, r, l, seg); g.translate(0, l / 2, 0); return this.pon(p, g, new THREE.Matrix4().compose(a, new THREE.Quaternion().setFromUnitVectors(ARRIBA, d.normalize()), V(1, 1, 1))); }
  tubo(p, pts, r = 0.012, n = 24, seg = 8, cerrado = false) { return this.pon(p, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, cerrado), n, r, seg, cerrado)); }
  toro(p, R, r, x = 0, y = 0, z = 0, m = {}, n = 48) { return this.pon(p, new THREE.TorusGeometry(R, r, 10, n), { x, y, z, ...m }); }
  esf(p, r, x = 0, y = 0, z = 0, a = 14, b = 10, e = 1, t = 1) { return this.pon(p, new THREE.SphereGeometry(r, a, b), { x, y, z, e }, t); }
  torno(p, pts, x = 0, y = 0, z = 0, seg = 24, e = 1) { return this.pon(p, new THREE.LatheGeometry(pts.map(([a, b]) => new THREE.Vector2(a, b)), seg), { x, y, z, e }); }
  /** Superficie paramétrica fn(u,v) → [x,y,z]. */
  sup(p, nu, nv, fn, m, uv = [1, 1]) {
    const pos = [], u = [], ix = [];
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { pos.push(...fn(i / nu, j / nv)); u.push((i / nu) * uv[0], (j / nv) * uv[1]); }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i; ix.push(a, a + nu + 1, a + 1, a + 1, a + nu + 1, a + nu + 2); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setIndex(ix); g.computeVertexNormals();
    return this.pon(p, g, m);
  }
  placa(p, forma, g, m, bisel = 0.004) { const k = min(bisel, g / 3); return this.pon(p, new THREE.ExtrudeGeometry(forma, { depth: g - 2 * k, bevelEnabled: true, bevelSize: k, bevelThickness: k, bevelSegments: 2, curveSegments: 20 }).translate(0, 0, k), m); }
  /** Cara plana con coordenadas de impresión uv(x,y). */
  cara(forma, uv, m) { const g = new THREE.ShapeGeometry(forma, 24), P = g.attributes.position, U = g.attributes.uv; for (let i = 0; i < P.count; i++) U.setXY(i, ...uv(P.getX(i), P.getY(i))); return this.pon('_print', g, m); }
  fin() {
    const partes = {};
    for (const [k, o] of Object.entries(this.s)) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(o.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(o.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(o.u, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(o.c, 3)); g.setIndex(o.p.length / 3 > 65535 ? new THREE.Uint32BufferAttribute(o.i, 1) : new THREE.Uint16BufferAttribute(o.i, 1)); g.computeBoundingSphere(); partes[k] = g; }
    return { partes, inst: this.inst, luces: this.luces, arte: this.arte };
  }
}

/* ── Flores ── */
function petalo(l, a, curva, caida) {
  const pos = [], col = [], ix = [], nu = 2, nv = 3;
  for (let j = 0; j <= nv; j++) { const v = j / nv, w = a * sin(PI * (0.14 + v * 0.72)) ** 0.8; for (let i = 0; i <= nu; i++) { const u = i / nu * 2 - 1; pos.push(u * w, v * l * curva + u * u * a * 0.35, v * l * (1 - curva * 0.5) - v * v * caida); const t = 0.68 + v * 0.36; col.push(t, t, t); } }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const q = j * (nu + 1) + i; ix.push(q, q + nu + 1, q + 1, q + 1, q + nu + 1, q + nu + 2); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(ix); g.computeVertexNormals(); return g;
}
let FLOR, HOJA;
function flor() {
  if (FLOR) return FLOR; const o = new Obra(3);
  [[6, 1, 0.62, 0.42, 0.1], [5, 0.78, 0.52, 0.8, 0], [4, 0.55, 0.4, 1.05, 0], [3, 0.38, 0.28, 1.25, 0]].forEach(([n, l, a, c, d], k) => { const g = petalo(l, a, c, d); for (let i = 0; i < n; i++) o.pon('f', g, { ry: (i / n) * TAU + k * 0.6, y: k * 0.05 }, 1.02 - k * 0.07); });
  o.esf('f', 0.2, 0, 0.3, 0, 6, 5, 1, 0.75); return (FLOR = o.fin().partes.f);
}
function hoja() {
  if (HOJA) return HOJA; const o = new Obra(5), h = (l, a) => { const g = petalo(l, a, 0.25, 0.25); return g; };
  const g = h(0.95, 0.27); for (let i = 0; i < 5; i++) o.pon('f', g, { y: 0.12 + i * 0.3, ry: i * 2.4, rx: -0.25, e: 1 - i * 0.12 }, 0.82 + (i % 3) * 0.12);
  o.barra('f', V(0, 0, 0), V(0, 1.6, 0), 0.03, 4); return (HOJA = o.fin().partes.f);
}
const FL = { a: 'flor1', b: 'flor2', h: 'follaje' };
function brote(o, x, y, z, n, tam, clase) {
  const r = o.rnd, q = new THREE.Quaternion().setFromUnitVectors(ARRIBA, n.clone().normalize()).multiply(new THREE.Quaternion().setFromAxisAngle(ARRIBA, r() * TAU));
  o.pon(FL[clase], clase === 'h' ? hoja() : flor(), new THREE.Matrix4().compose(V(x, y, z), q, V(tam, tam, tam)), 0.86 + r() * 0.2);
}
/** Guirnalda a lo largo de curva(t)→Vector3. grueso: radio del arreglo. */
function guirnalda(o, curva, largo, { g = 0.14, dens = 62, flores = 0.56, t = [0.052, 0.1], perfil = () => 1 } = {}) {
  const n = ceil(largo * dens), r = o.rnd;
  for (let i = 0; i < n; i++) {
    const u = (i + r()) / n, k = perfil(u), c = curva(u), a = r() * TAU, d = V(cos(a), sin(a), 0), e = V(d.x, d.y, r() * 1.6 - 0.4).normalize(), q = r();
    const rad = g * k * sqrt(r()), cl = q > flores ? 'h' : q > flores * 0.4 ? 'a' : 'b', s = (t[0] + r() * (t[1] - t[0])) * (0.6 + 0.4 * k);
    brote(o, c.x + e.x * rad, c.y + e.y * rad, c.z + e.z * rad * 0.8, e, cl === 'h' ? s * 1.35 : s, cl);
  }
}
/** Bola o domo floral. */
function domo(o, x, y, z, R, { alto = 0.75, desde = -0.15, t = 0.075, flores = 0.72 } = {}) {
  const n = max(22, ceil(R * R * 760)), r = o.rnd; o.esf('follaje', R * 0.66, x, y, z, 12, 8, [1, alto, 1], 0.42);
  for (let i = 0; i < n; i++) { const h = desde + (1 - desde) * (1 - (i + 0.5) / n), a = i * 2.39996, k = sqrt(max(0, 1 - h * h)), d = V(cos(a) * k, h, sin(a) * k), q = r(), cl = q > flores ? 'h' : q > flores * 0.4 ? 'a' : 'b', s = t * (0.75 + r() * 0.5); brote(o, x + d.x * R * 0.82, y + d.y * R * alto * 0.82, z + d.z * R * 0.82, d, cl === 'h' ? s * 1.5 : s, cl); }
}
/** Arreglo de piso: montículo ancho e irregular, más alto en el centro. */
function monticulo(o, w, h, f = 0.3, x0 = 0, z0 = 0) {
  const n = ceil(w * (34 + h * 105)), r = o.rnd;
  for (let i = 0; i < n; i++) { const u = r() * 2 - 1, k = (1 - abs(u) ** 1.6), y = h * k * sqrt(r()), z = (r() * 2 - 0.8) * f * k * (1 - (y / h) * 0.6), q = r(), cl = q > 0.58 ? 'h' : q > 0.24 ? 'a' : 'b', s = 0.055 + r() * 0.05; brote(o, x0 + u * w / 2, y + 0.03, z0 + z, V(u * 0.9 + r() * 0.4 - 0.2, 0.5 + y / h, z / f + 0.5), cl === 'h' ? s * 1.9 : s, cl); }
}

/* ── Telas ── */
const circ = (r, n = 72) => Array.from({ length: n }, (_, i) => { const a = (i / n) * TAU; return [cos(a) * r, sin(a) * r, cos(a), sin(a)]; });
function rect(w, d, r = 0.05, paso = 0.07) {
  const o = [], a = w / 2 - r, b = d / 2 - r, lado = (x0, z0, x1, z1, nx, nz) => { const n = max(2, ceil(hypot(x1 - x0, z1 - z0) / paso)); for (let i = 0; i < n; i++) o.push([x0 + (x1 - x0) * i / n, z0 + (z1 - z0) * i / n, nx, nz]); }, esq = (x, z, a0) => { for (let i = 0; i < 6; i++) { const t = a0 + (i / 6) * PI / 2; o.push([x + cos(t) * r, z + sin(t) * r, cos(t), sin(t)]); } };
  lado(-a, -d / 2, a, -d / 2, 0, -1); esq(a, -b, -PI / 2); lado(w / 2, -b, w / 2, b, 1, 0); esq(a, b, 0); lado(a, d / 2, -a, d / 2, 0, 1); esq(-a, b, PI / 2); lado(-w / 2, b, -w / 2, -b, -1, 0); esq(-a, -b, PI); return o;
}
/** Mantel sobre cualquier perímetro cerrado: cubierta y caída con pliegues. */
function mantel(o, p, per, y, bajo, vuelo = 0.1, onda = 0.035, tapa = true) {
  const n = per.length, filas = 7, pos = [], uv = [], ix = []; let s = 0;
  const arco = per.map((q, i) => { if (i) s += hypot(q[0] - per[i - 1][0], q[1] - per[i - 1][1]); return s; }), pl = max(6, Math.round(s / 0.21));
  for (let j = 0; j <= filas; j++) { const t = j / filas, k = t ** 0.8; for (let i = 0; i < n; i++) { const [x, z, a, b] = per[i], w = sin((arco[i] / s) * TAU * pl) + 0.35 * sin((arco[i] / s) * TAU * floor(pl * 0.37) + 1), d = 0.006 + vuelo * k + onda * k * w; pos.push(x + a * d, y - (y - bajo) * t, z + b * d); uv.push(arco[i] * 4, t * (y - bajo) * 4); } }
  for (let j = 0; j < filas; j++) for (let i = 0; i < n; i++) { const a = j * n + i, b = j * n + (i + 1) % n; ix.push(a, b, a + n, b, b + n, a + n); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals(); o.pon(p, g);
  if (tapa) { const f = new THREE.ShapeGeometry(new THREE.Shape(per.map(([x, z, a, b]) => new THREE.Vector2(x + a * 0.006, -(z + b * 0.006))))); f.rotateX(-PI / 2); f.translate(0, y, 0); o.pon(p, f); }
}
function cortina(o, p, w, h, x, y, z, { ondas = w * 7, fondo = 0.055, recoge = 0, m = {} } = {}) {
  const nu = max(12, ceil(ondas * 6)), rz = m.rz || 0;
  o.sup(p, nu, 10, (u, v) => { const a = recoge ? 1 - 0.62 * sin(PI * min(1, v * 1.15)) ** 2 * abs(recoge) : 1, c = recoge ? Math.sign(recoge) * w / 2 : 0, px = (u - 0.5) * w; return [c + (px - c) * a, (0.5 - v) * h, sin(u * ondas * TAU) * fondo * (0.6 + 0.4 * v) + sin(u * ondas * 2.3 + 1) * 0.015]; }, { x, y: y + h / 2, z, rz, ry: m.ry || 0 }, [w * 4, h * 4]);
}

/** Tela con pliegues horizontales: de lado a lado, con caída suave al centro. */
function drapeada(o, p, w, h, x, y, z, { fondo = 0.05, ondas = max(3, h * 4.2), caida = min(0.22, w * 0.05) } = {}) {
  o.sup(p, max(16, ceil(w * 8)), ceil(ondas * 7), (u, v) => { const s = 4 * u * (1 - u), a = v * ondas * TAU; return [(u - 0.5) * w, (1 - v) * h - s * caida * sin(PI * v) * (0.55 + 0.45 * sin(a * 0.5) ** 2), sin(a) * fondo * (0.45 + 0.55 * s) + sin(a * 0.37 + u * 5) * 0.014]; }, { x, y, z }, [w * 4, h * 4]);
}

/* ── Sillas ── */
const SILLA = {
  tiffany(o) {
    const s = 'silla', a = 0.185;
    for (const x of [-a, a]) { o.barra(s, V(x, 0, a), V(x * 0.98, 0.44, a), 0.013); o.tubo(s, [V(x * 1.04, 0, -a - 0.05), V(x, 0.45, -a), V(x * 0.95, 0.92, -a - 0.07)], 0.013, 10, 7); for (const y of [0.17, 0.27]) o.barra(s, V(x, y, -a), V(x, y, a), 0.008, 6); }
    for (const y of [0.15, 0.25]) { o.barra(s, V(-a, y, a), V(a, y, a), 0.008, 6); o.barra(s, V(-a, y, -a - 0.03), V(a, y, -a - 0.03), 0.008, 6); }
    o.bloque(s, 0.41, 0.03, 0.41, 0, 0.43, 0, 0.012);
    for (const [y, z] of [[0.56, -a - 0.01], [0.8, -a - 0.05], [0.9, -a - 0.066]]) o.barra(s, V(-a * 0.97, y, z), V(a * 0.97, y, z), 0.011);
    for (let i = -2; i <= 2; i++) o.barra(s, V(i * 0.06, 0.56, -a - 0.01), V(i * 0.06, 0.8, -a - 0.05), 0.008, 6);
    o.bloque('cojin', 0.38, 0.05, 0.38, 0, 0.455, 0.005, 0.022);
  },
  crossback(o) {
    const s = 'silla';
    for (const x of [-1, 1]) { o.barra(s, V(x * 0.19, 0, 0.19), V(x * 0.16, 0.44, 0.15), 0.017); }
    o.tubo(s, [V(-0.21, 0, -0.22), V(-0.19, 0.45, -0.17), V(-0.19, 0.74, -0.21), V(-0.12, 0.88, -0.235), V(0, 0.915, -0.24), V(0.12, 0.88, -0.235), V(0.19, 0.74, -0.21), V(0.19, 0.45, -0.17), V(0.21, 0, -0.22)], 0.016, 46, 8);
    o.tubo(s, [V(-0.18, 0.47, -0.17), V(0, 0.68, -0.18), V(0.15, 0.85, -0.228)], 0.01, 14, 6); o.tubo(s, [V(0.18, 0.47, -0.17), V(0, 0.68, -0.2), V(-0.15, 0.85, -0.228)], 0.01, 14, 6);
    o.torno(s, [[0, 0], [0.2, 0], [0.215, 0.012], [0.21, 0.03], [0, 0.03]], 0, 0.43, 0, 24); o.toro(s, 0.17, 0.009, 0, 0.22, 0, { rx: PI / 2 }, 24);
    o.torno('cojin', [[0, 0], [0.185, 0], [0.198, 0.018], [0.18, 0.042], [0, 0.048]], 0, 0.46, 0, 24);
  },
  ghost(o) {
    const s = 'silla';
    for (const x of [-1, 1]) { o.barra(s, V(x * 0.18, 0, 0.19), V(x * 0.18, 0.44, 0.17), 0.018); o.barra(s, V(x * 0.18, 0, -0.23), V(x * 0.17, 0.46, -0.18), 0.018); o.tubo(s, [V(x * 0.17, 0.46, -0.18), V(x * 0.24, 0.66, -0.1), V(x * 0.24, 0.66, 0.08), V(x * 0.2, 0.46, 0.13)], 0.014, 14, 7); }
    o.bloque(s, 0.44, 0.045, 0.42, 0, 0.43, 0, 0.015);
    const g = new THREE.CylinderGeometry(0.2, 0.2, 0.022, 32); g.rotateX(PI / 2); o.pon(s, g, { y: 0.74, z: -0.235, rx: -0.14, e: [1, 1.12, 1] }); o.toro(s, 0.2, 0.014, 0, 0.74, -0.235, { rx: -0.14, e: [1, 1.12, 1] }, 32);
    for (const x of [-1, 1]) o.barra(s, V(x * 0.13, 0.46, -0.19), V(x * 0.13, 0.58, -0.215), 0.014);
  },
  plegable(o) {
    const s = 'silla';
    for (const x of [-0.2, 0.2]) { o.barra(s, V(x, 0, 0.24), V(x * 0.95, 0.86, -0.22), 0.017); o.barra(s, V(x * 0.86, 0, -0.24), V(x * 0.86, 0.44, 0.18), 0.015); }
    for (const y of [0.62, 0.74, 0.83]) o.caja(s, 0.4, 0.055, 0.014, 0, y, -0.1 - (y - 0.62) * 0.53, { rx: -0.49 });
    o.barra(s, V(-0.17, 0.12, -0.12), V(0.17, 0.12, -0.12), 0.01); o.barra(s, V(-0.2, 0.14, 0.165), V(0.2, 0.14, 0.165), 0.01);
    o.bloque(s, 0.38, 0.025, 0.38, 0, 0.43, 0.02, 0.01); o.bloque('cojin', 0.35, 0.045, 0.35, 0, 0.45, 0.02, 0.02);
  },
  luis(o) {
    const s = 'silla';
    for (const x of [-1, 1]) { o.cil(s, 0.026, 0.013, 0.42, x * 0.2, 0, 0.19, 10); o.tubo(s, [V(x * 0.2, 0, -0.25), V(x * 0.18, 0.4, -0.2)], 0.018, 4, 8); o.barra(s, V(x * 0.1, 0.44, -0.21), V(x * 0.1, 0.62, -0.235), 0.015); }
    o.bloque(s, 0.48, 0.06, 0.46, 0, 0.38, 0, 0.018); o.bloque('cojin', 0.45, 0.085, 0.43, 0, 0.43, 0.005, 0.038);
    const m = { rx: -0.16, e: [1, 1.18, 1] }; o.toro(s, 0.21, 0.022, 0, 0.8, -0.27, m, 36);
    o.pon('cojin', new THREE.SphereGeometry(0.2, 24, 12), { y: 0.8, z: -0.27, rx: -0.16, e: [1, 1.18, 0.17] }); o.esf(s, 0.024, 0, 1.055, -0.31, 8, 6);
  },
  funda(o) {
    mantel(o, 'silla', rect(0.43, 0.43, 0.05, 0.05), 0.48, 0.01, 0.035, 0.012);
    o.bloque('silla', 0.42, 0.52, 0.055, 0, 0.44, -0.2, 0.025, { rx: -0.1 });
    o.bloque('cojin', 0.45, 0.1, 0.085, 0, 0.64, -0.235, 0.02, { rx: -0.1 });
    for (const x of [-1, 1]) { o.pon('cojin', new THREE.SphereGeometry(0.1, 12, 8), { x: x * 0.09, y: 0.69, z: -0.31, rz: x * 0.25, e: [1, 0.62, 0.35] }); o.sup('cojin', 4, 8, (u, v) => [x * (0.03 + v * 0.1) + (u - 0.5) * (0.05 + v * 0.07), -v * 0.44, sin(u * TAU) * 0.012 * v - v * 0.03], { y: 0.68, z: -0.31 }); }
    o.esf('cojin', 0.035, 0, 0.69, -0.33, 10, 8);
  },
  banco(o) {
    const s = 'silla'; for (let i = 0; i < 4; i++) { const a = i * PI / 2 + PI / 4; o.barra(s, V(cos(a) * 0.21, 0, sin(a) * 0.21), V(cos(a) * 0.14, 0.72, sin(a) * 0.14), 0.012); }
    o.toro(s, 0.19, 0.009, 0, 0.26, 0, { rx: PI / 2 }, 28); o.cil(s, 0.17, 0.16, 0.025, 0, 0.715, 0, 24); o.torno('cojin', [[0, 0], [0.165, 0], [0.18, 0.025], [0.165, 0.055], [0, 0.065]], 0, 0.74, 0, 24);
  },
};
const cacheSilla = {};
export function silla(t) { if (!cacheSilla[t]) { const o = new Obra(); SILLA[t](o); cacheSilla[t] = o.fin(); } return cacheSilla[t]; }
const sientate = (o, t, x, z, ry, y = 0) => o.inst.push({ t, m: new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromAxisAngle(ARRIBA, ry), V(1, 1, 1)) });

/* ── Montaje y centros ── */
let CUB;
function cubiertos() {
  if (CUB) return CUB; const o = new Obra();
  o.torno('_oro', [[0, 0], [0.09, 0], [0.165, 0.012], [0.163, 0.016], [0.09, 0.004], [0, 0.004]], 0, 0, 0, 28); o.torno('_plato', [[0, 0.004], [0.08, 0.005], [0.135, 0.02], [0.133, 0.024], [0.078, 0.009], [0, 0.009]], 0, 0.004, 0, 28);
  o.sup('servilleta', 6, 6, (u, v) => [(u - 0.5) * 0.085 * (1 - 0.45 * sin(PI * v)), 0.02 + 0.014 * sin(PI * u), (v - 0.5) * 0.24]);
  for (const [x, w] of [[-0.2, 0.012], [-0.225, 0.01], [0.2, 0.012], [0.225, 0.01]]) o.caja('_plata', w, 0.004, 0.19, x, 0.004, 0);
  for (const [x, z, h] of [[0.16, -0.19, 0.2], [0.07, -0.23, 0.17]]) o.torno('_vidrio', [[0.032, 0], [0.004, 0.006], [0.004, h * 0.45], [0.032, h * 0.62], [0.036, h * 0.8], [0.029, h]], x, 0, z, 14);
  return (CUB = o.fin());
}
function lugar(o, x, z, ry, y) { const m = new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromAxisAngle(ARRIBA, ry), V(1, 1, 1)); for (const [k, g] of Object.entries(cubiertos().partes)) o.pon(k, g, m); }
function candelabro(o, x, y, z, h, vela = '_vela', foco = '_foco') {
  const e = h / 0.8; o.torno('base', [[0, 0], [0.09, 0], [0.085, 0.02], [0.02, 0.05], [0.014, 0.2], [0.026, 0.24], [0.013, 0.3], [0.013, 0.52], [0, 0.52]], x, y, z, 18, e);
  for (let i = 0; i < 5; i++) { const a = i * PI / 2, c = i === 4, R = c ? 0 : 0.17, hy = c ? 0.55 : 0.48; if (!c) o.tubo('base', [V(0, 0.36, 0), V(cos(a) * 0.1, 0.33, sin(a) * 0.1), V(cos(a) * R, 0.4, sin(a) * R), V(cos(a) * R, hy, sin(a) * R)].map((p) => p.multiplyScalar(e).add(V(x, y, z))), 0.008 * e, 14, 7); else o.cil('base', 0.012 * e, 0.012 * e, 0.05 * e, x, y + 0.51 * e, z, 8); const px = x + cos(a) * R * e, pz = z + sin(a) * R * e; o.cil('base', 0.028 * e, 0.016 * e, 0.02 * e, px, y + hy * e, pz, 12); o.cil(vela, 0.011 * e, 0.011 * e, 0.22 * e, px, y + (hy + 0.02) * e, pz, 10); o.esf(foco, 0.012 * e, px, y + (hy + 0.265) * e, pz, 8, 6, [0.8, 1.9, 0.8]); }
}
function velas(o, x, y, z, n, R, pv = '_vidrio', pc = '_vela', pf = '_foco', k = 1) {
  const r = o.rnd; for (let i = 0; i < n; i++) { const a = i * 2.4, d = n === 1 ? 0 : R * sqrt((i + 0.3) / n), h = (0.13 + r() * 0.16) * k, w = 0.042 * k ** 0.5, px = x + cos(a) * d, pz = z + sin(a) * d; o.pon(pv, new THREE.CylinderGeometry(w, w, h, 18, 1, true).translate(0, h / 2, 0), { x: px, y, z: pz }); o.cil(pv, w, w, 0.006, px, y, pz, 18); o.cil(pc, w * 0.7, w * 0.7, h * 0.55, px, y + 0.007, pz, 14); o.esf(pf, 0.011, px, y + h * 0.55 + 0.03, pz, 8, 6, [0.8, 1.7, 0.8]); }
}
function baseAlta(o, x, y, z, h) { o.torno('base', [[0, 0], [0.11, 0], [0.105, 0.012], [0.02, 0.03], [0.012, h * 0.5], [0.02, h - 0.03], [0.09, h], [0, h]], x, y, z, 20); }
function centro(o, t, x, y, z) {
  if (t === 'bajo') { o.torno('base', [[0, 0], [0.08, 0], [0.11, 0.05], [0.1, 0.1], [0, 0.1]], x, y, z, 20); domo(o, x, y + 0.14, z, 0.2); }
  else if (t === 'alto') { baseAlta(o, x, y, z, 0.62); domo(o, x, y + 0.72, z, 0.3, { alto: 0.85, desde: -0.45 }); }
  else if (t === 'velas') velas(o, x, y, z, 5, 0.17);
  else if (t === 'candelabro') { candelabro(o, x, y, z, 0.75); guirnalda(o, (u) => V(x + cos(u * TAU) * 0.13, y + 0.05, z + sin(u * TAU) * 0.13), 0.8, { g: 0.05, t: [0.03, 0.05] }); }
}
const Y = 0.76;
function mesaBase(o, p, per, w, d, forma) {
  if (p.mantel === 'sin') {
    const s = new THREE.Shape(per.map(([x, z]) => new THREE.Vector2(x, -z))); const g = new THREE.ExtrudeGeometry(s, { depth: 0.035, bevelSize: 0.004, bevelThickness: 0.004, bevelSegments: 2 }); g.rotateX(-PI / 2); o.pon('mantel', g, { y: Y - 0.04 });
    if (forma === 'r') { o.cil('mantel', 0.05, 0.05, Y - 0.05, 0, 0.02, 0, 16); o.torno('mantel', [[0, 0], [w * 0.28, 0], [w * 0.27, 0.025], [0.06, 0.07], [0, 0.07]], 0, 0, 0, 28); o.cil('mantel', w * 0.25, 0.08, 0.06, 0, Y - 0.1, 0, 20); }
    else { const n = max(2, ceil(w / 2.4)); for (let i = 0; i < n; i++) for (const z of [-1, 1]) { const x = -w / 2 + 0.16 + (w - 0.32) * i / (n - 1); o.caja('mantel', 0.07, Y - 0.04, 0.07, x, (Y - 0.04) / 2, z * (d / 2 - 0.12)); } o.caja('mantel', w - 0.34, 0.07, 0.03, 0, Y - 0.08, d / 2 - 0.12); o.caja('mantel', w - 0.34, 0.07, 0.03, 0, Y - 0.08, -d / 2 + 0.12); }
  } else mantel(o, 'mantel', per, Y, p.mantel === 'largo' ? 0.012 : Y - 0.3, p.mantel === 'largo' ? 0.11 : 0.05, p.mantel === 'largo' ? 0.034 : 0.018);
}
function camino(o, w, a = 0.36, caida = 0.3, y = Y, vuelo = 0.05, giro = 0) {
  const L = w + caida * 2; o.sup('camino', 44, 6, (u, v) => { const s = (u - 0.5) * L, e = max(0, abs(s) - w / 2), g = Math.sign(s); return [e ? g * (w / 2 + 0.014 + vuelo * (e / caida) ** 0.7) : s, y + 0.004 - e + (e ? 0 : 0), -(v - 0.5) * a * (1 + (e / caida) * 0.12)]; }, { ry: giro }, [L * 4, a * 4]);
}
function mesaRecta(o, p, lados) {
  mesaBase(o, p, rect(p.w, p.d, 0.04), p.w, p.d, 'c'); if (p.camino && p.mantel !== 'sin') camino(o, p.w, min(0.4, p.d * 0.4));
  const a = lados === 1 ? p.n : ceil(p.n / 2);
  for (let i = 0; i < p.n; i++) { const atras = i < a, k = atras ? i : i - a, c = atras ? a : p.n - a, x = ((k + 0.5) / c - 0.5) * p.w, s = atras ? -1 : 1; sientate(o, p.silla, x, s * (p.d / 2 + 0.3), atras ? 0 : PI); if (p.montaje) lugar(o, x, s * (p.d / 2 - 0.2), atras ? PI : 0, Y); }
}

/* ── Texto con contornos ── */
function textoFormas(txt, fuente, res = 150, mar = 0, borde = 0) {
  const c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true }), f = fuente.replace('$', res); x.font = f;
  const w = c.width = min(4000, ceil(x.measureText(txt).width) + 24 + mar * 2), h = c.height = ceil(res * 1.5 + mar * 2); x.font = f; x.textBaseline = 'alphabetic'; x.fillText(txt, 12 + mar, res * 1.12 + mar); if (borde) { x.lineWidth = borde * 2; x.lineJoin = 'round'; x.strokeText(txt, 12 + mar, res * 1.12 + mar); }
  const d = x.getImageData(0, 0, w, h).data, en = (a, b) => d[(b * w + a) * 4 + 3] > 127, pol = poligonos(w, h, en, 0.8, 1, 12);
  let x0 = 1e9, x1 = 0, y0 = 1e9, y1 = 0; for (const [e] of pol) for (const [a, b] of e) { x0 = min(x0, a); x1 = max(x1, a); y0 = min(y0, b); y1 = max(y1, b); }
  return { pol, en, w, h, x0, x1, y0, y1 };
}
function formas(pol, k, ox, oy) { return pol.map(([e, ...hs]) => { const P = (q) => q.map(([a, b]) => new THREE.Vector2((a - ox) * k, (oy - b) * k)), s = new THREE.Shape(P(e)); s.holes = hs.map((q) => new THREE.Path(P(q))); return s; }); }
/** Puntos al centro del trazo, separados `sep` píxeles, para colocar los focos. */
function ejes(t, sep) {
  const { w, h, en } = t, D = new Float32Array(w * h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) D[y * w + x] = en(x, y) ? 1e4 : 0;
  for (let y = 1; y < h; y++) for (let x = 1; x < w - 1; x++) { const i = y * w + x; D[i] = min(D[i], D[i - 1] + 1, D[i - w] + 1, D[i - w - 1] + 1.41, D[i - w + 1] + 1.41); }
  for (let y = h - 2; y >= 0; y--) for (let x = w - 2; x > 0; x--) { const i = y * w + x; D[i] = min(D[i], D[i + 1] + 1, D[i + w] + 1, D[i + w + 1] + 1.41, D[i + w - 1] + 1.41); }
  const c = []; for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const i = y * w + x, v = D[i]; if (v > 4 && v >= D[i - 1] && v >= D[i + 1] && v >= D[i - w] && v >= D[i + w]) c.push([x, y, v]); }
  c.sort((a, b) => b[2] - a[2]); const o = []; for (const q of c) if (o.every((r) => hypot(r[0] - q[0], r[1] - q[1]) > sep)) o.push(q); return o;
}

/* ── Globos ── */
function globos(o, curva, largo, g = 0.2) {
  const n = ceil(largo * 26), r = o.rnd; for (let i = 0; i < n; i++) { const u = (i + r()) / n, c = curva(u), a = r() * TAU, d = g * (0.35 + 0.65 * r()), chico = r() < 0.38, R = chico ? 0.045 + r() * 0.035 : 0.1 + r() * 0.075, k = r(), e = V(cos(a), sin(a) * 0.8, r() * 1.2 - 0.35).normalize().multiplyScalar(chico ? d * 1.35 : d * 0.8); o.esf(k < 0.35 ? 'g1' : k < 0.65 ? 'g2' : k < 0.9 ? 'g3' : 'g4', R, c.x + e.x, max(R, c.y + e.y), c.z + e.z, 16, 12, [1, 1.12, 1]); }
}
const arcoPanel = (w, h) => { const s = new THREE.Shape(), r = w / 2; s.moveTo(-r, 0); s.lineTo(r, 0); if (h > r) { s.lineTo(r, h - r); s.absarc(0, h - r, r, 0, PI); } else s.absellipse(0, 0, r, h, 0, PI); s.lineTo(-r, 0); return s; };
const pie = (o, p, x, z = -0.03, h = 0.7) => { if (o.plano) return; o.caja(p, 0.04, h, 0.03, x, h / 2, z - 0.015); o.barra(p, V(x, h * 0.9, z - 0.03), V(x, 0.015, z - 0.36), 0.014, 6); o.caja(p, 0.04, 0.03, 0.36, x, 0.015, z - 0.18); };
const patas = (o, p, w, prof = 0.6) => { for (const x of [-w / 2, w / 2]) { o.caja(p, 0.09, 0.015, prof, x, 0.008, 0); } };

/* ── Constructores ── */
const C = {
  arco_circular(o, p) {
    const R = p.d / 2, cy = R + 0.06; o.toro('marco', R, 0.02, 0, cy, 0, {}, 96); o.toro('marco', R - 0.09, 0.009, 0, cy, 0, {}, 96); if (!o.plano) o.caja('marco', p.d * 0.55, 0.02, 0.5, 0, 0.012, 0); if (!o.plano) for (const x of [-1, 1]) o.barra('marco', V(x * p.d * 0.24, 0.02, 0), V(x * p.d * 0.3, cy - sqrt(max(0, R * R - (p.d * 0.3) ** 2)), 0), 0.018);
    const f = p.flores / 100; if (!f) return; const a0 = PI * 1.22, L = TAU * f; guirnalda(o, (u) => { const a = a0 - L * 0.42 + L * u; return V(cos(a) * R, max(0.12, cy + sin(a) * R), 0.03); }, L * R, { g: 0.2, perfil: (u) => 0.3 + 0.85 * sin(PI * u) });
  },
  arco_rect(o, p) {
    for (const z of [-0.18, 0.18]) { for (const x of [-1, 1]) o.caja('marco', 0.035, p.h, 0.035, x * p.w / 2, p.h / 2, z); o.caja('marco', p.w + 0.035, 0.035, 0.035, 0, p.h, z); } for (const x of [-1, 1]) for (const y of [0.02, p.h]) o.caja('marco', 0.035, 0.035, 0.36, x * p.w / 2, y, 0);
    if (p.cortina && p.sentido === 'horizontal') { o.sup('tela', max(24, ceil(p.w * 14)), 26, (u, v) => { const s = sin(PI * u); return [(u - 0.5) * (p.w + 0.12), p.h + 0.03 - v * (0.16 + 0.34 * s) - 0.24 * s * (1 - v), 0.21 + 0.05 * s + 0.028 * sin(v * 30) * (0.35 + s)]; }, null, [p.w * 4, 3]); for (const s of [-1, 1]) cortina(o, 'tela', 0.34, p.h * 0.72, s * (p.w / 2 - 0.02), p.h * 0.27, 0.22, { ondas: 4, fondo: 0.04 }); }
    else if (p.cortina) { cortina(o, 'tela', 0.75, p.h - 0.05, -p.w / 2 + 0.36, 0.02, 0, { recoge: -0.8, ondas: 6 }); cortina(o, 'tela', 0.75, p.h - 0.05, p.w / 2 - 0.36, 0.02, 0, { recoge: 0.8, ondas: 6 }); }
    const f = p.flores / 100; if (!f) return; const L = p.w + p.h; guirnalda(o, (u) => { let s = (u - 0.5) * f * 1.7 * L + p.w * 0.12 - p.w / 2 + p.w / 2; const l = p.w / 2; const e = abs(s) - l; return e <= 0 ? V(s, p.h + 0.02, 0.12) : V(Math.sign(s) * l, max(0.1, p.h - e), 0.14); }, f * 1.7 * L, { g: 0.19, perfil: (u) => 0.4 + 0.75 * sin(PI * u) });
  },
  panel_arco(o, p) { o.placa('panel', arcoPanel(p.w, p.h), 0.03); for (const x of [-1, 1]) pie(o, 'panel', x * p.w * 0.3, 0, p.h * 0.45); },
  trio_chiara(o, p) {
    const W = p.w, H = p.h; for (const [k, x, w, h, z] of [['p1', 0, 0.42 * W, H, 0], ['p2', -0.31 * W, 0.36 * W, H * 0.82, 0.1], ['p3', 0.31 * W, 0.36 * W, H * 0.7, 0.18]]) { o.placa(k, arcoPanel(w, h), 0.03, { x, z }); for (const s of [-1, 1]) pie(o, k, x + s * w * 0.3, z, h * 0.4); }
    const f = p.flores / 100; if (f) { monticulo(o, W * 0.62 * f + 0.3, 0.75 * f + 0.15, 0.32, -W * 0.3, 0.42); guirnalda(o, (u) => V(W * 0.31 + cos(PI * (0.95 - u * 0.75)) * W * 0.17, H * 0.7 - W * 0.18 + sin(PI * (0.95 - u * 0.75)) * W * 0.17, 0.26), W * 0.42 * f, { g: 0.15, perfil: (u) => 0.35 + 0.8 * sin(PI * u) }); }
  },
  backdrop_tela(o, p) {
    for (const x of [-1, 1]) { o.cil('marco', 0.02, 0.02, p.h, x * p.w / 2, 0, -0.04, 12); if (!o.plano) o.caja('marco', 0.35, 0.012, 0.4, x * p.w / 2, 0.006, -0.04); } o.barra('marco', V(-p.w / 2 - 0.03, p.h, -0.04), V(p.w / 2 + 0.03, p.h, -0.04), 0.018);
    if (p.sentido === 'horizontal') drapeada(o, 'tela', p.w, p.h - 0.04, 0, 0.03, 0.03); else cortina(o, 'tela', p.w, p.h - 0.02, 0, 0.01, 0, { ondas: Math.round(p.w * 6), fondo: 0.05 });
    if (p.cenefa) { const n = max(2, Math.round(p.w / 1.1)), w = p.w / n; for (let i = 0; i < n; i++) o.sup('cenefa', 16, 12, (u, v) => { const s = sin(PI * u); return [(i + u - n / 2) * w, p.h + 0.01 - v * (0.13 + 0.42 * s) - 0.12 * s * (1 - v), 0.09 + 0.07 * s * sin(PI * v) + 0.018 * sin(v * 22)]; }, null, [w * 4, 2]); }
  },
  muro_flores(o, p) {
    o.caja('marco', p.w, p.h, 0.05, 0, p.h / 2, -0.05); o.caja('follaje', p.w, p.h, 0.03, 0, p.h / 2, -0.01); for (const x of [-1, 1]) pie(o, 'marco', x * p.w * 0.35, -0.07, p.h * 0.6);
    const paso = 0.125, r = o.rnd, nx = ceil(p.w / paso), ny = ceil(p.h / paso); for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const x = (i + 0.5 + (j % 2 ? 0.25 : -0.25) + r() * 0.3 - 0.15) * p.w / nx - p.w / 2, y = (j + 0.5 + r() * 0.3 - 0.15) * p.h / ny, k = r(), z = 0.01 + r() * 0.05; brote(o, x, y, z, V(r() * 0.7 - 0.35, r() * 0.7 - 0.25, 1), 0.055 + r() * 0.04, k > 0.4 ? 'a' : 'b'); if (r() < 0.3) brote(o, x + 0.05, y - 0.05, 0.01, V(r() - 0.5, r() - 0.5, 0.9), 0.08, 'h'); }
  },
  shimmer(o, p) {
    const s = 0.1, nx = Math.round(p.w / s), ny = Math.round(p.h / s), r = o.rnd, g = new THREE.CircleGeometry(s * 0.47, 10); for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) o.pon('brillo', g, { x: (i + 0.5 - nx / 2) * s, y: (j + 0.5) * s + 0.06, z: 0.02, rx: -r() * 0.38, ry: r() * 0.3 - 0.15 }, 0.75 + r() * 0.4);
    o.caja('brillo', p.w, p.h, 0.01, 0, p.h / 2 + 0.06, -0.005); for (const x of [-1, 1]) { o.caja('marco', 0.035, p.h + 0.08, 0.035, x * (p.w / 2 + 0.018), p.h / 2 + 0.04, 0); pie(o, 'marco', x * (p.w / 2), 0, p.h * 0.5); } for (const y of [0.05, p.h + 0.08]) o.caja('marco', p.w + 0.07, 0.035, 0.035, 0, y, 0);
  },
  celosia(o, p) {
    const w = p.w, h = p.h, s = 0.24; for (const d of [-1, 1]) for (let c = -h; c < w; c += s) { const x0 = max(0, c), x1 = min(w, c + h); if (x1 - x0 < 0.03) continue; const f = (x) => (d > 0 ? x - c : h - (x - c)), a = V(x0 - w / 2, f(x0) + 0.05, d * 0.008), b = V(x1 - w / 2, f(x1) + 0.05, d * 0.008), l = a.distanceTo(b); o.caja('madera', l, 0.035, 0.014, (a.x + b.x) / 2, (a.y + b.y) / 2, a.z, { rz: d * PI / 4 }); }
    for (const x of [-1, 1]) { o.caja('madera', 0.07, h + 0.1, 0.06, x * w / 2, h / 2 + 0.05, 0); pie(o, 'madera', x * w * 0.46, -0.02, h * 0.5); } for (const y of [0.05, h + 0.06]) o.caja('madera', w + 0.07, 0.07, 0.06, 0, y, 0);
    const f = p.flores / 100; if (f) guirnalda(o, (u) => { const s2 = u * (w + h) * 0.75; return s2 < h * 0.75 ? V(-w / 2 + 0.08 + 0.09 * sin(u * 14), 0.2 + s2, 0.06) : V(-w / 2 + (s2 - h * 0.75) * 1.05, h * 0.95 + 0.07 * sin(u * 18), 0.06); }, (w + h) * 0.75 * (0.35 + f * 0.65), { g: 0.17, flores: 0.25 + f * 0.45, perfil: (u) => 1.1 - u * 0.6 });
  },
  pergola(o, p) {
    const w = p.w, d = p.d, h = p.h; for (const x of [-1, 1]) for (const z of [-1, 1]) o.caja('marco', 0.12, h, 0.12, x * (w / 2 - 0.12), h / 2, z * (d / 2 - 0.12)); for (const z of [-1, 1]) o.caja('marco', w, 0.15, 0.07, 0, h + 0.05, z * (d / 2 - 0.12)); const n = ceil(w / 0.5); for (let i = 0; i <= n; i++) o.caja('marco', 0.05, 0.12, d, -w / 2 + 0.1 + (w - 0.2) * i / n, h + 0.17, 0);
    if (p.telas) { if (p.sentido !== 'horizontal') for (const x of [-1, 1]) for (const z of [-1, 1]) cortina(o, 'tela', 0.55, h - 0.05, x * (w / 2 - 0.14), 0.02, z * (d / 2 - 0.02), { ondas: 5, recoge: x * 0.7 }); if (p.sentido !== 'vertical') o.sup('tela', 30, 4, (u, v) => [(u - 0.5) * (w - 0.3), h + 0.05 - 0.24 * abs(sin(u * PI * 3)), (v - 0.5) * d * 0.55], null, [w * 4, d * 2]); }
    const f = p.flores / 100; if (f) { guirnalda(o, (u) => V(-w / 2 + 0.1 + u * w * 0.85, h + 0.1, d / 2 - 0.04), w * 1.25 * f, { g: 0.24, perfil: (u) => 1.1 - 0.75 * u }); guirnalda(o, (u) => V(-w / 2 + 0.12, h - u * h * 0.55, d / 2 - 0.02), h * 0.9 * f, { g: 0.18, perfil: (u) => 1.1 - 0.8 * u }); monticulo(o, 0.9, 0.5 * f + 0.15, 0.22, w / 2 - 0.2, d / 2 + 0.05); }
  },
  carpa(o, p) {
    const { w, d, h } = p, pico = min(w, d) * 0.28; const n = 24; for (let k = 0; k < 4; k++) { const L = k % 2 ? d : w, A = k % 2 ? w : d; o.sup('lona', n, 12, (u, v) => { const s = (1 - v), x = (u - 0.5) * L * s; return [x, h + pico * v ** 1.45, (A / 2) * s]; }, { ry: k * PI / 2 }, [L, A]); o.sup('lona', ceil(L / 0.6) * 8, 2, (u, v) => [(u - 0.5) * L, h - v * (0.2 + 0.11 * abs(sin(u * PI * ceil(L / 0.6)))), A / 2], { ry: k * PI / 2 }); }
    const nx = ceil(w / 5), nz = ceil(d / 5); for (let i = 0; i <= nx; i++) for (const z of [-1, 1]) o.cil('marco', 0.045, 0.045, h, -w / 2 + w * i / nx, 0, z * d / 2, 12); for (let i = 1; i < nz; i++) for (const x of [-1, 1]) o.cil('marco', 0.045, 0.045, h, x * w / 2, 0, -d / 2 + d * i / nz, 12); o.cil('marco', 0.03, 0.03, 0.4, 0, h + pico - 0.05, 0, 10);
  },
  letras(o, p) {
    const css = fuente(p.letra), g = max(0.08, p.h * 0.16), col = p.sentido === 'vertical' ? [...p.texto].filter((c) => c.trim()) : [p.texto];
    col.forEach((l, i) => { const t = textoFormas(l, css, 150, 60); if (!t.pol.length) return; const k = p.h / (t.y1 - t.y0), Y0 = (col.length - 1 - i) * p.h * 1.08, cx = (t.x0 + t.x1) / 2; for (const s of formas(t.pol, k, cx, t.y1)) o.placa('letra', s, g, { y: Y0, z: -g / 2 }, 0.008);
    if (p.focos) for (const [x, y] of ejes(t, 0.115 / k * max(0.75, p.h))) { const m = [(x - cx) * k, (t.y1 - y) * k + Y0]; o.cil('_oro', 0.018 * p.h, 0.02 * p.h, 0.02, m[0], m[1], g / 2, 8, { rx: PI / 2 }); o.esf('foco', 0.024 * p.h + 0.004, m[0], m[1], g / 2 + 0.03 * p.h, 10, 8); } });
    if (p.focos) o.luces.push([0, p.h * col.length * 0.5, 0.9, 1.2]);
  },
  tarima(o, p) {
    o.bloque('cubierta', p.w, 0.05, p.d, 0, p.h - 0.05, 0, 0.012); if (p.h > 0.09) mantel(o, 'faldon', rect(p.w - 0.06, p.d - 0.06, 0.02, 0.07), p.h - 0.05, 0.005, 0.01, 0.012, false);
    if (p.escalon) { const w = min(1.6, p.w * 0.6); o.bloque('cubierta', w, p.h / 2, 0.32, 0, 0, p.d / 2 + 0.16, 0.012); }
  },
  pista(o, p) { const nx = max(1, Math.round(p.w / 0.5)), nz = max(1, Math.round(p.d / 0.5)), a = p.w / nx, b = p.d / nz; for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) o.caja((i + j) % 2 ? 'a' : 'b', a - 0.006, 0.035, b - 0.006, (i + 0.5 - nx / 2) * a, 0.02, (j + 0.5 - nz / 2) * b); for (const s of [-1, 1]) { o.caja('_plata', p.w + 0.1, 0.03, 0.05, 0, 0.015, s * (p.d / 2 + 0.025)); o.caja('_plata', 0.05, 0.03, p.d + 0.1, s * (p.w / 2 + 0.025), 0.015, 0); } if (p.led) o.luces.push([0, 0.9, 0, 1]); },
  truss(o, p) {
    const s = 0.145, tramo = (A, B) => { const d = V().subVectors(B, A), l = d.length(), q = new THREE.Quaternion().setFromUnitVectors(ARRIBA, d.normalize()), T = (x, y, z) => V(x, y, z).applyQuaternion(q).add(A), e = [[-s, -s], [s, -s], [s, s], [-s, s]]; for (const [x, z] of e) o.barra('truss', T(x, 0, z), T(x, l, z), 0.022, 8); const n = max(1, Math.round(l / 0.42)); for (let i = 0; i < n; i++) for (let k = 0; k < 4; k++) { const a = e[k], b = e[(k + 1) % 4], f = (i + k) % 2; o.barra('truss', T(...(f ? [a[0], i * l / n, a[1]] : [b[0], i * l / n, b[1]])), T(...(f ? [b[0], (i + 1) * l / n, b[1]] : [a[0], (i + 1) * l / n, a[1]])), 0.009, 5); } };
    const W = p.w / 2 - s; for (const x of [-1, 1]) { tramo(V(x * W, 0.03, 0), V(x * W, p.h, 0)); o.caja('truss', 0.6, 0.03, 0.6, x * W, 0.015, 0); } tramo(V(-W - s, p.h - s, 0), V(W + s, p.h - s, 0));
    for (let i = 0; i < p.luces; i++) { const x = (p.luces === 1 ? 0 : -1 + 2 * i / (p.luces - 1)) * (W - 0.4), y = p.h - s * 2 - 0.03; o.caja('_negro', 0.2, 0.09, 0.16, x, y - 0.05, 0); const g = new THREE.CylinderGeometry(0.075, 0.1, 0.24, 16); o.pon('_negro', g, { x, y: y - 0.24, z: 0.07, rx: -0.55 }); o.pon('foco', new THREE.CylinderGeometry(0.085, 0.085, 0.01, 18), { x, y: y - 0.345, z: 0.135, rx: -0.55 }); } if (p.luces) o.luces.push([0, p.h - 0.9, 0.8, 1.6]);
  },
  barra(o, p) {
    o.bloque('frente', p.w - 0.08, 1.02, 0.5, 0, 0.03, -0.05, 0.012); const n = Math.round(p.w / 0.16); for (let i = 0; i < n; i++) o.cil('frente', 0.055, 0.055, 0.98, (i + 0.5 - n / 2) * (p.w - 0.12) / n, 0.04, 0.19, 12); o.bloque('cubierta', p.w, 0.05, 0.68, 0, 1.05, 0, 0.015); o.caja('cubierta', p.w - 0.05, 0.05, 0.56, 0, 0.025, -0.03);
    if (p.repisa) { const z = -1.15; for (const x of [-1, 1]) o.caja('cubierta', 0.05, 2, 0.3, x * (p.w / 2 - 0.1), 1, z); for (const y of [0.9, 1.35, 1.8]) o.caja('cubierta', p.w - 0.2, 0.03, 0.3, 0, y, z); const r = o.rnd; for (const y of [0.915, 1.365]) for (let x = -p.w / 2 + 0.24; x < p.w / 2 - 0.2; x += 0.13) { const h = 0.24 + r() * 0.08; o.torno(r() < 0.5 ? 'botella' : '_vidrio', [[0, 0], [0.036, 0], [0.036, h * 0.6], [0.013, h * 0.76], [0.013, h], [0, h]], x, y, z, 10); } }
    for (let i = 0; i < 4; i++) o.torno('_vidrio', [[0.032, 0], [0.004, 0.006], [0.004, 0.09], [0.036, 0.13], [0.03, 0.2]], p.w / 2 - 0.3 - i * 0.1, 1.1, 0.08, 14);
  },

  mesa_redonda(o, p) {
    mesaBase(o, p, circ(p.d / 2), p.d, p.d, 'r'); if (p.camino && p.mantel !== 'sin') camino(o, p.d, 0.4, 0.34, Y, 0.06);
    for (let i = 0; i < p.n; i++) { const a = ((i + 0.5) / p.n) * TAU, R = p.d / 2 + 0.3; sientate(o, p.silla, sin(a) * R, cos(a) * R, a + PI); if (p.montaje) lugar(o, sin(a) * (p.d / 2 - 0.2), cos(a) * (p.d / 2 - 0.2), a, Y); } centro(o, p.centro, 0, Y, 0);
  },
  mesa_rect(o, p) { mesaRecta(o, p); centro(o, p.centro, 0, Y, 0); if (p.w >= 2.8) for (const s of [-1, 1]) centro(o, p.centro === 'bajo' ? 'velas' : 'no', s * p.w * 0.27, Y, 0); },
  mesa_imperial(o, p) { mesaRecta(o, p); const n = max(1, Math.round(p.w / 1.6)); for (let i = 0; i < n; i++) centro(o, p.centro, ((i + 0.5) / n - 0.5) * p.w, Y, 0); if (p.centro !== 'no' && p.centro !== 'velas') guirnalda(o, (u) => V((u - 0.5) * p.w * 0.94, Y + 0.03, 0), p.w * 0.9, { g: 0.07, dens: 38, flores: 0.2, t: [0.035, 0.06] }); },
  mesa_cuadrada(o, p) {
    mesaBase(o, p, rect(p.d, p.d, 0.04), p.d, p.d, 'c'); if (p.camino && p.mantel !== 'sin') camino(o, p.d, 0.4, 0.34); let q = p.n; for (let k = 0; k < 4; k++) { const c = ceil(q / (4 - k)); q -= c; const a = k * PI / 2; for (let i = 0; i < c; i++) { const t = ((i + 0.5) / c - 0.5) * p.d * 0.92, R = p.d / 2 + 0.3, r2 = p.d / 2 - 0.2; sientate(o, p.silla, cos(a) * t + sin(a) * R, -sin(a) * t + cos(a) * R, a + PI); if (p.montaje) lugar(o, cos(a) * t + sin(a) * r2, -sin(a) * t + cos(a) * r2, a, Y); } } centro(o, p.centro, 0, Y, 0);
  },
  mesa_novios(o, p) { mesaRecta(o, p, 1); centro(o, p.centro, 0, Y, 0.1); guirnalda(o, (u) => V((u - 0.5) * p.w, Y + 0.02 - 0.05 * cos((u - 0.5) * PI), p.d / 2 - 0.03), p.w, { g: 0.14, perfil: (u) => 0.45 + 0.75 * abs(cos(PI * u)) }); for (const s of [-1, 1]) { guirnalda(o, (u) => V(s * (p.w / 2 - 0.06), Y - u * 0.55, p.d / 2 + 0.06), 0.5, { g: 0.13, perfil: (u) => 1 - 0.7 * u }); } },
  mesa_serpentina(o, p) {
    const R = p.d / 2, r = R - p.f, n = max(24, ceil(R * 26)), per = []; for (let i = 0; i <= n; i++) { const a = PI - PI * i / n; per.push([cos(a) * R, -sin(a) * R + R / 2, cos(a), -sin(a)]); } const m = 7; for (let i = 1; i < m; i++) per.push([R - p.f * i / m, R / 2, 0, 1]); for (let i = 0; i <= n; i++) { const a = PI * i / n; per.push([cos(a) * r, -sin(a) * r + R / 2, -cos(a), sin(a)]); } for (let i = 1; i < m; i++) per.push([-r - p.f * i / m, R / 2, 0, 1]);
    if (p.mantel === 'sin') { const g = new THREE.ExtrudeGeometry(new THREE.Shape(per.map(([x, z]) => new THREE.Vector2(x, -z))), { depth: 0.04, bevelEnabled: false }); g.rotateX(-PI / 2); o.pon('mantel', g, { y: Y - 0.04 }); for (let i = 0; i < 5; i++) { const a = PI * (0.06 + 0.22 * i); for (const q of [R - 0.08, r + 0.08]) o.caja('mantel', 0.06, Y - 0.04, 0.06, cos(a) * q, (Y - 0.04) / 2, -sin(a) * q + R / 2); } } else mantel(o, 'mantel', per, Y, p.mantel === 'largo' ? 0.012 : Y - 0.3, 0.03, 0.022);
  },
  mesa_coctel(o, p) {
    const r = p.d / 2, h = 1.1; if (p.mono) { o.torno('mantel', [[0, h], [r, h], [r + 0.004, h - 0.03], [r * 0.62, h - 0.32], [r * 0.24, h * 0.52], [r * 0.4, h * 0.25], [r * 0.82, 0.02]], 0, 0, 0, 40); o.toro('camino', r * 0.25, 0.026, 0, h * 0.52, 0, { rx: PI / 2 }, 24); for (const s of [-1, 1]) o.pon('camino', new THREE.SphereGeometry(0.07, 12, 8), { x: s * 0.06, y: h * 0.53, z: r * 0.3, rz: s * 0.3, e: [1, 0.6, 0.4] }); }
    else { o.cil('mantel', r, r, 0.035, 0, h - 0.035, 0, 36); o.cil('mantel', 0.035, 0.035, h - 0.05, 0, 0.02, 0, 14); o.cil('mantel', 0.05, r * 0.75, 0.03, 0, 0, 0, 30); }
    for (let i = 0; i < p.n; i++) { const a = i / p.n * TAU; sientate(o, 'banco', sin(a) * (r + 0.24), cos(a) * (r + 0.24), 0); }
  },
  mesa_postres(o, p) {
    mesaBase(o, p, rect(p.w, p.d, 0.04), p.w, p.d, 'c'); const r = o.rnd, n = max(3, Math.round(p.w / 0.42));
    for (let i = 0; i < n; i++) { const x = ((i + 0.5) / n - 0.5) * (p.w - 0.1), atras = i % 2, z = atras ? -0.13 : 0.1, h = atras ? 0.3 : 0.12; if (i === (n >> 1)) { domo(o, x, Y + 0.16, -0.12, 0.17); o.torno('base', [[0, 0], [0.07, 0], [0.1, 0.12], [0, 0.12]], x, Y, -0.12, 18); continue; }
      o.torno('base', [[0, 0], [0.07, 0], [0.02, 0.02], [0.015, h - 0.02], [0.16, h], [0.16, h + 0.01], [0, h + 0.01]], x, Y, z, 24); const y = Y + h + 0.01;
      if (i % 4 === 1) for (let k = 0; k < 3; k++) o.cil(k % 2 ? 'camino' : 'betun', 0.12 - k * 0.03, 0.12 - k * 0.03, 0.075, x, y + k * 0.075, z, 24); else for (let k = 0; k < 12; k++) { const a = k < 8 ? k / 8 * TAU : k * TAU / 4, d = k < 8 ? 0.115 : 0.045, px = x + cos(a) * d, pz = z + sin(a) * d; if (i % 4 === 2) { o.cil('betun', 0.024, 0.024, 0.012, px, y, pz, 10); o.cil('camino', 0.022, 0.022, 0.008, px, y + 0.012, pz, 10); o.cil('betun', 0.024, 0.024, 0.012, px, y + 0.02, pz, 10); } else { o.cil('camino', 0.026, 0.02, 0.03, px, y, pz, 10); o.esf('betun', 0.026, px, y + 0.038, pz, 8, 6, 1, 0.9 + r() * 0.15); } } }
    for (let i = 0; i < n - 1; i++) { const x = ((i + 1) / n - 0.5) * (p.w - 0.1); o.torno('_vidrio', [[0, 0], [0.05, 0], [0.06, 0.06], [0.05, 0.14], [0.055, 0.16]], x, Y, 0.27, 16); for (let k = 0; k < 9; k++) o.esf(k % 3 ? 'camino' : 'betun', 0.017, x + cos(k * 2.4) * 0.028, Y + 0.02 + k * 0.009, 0.27 + sin(k * 2.4) * 0.028, 6, 5); }
  },

  fila_sillas(o, p) { for (let i = 0; i < p.n; i++) sientate(o, p.silla, (i + 0.5 - p.n / 2) * 0.52, 0, 0); }, banco_alto(o) { sientate(o, 'banco', 0, 0, 0); },
  sofa(o, p) {
    const w = p.w, t = 'tapiz'; o.bloque(t, w, 0.25, 0.82, 0, 0.13, 0, 0.04); o.bloque(t, w - 0.02, 0.48, 0.2, 0, 0.34, -0.31, 0.07, { rx: -0.08 }); for (const x of [-1, 1]) o.bloque(t, 0.16, 0.36, 0.8, x * (w / 2 - 0.08), 0.24, 0.01, 0.06); const n = max(1, Math.round((w - 0.32) / 0.75)), a = (w - 0.33) / n; for (let i = 0; i < n; i++) o.bloque(t, a - 0.01, 0.15, 0.62, (i + 0.5 - n / 2) * a, 0.36, 0.08, 0.05);
    for (const x of w > 1.3 ? [-1, 1] : [0]) o.pon('cojin', new THREE.SphereGeometry(0.21, 18, 12), { x: x * (w / 2 - 0.36), y: 0.68, z: -0.08, rx: -0.3, rz: x * 0.16, e: [1, 1, 0.38] }); if (w > 1.3) o.pon('cojin', new THREE.SphereGeometry(0.17, 18, 12), { x: w / 2 - 0.62, y: 0.63, z: 0.03, rx: -0.42, e: [1.25, 0.8, 0.4] }); for (const x of [-1, 1]) for (const z of [-0.32, 0.32]) o.cil('pata', 0.02, 0.012, 0.14, x * (w / 2 - 0.12), 0, z, 10);
  },
  trono(o) {
    const m = 'marco'; for (const x of [-1, 1]) for (const z of [-0.28, 0.3]) o.cil(m, 0.045, 0.02, 0.3, x * 0.36, 0, z, 12); o.bloque(m, 0.88, 0.1, 0.78, 0, 0.27, 0, 0.03); o.bloque('tapiz', 0.68, 0.17, 0.66, 0, 0.36, 0.04, 0.07); const s = arcoPanel(0.8, 1.32), e = arcoPanel(0.66, 1.2); o.placa(m, s, 0.09, { y: 0.35, z: -0.37, rx: -0.08 }, 0.025); o.placa('tapiz', e, 0.08, { y: 0.38, z: -0.33, rx: -0.08 }, 0.03);
    for (let j = 0; j < 4; j++) for (let i = 0; i < 3 + (j % 2); i++) o.esf(m, 0.013, (i - (2 + (j % 2)) / 2) * 0.16, 0.72 + j * 0.17, -0.25 - (0.34 + j * 0.17) * 0.08, 8, 6); for (const x of [-1, 1]) { o.tubo(m, [V(x * 0.4, 0.92, -0.3), V(x * 0.43, 0.78, -0.02), V(x * 0.43, 0.72, 0.26), V(x * 0.4, 0.56, 0.32), V(x * 0.38, 0.34, 0.3)], 0.032, 20, 10); o.pon('tapiz', new THREE.SphereGeometry(0.06, 12, 8), { x: x * 0.43, y: 0.78, z: 0.08, e: [0.9, 0.6, 2.6] }); }
    o.esf(m, 0.055, 0, 1.71, -0.44, 14, 10); for (const x of [-1, 1]) o.esf(m, 0.032, x * 0.11, 1.68, -0.43, 10, 8);
  },
  puff(o, p) { const r = p.d / 2; o.torno('tapiz', [[0, 0.03], [r * 0.94, 0.03], [r, 0.08], [r, 0.36], [r * 0.93, 0.42], [0, 0.43]], 0, 0, 0, 36); o.toro('pata', r * 0.97, 0.014, 0, 0.03, 0, { rx: PI / 2 }, 36); },
  mesa_lounge(o, p) { const r = p.d / 2; o.torno('cubierta', [[0, 0], [r - 0.01, 0], [r, 0.01], [r - 0.004, 0.028], [0, 0.03]], 0, 0.39, 0, 48); for (let i = 0; i < 3; i++) { const a = i * TAU / 3; o.tubo('pata', [V(cos(a) * r * 0.85, 0.39, sin(a) * r * 0.85), V(cos(a) * r * 0.35, 0.2, sin(a) * r * 0.35), V(cos(a) * r * 0.75, 0.01, sin(a) * r * 0.75)], 0.012, 16, 8); } o.toro('pata', r * 0.75, 0.01, 0, 0.012, 0, { rx: PI / 2 }, 40); },

  centro_bajo(o, p) { const r = p.d / 2; o.torno('base', [[0, 0], [r * 0.4, 0], [r * 0.55, r * 0.25], [r * 0.5, r * 0.5], [0, r * 0.5]], 0, 0, 0, 22); domo(o, 0, r * 0.75, 0, r); },
  centro_alto(o, p) { baseAlta(o, 0, 0, 0, p.h); domo(o, 0, p.h + p.d * 0.17, 0, p.d / 2, { alto: 0.85, desde: -0.45 }); },
  arreglo_piso(o, p) { monticulo(o, p.w, p.h, min(0.36, p.w * 0.25)); },
  guia_floral(o, p) { guirnalda(o, (u) => V((u - 0.5) * p.w, 0.06, 0.05 * sin(u * p.w * 4)), p.w, { g: 0.1, dens: 64, flores: p.flores / 100 }); },
  pampas(o, p) {
    const h = p.h, j = h * 0.36, r = o.rnd; o.torno('jarron', [[0, 0], [j * 0.24, 0], [j * 0.42, j * 0.4], [j * 0.34, j * 0.75], [j * 0.15, j * 0.92], [j * 0.18, j], [j * 0.13, j], [j * 0.1, j * 0.9]], 0, 0, 0, 30);
    for (let i = 0; i < 14; i++) { const a = i * 2.4, k = 0.1 + 0.2 * r(), L = h * (0.72 + r() * 0.28), q = (t) => V(cos(a) * k * h * t * t, j * 0.8 + (L - j * 0.8) * t, sin(a) * k * h * t * t); o.tubo('pampa', [q(0), q(0.4), q(0.7)], 0.004, 8, 4); for (let s = 0; s < 46; s++) { const t = 0.52 + 0.48 * s / 46, c = q(t), w = 0.055 * sin(PI * (0.1 + 0.88 * s / 46)) * h, b = r() * TAU; o.pon('pampa', petalo(w * 1.5 + 0.02, 0.006, 0.9, 0), { x: c.x, y: c.y, z: c.z, ry: b, rx: -0.3 }, 0.8 + r() * 0.35); } }
  },
  palma(o, p) {
    const h = p.h, r = o.rnd, m = h * 0.2; o.torno('maceta', [[0, 0], [m * 0.6, 0], [m * 0.78, m * 1.25], [m * 0.7, m * 1.25], [m * 0.66, m * 1.1], [0, m * 1.1]], 0, 0, 0, 28); for (let i = 0; i < 13; i++) { const a = i * 2.4, incl = 0.25 + (i / 13) * 0.55, L = h * (0.95 - i * 0.02), q = (t) => V(cos(a) * incl * L * 0.62 * t ** 1.4, m * 1.1 + (L - m) * (t * (1 - incl * 0.15) - incl * 0.55 * t ** 3), sin(a) * incl * L * 0.62 * t ** 1.4); o.tubo('hoja', [q(0), q(0.35), q(0.7), q(1)], 0.006 * h, 10, 5); for (let s = 0; s < 18; s++) { const t = 0.3 + 0.7 * s / 18, c = q(t); for (const l of [-1, 1]) o.pon('hoja', petalo(h * 0.17 * sin(PI * (0.18 + 0.75 * s / 18)), h * 0.012, 0.35, 0.05), { x: c.x, y: c.y, z: c.z, ry: -a + PI / 2 + l * 1 }, 0.8 + r() * 0.3); } }
  },
  globos_guia(o, p) {
    const { w, h } = p, K = { medio: [[-w / 2 + 0.25, h], [-w / 2 + 0.2, h * 0.62], [-w / 2 + 0.22, h * 0.25], [-w * 0.18, 0.18], [w * 0.2, 0.16], [w / 2 - 0.2, 0.12]], arco: [[-w / 2 + 0.2, 0.2], [-w / 2 + 0.2, h * 0.6], [-w * 0.25, h - 0.12], [0, h - 0.02], [w * 0.25, h - 0.12], [w / 2 - 0.2, h * 0.6], [w / 2 - 0.2, 0.2]], piso: [[-w / 2 + 0.2, 0.18], [-w * 0.2, min(h, 0.5)], [w * 0.2, 0.22], [w / 2 - 0.2, 0.14]] }[p.forma], c = new THREE.CatmullRomCurve3(K.map(([x, y]) => V(x, y, 0))); globos(o, (u) => c.getPointAt(min(1, u)), c.getLength(), 0.2);
  },
  globos_columna(o, p) { globos(o, (u) => V(0.03 * sin(u * 9), 0.15 + u * (p.h - 0.45), 0), p.h, 0.19); o.esf('g4', 0.21, 0, p.h - 0.2, 0, 20, 14); o.cil('_plata', 0.2, 0.2, 0.02, 0, 0, 0, 24); },

  pastel(o, p) {
    const H = 0.13, r0 = p.d / 2; o.torno('base', [[0, 0], [r0 * 0.62, 0], [r0 * 0.3, 0.03], [r0 * 0.3, 0.06], [r0 * 1.12, 0.075], [r0 * 1.12, 0.085], [0, 0.085]], 0, 0, 0, 40); let y = 0.085; for (let i = 0; i < p.pisos; i++) { const r = r0 * (1 - i / (p.pisos + 0.6)); o.torno('betun', [[0, 0], [r, 0], [r, H - 0.012], [r - 0.01, H], [0, H]], 0, y, 0, 44); o.torno('liston', [[r + 0.001, 0], [r + 0.004, 0.002], [r + 0.004, 0.022], [r + 0.001, 0.024]], 0, y, 0, 44);
      if (p.flor) { const r2 = r0 * (1 - (i + 1) / (p.pisos + 0.6)), a0 = i * 1.9 + 0.6; for (let k = 0; k < 7; k++) { const a = a0 + k * 0.17, cl = 'abhabah'[k]; if (i < p.pisos - 1) brote(o, cos(a) * (r2 + 0.02), y + H + 0.008, sin(a) * (r2 + 0.02), V(cos(a), 1.1, sin(a)), cl === 'h' ? 0.045 : 0.03, cl); } } y += H; } if (p.flor) domo(o, 0, y + 0.015, 0, max(0.05, r0 * 0.32), { t: 0.034 });
  },
  pedestales(o, p) { const c = (k, r, h, x, z) => o.torno(k, [[0, 0], [r, 0], [r, h - 0.008], [r - 0.008, h], [0, h]], x, 0, z, 44), r = p.d / 2; c('c1', r, p.h, 0, 0); c('c2', r * 0.92, p.h * 0.72, -r * 2.15, 0.12); c('c3', r * 0.85, p.h * 0.48, r * 1.8, r * 1.1); },
  velas_piso(o, p) { velas(o, 0, 0, 0, p.n, 0.12 + 0.02 * p.n, 'vidrio', 'vela', 'foco', 1.7); o.luces.push([0, 0.6, 0, 0.35]); }, candelabro(o, p) { candelabro(o, 0, 0, 0, p.h, 'vela', 'foco'); o.luces.push([0, p.h, 0, 0.35]); },
  pasillo(o, p) { o.caja('tela', p.w, 0.012, p.d, 0, 0.007, 0); if (p.petalos) { const r = o.rnd, g = petalo(0.045, 0.02, 0.2, 0.01); for (let i = 0; i < p.d * 90; i++) { const s = r() < 0.5 ? -1 : 1; o.pon('flor1', g, { x: s * (p.w / 2 - r() ** 2 * p.w * 0.28 - 0.02), y: 0.016, z: (r() - 0.5) * p.d, ry: r() * TAU, rx: r() * 0.4 }, 0.85 + r() * 0.25); } } },
  letrero(o, p) {
    const h = p.h * 0.62, w = h * 0.72, m = { rx: -0.14 }; o.bloque('tabla', w, 0.022, h, 0, p.h * 0.62, 0.085, 0.006, { rx: PI / 2 - 0.14 }); for (const x of [-1, 1]) o.barra('marco', V(x * w * 0.42, 0, 0.2), V(x * w * 0.1, p.h, -0.05), 0.014); o.barra('marco', V(0, 0, -0.36), V(0, p.h * 0.95, -0.05), 0.013); o.caja('marco', w * 1.02, 0.03, 0.06, 0, p.h * 0.3, 0.155);
    const pal = p.texto.split(/\s+/), lin = []; for (const q of pal) { if (lin.length && (lin.at(-1) + ' ' + q).length <= 12) lin[lin.length - 1] += ' ' + q; else lin.push(q); } const filas = lin.slice(0, 5), t = filas.map((l) => textoFormas(l, 'italic 600 $px "Bodoni Moda", Didot, Georgia, serif', 110)), k = min(w * 0.8 / max(...t.map((q) => q.x1 - q.x0)), h * 0.75 / (filas.length * 135)); const nx = new THREE.Matrix4().makeRotationX(-0.14).setPosition(0, p.h * 0.62, 0.111);
    t.forEach((q, i) => { if (!q.pol.length) return; for (const s of formas(q.pol, k, (q.x0 + q.x1) / 2, 123 + ((filas.length - 1) / 2 - i) * -135 - 35)) { const g = new THREE.ExtrudeGeometry(s, { depth: 0.004, bevelEnabled: false }); o.pon('tinta', g, nx); } });
    if (p.flor) { const y = p.h * 0.62 - h / 2 + 0.05; guirnalda(o, (u) => V(-w * 0.52 + u * w * 0.62, y + (1 - u) * 0.16 * (1 - u), 0.21), 0.7, { g: 0.09, dens: 42, t: [0.035, 0.06], perfil: (u) => 1.1 - 0.7 * u }); }
  },
  candil(o, p) {
    const R = p.d / 2, y = p.alt, r = R * 0.024; o.barra('base', V(0, y + R * 0.5, 0), V(0, y + R * 0.5 + 1, 0), 0.008); [[1, 0], [0.68, 0.32], [0.36, 0.58]].forEach(([k, dy], j) => { o.toro('base', R * k, r, 0, y + R * dy, 0, { rx: PI / 2 }, 48); const n = Math.round(26 * k + 6); for (let i = 0; i < n; i++) { const a = i / n * TAU, x = cos(a) * R * k, z = sin(a) * R * k; for (let q = 0; q < 4 - (j > 1); q++) o.pon('cristal', new THREE.OctahedronGeometry(R * 0.032), { x, y: y + R * (dy - 0.06 - q * 0.07), z, e: [0.75, 1.35, 0.75] }); if (i % 3 === 0) o.esf('foco', R * 0.038, x, y + R * (dy + 0.07), z, 8, 6, [0.8, 1.5, 0.8]); } }); for (let i = 0; i < 4; i++) { const a = i * PI / 2; o.barra('base', V(cos(a) * R, y, sin(a) * R), V(0, y + R * 0.95, 0), 0.005, 6); } o.luces.push([0, y - 0.2, 0, 2]);
  },
  focos(o, p) { const n = p.hilos; for (let i = 0; i < n; i++) { const z = n === 1 ? 0 : (i / (n - 1) - 0.5) * p.d, f = (u) => V((u - 0.5) * p.w, p.alt - 0.42 * 4 * u * (1 - u) * min(1, p.w / 8), z), c = ceil(p.w / 0.6); o.tubo('cable', Array.from({ length: 9 }, (_, k) => f(k / 8)), 0.0045, 30, 4); for (let k = 0; k < c; k++) { const q = f((k + 0.5) / c); o.cil('cable', 0.014, 0.014, 0.04, q.x, q.y - 0.045, q.z, 7); o.esf('foco', 0.034, q.x, q.y - 0.08, q.z, 9, 7, [1, 1.2, 1]); } } for (const a of [-1, 1]) for (const b of [-1, 1]) o.luces.push([a * p.w * 0.25, p.alt - 0.5, b * p.d * 0.3, 1.25]); },
  plafon(o, p) { const R = p.w / 2; for (let i = 0; i < p.n; i++) { const a = i / p.n * TAU, b = TAU / p.n * 0.92; o.sup('tela', 8, 18, (u, v) => { const r = 0.12 + (R - 0.12) * v, c = (u - 0.5) * b * (0.35 + 0.65 * v), s = 4 * v * (1 - v); return [cos(a + c) * r, p.alt - s * p.w * 0.055 - (1 - (2 * u - 1) ** 2) * 0.12 * v, sin(a + c) * r]; }, null, [2, R * 3]); } o.pon('tela', new THREE.SphereGeometry(0.22, 18, 10), { y: p.alt - 0.03, e: [1, 0.5, 1] }); },
  persona(o, p) {
    const k = p.h / 1.7, c = 'cuerpo'; const e = (r, x, y, z, s) => o.pon(c, new THREE.SphereGeometry(r, 18, 14), { x: x * k, y: y * k, z: z * k, e: s.map((q) => q * k) }); e(0.105, 0, 1.585, 0.01, [0.82, 1.08, 0.95]); o.cil(c, 0.045 * k, 0.05 * k, 0.12 * k, 0, 1.42 * k, 0, 14); o.torno(c, [[0, 0.88], [0.15, 0.9], [0.125, 1.08], [0.165, 1.28], [0.15, 1.4], [0.06, 1.45], [0, 1.46]].map(([a, b]) => [a * k, b * k]), 0, 0, 0, 24, [1.12, 1, 0.68]);
    for (const x of [-1, 1]) { o.tubo(c, [V(x * 0.17, 1.38, 0), V(x * 0.225, 1.12, -0.02), V(x * 0.215, 0.85, 0.05)].map((v) => v.multiplyScalar(k)), 0.035 * k, 12, 9); o.tubo(c, [V(x * 0.085, 0.95, 0), V(x * 0.095, 0.5, 0.01), V(x * 0.095, 0.06, -0.02)].map((v) => v.multiplyScalar(k)), 0.06 * k, 12, 10); e(0.05, x * 0.095, 0.045, 0.04, [0.9, 0.85, 2.1]); }
  },
  figura(o, p, dib) {
    if (!dib) return; const k = p.h / dib.h, y0 = p.base && !o.plano ? 0.03 : 0; dib.capas.forEach((c, i) => { for (const s of formas(c.polis, k, dib.w / 2, dib.h)) o.placa(`c${i}`, s, p.g, { y: y0, z: i ? p.g : 0 }, 0.0015); });
    if (p.base && !o.plano) { const w = dib.w * k; for (const x of [-0.25, 0.25]) pie(o, 'soporte', x * w, 0, p.h * 0.55); o.caja('soporte', w * 0.6, 0.03, 0.12, 0, 0.015, 0); }
  },
  coroplast(o, p, dib) {
    const g = +p.cal / 1000, sil = p.forma === 'silueta' && dib?.capas.length, b = sil && limites(dib), alto = o.plano ? 0 : { estacas: 0.35, caballete: 0.5 }[p.montaje] || 0, W = p.w, H = p.h; let fs, uv;
    if (sil) { const kx = W / b.w, ky = H / b.h; fs = dib.capas[0].polis.map(([e, ...hs]) => { const P = (q) => q.map(([x, y]) => new THREE.Vector2((x - b.x - b.w / 2) * kx, (b.y + b.h - y) * ky)), s = new THREE.Shape(P(e)); s.holes = hs.map((q) => new THREE.Path(P(q))); return s; }); uv = (x, y) => [(x / kx + b.w / 2 + b.x) / dib.w, 1 - (b.y + b.h - y / ky) / dib.h]; o.arte = [dib.w * kx, dib.h * ky]; }
    else { let s = new THREE.Shape(); if (p.forma === 'circulo') s.absellipse(0, H / 2, W / 2, H / 2, 0, TAU); else if (p.forma === 'arco') s = arcoPanel(W, H); else { const r = p.forma === 'redondo' ? min(W, H) * 0.12 : 0.004, a = W / 2; s.moveTo(-a + r, 0); s.lineTo(a - r, 0); s.absarc(a - r, r, r, -PI / 2, 0); s.lineTo(a, H - r); s.absarc(a - r, H - r, r, 0, PI / 2); s.lineTo(-a + r, H); s.absarc(-a + r, H - r, r, PI / 2, PI); s.lineTo(-a, r); s.absarc(-a + r, r, r, PI, PI * 1.5); } fs = [s]; uv = (x, y) => [x / W + 0.5, y / H]; o.arte = [W, H]; }
    for (const s of fs) { o.placa('canto', s, g, { y: alto, z: -g }, 0.0004); o.cara(s, uv, { y: alto, z: 0.002 }); }
    if (o.plano || p.montaje === 'sin') return;
    if (p.montaje === 'patas') for (const x of [-1, 1]) pie(o, 'soporte', x * W * 0.24, -g - 0.012, H * 0.5);
    if (p.montaje === 'estacas') for (const x of [-1, 1]) { const X = x * W * 0.24; o.barra('soporte', V(X, 0, -g - 0.006), V(X, alto + H * 0.4, -g - 0.006), 0.005, 6); o.barra('soporte', V(X - 0.1, alto - 0.12, -g - 0.006), V(X + 0.1, alto - 0.12, -g - 0.006), 0.005, 6); }
    if (p.montaje === 'caballete') { const w = max(0.3, W * 0.42); for (const x of [-1, 1]) o.barra('soporte', V(x * w, 0, -g - 0.03), V(x * w * 0.35, alto + H * 0.92, -g - 0.05), 0.016); o.barra('soporte', V(0, 0, -0.5), V(0, alto + H * 0.9, -g - 0.06), 0.014); o.caja('soporte', max(W * 0.75, w * 2), 0.03, 0.07, 0, alto - 0.015, 0.012); }
  },
  nombre(o, p) {
    const css = fuente(p.letra), t = textoFormas(p.texto, css, 170, 80); if (!t.pol.length) return; const k = p.h / (t.y1 - t.y0), cx = (t.x0 + t.x1) / 2, m = 11, y0 = p.base ? 0.025 : 0, w = (t.x1 - t.x0) * k;
    if (p.contorno) for (const s of formas(textoFormas(p.texto, css, 170, 80, m).pol, k, cx, t.y1 + m)) o.placa('contorno', s, 0.006, { y: y0, z: -0.006 }, 0.0005);
    for (const s of formas(t.pol, k, cx, t.y1 + (p.contorno ? m : 0))) o.placa('letra', s, p.g, { y: y0 }, min(0.002, p.g / 4));
    if (p.base) { o.bloque('soporte', max(0.16, w * 0.72), 0.022, 0.16, 0, 0, 0, 0.006); for (const x of [-0.24, 0.24]) o.barra('soporte', V(x * w, 0.02, -0.014), V(x * w, y0 + p.h * 0.55, -0.014), 0.005, 6); }
  },
  estructura_img(o, p, dib) {
    if (!dib?.capas.length) return; const b = limites(dib), k = p.h / b.h, F = p.fondo > 0.02 ? p.fondo : 0, cx = b.x + b.w / 2, by = b.y + b.h, W = b.w * k, ls = dib.capas[0].polis, fs = formas(ls, k, cx, by), M2 = ([x, y]) => [(x - cx) * k, (by - y) * k], uv = (x, y) => [(x / k + cx) / dib.w, 1 - (by - y / k) / dib.h]; o.arte = [dib.w * k, dib.h * k];
    const lz = ls.flat().map((q) => suavizar(q, 1.15, 0).map(M2)).filter((q) => hypot(max(...q.map((v) => v[0])) - min(...q.map((v) => v[0])), max(...q.map((v) => v[1])) - min(...q.map((v) => v[1]))) > p.h * 0.05);
    const cruces = (eje, v) => { const r = []; for (const q of lz) for (let i = 0; i < q.length; i++) { const A = q[i], B = q[(i + 1) % q.length], c = eje, d = 1 - eje; if (A[c] > v !== B[c] > v) r.push(A[d] + ((B[d] - A[d]) * (v - A[c])) / (B[c] - A[c])); } return r.sort((x, y) => x - y); };
    if (p.modo === 'torno') { const n = 64, pf = [[0, 0]]; for (let i = 0; i <= n; i++) { const c = cruces(1, max(0.002, min(0.998, i / n)) * p.h); if (c.length) pf.push([(c.at(-1) - c[0]) / 2, (i / n) * p.h]); } pf.push([0, p.h]); o.torno('relleno', pf, 0, 0, 0, 56); return; }
    if (p.modo === 'volumen') { const g = max(0.02, F); for (const s of fs) { o.placa('relleno', s, g, { z: -g / 2 }, 0.004); if (p.cara) o.cara(s, uv, { z: g / 2 + 0.003 }); } }
    else {
      const zs = F ? [-F / 2, F / 2] : [0], r = p.tubo / 2;
      for (const q of lz) {
        const s = q.filter((v, i) => { const a = q[(i + q.length - 1) % q.length]; return hypot(v[0] - a[0], v[1] - a[1]) > 0.004; }); if (s.length < 3) continue;
        for (const z of zs) s.forEach((A, i) => { const B = s[(i + 1) % s.length]; if (hypot(A[0] - B[0], A[1] - B[1]) > 0.001) o.barra('marco', V(A[0], A[1] + r, z), V(B[0], B[1] + r, z), r, 8); o.esf('marco', r, A[0], A[1] + r, z, 8, 6); });
        if (F) { let d = 1e9; s.forEach((A, i) => { const B = s[(i + 1) % s.length], l = hypot(A[0] - B[0], A[1] - B[1]); for (let t = 0; t < l; t += 0.02) { d += 0.02; if (d >= 0.6) { d = 0; const x = A[0] + (B[0] - A[0]) * t / l, y = A[1] + (B[1] - A[1]) * t / l + r; o.barra('marco', V(x, y, -F / 2), V(x, y, F / 2), r * 0.8, 8); } } }); }
      }
      const zr = -F / 2; if (['tela', 'panel', 'foto'].includes(p.relleno)) for (const s of fs) { o.placa('relleno', s, p.relleno === 'panel' ? 0.018 : 0.006, { y: r, z: zr - 0.003 }, 0.001); if (p.relleno === 'foto') o.cara(s, uv, { y: r, z: zr + 0.006 }); }
      if (p.relleno === 'flores') { const a = max(0.115, sqrt((W * p.h) / 1500)), R = o.rnd; for (const s of fs) o.placa('follaje', s, 0.01, { y: r, z: zr - 0.02 }, 0.001); for (let y = a / 2; y < p.h; y += a) { const c = cruces(1, y); for (let i = 0; i + 1 < c.length; i += 2) for (let x = c[i] + a * 0.4 * R(); x < c[i + 1]; x += a) { brote(o, x, y + r + (R() - 0.5) * a * 0.5, zr + 0.01 + R() * 0.05, V(R() * 0.7 - 0.35, R() * 0.7 - 0.25, 1), a * (0.44 + R() * 0.3), R() > 0.4 ? 'a' : 'b'); if (R() < 0.3) brote(o, x + a * 0.4, y, zr, V(R() - 0.5, R() - 0.5, 0.9), a * 0.65, 'h'); } } }
      if (p.base && !o.plano) { const bajos = lz.flat().filter((v) => v[1] < p.h * 0.05).map((v) => v[0]), xs = [min(...bajos, -W * 0.18), max(...bajos, W * 0.18)], D = max(0.45, F + 0.2); for (const x of xs) { const y = cruces(0, x + 1e-5)[0] ?? 0; o.caja('marco', 0.1, 0.012, D, x, 0.006, 0); if (y > 0.03) for (const z of zs) o.barra('marco', V(x, 0, z), V(x, y + r, z), r, 8); } if (xs[1] - xs[0] < W * 0.6) o.caja('marco', xs[1] - xs[0], 0.012, 0.06, (xs[0] + xs[1]) / 2, 0.006, 0); }
    }
    if (p.flores) { const q = lz.reduce((a, c) => (c.length > a.length ? c : a), lz[0] || [[0, 0]]), ac = [0]; q.forEach((v, i) => { const n = q[(i + 1) % q.length]; ac.push(ac[i] + hypot(v[0] - n[0], v[1] - n[1])); }); const T = ac.at(-1), ini = q.reduce((m, v, i) => (v[1] * 1.2 - v[0] > q[m][1] * 1.2 - q[m][0] ? i : m), 0), f = p.flores / 100, z = (F || (p.modo === 'volumen' ? 0.02 : 0)) / 2 + 0.03; const en = (u) => { const s = (((ac[ini] + (u - 0.5) * f * T) % T) + T) % T; let i = 0; while (i < q.length - 1 && ac[i + 1] < s) i++; const A = q[i], B = q[(i + 1) % q.length], t = (s - ac[i]) / (ac[i + 1] - ac[i] || 1); return V(A[0] + (B[0] - A[0]) * t, max(0.08, A[1] + (B[1] - A[1]) * t), z); }; guirnalda(o, en, T * f, { g: 0.17, perfil: (u) => 0.4 + 0.75 * sin(PI * u) }); }
  },
  armado(o, p) {
    const e = p.esc / 100, id = coloresArmado(p.piezas), v = (a) => V(a[0] * e, a[1] * e, a[2] * e);
    for (const q of p.piezas) {
      const s = id.get(`${q.color}|${q.fin}`), g = (q.g || [0, 0, 0]).map((x) => (x * PI) / 180), r = { rx: g[0], ry: g[1], rz: g[2] }, [x, y, z] = (q.c || [0, 0, 0]).map((n) => n * e), giro = new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(...g)), V(1, 1, 1));
      if (q.f === 'tubo') o.barra(s, v(q.a), v(q.b), q.r * e, 12); else if (q.f === 'curva') o.tubo(s, q.pts.map(v), q.r * e, min(160, q.pts.length * 12), 10); else if (q.f === 'aro') o.toro(s, q.d * e / 2, q.r * e, x, y, z, r, 72);
      else if (q.f === 'caja') o.caja(s, q.t[0] * e, q.t[1] * e, q.t[2] * e, x, y, z, r); else if (q.f === 'cilindro') o.cil(s, q.d2 * e / 2, q.d * e / 2, q.h * e, x, y, z, 40, r); else if (q.f === 'esfera') o.esf(s, q.d * e / 2, x, y, z, 28, 18);
      else if (q.f === 'panel') { const w = q.w * e, h = q.h * e; let f; if (q.forma === 'arco') f = arcoPanel(w, h); else { f = new THREE.Shape(); if (q.forma === 'circulo') f.absellipse(0, h / 2, w / 2, h / 2, 0, TAU); else { f.moveTo(-w / 2, 0); f.lineTo(w / 2, 0); f.lineTo(w / 2, h); f.lineTo(-w / 2, h); } } const G = q.grosor * e; o.placa(s, f, G, giro.clone().multiply(new THREE.Matrix4().makeTranslation(0, 0, -G / 2)), 0.003); }
      else if (q.f === 'tela') { const t = new Obra(3), w = q.w * e, h = q.h * e; if (q.sentido === 'horizontal') drapeada(t, 't', w, h, 0, 0, 0); else cortina(t, 't', w, h, 0, 0, 0, { ondas: max(2, Math.round(w * 6)), fondo: 0.045 }); o.pon(s, t.fin().partes.t, giro); }
      else if (q.f === 'texto') { const t = textoFormas(q.texto, fuente(q.letra), 150, 60); if (t.pol.length) for (const f of formas(t.pol, (q.h * e) / (t.y1 - t.y0), (t.x0 + t.x1) / 2, t.y1)) o.placa(s, f, 0.02, giro, 0.001); }
      else { const c = new THREE.CatmullRomCurve3(q.pts.map(v)), l = c.getLength(), f = (u) => c.getPointAt(min(1, max(0, u))); if (q.f === 'flores') guirnalda(o, f, l, { g: q.grosor * e, dens: min(150, 40 + q.grosor * 170), perfil: () => 1 }); else globos(o, f, l, q.grosor * e); }
    }
  },
};
for (const t of ['tiffany', 'crossback', 'ghost', 'plegable', 'luis', 'funda']) C[`silla_${t}`] = (o) => sientate(o, t, 0, 0, 0);

/** Acuesta la pieza: arriba queda como techo (de frente al piso, con cables); abajo, como tapete. */
function acuesta(o, it) {
  const p = it.p, H = p.h ?? p.d + 0.12, arriba = it.e >= 1.2; let y0 = 1e9;
  for (const [k, s] of Object.entries(o.s)) { const cuelga = arriba && k === 'tela' ? min(0.55, H * 0.1) : 0; for (let i = 0; i < s.p.length; i += 3) { const y = s.p[i + 1], z = s.p[i + 2] + (cuelga ? cuelga * sin(PI * min(1, max(0, y / H))) : 0), ny = s.n[i + 1], nz = s.n[i + 2]; if (arriba) { s.p[i + 1] = -z; s.p[i + 2] = y - H / 2; s.n[i + 1] = -nz; s.n[i + 2] = ny; } else { s.p[i + 1] = z; s.p[i + 2] = H / 2 - y; s.n[i + 1] = nz; s.n[i + 2] = -ny; } y0 = min(y0, s.p[i + 1]); } }
  if (!arriba) for (const s of Object.values(o.s)) for (let i = 1; i < s.p.length; i += 3) s.p[i] += 0.004 - y0;
  else { const w = p.w ?? (o.ancho || H), c = it.tipo === 'arco_circular' ? 0.35 : 0.48; for (const x of [-1, 1]) for (const z of [-1, 1]) o.barra('_cable', V(x * w * c, 0, z * H * c), V(x * w * c, 1.1, z * H * c), 0.004, 5); }
}
export function construir(it, dibujos = {}) { const o = new Obra(41); o.plano = !!it.p.plano; const d = dibujos[it.p.img]; if (o.plano && d) { const b = limites(d); o.ancho = it.p.h * (it.tipo === 'figura' ? d.w / d.h : b.w / b.h); } C[it.tipo](o, it.p, d); if (o.plano) acuesta(o, it); return o.fin(); }

/* ── Materiales ── */
function lienzo(n, fn) { const c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d'); fn(x, n); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t; }
let TX;
export function texturas() {
  if (TX) return TX; const r = azar(9);
  const ruido = (x, n, a, b) => { const d = x.createImageData(n, n); for (let i = 0; i < n * n; i++) { const v = a + r() * (b - a); d.data.set([v, v, v, 255], i * 4); } x.putImageData(d, 0, 0); };
  TX = {
    trama: lienzo(128, (x, n) => { x.fillStyle = '#808080'; x.fillRect(0, 0, n, n); for (let i = 0; i < n; i += 4) for (let j = 0; j < n; j += 4) { x.fillStyle = (i + j) % 8 ? '#a8a8a8' : '#5c5c5c'; x.fillRect(i, j, 3, 3); } }),
    veta: lienzo(256, (x, n) => { x.fillStyle = '#e9e9e9'; x.fillRect(0, 0, n, n); for (let i = 0; i < 90; i++) { const y = r() * n, a = 0.05 + r() * 0.16; x.strokeStyle = `rgba(60,40,25,${a})`; x.lineWidth = 0.6 + r() * 2; x.beginPath(); x.moveTo(0, y); x.bezierCurveTo(n * 0.3, y + r() * 9 - 4, n * 0.6, y + r() * 9 - 4, n, y); x.stroke(); } }),
    duela: lienzo(1024, (x, n) => { const f = 8, h = n / f; for (let j = 0; j < f; j++) { let a = -r() * n * 0.5; while (a < n) { const w = n * (0.45 + r() * 0.35), l = 205 + r() * 45; x.fillStyle = `rgb(${l},${l},${l})`; x.fillRect(a, j * h, w, h); x.save(); x.beginPath(); x.rect(a, j * h, w, h); x.clip(); for (let i = 0; i < 16; i++) { x.strokeStyle = `rgba(50,30,15,${0.04 + r() * 0.1})`; x.lineWidth = 0.7 + r() * 1.8; const y = j * h + r() * h; x.beginPath(); x.moveTo(a, y); x.bezierCurveTo(a + w * 0.3, y + r() * 12 - 6, a + w * 0.6, y + r() * 12 - 6, a + w, y); x.stroke(); } x.restore(); x.fillStyle = 'rgba(35,20,10,.5)'; x.fillRect(a, j * h, 1.6, h); a += w; } x.fillStyle = 'rgba(35,20,10,.45)'; x.fillRect(0, j * h, n, 1.8); } }),
    marmol: lienzo(1024, (x, n) => { x.fillStyle = '#fafafa'; x.fillRect(0, 0, n, n); for (let i = 0; i < 26; i++) { let a = r() * n, b = r() * n, d = r() * TAU; x.strokeStyle = `rgba(120,115,112,${0.05 + r() * 0.16})`; x.lineWidth = 1 + r() * 5; x.filter = `blur(${r() * 3}px)`; x.beginPath(); x.moveTo(a, b); for (let k = 0; k < 16; k++) { d += r() * 1.1 - 0.55; a += cos(d) * 48; b += sin(d) * 48; x.lineTo(a, b); } x.stroke(); } x.filter = 'none'; x.strokeStyle = 'rgba(90,85,82,.35)'; x.lineWidth = 2; for (const q of [0, n / 2]) { x.strokeRect(q, 0, n / 2, n / 2); x.strokeRect(q, n / 2, n / 2, n / 2); } }),
    concreto: lienzo(512, (x, n) => { ruido(x, n, 214, 240); x.filter = 'blur(26px)'; for (let i = 0; i < 40; i++) { x.fillStyle = `rgba(${r() < 0.5 ? '90,88,85' : '255,255,255'},.14)`; x.beginPath(); x.arc(r() * n, r() * n, 30 + r() * 70, 0, 7); x.fill(); } x.filter = 'none'; }),
    pasto: lienzo(1024, (x, n) => { x.fillStyle = '#dadada'; x.fillRect(0, 0, n, n); for (let i = 0; i < 26000; i++) { const l = 165 + r() * 90; x.strokeStyle = `rgba(${l},${l},${l * 0.85},.55)`; x.lineWidth = 0.8 + r(); const a = r() * n, b = r() * n; x.beginPath(); x.moveTo(a, b); x.lineTo(a + r() * 7 - 3.5, b - 4 - r() * 8); x.stroke(); } }),
    alfombra: lienzo(256, (x, n) => ruido(x, n, 195, 250)),
  };
  for (const k of ['veta', 'duela', 'marmol', 'concreto', 'pasto', 'alfombra']) TX[k].colorSpace = THREE.SRGBColorSpace; return TX;
}
const FIN = {
  mate: { roughness: 0.88 }, satin: { roughness: 0.48 }, brillo: { roughness: 0.14, metalness: 0.02 }, metal: { roughness: 0.27, metalness: 1 }, tela: { roughness: 0.96, trama: 1 }, madera: { roughness: 0.58, veta: 1 },
  acrilico: { roughness: 0.04, transparent: true, opacity: 0.3, depthWrite: false }, luz: { luz: 1, roughness: 0.4 }, flor: { roughness: 0.78 },
};
export const FIJOS = { _cable: ['#8d8984', 'satin'], _plato: ['#fbfaf7', 'brillo'], _oro: ['#c8a45a', 'metal'], _plata: ['#d5d8dc', 'metal'], _vidrio: ['#ffffff', 'acrilico'], _vela: ['#fff6e6', 'satin'], _foco: ['#ffc878', 'luz'], _negro: ['#232124', 'satin'] };
export class Materiales {
  constructor(env) { this.m = new Map(); this.brillo = 1; this.env = env; this.reflejo = 1.25; }
  de(color, fin) {
    const k = color + fin; let m = this.m.get(k); if (m) return m; const { trama, veta, luz, ...f } = FIN[fin] || FIN.mate, t = texturas();
    m = new THREE.MeshStandardMaterial({ color, side: THREE.DoubleSide, vertexColors: true, envMapIntensity: 1, ...f }); if (trama) { m.bumpMap = t.trama; m.bumpScale = 0.18; } if (veta) m.map = t.veta; if (f.metalness === 1 && this.env) { m.envMap = this.env; m.envMapIntensity = this.reflejo; } if (luz) { m.emissive = new THREE.Color(color); m.emissiveIntensity = this.brillo; m.userData.luz = true; } this.m.set(k, m); return m;
  }
  intensidad(v, r = 1.25) { this.brillo = v; this.reflejo = r; for (const m of this.m.values()) { if (m.userData.luz) m.emissiveIntensity = v; if (m.envMap) m.envMapIntensity = r; } }
}
