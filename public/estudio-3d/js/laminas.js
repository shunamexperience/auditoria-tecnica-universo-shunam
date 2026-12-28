// Láminas de presentación: se dibujan en un lienzo por hoja y se juntan en un PDF listo para imprimir.
import { TIPOS, huella, materiales, partes, colorDe, nombreColor, nombreDe, PAPELES, lugares, precioClave } from './datos.js';
import { VISTAS } from './motor.js';

export const HOJAS = { carta: ['Carta', 792, 612], a4: ['A4', 841.89, 595.28], tabloide: ['Tabloide (doble carta)', 1224, 792] };
const T1 = '"Bodoni Moda", Didot, Georgia, serif', T2 = '"Hanken Grotesk", system-ui, sans-serif', TINTA = '#4a2c1d', ROSA = '#e87896', GRIS = '#806b60';
export const dinero = (n) => n.toLocaleString('es-MX', { style: 'currency', currency: 'MXN' });
export const cifra = (n) => n.toLocaleString('es-MX', { maximumFractionDigits: 2 });
const texto = (x, s, a, b, { t = 12, f = T2, w = 400, c = TINTA, al = 'left', max = 0 } = {}) => { x.font = `${w} ${t}px ${f}`; x.fillStyle = c; x.textAlign = al; x.textBaseline = 'alphabetic'; s = String(s); if (max && x.measureText(s).width > max) { while (s.length > 1 && x.measureText(s + '…').width > max) s = s.slice(0, -1); s += '…'; } x.fillText(s, a, b); return x.measureText(s).width; };

/** Plano acotado en planta, a escala, con mesas numeradas. */
export function plano(x, proy, X, Y, W, H, dib = proy.dibujos) {
  const e = proy.espacio, k = Math.min((W - 70) / e.w, (H - 60) / e.d), cx = X + W / 2 + 14, cy = Y + H / 2 + 12, P = (a, b) => [cx + a * k, cy + b * k]; x.save(); x.lineJoin = 'round';
  x.fillStyle = '#fffdfc'; x.strokeStyle = TINTA; x.lineWidth = e.lugar === 'salon' ? 3 : 1.4; const [x0, y0] = P(-e.w / 2, -e.d / 2); x.fillRect(x0, y0, e.w * k, e.d * k); x.strokeRect(x0, y0, e.w * k, e.d * k); x.lineWidth = 0.4; x.strokeStyle = '#e8dfd9'; for (let a = Math.ceil(-e.w / 2 + 0.01); a < e.w / 2; a++) { const p = P(a, 0)[0]; x.beginPath(); x.moveTo(p, y0); x.lineTo(p, y0 + e.d * k); x.stroke(); } for (let b = Math.ceil(-e.d / 2 + 0.01); b < e.d / 2; b++) { const p = P(0, b)[1]; x.beginPath(); x.moveTo(x0, p); x.lineTo(x0 + e.w * k, p); x.stroke(); }
  let num = 0; const orden = [...proy.items].sort((a, b) => TIPOS[a.tipo].nivel - TIPOS[b.tipo].nivel || Math.round(a.z) - Math.round(b.z) || a.x - b.x), rot = [];
  for (const it of orden) {
    const f = huella(it, dib), t = TIPOS[it.tipo], ps = partes(it, dib), k1 = Object.keys(ps)[0], col = k1 ? colorDe(it, k1, ps[k1], proy.paleta) : '#ddd'; x.save(); x.translate(...P(it.x, it.z)); x.rotate(-it.r); x.lineWidth = 0.9; x.strokeStyle = TINTA; x.setLineDash([]);
    if (f.aereo || f.hueco) { x.setLineDash([4, 3]); x.strokeStyle = '#b39a8c'; x.lineWidth = 0.7; }
    const forma = (w, d, c) => { x.beginPath(); if (c) x.arc(0, 0, w * k / 2, 0, 7); else x.rect(-w * k / 2, -d * k / 2, w * k, d * k); };
    if (t.mesa) {
      const p = it.p, w = p.w || p.d, d = p.d, s = 0.4 * k, silla = (a, b, r) => { x.save(); x.translate(a * k, b * k); x.rotate(r); x.beginPath(); x.roundRect(-s / 2, -s / 2, s, s, s * 0.22); x.fillStyle = '#f4ebe6'; x.fill(); x.stroke(); x.beginPath(); x.moveTo(-s / 2, -s / 2); x.lineTo(s / 2, -s / 2); x.lineWidth = 1.7; x.stroke(); x.restore(); x.lineWidth = 0.9; };
      if (it.tipo === 'mesa_redonda') for (let i = 0; i < p.n; i++) { const a = (i + 0.5) / p.n * Math.PI * 2; silla(Math.sin(a) * (d / 2 + 0.3), Math.cos(a) * (d / 2 + 0.3), Math.PI - a); }
      else if (it.tipo === 'mesa_cuadrada') { let q = p.n; for (let j = 0; j < 4; j++) { const c = Math.ceil(q / (4 - j)); q -= c; const a = j * Math.PI / 2; for (let i = 0; i < c; i++) { const u = ((i + 0.5) / c - 0.5) * d * 0.92, R = d / 2 + 0.3; silla(Math.cos(a) * u + Math.sin(a) * R, -Math.sin(a) * u + Math.cos(a) * R, Math.PI - a); } } }
      else { const a = it.tipo === 'mesa_novios' ? p.n : Math.ceil(p.n / 2); for (let i = 0; i < p.n; i++) { const at = i < a, c = at ? a : p.n - a, u = (((at ? i : i - a) + 0.5) / c - 0.5) * w; silla(u, (at ? -1 : 1) * (d / 2 + 0.3), at ? 0 : Math.PI); } }
      forma(w, d, it.tipo === 'mesa_redonda'); x.fillStyle = col; x.fill(); x.stroke(); if (it.tipo !== 'mesa_novios') rot.push([it, ++num]); else rot.push([it, 'H']);
    } else if (it.tipo === 'fila_sillas') { const s = 0.42 * k; for (let i = 0; i < it.p.n; i++) { x.beginPath(); x.roundRect(((i + 0.5 - it.p.n / 2) * 0.52) * k - s / 2, -s / 2, s, s, s * 0.2); x.fillStyle = '#f4ebe6'; x.fill(); x.stroke(); } }
    else if (it.tipo === 'pista') { const nx = Math.round(it.p.w), nz = Math.round(it.p.d); for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { x.fillStyle = (i + j) % 2 ? '#ffffff' : '#f0e4de'; x.fillRect((i / nx - 0.5) * f.w * k, (j / nz - 0.5) * f.d * k, f.w * k / nx, f.d * k / nz); } forma(f.w, f.d); x.stroke(); }
    else if (it.tipo === 'focos') { for (let i = 0; i < it.p.hilos; i++) { const z = it.p.hilos === 1 ? 0 : (i / (it.p.hilos - 1) - 0.5) * it.p.d * k; x.beginPath(); x.moveTo(-f.w * k / 2, z); x.lineTo(f.w * k / 2, z); x.stroke(); } }
    else { forma(f.w, f.d, f.circ); if (!f.aereo && !f.hueco) { x.globalAlpha = t.nivel < 2 ? 0.35 : 0.9; x.fillStyle = col; x.fill(); x.globalAlpha = 1; } x.stroke(); }
    x.restore();
  }
  for (const [it, n] of rot) { const [a, b] = P(it.x, it.z), r = Math.max(8, Math.min(11, k * 0.4)); x.beginPath(); x.arc(a, b, r, 0, 7); x.fillStyle = '#fff'; x.fill(); x.strokeStyle = TINTA; x.lineWidth = 0.8; x.stroke(); texto(x, n, a, b + r * 0.36, { t: r * 1.05, w: 600, al: 'center' }); }
  // Cotas
  const flecha = (ax, ay, bx, by) => { x.strokeStyle = GRIS; x.lineWidth = 0.8; x.beginPath(); x.moveTo(ax, ay); x.lineTo(bx, by); x.stroke(); for (const [p, q] of [[ax, ay], [bx, by]]) { x.beginPath(); x.moveTo(p - 3, q + 3); x.lineTo(p + 3, q - 3); x.stroke(); } };
  flecha(x0, y0 - 13, x0 + e.w * k, y0 - 13); texto(x, `${cifra(e.w)} m`, x0 + e.w * k / 2, y0 - 18, { t: 10.5, w: 600, al: 'center' }); flecha(x0 - 13, y0, x0 - 13, y0 + e.d * k); x.save(); x.translate(x0 - 18, y0 + e.d * k / 2); x.rotate(-Math.PI / 2); texto(x, `${cifra(e.d)} m`, 0, 0, { t: 10.5, w: 600, al: 'center' }); x.restore();
  const by = y0 + e.d * k + 13, um = e.w > 24 ? 5 : e.w > 8 ? 2 : 1; for (let i = 0; i < 2; i++) { x.fillStyle = i ? '#fff' : TINTA; x.strokeStyle = TINTA; x.lineWidth = 0.7; x.fillRect(x0 + i * um * k, by, um * k, 4); x.strokeRect(x0 + i * um * k, by, um * k, 4); } texto(x, `${um * 2} m`, x0 + um * 2 * k + 6, by + 6, { t: 9.5, c: GRIS }); x.restore(); return num;
}

/** Devuelve los lienzos de cada hoja. op: {hoja, vistas:[ids], tomas, plano, lista, colores, precios} */
export async function hacerLaminas(motor, proy, op, logo, avance = () => {}) {
  await Promise.all([document.fonts.load(`500 40px "Bodoni Moda"`), document.fonts.load(`400 12px "Hanken Grotesk"`), document.fonts.load(`600 12px "Hanken Grotesk"`)]).catch(() => {});
  const [, w, h] = HOJAS[op.hoja] || HOJAS.carta, K = op.hoja === 'tabloide' ? 2 : 2.6, out = [], mg = 34; const respira = () => new Promise((r) => setTimeout(r, 0));
  const nueva = (fondo = '#fff') => { const c = document.createElement('canvas'); c.width = Math.round(w * K); c.height = Math.round(h * K); const x = c.getContext('2d'); x.scale(K, K); x.fillStyle = fondo; x.fillRect(0, 0, w, h); out.push(c); return x; };
  const fecha = proy.fecha ? new Date(`${proy.fecha}T12:00:00`).toLocaleDateString('es-MX', { day: 'numeric', month: 'long', year: 'numeric' }) : '';
  const pie = (x, tit) => { texto(x, tit, mg, 34, { t: 19, f: T1, w: 500 }); texto(x, proy.nombre, w - mg, 34, { t: 10.5, c: GRIS, al: 'right', max: w / 2 }); if (logo) x.drawImage(logo, mg, h - 33, 21, 20); texto(x, 'Ajaw Decórarte', mg + (logo ? 27 : 0), h - 18, { t: 9.5, w: 600 }); texto(x, String(out.length), w - mg, h - 18, { t: 9.5, c: GRIS, al: 'right' }); };
  const render = (x, v, X, Y, W, H) => x.drawImage(motor.captura(W * K, H * K, v), X, Y, W, H);
  const nom = (v) => (VISTAS.find((q) => q[0] === v) || ['', v])[1];

  let x = nueva(); const ph = h * 0.755; render(x, op.portada || 'persp', 0, 0, w, ph); if (logo) x.drawImage(logo, mg, ph + 22, 74, 70); const tx = mg + (logo ? 96 : 0); texto(x, proy.nombre, tx, ph + 56, { t: 33, f: T1, w: 500, max: w * 0.55 }); texto(x, [proy.cliente, fecha].filter(Boolean).join(', ') || 'Propuesta de decoración', tx, ph + 79, { t: 13, c: GRIS, max: w * 0.55 });
  const n = lugares(proy.items), datos = [[`${cifra(proy.espacio.w)} × ${cifra(proy.espacio.d)} m`, 'Espacio'], ...(n ? [[String(n), 'Lugares']] : [])]; datos.forEach(([a, b], i) => { const X = w - mg - (datos.length - 1 - i) * 92; texto(x, a, X, ph + 54, { t: 17, w: 600, al: 'right' }); texto(x, b, X, ph + 71, { t: 10.5, c: GRIS, al: 'right' }); }); Object.values(proy.paleta).forEach((c, i) => { x.fillStyle = c; x.fillRect(i * w / 8, h - 9, w / 8 + 1, 9); }); avance(1); await respira();
  const vs = [...op.vistas.map((v) => [v, nom(v)]), ...(op.tomas ? proy.tomas.map((t) => [t, t.n]) : [])];
  if (vs.length > 2 && op.resumen) { x = nueva(); const r = vs.slice(0, 4), f = Math.ceil(r.length / 2), W = (w - mg * 2 - 14) / 2, H = (h - 92 - 14 * (f - 1) - f * 15) / f; r.forEach(([v, s], i) => { const X = mg + (i % 2) * (W + 14), Y = 50 + Math.floor(i / 2) * (H + 29); render(x, v, X, Y, W, H); texto(x, s, X, Y + H + 12, { t: 10, w: 600 }); }); pie(x, 'Vistas del montaje'); avance(out.length); await respira(); }
  for (const [v, s] of vs) { x = nueva(); render(x, v, mg, 50, w - mg * 2, h - 94); pie(x, s); avance(out.length); await respira(); }
  if (op.plano) { x = nueva(); const m = plano(x, proy, mg, 44, w - mg * 2, h - 100); pie(x, 'Plano de distribución'); texto(x, `${m ? `${m} mesas de invitados. ` : ''}Medidas en metros. Línea punteada: elementos elevados.`, w / 2, h - 18, { t: 9.5, c: GRIS, al: 'center' }); avance(out.length); await respira(); }
  if (op.colores) {
    x = nueva(); const a = (w - mg * 2 - 7 * 10) / 8, y = 58, hh = h * 0.27; PAPELES.forEach(([k, s], i) => { const X = mg + i * (a + 10), c = proy.paleta[k]; x.fillStyle = c; x.fillRect(X, y, a, hh); x.strokeStyle = '#e6dcd6'; x.lineWidth = 0.6; x.strokeRect(X, y, a, hh); texto(x, s, X, y + hh + 15, { t: 9.5, w: 600, max: a }); texto(x, c.toUpperCase(), X, y + hh + 28, { t: 9.5, c: GRIS }); });
    const g = new Map(); for (const it of proy.items) { const v = g.get(nombreDe(it)) || { n: 0, c: new Set() }; v.n++; for (const [k, d] of Object.entries(partes(it, proy.dibujos))) v.c.add(colorDe(it, k, d, proy.paleta)); g.set(nombreDe(it), v); } const filas = [...g], cw = (w - mg * 2) / 3, y0 = y + hh + 62, porCol = Math.max(1, Math.floor((h - 56 - y0) / 19)); texto(x, 'Piezas y colores', mg, y0 - 12, { t: 13, f: T1, w: 500 }); filas.slice(0, porCol * 3).forEach(([s, v], i) => { const X = mg + Math.floor(i / porCol) * cw, Y = y0 + 8 + (i % porCol) * 19; texto(x, `${v.n} × ${s}`, X, Y, { t: 10, max: cw - 100 }); [...v.c].slice(0, 6).forEach((c, j) => { x.beginPath(); x.arc(X + cw - 88 + j * 13, Y - 3.5, 5, 0, 7); x.fillStyle = c; x.fill(); x.strokeStyle = '#d5c8c0'; x.lineWidth = 0.6; x.stroke(); }); }); pie(x, 'Paleta y acabados'); avance(out.length); await respira();
  }
  if (op.lista) {
    const l = materiales(proy), col = [mg, w * 0.5, w * 0.66, w * 0.74, w - mg - 80, w - mg]; let y = 1e9, g = '', tot = 0; const cab = () => { x = nueva(); pie(x, 'Lista de materiales'); y = 62; [['Artículo', col[0]], ['Color', col[1]], ['Cantidad', col[3], 'right'], ...(op.precios ? [['Precio', col[4], 'right'], ['Importe', col[5], 'right']] : [])].forEach(([s, X, al]) => texto(x, s, X, y, { t: 9.5, w: 600, c: GRIS, al })); y += 7; x.fillStyle = TINTA; x.fillRect(mg, y, w - mg * 2, 0.8); y += 5; };
    for (const m of l) { const nuevo = m.g !== g; if (y + (nuevo ? 38 : 16) > h - 54) { cab(); g = ''; } if (m.g !== g) { g = m.g; y += 20; texto(x, g, mg, y, { t: 12.5, f: T1, w: 600, c: '#b8456a' }); y += 2; } y += 15; texto(x, m.n, col[0], y, { t: 10, max: col[1] - col[0] - 10 }); if (m.color) { x.beginPath(); x.arc(col[1] + 5, y - 3.5, 5, 0, 7); x.fillStyle = m.color; x.fill(); x.strokeStyle = '#d5c8c0'; x.lineWidth = 0.6; x.stroke(); texto(x, nombreColor(m.color), col[1] + 15, y, { t: 10, c: GRIS }); } texto(x, `${cifra(m.q)} ${m.u}`, col[3], y, { t: 10, w: 600, al: 'right' }); if (op.precios) { const p = proy.precios[precioClave(m)]; if (p) { texto(x, dinero(p), col[4], y, { t: 10, al: 'right' }); texto(x, dinero(p * m.q), col[5], y, { t: 10, w: 600, al: 'right' }); tot += p * m.q; } } x.fillStyle = '#eee5df'; x.fillRect(mg, y + 4.5, w - mg * 2, 0.5); }
    if (!l.length) cab(); if (op.precios && tot) { if (y > h - 80) cab(); y += 26; texto(x, 'Total estimado', col[4], y, { t: 12, w: 600, al: 'right' }); texto(x, dinero(tot), col[5], y, { t: 14, w: 600, al: 'right' }); } texto(x, 'Cantidades estimadas con merma; confirma medidas antes de comprar o cortar.', w / 2, h - 18, { t: 9, c: GRIS, al: 'center' }); avance(out.length);
  }
  void ROSA; return out;
}
export const aJPG = (c, q = 0.9) => new Promise((ok, no) => c.toBlob(async (b) => (b ? ok(new Uint8Array(await b.arrayBuffer())) : no(new Error('No se pudo crear la imagen'))), 'image/jpeg', q));
