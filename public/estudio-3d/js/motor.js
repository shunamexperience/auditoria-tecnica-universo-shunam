// Motor de la escena: luz, espacio, selección, arrastre, cámaras y capturas en alta resolución.
import * as THREE from 'three';
import { OrbitControls } from '../vendor/controls/OrbitControls.js';
import { RoomEnvironment } from '../vendor/environments/RoomEnvironment.js';
import { TIPOS, partes, huella, colorDe, alturas } from './datos.js';
import { impresion, soltar, cargas, esperaImagenes } from './impreso.js';
import { construir, silla, Materiales, FIJOS, texturas, azar } from './modelos.js';

const LUZ = {
  dia: { cielo: '#e9eef0', sol: '#fff3e2', si: 2.15, hi: 0.35, env: 0.4, met: 1.3, foco: 1.1, punto: 0, pos: [0.55, 1, 0.7], exp: 1, amb: ['#ffffff', '#d9cfc4'] },
  tarde: { cielo: '#f3cdb2', sol: '#ffc596', si: 2.4, hi: 0.42, env: 0.3, met: 1, foco: 2, punto: 5, pos: [-1, 0.5, 0.55], exp: 1, amb: ['#ffeee2', '#a08a88'] },
  noche: { cielo: '#171a2b', sol: '#9fb4ea', si: 0.5, hi: 0.55, env: 0.17, met: 0.5, foco: 3.4, punto: 15, pos: [0.4, 1, -0.4], exp: 1.12, amb: ['#8794c9', '#3b3038'] },
};
const REPITE = { duela: 2.4, marmol: 2.4, concreto: 4, pasto: 3, alfombra: 1.2 };
export const VISTAS = [['persp', 'Perspectiva'], ['frente', 'Frente'], ['atras', 'Atrás'], ['izq', 'Izquierda'], ['der', 'Derecha'], ['planta', 'Planta'], ['ojos', 'Altura de ojos']];
const ROSA = 0xe0457b;

/** Pinta una pieza con los colores y acabados del proyecto. */
function vestir(g, it, proy, mats) {
  const ps = partes(it, proy.dibujos);
  g.traverse((o) => {
    if (!o.isMesh) return; const k = o.userData.parte, f = FIJOS[k]; if (k === '_print') return impresion(o, g, it, proy);
    if (f) o.material = mats.de(...f); else { const d = ps[k] || { rol: 'estructura', fin: 'mate' }; o.material = mats.de(colorDe(it, k, d, proy.paleta), it.f[k] || d.fin); }
    const tr = o.material.transparent, luz = o.material.userData.luz; o.castShadow = !tr && !luz; o.receiveShadow = !luz; o.renderOrder = tr ? 2 : 0;
  });
}
export function crearNodo(it, proy, mats) {
  const g = new THREE.Group(), r = construir(it, proy.dibujos); g.userData = { id: it.id, luces: r.luces, arte: r.arte, propias: [] };
  for (const [k, geo] of Object.entries(r.partes)) { const m = new THREE.Mesh(geo); m.userData.parte = k; g.userData.propias.push(geo); g.add(m); }
  const porTipo = {}; for (const i of r.inst) (porTipo[i.t] ||= []).push(i.m);
  for (const [t, ms] of Object.entries(porTipo)) for (const [k, geo] of Object.entries(silla(t).partes)) { const m = new THREE.InstancedMesh(geo, undefined, ms.length); ms.forEach((x, i) => m.setMatrixAt(i, x)); m.computeBoundingSphere(); m.userData.parte = k; g.add(m); }
  vestir(g, it, proy, mats); return g;
}
// El arte impreso no cambia la geometría: solo se vuelve a construir si cambia lo demás.
const firma = (it) => { if (it.tipo !== 'coroplast') return it.tipo + JSON.stringify(it.p) + (it.p.plano ? it.e >= 1.2 : ''); const { texto, sub, letra, tam, lugar, borde, ajuste, img, ...p } = it.p; void [texto, sub, letra, tam, lugar, borde, ajuste]; return it.tipo + JSON.stringify(p) + (p.forma === 'silueta' ? img : '') + (p.plano ? it.e >= 1.2 : ''); };
const tirar = (g) => { for (const x of g.userData.propias) x.dispose(); g.traverse((o) => { if (o.isInstancedMesh) o.dispose(); if (o.isMesh) soltar(o); }); };

export class Motor extends EventTarget {
  constructor(canvas) {
    super(); this.canvas = canvas;
    const r = (this.r = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }));
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.toneMapping = THREE.NeutralToneMapping;
    this.esc = new THREE.Scene(); const pm = new THREE.PMREMGenerator(r); this.esc.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; pm.dispose();
    this.cam = new THREE.PerspectiveCamera(38, 1, 0.1, 260); this.ctl = new OrbitControls(this.cam, canvas); Object.assign(this.ctl, { enableDamping: true, dampingFactor: 0.12, maxPolarAngle: Math.PI / 2 - 0.02, minDistance: 0.8, maxDistance: 90, zoomToCursor: true });
    this.ctl.addEventListener('change', () => this.pide());
    this.sol = new THREE.DirectionalLight(); this.sol.castShadow = true; this.sol.shadow.mapSize.set(2048, 2048); this.sol.shadow.bias = -0.0004; this.sol.shadow.normalBias = 0.025; this.amb = new THREE.HemisphereLight(); this.esc.add(this.sol, this.sol.target, this.amb);
    this.puntos = Array.from({ length: 8 }, () => { const l = new THREE.PointLight('#ffc98a', 0, 11, 1.7); this.esc.add(l); return l; });
    this.mats = new Materiales(this.esc.environment); this.esp = new THREE.Group(); this.piezas = new THREE.Group(); this.guias = new THREE.Group(); this.esc.add(this.esp, this.piezas, this.guias);
    this.nodos = new Map(); this.sel = new Set(); this.y = {}; this.ray = new THREE.Raycaster(); this.iman = true; this.activa = null;
    cargas.addEventListener('lista', () => { if (this.proy) this.pon(this.proy); }); this.eventos(); new ResizeObserver(() => this.medir()).observe(canvas.parentElement); this.medir();
    canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); this.emite('perdido'); }); canvas.addEventListener('webglcontextrestored', () => this.pide());
  }
  emite(t, detail) { this.dispatchEvent(new CustomEvent(t, { detail })); }
  pide() { if (this.cola) return; this.cola = requestAnimationFrame(() => { this.cola = 0; this.anima(); this.ctl.update(); this.r.render(this.esc, this.cam); }); }
  medir() { const p = this.canvas.parentElement, w = p.clientWidth, h = p.clientHeight; if (!w || !h) return; this.r.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); this.r.setSize(w, h, false); this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); this.pide(); }

  /* ── Sincroniza la escena con el proyecto ── */
  pon(proy) {
    this.proy = proy; const vivos = new Set();
    for (const it of proy.items) {
      vivos.add(it.id); let n = this.nodos.get(it.id); const f = firma(it);
      if (!n || n.userData.firma !== f) { if (n) { this.piezas.remove(n); tirar(n); } n = crearNodo(it, proy, this.mats); n.userData.firma = f; this.nodos.set(it.id, n); this.piezas.add(n); } else vestir(n, it, proy, this.mats);
    }
    for (const [id, n] of this.nodos) if (!vivos.has(id)) { this.piezas.remove(n); tirar(n); this.nodos.delete(id); }
    for (const id of [...this.sel]) if (!vivos.has(id)) this.sel.delete(id);
    this.espacio(proy.espacio); this.coloca();
  }
  coloca() {
    this.y = alturas(this.proy.items, this.proy.dibujos);
    for (const it of this.proy.items) { const n = this.nodos.get(it.id); if (n) { n.position.set(it.x, this.y[it.id], it.z); n.rotation.y = it.r; } }
    this.luces(); this.marca(); this.r.shadowMap.needsUpdate = true; this.pide();
  }
  luces() {
    const L = LUZ[this.proy.espacio.luz], v = new THREE.Vector3(), c = [];
    if (L.punto) for (const n of this.nodos.values()) { n.updateMatrixWorld(); for (const [x, y, z, i] of n.userData.luces) c.push([v.set(x, y, z).applyMatrix4(n.matrixWorld).clone(), i]); }
    c.sort((a, b) => b[1] - a[1]); this.puntos.forEach((l, i) => { if (c[i]) { l.position.copy(c[i][0]); l.intensity = c[i][1] * L.punto; } else l.intensity = 0; });
  }
  espacio(e) {
    const f = JSON.stringify(e); if (f === this.fEsp) return; this.fEsp = f;
    this.esp.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) { o.material.map?.dispose?.(); o.material.dispose(); } }); this.esp.clear();
    const L = LUZ[e.luz], jar = e.lugar === 'jardin', T = texturas(), lado = Math.max(e.w, e.d);
    const cielo = new THREE.Color(e.lugar === 'estudio' && e.luz === 'dia' ? '#f4f1ef' : L.cielo); this.esc.background = cielo; this.esc.fog = new THREE.Fog(cielo, lado * 1.6 + 18, lado * 4 + 70);
    this.sol.color.set(L.sol); this.sol.intensity = L.si * (e.lugar === 'salon' && e.luz !== 'dia' ? 0.6 : 1); this.sol.position.set(...L.pos).multiplyScalar(lado * 0.9 + 6); const s = Math.hypot(e.w, e.d) / 2 + 1.5, sc = this.sol.shadow.camera; Object.assign(sc, { left: -s, right: s, top: s, bottom: -s, near: 0.5, far: lado * 3 + 30 }); sc.updateProjectionMatrix();
    this.amb.color.set(L.amb[0]); this.amb.groundColor.set(L.amb[1]); this.amb.intensity = L.hi; this.esc.environmentIntensity = L.env; this.r.toneMappingExposure = L.exp; this.mats.intensidad(L.foco, L.met);
    const tex = (k, w, d) => { const t = T[k].clone(); t.repeat.set(w / REPITE[k], d / REPITE[k]); t.needsUpdate = true; return t; };
    const piso = (w, d, k, color, y) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshStandardMaterial({ color, map: tex(k, w, d), roughness: k === 'marmol' ? 0.25 : k === 'madera' || k === 'duela' ? 0.5 : 0.95 })); m.rotation.x = -Math.PI / 2; m.position.y = y; m.receiveShadow = true; this.esp.add(m); };
    const clave = e.piso === 'madera' ? 'duela' : e.piso; piso(e.w, e.d, clave, e.colorPiso, 0);
    if (jar) {
      if (e.piso !== 'pasto') piso(240, 240, 'pasto', '#a3b98a', -0.03); else piso(240, 240, 'pasto', new THREE.Color(e.colorPiso).multiplyScalar(0.93), -0.02);
      const r = azar(5), n = 54, g = new THREE.IcosahedronGeometry(1, 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const v = new THREE.Vector3().fromBufferAttribute(p, i), k = 1 + 0.13 * Math.sin(v.x * 7 + v.y * 5) * Math.cos(v.z * 6); p.setXYZ(i, v.x * k, v.y * k, v.z * k); } g.computeVertexNormals();
      const copa = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ roughness: 1 }), n * 3), tr = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.12, 0.2, 1, 7).translate(0, 0.5, 0), new THREE.MeshStandardMaterial({ color: '#6b5242', roughness: 1 }), n), M = new THREE.Matrix4(), q = new THREE.Quaternion(), c = new THREE.Color();
      for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2, R = Math.hypot(e.w, e.d) / 2 + 7 + r() * 16, x = Math.cos(a) * R, z = Math.sin(a) * R, h = 2 + r() * 2; tr.setMatrixAt(i, M.compose(new THREE.Vector3(x, 0, z), q, new THREE.Vector3(1, h, 1))); for (let k = 0; k < 3; k++) { const b = 1.2 + r() * 1.1; copa.setMatrixAt(i * 3 + k, M.compose(new THREE.Vector3(x + r() * 1.8 - 0.9, h + 0.4 + k * 0.7, z + r() * 1.8 - 0.9), q, new THREE.Vector3(b, b * 0.85, b))); copa.setColorAt(i * 3 + k, c.setHSL(0.25 + r() * 0.05, 0.24 + r() * 0.1, 0.27 + r() * 0.12)); } }
      this.esp.add(copa, tr);
    } else {
      const m = new THREE.Mesh(new THREE.CircleGeometry(200, 48), new THREE.MeshStandardMaterial({ color: cielo.clone().lerp(new THREE.Color('#cfc6be'), e.luz === 'noche' ? 0.06 : 0.25), roughness: 1 })); m.rotation.x = -Math.PI / 2; m.position.y = -0.03; m.receiveShadow = true; this.esp.add(m);
    }
    if (e.lugar === 'salon') {
      // Cada muro mira hacia adentro: visto desde afuera desaparece y deja ver el montaje.
      const mm = new THREE.MeshStandardMaterial({ color: e.colorMuro, roughness: 0.95, emissive: e.colorMuro, emissiveIntensity: e.luz === 'noche' ? 0.02 : 0.24 }), zoc = new THREE.MeshStandardMaterial({ color: new THREE.Color(e.colorMuro).lerp(new THREE.Color('#8a6a58'), 0.13), roughness: 0.6 });
      for (const [w, x, z, a] of [[e.w, 0, -e.d / 2, 0], [e.w, 0, e.d / 2, Math.PI], [e.d, -e.w / 2, 0, Math.PI / 2], [e.d, e.w / 2, 0, -Math.PI / 2]]) {
        const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = a; const p = new THREE.Mesh(new THREE.PlaneGeometry(w, e.h).translate(0, e.h / 2, -0.02), mm); p.receiveShadow = true; g.add(p);
        for (const [h, y] of [[0.14, 0.07], [0.05, e.h * 0.32], [0.12, e.h - 0.06]]) g.add(new THREE.Mesh(new THREE.PlaneGeometry(w, h).translate(0, y, 0.0), zoc)); const n = Math.max(2, Math.round(w / 1.5)), b = w / n; for (let i = 0; i < n; i++) for (const [y0, y1] of [[0.24, e.h * 0.27], [e.h * 0.38, e.h - 0.32]]) { const c = (i + 0.5 - n / 2) * b, l = b / 2 - 0.14, t = 0.025; for (const [pw, ph, px, py] of [[2 * l, t, c, y0], [2 * l, t, c, y1], [t, y1 - y0, c - l, (y0 + y1) / 2], [t, y1 - y0, c + l, (y0 + y1) / 2]]) g.add(new THREE.Mesh(new THREE.PlaneGeometry(pw, ph).translate(px, py, 0), zoc)); }
        this.esp.add(g);
      }
    }
    const b = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, z]) => new THREE.Vector3(x * e.w / 2, 0.012, z * e.d / 2))), new THREE.LineBasicMaterial({ color: e.luz === 'noche' ? '#6d7192' : '#a59a92' })); if (e.lugar !== 'salon') this.esp.add(b);
    if (e.cuadricula) { const p = []; for (let x = Math.ceil(-e.w / 2); x <= e.w / 2; x++) p.push(x, 0.045, -e.d / 2, x, 0.045, e.d / 2); for (let z = Math.ceil(-e.d / 2); z <= e.d / 2; z++) p.push(-e.w / 2, 0.045, z, e.w / 2, 0.045, z); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); this.esp.add(new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: '#5b4a45', transparent: true, opacity: 0.28 }))); }
    this.pide();
  }

  /* ── Selección ── */
  elige(ids) { this.sel = new Set(ids); this.marca(); this.emite('seleccion'); this.pide(); }
  marca() {
    this.guias.traverse((o) => { o.geometry?.dispose(); o.material?.dispose(); }); this.guias.clear(); this.mango = null; if (!this.proy) return;
    const lin = (pts, op = 1) => { const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: ROSA, transparent: true, opacity: op, depthTest: false })); l.renderOrder = 9; return l; };
    for (const it of this.proy.items) {
      if (!this.sel.has(it.id)) continue; const f = huella(it, this.proy.dibujos), g = new THREE.Group(), a = f.w / 2 + 0.06, b = f.d / 2 + 0.06, pts = []; g.position.set(it.x, this.y[it.id] + 0.02, it.z); g.rotation.y = it.r;
      if (f.circ) for (let i = 0; i <= 64; i++) pts.push(new THREE.Vector3(Math.cos(i / 32 * Math.PI) * a, 0, Math.sin(i / 32 * Math.PI) * a)); else for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1], [-1, -1]]) pts.push(new THREE.Vector3(x * a, 0, z * b)); g.add(lin(pts));
      if (this.sel.size === 1 && !it.fijo) { const z = b + 0.35; g.add(lin([new THREE.Vector3(0, 0, b), new THREE.Vector3(0, 0, z)])); const h = new THREE.Mesh(new THREE.SphereGeometry(1, 18, 12), new THREE.MeshBasicMaterial({ color: ROSA, depthTest: false })); h.position.z = z; h.renderOrder = 10; h.userData.mango = it.id; g.add(h); this.mango = h; }
      this.guias.add(g);
    }
    for (const [e, v] of this.alin || []) { const l = this.proy.espacio, y = 0.05; this.guias.add(lin(e === 'x' ? [new THREE.Vector3(v, y, -l.d / 2), new THREE.Vector3(v, y, l.d / 2)] : [new THREE.Vector3(-l.w / 2, y, v), new THREE.Vector3(l.w / 2, y, v)], 0.6)); }
    this.escalaMango();
  }
  escalaMango() { if (this.mango) { const p = this.mango.getWorldPosition(new THREE.Vector3()); this.mango.scale.setScalar(p.distanceTo(this.cam.position) * 0.0085); } }
  rayo(e) { const b = this.canvas.getBoundingClientRect(); this.ray.setFromCamera(new THREE.Vector2(((e.clientX - b.left) / b.width) * 2 - 1, -((e.clientY - b.top) / b.height) * 2 + 1), this.cam); return this.ray; }
  toca(e) {
    const r = this.rayo(e); if (this.mango) { const s = new THREE.Sphere(this.mango.getWorldPosition(new THREE.Vector3()), this.mango.scale.x * (e.pointerType === 'touch' ? 3.2 : 2)); if (r.ray.intersectsSphere(s)) return { mango: true }; }
    const h = r.intersectObjects(this.piezas.children, true).map((x) => { let o = x.object; while (o.parent !== this.piezas) o = o.parent; return { id: o.userData.id, d: x.distance, p: x.point }; });
    const alto = (x) => { const it = this.proy.items.find((i) => i.id === x.id), f = huella(it, this.proy.dibujos); return f.aereo || f.hueco || it.tipo === 'carpa'; };
    return h.find((x) => !alto(x)) || h[0] || null;
  }
  plano(e, y) { return this.rayo(e).ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), -y), new THREE.Vector3()); }
  eventos() {
    const c = this.canvas; let ini = null; const dedos = new Set();
    c.addEventListener('pointerdown', (e) => {
      dedos.add(e.pointerId); if (dedos.size > 1) { if (ini?.modo) this.emite('cambio'); ini = null; this.ctl.enabled = true; return; } if (e.button) return;
      const t = this.toca(e); ini = { x: e.clientX, y: e.clientY, t }; if (!t) return;
      if (t.mango) { ini.modo = 'gira'; ini.it = this.proy.items.find((i) => this.sel.has(i.id)); }
      else { const it = this.proy.items.find((i) => i.id === t.id); if (e.pointerType === 'touch' && !this.sel.has(t.id)) return; if (!it.fijo) { ini.puede = true; ini.h = t.p.y; ini.o = this.plano(e, t.p.y); } }
      if (ini.modo || ini.puede) { this.ctl.enabled = false; try { c.setPointerCapture(e.pointerId); } catch { /* puntero ya liberado */ } }
    }, true);
    c.addEventListener('pointermove', (e) => {
      if (!ini) { if (e.pointerType === 'mouse' && !e.buttons) { const t = this.toca(e); c.style.cursor = t ? (t.mango ? 'grab' : 'move') : ''; } return; }
      if (Math.hypot(e.clientX - ini.x, e.clientY - ini.y) < 5 && !ini.mov) return; ini.mov = true;
      if (ini.modo === 'gira') { const p = this.plano(e, this.y[ini.it.id]); if (!p) return; let a = Math.atan2(p.x - ini.it.x, p.z - ini.it.z); if (!e.altKey) a = Math.round(a / (Math.PI / 12)) * (Math.PI / 12); ini.it.r = a; this.coloca(); this.emite('moviendo'); return; }
      if (!ini.puede) return;
      if (ini.modo !== 'mueve') { ini.modo = 'mueve'; if (!this.sel.has(ini.t.id)) this.elige([ini.t.id]); ini.ps = this.proy.items.filter((i) => this.sel.has(i.id) && !i.fijo).map((i) => [i, i.x, i.z]); }
      const p = this.plano(e, ini.h); if (!p || !ini.o) return; let dx = p.x - ini.o.x, dz = p.z - ini.o.z; const [g, gx, gz] = ini.ps.find((q) => q[0].id === ini.t.id) || ini.ps[0]; this.alin = [];
      if (this.iman && !e.altKey) { const otros = this.proy.items.filter((i) => !this.sel.has(i.id)); for (const k of ['x', 'z']) { const v = k === 'x' ? gx + dx : gz + dz, c2 = [0, ...otros.map((i) => i[k])].sort((a, b) => Math.abs(a - v) - Math.abs(b - v))[0]; let n = Math.round(v * 20) / 20; if (Math.abs(c2 - v) < 0.09) { n = c2; this.alin.push([k, c2]); } if (k === 'x') dx = n - gx; else dz = n - gz; } }
      void g; const l = this.proy.espacio, lim = (v, m) => Math.min(m, Math.max(-m, v)); for (const [i, x, z] of ini.ps) { i.x = lim(Math.round((x + dx) * 1000) / 1000, l.w / 2 + 6); i.z = lim(Math.round((z + dz) * 1000) / 1000, l.d / 2 + 6); } this.coloca(); this.emite('moviendo');
    });
    const fin = (e) => {
      dedos.delete(e.pointerId); const i = ini; ini = null; this.ctl.enabled = true; if (this.alin?.length) { this.alin = []; this.marca(); this.pide(); } if (!i) return; if (i.modo && i.mov) { this.emite('cambio'); return; } if (i.mov || e.type === 'pointercancel') return;
      if (!i.t) { if (!e.shiftKey) this.elige([]); } else if (!i.t.mango) { if (e.shiftKey || e.ctrlKey || e.metaKey) { const s = new Set(this.sel); if (!s.delete(i.t.id)) s.add(i.t.id); this.elige(s); } else this.elige([i.t.id]); }
    };
    c.addEventListener('pointerup', fin); c.addEventListener('pointercancel', fin); c.addEventListener('dblclick', (e) => { const t = this.toca(e); if (t?.id) this.enfoca(t.id); }); this.ctl.addEventListener('change', () => this.escalaMango());
  }

  /* ── Cámaras ── */
  /** Esquinas de cada pieza (sin las colgantes): con ellas se ajusta el encuadre. */
  cajas() { const l = []; for (const it of this.proy.items) { if (huella(it, this.proy.dibujos).aereo) continue; const n = this.nodos.get(it.id); n.updateMatrixWorld(true); l.push(new THREE.Box3().setFromObject(n)); } const e = this.proy.espacio; return l.length ? l : [new THREE.Box3(new THREE.Vector3(-e.w / 3, 0, -e.d / 3), new THREE.Vector3(e.w / 3, 2, e.d / 3))]; }
  /** Posición y objetivo de una vista para una proporción de imagen dada: el montaje llena el cuadro exacto. */
  encuadre(v, asp = this.cam.aspect, cs = this.cajas()) {
    if (v === 'ojos') return this.ojos(cs);
    const d = new THREE.Vector3(...{ persp: [0.55, 0.52, 1], frente: [0, 0.6, 1], atras: [0, 0.6, -1], izq: [-1, 0.6, 0], der: [1, 0.6, 0], planta: [0, 1, 0.0001] }[v]).normalize(), cam = new THREE.PerspectiveCamera(); cam.position.copy(d); cam.lookAt(0, 0, 0); const q = cam.quaternion.clone(), inv = q.clone().invert(), c = cs.reduce((a, b) => a.union(b), new THREE.Box3()).getCenter(new THREE.Vector3());
    const ty = Math.tan((this.cam.fov * Math.PI) / 360), tx = ty * asp, m = [-1e9, -1e9, -1e9, -1e9], p = new THREE.Vector3(); for (const b of cs) for (let i = 0; i < 8; i++) { p.set(i & 1 ? b.max.x : b.min.x, i & 2 ? b.max.y : b.min.y, i & 4 ? b.max.z : b.min.z).sub(c).applyQuaternion(inv); m[0] = Math.max(m[0], p.x / tx + p.z); m[1] = Math.max(m[1], -p.x / tx + p.z); m[2] = Math.max(m[2], p.y / ty + p.z); m[3] = Math.max(m[3], -p.y / ty + p.z); }
    const D = Math.max((m[0] + m[1]) / 2, (m[2] + m[3]) / 2) * 1.07, o = new THREE.Vector3((tx * (m[0] - m[1])) / 2, (ty * (m[2] - m[3])) / 2, 0).applyQuaternion(q).add(c); return { p: o.clone().addScaledVector(d, D).toArray(), o: o.toArray() };
  }
  /** Vista de un invitado de pie: busca, desde el acceso, un punto libre con el escenario a la vista. */
  ojos(cs) {
    const t = cs.reduce((a, b) => a.union(b), new THREE.Box3()), cx = 0, e = this.proy.espacio, alt = cs.filter((b) => b.max.y > 1.12 && b.min.y < 1.6 && b.max.x - b.min.x < e.w * 0.8), toca = (l, x, z, m) => l.some((b) => x > b.min.x - m && x < b.max.x + m && z > b.min.z - m && z < b.max.z + m), solo = cs.filter((b) => b.max.y > 0.3), z1 = Math.min(t.max.z + 1.4, e.d / 2 - 0.35), z0 = t.min.z;
    for (let z = z1; z > z0 + 4; z -= 0.4) for (const x of [0.9, -0.9, 0, 1.8, -1.8, 2.7, -2.7]) { if (toca(solo, x, z, 0.45)) continue; let ok = true; for (let k = 1; k < 12 && ok; k++) { const f = (k * 0.45) / (z - z0); if (f < 0.7 && toca(alt, x + (cx - x) * f, z - k * 0.45, 0.3)) ok = false; } if (ok) return { p: [x, 1.65, z], o: [cx, 1.2, z0] }; }
    return { p: [0.9, 1.65, z1 + 1.5], o: [cx, 1.2, z0] };
  }
  ve({ p, o }, ya = false) {
    const A = { p: this.cam.position.clone(), o: this.ctl.target.clone() }, B = { p: new THREE.Vector3(...p), o: new THREE.Vector3(...o) }; if (ya || matchMedia('(prefers-reduced-motion:reduce)').matches) { this.cam.position.copy(B.p); this.ctl.target.copy(B.o); this.viaje = null; } else this.viaje = { A, B, t: performance.now() }; this.pide();
  }
  anima() { const v = this.viaje; if (!v) return; const k = Math.min(1, (performance.now() - v.t) / 650), s = k * k * (3 - 2 * k); this.cam.position.lerpVectors(v.A.p, v.B.p, s); this.ctl.target.lerpVectors(v.A.o, v.B.o, s); if (k >= 1) this.viaje = null; else setTimeout(() => this.pide(), 0); this.escalaMango(); }
  enfoca(id) { const n = this.nodos.get(id); if (!n) return; this.ve(this.encuadre('persp', this.cam.aspect, [new THREE.Box3().setFromObject(n).expandByScalar(0.35)])); }
  toma() { return { p: this.cam.position.toArray(), o: this.ctl.target.toArray() }; }
  /** Imagen de alta resolución de una vista, sin guías de edición. */
  captura(w, h, vista) {
    const max = this.r.capabilities.maxTextureSize, k = Math.min(1, max / Math.max(w, h)); w = Math.round(w * k); h = Math.round(h * k); const q = typeof vista === 'string' ? this.encuadre(vista, w / h) : vista || this.toma();
    const cam = this.cam.clone(); cam.aspect = w / h; if (!vista && w / h < this.cam.aspect) cam.fov = (2 * Math.atan(Math.tan((this.cam.fov * Math.PI) / 360) * (this.cam.aspect / (w / h))) * 180) / Math.PI; cam.position.set(...q.p); cam.up.set(0, 1, 0); cam.lookAt(...q.o); cam.updateProjectionMatrix();
    const pr = this.r.getPixelRatio(), s = this.r.getSize(new THREE.Vector2()), c = document.createElement('canvas'); c.width = w; c.height = h; this.guias.visible = false;
    const techos = []; if (vista === 'planta') for (const it of this.proy.items) if (huella(it, this.proy.dibujos).aereo || it.tipo === 'carpa') { const n = this.nodos.get(it.id); n.visible = false; techos.push(n); }
    try { this.r.setPixelRatio(1); this.r.setSize(w, h, false); this.r.render(this.esc, cam); c.getContext('2d').drawImage(this.canvas, 0, 0); } finally { this.guias.visible = true; for (const n of techos) n.visible = true; this.r.setPixelRatio(pr); this.r.setSize(s.x, s.y, false); this.r.render(this.esc, this.cam); } return c;
  }
  /** Espera a que todas las imágenes impresas estén puestas. */
  async listo() { await esperaImagenes(this.proy); this.pon(this.proy); }
  /** Modelo 3D (GLB) para SketchUp, Blender, Cinema 4D o visor AR. */
  async glb() {
    const { GLTFExporter } = await import('../vendor/exporters/GLTFExporter.js'), g = new THREE.Group(); g.name = this.proy.nombre;
    for (const it of this.proy.items) { const n = this.nodos.get(it.id), o = new THREE.Group(); o.name = it.nombre || TIPOS[it.tipo].n; o.position.copy(n.position); o.rotation.copy(n.rotation); for (const m of n.children) { if (m.isInstancedMesh) for (let i = 0; i < m.count; i++) { const c = new THREE.Mesh(m.geometry, m.material); m.getMatrixAt(i, c.matrix); c.matrix.decompose(c.position, c.quaternion, c.scale); o.add(c); } else o.add(new THREE.Mesh(m.geometry, m.material)); } g.add(o); }
    return new Uint8Array(await new GLTFExporter().parseAsync(g, { binary: true }));
  }
}

/** Miniaturas del catálogo: se toman del modelo real con la paleta activa. */
export class Miniaturas {
  constructor() { const c = document.createElement('canvas'); this.r = new THREE.WebGLRenderer({ canvas: c, antialias: true, alpha: true, preserveDrawingBuffer: true }); this.r.setSize(232, 184, false); this.r.toneMapping = THREE.NeutralToneMapping; this.e = new THREE.Scene(); const p = new THREE.PMREMGenerator(this.r); this.e.environment = p.fromScene(new RoomEnvironment(), 0.04).texture; p.dispose(); this.e.environmentIntensity = 0.6; const s = new THREE.DirectionalLight('#fff3e2', 2.4); s.position.set(3, 5, 4); this.e.add(s, new THREE.HemisphereLight('#ffffff', '#cfc4bb', 0.6)); this.cam = new THREE.PerspectiveCamera(26, 232 / 184, 0.05, 200); this.m = new Materiales(this.e.environment); this.n = new Map(); }
  foto(it, proy) {
    let g = this.n.get(it.tipo); if (!g || it.tipo === 'figura') { if (g) tirar(g); g = crearNodo(it, proy, this.m); this.n.set(it.tipo, g); } else vestir(g, it, proy, this.m); this.e.add(g); const b = new THREE.Box3().setFromObject(g), c = b.getCenter(new THREE.Vector3()), R = b.getSize(new THREE.Vector3()).length() / 2;
    this.cam.position.copy(c).add(new THREE.Vector3(0.5, 0.36, 1).normalize().multiplyScalar(R / Math.sin((26 * Math.PI) / 360) * 0.92)); this.cam.lookAt(c); this.r.render(this.e, this.cam); this.e.remove(g); return this.r.domElement.toDataURL('image/png');
  }
}
