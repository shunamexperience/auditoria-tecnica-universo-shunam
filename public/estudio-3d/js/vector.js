// Vectorizador: de imagen de mapa de bits a capas de color con contornos (para extruir en 3D o cortar).
// 1) agrupa colores (k-means en Lab)  2) limpia manchas  3) sigue el borde de cada región  4) simplifica y suaviza.

const lin = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
const f = (t) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
export function lab(r, g, b) {
  const R = lin(r), G = lin(g), B = lin(b);
  const x = f((0.4124 * R + 0.3576 * G + 0.1805 * B) / 0.9505), y = f(0.2126 * R + 0.7152 * G + 0.0722 * B), z = f((0.0193 * R + 0.1192 * G + 0.9505 * B) / 1.089);
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
}
const d2 = (a, b) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2;
export const aHex = (r, g, b) => `#${[r, g, b].map((v) => Math.round(Math.min(255, Math.max(0, v))).toString(16).padStart(2, '0')).join('')}`;

/** Reduce la imagen a k colores. Devuelve colores y una etiqueta por píxel (255 = transparente). */
export function agrupar({ width: w, height: h, data }, k) {
  const cubos = new Map(), et = new Uint8Array(w * h).fill(255);
  for (let i = 0; i < w * h; i++) {
    if (data[i * 4 + 3] < 128) continue;
    const r = data[i * 4], g = data[i * 4 + 1], b = data[i * 4 + 2], c = ((r >> 3) << 10) | ((g >> 3) << 5) | (b >> 3);
    const o = cubos.get(c) || [0, 0, 0, 0]; o[0] += r; o[1] += g; o[2] += b; o[3]++; cubos.set(c, o);
  }
  const pts = [...cubos].map(([c, o]) => { const m = [o[0] / o[3], o[1] / o[3], o[2] / o[3]]; return { c, n: o[3], rgb: m, lab: lab(...m), g: 0 }; });
  if (!pts.length) return { w, h, et, colores: [] };
  // Semillas: el color más usado y luego los más lejanos con peso
  const cen = [pts.reduce((a, b) => (b.n > a.n ? b : a)).lab.slice()];
  while (cen.length < Math.min(k, pts.length)) {
    let m = null, mv = 0; for (const p of pts) { const v = Math.min(...cen.map((c) => d2(c, p.lab))) * Math.sqrt(p.n); if (v > mv) { mv = v; m = p; } }
    if (!m || mv < 1) break; cen.push(m.lab.slice());
  }
  for (let it = 0; it < 14; it++) {
    const s = cen.map(() => [0, 0, 0, 0]);
    for (const p of pts) { let b = 0, bd = 1e9; cen.forEach((c, i) => { const d = d2(c, p.lab); if (d < bd) { bd = d; b = i; } }); p.g = b; s[b][0] += p.lab[0] * p.n; s[b][1] += p.lab[1] * p.n; s[b][2] += p.lab[2] * p.n; s[b][3] += p.n; }
    s.forEach((v, i) => { if (v[3]) cen[i] = [v[0] / v[3], v[1] / v[3], v[2] / v[3]]; });
  }
  // El color final es el más frecuente del grupo: evita los tonos sucios de los bordes
  const colores = cen.map((_, i) => { const q = pts.filter((p) => p.g === i).sort((a, b) => b.n - a.n).slice(0, 6), t = q.reduce((s, p) => s + p.n, 0) || 1; return aHex(...[0, 1, 2].map((j) => q.reduce((s, p) => s + p.rgb[j] * p.n, 0) / t)); });
  const mapa = new Map(pts.map((p) => [p.c, p.g]));
  for (let i = 0; i < w * h; i++) if (data[i * 4 + 3] >= 128) et[i] = mapa.get(((data[i * 4] >> 3) << 10) | ((data[i * 4 + 1] >> 3) << 5) | (data[i * 4 + 2] >> 3));
  return { w, h, et, colores };
}

/** Quita el fondo: borra las regiones del color dominante del borde conectadas con la orilla. */
export function quitarFondo(q) {
  const { w, h, et } = q, votos = new Map();
  const borde = []; for (let x = 0; x < w; x++) borde.push(x, (h - 1) * w + x); for (let y = 0; y < h; y++) borde.push(y * w, y * w + w - 1);
  for (const i of borde) if (et[i] !== 255) votos.set(et[i], (votos.get(et[i]) || 0) + 1);
  if (!votos.size) return q;
  const f0 = [...votos].sort((a, b) => b[1] - a[1])[0][0], pila = borde.filter((i) => et[i] === f0);
  for (const i of pila) et[i] = 255;
  while (pila.length) { const i = pila.pop(), x = i % w; for (const j of [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w]) if (j >= 0 && j < w * h && et[j] === f0) { et[j] = 255; pila.push(j); } }
  return q;
}

/** Las manchas menores a `min` píxeles toman el color del vecino más presente. */
export function limpiarManchas(q, min) {
  const { w, h, et } = q, visto = new Uint8Array(w * h);
  for (let s = 0; s < w * h; s++) {
    if (visto[s]) continue; const c = et[s], reg = [s], vec = new Map(); visto[s] = 1;
    for (let k = 0; k < reg.length; k++) { const i = reg[k], x = i % w; for (const j of [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w]) { if (j < 0 || j >= w * h) continue; if (et[j] === c) { if (!visto[j]) { visto[j] = 1; reg.push(j); } } else vec.set(et[j], (vec.get(et[j]) || 0) + 1); } }
    if (reg.length < min && vec.size) { const m = [...vec].sort((a, b) => b[1] - a[1])[0][0]; for (const i of reg) et[i] = m; }
  }
  return q;
}

/** Sigue los bordes de los píxeles donde `en(x,y)` es cierto. Exterior con área positiva, hueco con negativa. */
export function contornos(w, h, en) {
  const sal = new Map(), W = w + 1, add = (a, b) => { const v = sal.get(a); if (v) v.push(b); else sal.set(a, [b]); };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (en(x, y)) {
    const a = y * W + x;
    if (!(y > 0 && en(x, y - 1))) add(a, a + 1);
    if (!(x < w - 1 && en(x + 1, y))) add(a + 1, a + 1 + W);
    if (!(y < h - 1 && en(x, y + 1))) add(a + 1 + W, a + W);
    if (!(x > 0 && en(x - 1, y))) add(a + W, a);
  }
  const out = [];
  for (const ini of sal.keys()) while ((sal.get(ini) || []).length) {
    const c = []; let p = ini, dir = 0;
    do {
      const v = sal.get(p); let k = 0;
      if (v.length > 1) k = v.findIndex((q) => q - p === (dir === 1 ? W : dir === W ? -1 : dir === -1 ? -W : 1)); // giro a la derecha: separa regiones que solo se tocan en una esquina
      const q = v.splice(Math.max(0, k), 1)[0]; c.push([p % W, Math.floor(p / W)]); dir = q - p; p = q;
    } while (p !== ini);
    out.push(c);
  }
  return out;
}
export const area = (p) => { let s = 0; for (let i = 0, j = p.length - 1; i < p.length; j = i++) s += p[j][0] * p[i][1] - p[i][0] * p[j][1]; return s / 2; };

function dp(p, tol) {
  const keep = new Uint8Array(p.length); keep[0] = keep[p.length - 1] = 1; const pila = [[0, p.length - 1]];
  while (pila.length) {
    const [a, b] = pila.pop(); let m = tol * tol, k = -1; const [ax, ay] = p[a], dx = p[b][0] - ax, dy = p[b][1] - ay, l = dx * dx + dy * dy || 1e-9;
    for (let i = a + 1; i < b; i++) { const t = Math.min(1, Math.max(0, ((p[i][0] - ax) * dx + (p[i][1] - ay) * dy) / l)), d = (p[i][0] - ax - t * dx) ** 2 + (p[i][1] - ay - t * dy) ** 2; if (d > m) { m = d; k = i; } }
    if (k > 0) { keep[k] = 1; pila.push([a, k], [k, b]); }
  }
  return p.filter((_, i) => keep[i]);
}
/** Simplifica un contorno cerrado y redondea las curvas sin tocar las esquinas marcadas. */
export function suavizar(p, tol = 1, pasadas = 1) {
  if (p.length < 8) return p;
  let far = 0, fd = 0; p.forEach((q, i) => { const d = (q[0] - p[0][0]) ** 2 + (q[1] - p[0][1]) ** 2; if (d > fd) { fd = d; far = i; } });
  let r = [...dp(p.slice(0, far + 1), tol).slice(0, -1), ...dp([...p.slice(far), p[0]], tol).slice(0, -1)];
  if (r.length < 3) return p;
  for (let k = 0; k < pasadas; k++) {
    const o = [], n = r.length;
    for (let i = 0; i < n; i++) {
      const a = r[(i + n - 1) % n], b = r[i], c = r[(i + 1) % n], u = [b[0] - a[0], b[1] - a[1]], v = [c[0] - b[0], c[1] - b[1]], lu = Math.hypot(...u), lv = Math.hypot(...v);
      const cos = (u[0] * v[0] + u[1] * v[1]) / (lu * lv || 1);
      if (cos < 0.35 && Math.min(lu, lv) > tol * 5) o.push(b); else o.push([b[0] - u[0] * 0.25, b[1] - u[1] * 0.25], [b[0] + v[0] * 0.25, b[1] + v[1] * 0.25]);
    }
    r = o;
  }
  return r.map(([x, y]) => [Math.round(x * 10) / 10, Math.round(y * 10) / 10]);
}
const dentroPoli = ([x, y], p) => { let s = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if (p[i][1] > y !== p[j][1] > y && x < ((p[j][0] - p[i][0]) * (y - p[i][1])) / (p[j][1] - p[i][1]) + p[i][0]) s = !s; return s; };

/** Convierte una máscara en polígonos [exterior, hueco, hueco…]. */
export function poligonos(w, h, en, tol = 1, pasadas = 1, min = 6) {
  const c = contornos(w, h, en), ext = [], hue = [];
  for (const p of c) { const a = area(p); if (a >= min) ext.push({ p, a, h: [] }); else if (a <= -min) hue.push(p); }
  ext.sort((a, b) => a.a - b.a);
  for (const p of hue) { const q = [p[0][0] + (p[1][0] - p[0][0]) / 2, p[0][1] + (p[1][1] - p[0][1]) / 2]; const e = ext.find((x) => x.a > -area(p) && dentroPoli(q, x.p)); if (e) e.h.push(p); }
  return ext.reverse().map((e) => [suavizar(e.p, tol, pasadas), ...e.h.map((p) => suavizar(p, tol, pasadas))]).filter((x) => x[0].length > 2);
}

/** Imagen → dibujo {w, h, capas:[{color, area, polis}]}. La primera capa es la silueta completa (placa base). */
export function vectorizar(img, { colores = 5, detalle = 2, fondo = true } = {}) {
  const q = agrupar(img, colores); if (fondo) quitarFondo(q);
  const { w, h, et } = q; limpiarManchas(q, Math.max(6, Math.round((w * h) / [900, 2600, 9000][detalle - 1])));
  const tol = [1.6, 1.05, 0.75][detalle - 1], cuenta = q.colores.map(() => 0); let total = 0;
  for (const e of et) if (e !== 255) { cuenta[e]++; total++; }
  if (!total) return { w, h, capas: [] };
  const orden = cuenta.map((n, i) => [n, i]).filter((x) => x[0] > 0).sort((a, b) => b[0] - a[0]);
  const capas = [{ color: q.colores[orden[0][1]], area: total, polis: poligonos(w, h, (x, y) => et[y * w + x] !== 255, tol) }];
  for (const [n, c] of orden.slice(1)) { const polis = poligonos(w, h, (x, y) => et[y * w + x] === c, tol); if (polis.length) capas.push({ color: q.colores[c], area: n, polis }); }
  return { w, h, capas: capas.filter((c) => c.polis.length) };
}

export function aSVG(d, colores = d.capas.map((c) => c.color), altoM = 0) {
  const g = d.capas.map((c, i) => `<path id="capa-${i + 1}" fill="${colores[i]}" fill-rule="evenodd" d="${c.polis.flat().map((p) => `M${p.map((q) => q.join(' ')).join('L')}Z`).join('')}"/>`).join('\n');
  const med = altoM ? ` width="${((altoM * d.w) / d.h * 1000).toFixed(1)}mm" height="${(altoM * 1000).toFixed(1)}mm"` : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${d.w} ${d.h}"${med}>\n${g}\n</svg>`;
}
/** Colores de una imagen ordenados por presencia, para armar una paleta. */
export function paletaDeImagen(img, k = 8) {
  const q = agrupar(img, k), n = q.colores.map(() => 0); for (const e of q.et) if (e !== 255) n[e]++;
  return q.colores.map((c, i) => ({ c, n: n[i] })).filter((x) => x.n).sort((a, b) => b.n - a.n).map((x) => x.c);
}
/** Asigna los colores de una foto a los papeles: claros a mantelería, verdes a follaje, vivos a flores. */
export function repartir(cs, base) {
  const v = cs.map((c) => { const n = parseInt(c.slice(1), 16), [l, a, b] = lab(n >> 16, (n >> 8) & 255, n & 255); return { c, l, cr: Math.hypot(a, b), verde: a < -6 && b > 0 }; });
  const saca = (fn, filtro = () => true) => { const q = v.filter(filtro).sort((x, y) => fn(y) - fn(x))[0]; return q && q.c; };
  const o = { ...base }, no = (x) => !x.verde;
  o.tela = saca((x) => x.l - x.cr, (x) => x.l > 60) || o.tela;
  o.follaje = saca((x) => x.cr, (x) => x.verde) || o.follaje;
  o.flor1 = saca((x) => x.cr, (x) => no(x) && x.c !== o.tela) || o.flor1;
  o.acento = saca((x) => x.cr, (x) => no(x) && x.c !== o.flor1 && x.c !== o.tela) || o.flor1;
  o.fondo = saca((x) => x.l, (x) => no(x) && ![o.tela, o.flor1, o.acento].includes(x.c)) || o.acento;
  o.flor2 = saca((x) => x.l, (x) => no(x) && ![o.tela, o.flor1, o.fondo].includes(x.c)) || o.tela;
  return o;
}
