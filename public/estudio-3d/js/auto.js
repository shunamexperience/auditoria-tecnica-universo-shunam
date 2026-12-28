// Diseño automático: de «boda, 100 invitados, mesas redondas» a un montaje completo y transitable.
// Trabaja por franjas: fondo (escenario), centro (mesas y pista) y frente (acceso, barra, sala).
import { crearPieza, TIPOS, PALETAS, espacioBase, huella } from './datos.js';

export const EVENTOS = [['boda', 'Boda'], ['xv', 'XV años'], ['ceremonia', 'Ceremonia civil o religiosa'], ['cumple', 'Cumpleaños'], ['baby', 'Baby shower o bautizo'], ['corporativo', 'Corporativo']];
export const FONDOS = [['trio_chiara', 'Trío de paneles'], ['arco_circular', 'Aro floral'], ['arco_rect', 'Arco con cortina'], ['muro_flores', 'Muro de flores'], ['shimmer', 'Muro de lentejuela'], ['backdrop_tela', 'Cortinaje'], ['pergola', 'Pérgola']];
export const MESAS_AUTO = [['mesa_redonda', 'Redondas de 10'], ['mesa_rect', 'Rectangulares de 8'], ['mesa_imperial', 'Imperiales de 16'], ['mesa_cuadrada', 'Cuadradas de 8'], ['mixta', 'Mixtas']];
export const TEXTO = { boda: 'LOVE', xv: 'XV', cumple: 'HBD', baby: 'BABY', corporativo: 'EVENTO' };
const CAP = { mesa_redonda: 10, mesa_rect: 8, mesa_imperial: 16, mesa_cuadrada: 8 };
const PASILLO = 0.9;

export function opcionesBase(evento = 'boda') {
  return { evento, invitados: 80, mesa: 'mesa_redonda', silla: 'tiffany', centro: 'bajo', fondo: 'trio_chiara', paleta: 'ajaw', lugar: 'salon', luz: 'dia', pista: true, postres: true, sala: true, barra: true, globos: evento === 'baby' || evento === 'cumple', luces: true, letras: evento !== 'corporativo' };
}

export function disenar(o) {
  o = { ...opcionesBase(o.evento), ...o };
  const n = Math.min(400, Math.max(4, Math.round(+o.invitados) || 80)), items = [];
  const pon = (tipo, x, z, p = {}, r = 0, mas = {}) => { const it = crearPieza(tipo, { x: Math.round(x * 100) / 100, z: Math.round(z * 100) / 100, r, p, ...mas }); items.push(it); return it; };
  const esp = { ...espacioBase(), lugar: o.lugar, luz: o.luz, piso: o.lugar === 'jardin' ? 'pasto' : 'madera', colorPiso: o.lugar === 'jardin' ? '#a3b98a' : '#b0917a' };
  const paleta = { ...(PALETAS.find((p) => p.id === o.paleta) || PALETAS[0]).c };

  if (o.evento === 'ceremonia') {
    const porLado = Math.min(8, Math.max(3, Math.ceil(Math.sqrt(n / 2)))), filas = Math.ceil(n / (porLado * 2)), anchoF = porLado * 0.52;
    esp.w = Math.max(9, 2 * anchoF + 5); esp.d = Math.max(9, filas * 0.95 + 7);
    const z0 = -esp.d / 2;
    fondo(pon, o, 0, z0 + 1.5, 3.2, items);
    pon('mesa_rect', 0, z0 + 2.7, { w: 1.4, d: 0.6, n: 0, centro: 'bajo', montaje: false });
    pon('pasillo', 0, z0 + 3.4 + (filas * 0.95 + 1) / 2, { w: 1.4, d: Math.min(30, filas * 0.95 + 1), petalos: true });
    let faltan = n;
    for (let f = 0; f < filas; f++) for (const s of [-1, 1]) {
      const c = Math.min(porLado, faltan); if (c < 1) continue; faltan -= c;
      const nn = Math.max(2, c); pon('fila_sillas', s * (0.95 + nn * 0.26), z0 + 4.4 + f * 0.95, { n: nn, silla: o.silla }, Math.PI);
      if (f % 2 === 0) pon('arreglo_piso', s * 0.78, z0 + 4.4 + f * 0.95, { w: 0.4, h: 0.35 });
    }
    pon('letrero', 2, esp.d / 2 - 0.8, { texto: 'Bienvenidos' });
    for (const s of [-1, 1]) pon('velas_piso', s * 2.5, z0 + 1.7);
    if (o.luces) pon('focos', 0, 0, { w: esp.w - 1, d: esp.d - 2, alt: 3.4, hilos: 5 });
    return { espacio: esp, paleta, items, resumen: { invitados: n, mesas: 0, filas } };
  }

  // Reparto de invitados en mesas
  const cola = []; let faltan = n, i = 0;
  while (faltan > 0) { const t = o.mesa === 'mixta' ? ['mesa_redonda', 'mesa_rect', 'mesa_redonda', 'mesa_cuadrada'][i % 4] : o.mesa; const c = Math.min(CAP[t], faltan); cola.push([t, c]); faltan -= c; i++; }
  const celda = cola.reduce((m, [t, c]) => { const f = huella(crearPieza(t, { p: { n: c } })); return { w: Math.max(m.w, f.w + PASILLO), d: Math.max(m.d, f.d + PASILLO) }; }, { w: 0, d: 0 });
  const lado = o.pista ? Math.min(9, Math.max(3.5, Math.round(Math.sqrt(n * 0.35) * 2) / 2)) : 0;
  const banda = 5, frente = o.barra || o.sala ? 3.4 : 1.8;

  // Crece el salón hasta que quepan todas; se busca una proporción cercana a 4:3
  let cols = 2, lugares;
  for (;;) {
    const W = Math.max(cols * celda.w + 1, 11.5);
    let filas = 1;
    for (; filas < 40; filas++) { lugares = celdas(cols, filas, celda, lado); if (lugares.length >= cola.length && filas * celda.d >= lado) break; }
    const D = banda + frente + Math.max(filas * celda.d, lado + 0.6);
    if (D <= W * 1.35 || cols >= 14) { esp.w = Math.ceil(W * 2) / 2; esp.d = Math.ceil(D * 2) / 2; esp.h = n > 120 ? 5 : 4; break; }
    cols++;
  }
  const z0 = -esp.d / 2, zc = z0 + banda, centro = zc + (esp.d - banda - frente) / 2;

  // Franja de fondo
  const honor = o.evento === 'boda' || o.evento === 'xv';
  const tw = honor ? 6 : 5; pon('tarima', 0, z0 + 2, { w: tw, d: 3.2, h: 0.3 });
  fondo(pon, o, 0, z0 + 0.95, 3.2, items);
  if (o.evento === 'boda') pon('mesa_novios', 0, z0 + 2.35, { w: 2.2, n: 2, silla: o.silla === 'plegable' ? 'tiffany' : o.silla, centro: 'no' });
  else if (o.evento === 'xv') pon('trono', 0, z0 + 1.9);
  else if (o.evento === 'corporativo') pon('barra', 0, z0 + 2.2, { w: 1.2, repisa: false });
  if (o.evento !== 'corporativo') {
    const cx = honor ? tw / 2 - 0.6 : 0, cz = z0 + (honor ? 2.6 : 2.2);
    pon('pedestales', cx, cz, { h: honor ? 0.9 : 0.8, d: 0.5 }); pon('pastel', cx, cz, { pisos: n > 100 ? 4 : 3, d: 0.36 });
  }
  if (o.globos) pon('globos_guia', -0.2, z0 + 1.15, { w: 3.4, h: 2.5, forma: 'medio' });
  if (o.postres) { const w = Math.min(2.4, esp.w / 2 - tw / 2 - 0.7); if (w >= 1.4) pon('mesa_postres', -(tw / 2 + esp.w / 2) / 2, z0 + 1.3, { w }); }
  if (o.letras) { const t = TEXTO[o.evento] || 'LOVE', h = Math.min(1.1, (esp.w / 2 - tw / 2 - 0.5) / (t.length * 0.72)); if (h >= 0.35) pon('letras', (tw / 2 + esp.w / 2) / 2, z0 + 1.2, { texto: t, h }, 0, { c: { letra: 'acento' } }); }

  // Centro: pista y mesas, primero las más cercanas al escenario
  if (o.pista) pon('pista', 0, zc + lado / 2 + 0.1, { w: lado, d: lado });
  lugares = lugares.slice(0, cola.length);
  const ult = lugares.at(-1)[1], resto = lugares.filter((q) => q[1] === ult); // la última fila incompleta se centra
  if (!lado || ult - celda.d / 2 >= lado + 0.1) resto.sort((a, b) => a[0] - b[0]).forEach((q, k) => { q[0] = (k - (resto.length - 1) / 2) * celda.w; });
  lugares.forEach(([x, z], k) => { const [t, c] = cola[k]; pon(t, x, zc + z, { n: c, silla: o.silla, centro: o.centro }); });

  // Frente
  const zf = esp.d / 2;
  pon('letrero', 1.5, zf - 0.8, { texto: 'Bienvenidos' });
  if (o.barra) pon('barra', esp.w / 2 - 2, zf - 1.5, { w: 2.4, repisa: false }, Math.PI);
  if (o.sala) { const x = -esp.w / 2 + 2; pon('sofa', x, zf - 0.8, { w: 1.9 }, Math.PI); pon('mesa_lounge', x, zf - 1.8, { d: 0.7 }); pon('puff', x - 0.75, zf - 2.3); pon('puff', x + 0.75, zf - 2.3); }
  if (o.luces) pon('focos', 0, centro, { w: esp.w - 1.5, d: Math.max(3, esp.d - banda - frente), alt: esp.h - 0.6, hilos: Math.min(9, Math.round(esp.d / 2.4)) });
  return { espacio: esp, paleta, items, resumen: { invitados: n, mesas: cola.length } };
}

function celdas(cols, filas, c, lado) {
  const r = [];
  for (let f = 0; f < filas; f++) for (let k = 0; k < cols; k++) {
    const x = (k - (cols - 1) / 2) * c.w, z = (f + 0.5) * c.d;
    if (lado && Math.abs(x) - c.w / 2 < lado / 2 && z - c.d / 2 < lado + 0.1) continue;
    r.push([x, z]);
  }
  return r.sort((a, b) => a[1] - b[1] || Math.abs(a[0]) - Math.abs(b[0]));
}
function fondo(pon, o, x, z, w) {
  const t = TIPOS[o.fondo] && FONDOS.some((f) => f[0] === o.fondo) ? o.fondo : 'trio_chiara';
  if (t === 'pergola') { pon(t, x, z + 0.8, { w: 3.6, d: 2.4, h: 2.8 }); return; }
  pon(t, x, z, t === 'arco_circular' ? { d: 2.4, flores: 55 } : { w, h: 2.6 });
  if (t !== 'muro_flores') for (const s of [-1, 1]) pon('arreglo_piso', x + s * 1.75, z + 0.35, { w: 0.9, h: 0.7 });
}
