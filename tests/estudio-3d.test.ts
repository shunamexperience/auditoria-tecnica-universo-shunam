import { describe, expect, it } from 'vitest';
// @ts-expect-error módulos JS del estudio (public/)
import { DE_DIBUJO, orientar, orientacion, limpiarArmado, aligerar, TIPOS, crearPieza, partes, huella, alturas, materiales, proyectoNuevo, limpiarProyecto, lugares, PAPELES, HEX } from '../public/estudio-3d/js/datos.js';
// @ts-expect-error
import { disenar, EVENTOS, MESAS_AUTO, FONDOS } from '../public/estudio-3d/js/auto.js';
// @ts-expect-error
import { vectorizar, area, contornos, aSVG } from '../public/estudio-3d/js/vector.js';
// @ts-expect-error
import { crearPDF, crearZIP, crc32, aCSV } from '../public/estudio-3d/js/archivos.js';

const PAP = PAPELES.map((p: string[]) => p[0]);

describe('catálogo', () => {
  it('cada pieza tiene partes con color válido, huella positiva y materiales bien ligados', () => {
    for (const t of Object.keys(TIPOS)) {
      if (TIPOS[t].cat === 'imagen') continue;
      const it0 = crearPieza(t), ps = partes(it0), f = huella(it0);
      expect(f.w > 0 && f.d > 0, t).toBe(true);
      for (const d of Object.values(ps) as any[]) expect(HEX.test(d.rol) || PAP.includes(d.rol), t).toBe(true);
      for (const l of TIPOS[t].bom(it0.p)) { expect(Number.isFinite(l.q), t).toBe(true); if (l.s) expect(Object.keys(ps), `${t}: ${l.n}`).toContain(l.s); }
    }
  });
  it('recorta medidas fuera de rango y sustituye valores inválidos', () => {
    const p = crearPieza('mesa_redonda', { p: { d: 99, n: 'x', silla: 'nada', centro: 'alto' } }).p;
    expect(p).toMatchObject({ d: 2.4, n: 10, silla: 'tiffany', centro: 'alto' });
  });
  it('apila: pastel sobre mesa sobre tarima, y no sobre las sillas', () => {
    const t = crearPieza('tarima', { p: { h: 0.4 } }), m = crearPieza('mesa_redonda'), a = crearPieza('pastel'), b = crearPieza('pastel', { x: 1.3 });
    const y = alturas([a, b, m, t]);
    expect(y[m.id]).toBeCloseTo(0.4); expect(y[a.id]).toBeCloseTo(1.16); expect(y[b.id]).toBeCloseTo(0.4);
  });
  it('la huella girada coincide con el giro de la escena', () => {
    const t = crearPieza('tarima', { p: { w: 6, d: 2, h: 0.4 }, r: Math.PI / 4 });
    // En Three.js un giro +45° en Y lleva el eje +X hacia (+x, -z)
    expect(alturas([t, crearPieza('pastel', { id: 'q', x: 1.8, z: -1.8 })]).q).toBeCloseTo(0.4);
    expect(alturas([t, crearPieza('pastel', { id: 'q', x: 1.8, z: 1.8 })]).q).toBe(0);
  });
  it('suma materiales iguales y los separa por color', () => {
    const p = proyectoNuevo({ items: [crearPieza('mesa_redonda'), crearPieza('mesa_redonda'), crearPieza('silla_tiffany', { c: { silla: '#ffffff' } })] });
    const s = materiales(p).filter((l: any) => l.n === 'Silla Tiffany');
    expect(s.map((l: any) => l.q).sort((a: number, b: number) => a - b)).toEqual([1, 20]);
  });
  it('un proyecto sobrevive guardar y abrir; la basura se rechaza', () => {
    const p = proyectoNuevo({ items: disenar({ evento: 'boda' }).items });
    const q = limpiarProyecto(JSON.parse(JSON.stringify(p)));
    expect(q.items).toEqual(p.items);
    expect(() => limpiarProyecto({})).toThrow();
    expect(limpiarProyecto({ items: [{ tipo: '__proto__' }, { tipo: 'constructor' }, { tipo: 'puff', x: 'NaN', c: { tapiz: '"><img>' } }] }).items).toHaveLength(1);
  });
});

describe('orientación', () => {
  it('ida y vuelta intercambia ancho y alto sin salirse de rango', () => {
    for (const t of Object.keys(TIPOS)) {
      const o = TIPOS[t].orienta; if (!o?.eje || TIPOS[t].cat === 'imagen') continue; const a = crearPieza(t);
      const h = { ...a, ...orientar(a, 'h') }, v = { ...h, ...orientar(h, 'v') }, h2 = { ...v, ...orientar(v, 'h') };
      expect([orientacion(h), orientacion(v), orientacion(h2)], t).toEqual(['h', 'v', 'h']); expect(h2.p, t).toEqual({ ...h.p, ...(o.eje === 'sentido' ? { h: h2.p.h } : {}) });
    }
  });
  it('como techo queda en alto, no estorba en el piso y al regresar baja', () => {
    const a = crearPieza('backdrop_tela', { p: { w: 4, h: 3 } }), p = { ...a, ...orientar(a, 'p') };
    expect(p.e).toBe(2.6); expect(huella(p)).toMatchObject({ w: 4, d: 3, aereo: true }); expect(alturas([crearPieza('mesa_redonda'), p])[p.id]).toBe(2.6);
    expect(orientar(p, 'v')).toMatchObject({ e: 0, p: { plano: false, h: 4, w: 3 } });
  });
});

describe('estructuras e impresos desde imagen', () => {
  const dib = { w: 100, h: 200, capas: [{ color: '#aa3355', area: 80 * 150, polis: [[[[10, 40], [90, 40], [90, 190], [10, 190]]]] }] };
  it('mide por el contorno, no por el margen de la imagen, y calcula materiales por modo', () => {
    for (const modo of ['marco', 'volumen', 'torno']) {
      const it0 = crearPieza('estructura_img', { p: { img: 'k', h: 1.5, modo, flores: 20 } }), p = proyectoNuevo({ items: [it0], dibujos: { k: dib } });
      expect(huella(it0, p.dibujos).w).toBeCloseTo(0.8); const m = materiales(p); expect(m.length, modo).toBeGreaterThan(1); for (const l of m) expect(l.q > 0, l.n).toBe(true);
    }
    const tubo = materiales(proyectoNuevo({ items: [crearPieza('estructura_img', { p: { img: 'k', h: 1.5, fondo: 0 } })], dibujos: { k: dib } })).find((l: any) => l.n.startsWith('Tubo'));
    expect(tubo.q).toBeCloseTo(4.6 * 1.08, 0);
  });
  it('la respuesta de Claude se limpia, se centra y no cambia al volver a abrirla', () => {
    const l = limpiarArmado([{ f: 'tubo', a: [1, 0, 0], b: [3, 2, 0], color: 'red' }, { f: 'script' }, null, { f: 'caja', c: [2, 1, 0], t: [1, 1e9, 0], fin: 'metal', color: '#c9a45c' }, { f: 'flores', pts: [[1, 2, 0], [3, 2, 0]], color: '#e87896' }, { f: 'texto', texto: 'Ana', c: [2, 1, 0] }]);
    expect(l).toHaveLength(4); expect(l[0]).toMatchObject({ a: [-1, 0, 0], b: [1, 2, 0], color: '#d9d4cf' }); expect(l[1].t).toEqual([1, 15, 0.005]);
    expect(limpiarArmado(l)).toEqual(l); expect(limpiarArmado('x')).toEqual([]);
    const it0 = crearPieza('armado', { p: { piezas: l } }), p = proyectoNuevo({ items: [it0] }); expect(limpiarProyecto(JSON.parse(JSON.stringify(p))).items).toEqual([it0]);
    const ps = Object.keys(partes(it0)); expect(ps).toEqual(expect.arrayContaining(['a0', 'a1', 'flor1'])); expect(materiales(p).some((x: any) => x.n === 'Flor principal')).toBe(true);
  });
  it('conserva imágenes válidas, rechaza lo demás y aligera lo que no se usa', () => {
    const u = 'data:image/png;base64,iVBORw0KGgo=', p = proyectoNuevo({ items: [crearPieza('coroplast', { p: { img: 'a', texto: '' } })], imagenes: { a: u, b: 'data:text/html;base64,PGI+', c: 'https://x.y/z.png', d: u } });
    const q = limpiarProyecto(JSON.parse(JSON.stringify(p))); expect(Object.keys(q.imagenes)).toEqual(['a', 'd']); expect(q.items[0].p).toMatchObject({ img: 'a', texto: '' }); expect(Object.keys(aligerar(q).imagenes)).toEqual(['a']);
    for (const t of DE_DIBUJO) expect(limpiarProyecto({ items: [{ tipo: t, p: { img: 'nada' } }] }).items).toEqual([]);
  });
});

describe('diseño automático', () => {
  const caja = (i: any) => { const f = huella(i), g = Math.abs(Math.sin(i.r)) > 0.7; return { x: i.x, z: i.z, w: (g ? f.d : f.w) / 2, d: (g ? f.w : f.d) / 2 }; };
  for (const [ev] of EVENTOS) for (const [mesa] of MESAS_AUTO) for (const n of [10, 47, 120, 300]) it(`${ev} · ${mesa} · ${n}: todos sentados, dentro y sin choques`, () => {
    const r = disenar({ evento: ev, mesa, invitados: n, fondo: FONDOS[n % FONDOS.length][0] });
    const asientos = lugares(r.items.filter((i: any) => i.tipo !== 'mesa_novios'));
    expect(asientos).toBeGreaterThanOrEqual(n); expect(asientos).toBeLessThanOrEqual(n + 1);
    const piso = r.items.filter((i: any) => !huella(i).aereo);
    for (const i of piso) { const c = caja(i); expect(Math.abs(c.x) + c.w, i.tipo).toBeLessThanOrEqual(r.espacio.w / 2 + 0.01); expect(Math.abs(c.z) + c.d, i.tipo).toBeLessThanOrEqual(r.espacio.d / 2 + 0.01); }
    const mueb = piso.filter((i: any) => (TIPOS[i.tipo].mesa && i.tipo !== 'mesa_novios') || ['pista', 'tarima', 'barra', 'sofa', 'fila_sillas', 'mesa_postres', 'letras', 'letrero'].includes(i.tipo)).filter((i: any) => !(ev === 'corporativo' && i.tipo === 'barra' && i.p.w === 1.2));
    for (let a = 0; a < mueb.length; a++) for (let b = a + 1; b < mueb.length; b++) {
      const p = caja(mueb[a]), q = caja(mueb[b]);
      expect(Math.abs(p.x - q.x) < p.w + q.w - 0.01 && Math.abs(p.z - q.z) < p.d + q.d - 0.01, `${mueb[a].tipo} choca con ${mueb[b].tipo}`).toBe(false);
    }
  });
});

describe('vectorizador', () => {
  const img = (w: number, h: number, fn: (x: number, y: number) => number[]) => { const data = new Uint8ClampedArray(w * h * 4); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) data.set([...fn(x, y), 255], (y * w + x) * 4); return { width: w, height: h, data }; };
  it('separa un anillo rojo con centro azul del fondo blanco', () => {
    const d = vectorizar(img(120, 120, (x, y) => { const r = Math.hypot(x - 60, y - 60); return r < 20 ? [20, 40, 200] : r < 45 ? [210, 20, 40] : [255, 255, 255]; }), { colores: 3 });
    expect(d.capas.map((c: any) => c.color)).toEqual(['#d21428', '#1428c8']);
    expect(d.capas[0].polis).toHaveLength(1); expect(d.capas[0].polis[0]).toHaveLength(1);
    expect(Math.abs(area(d.capas[0].polis[0][0])) / (Math.PI * 45 * 45)).toBeCloseTo(1, 1);
    expect(aSVG(d)).toContain('fill="#1428c8"');
  });
  it('conserva los huecos y separa regiones que se tocan en una esquina', () => {
    const c = contornos(5, 5, (x, y) => x > 0 && y > 0 && x < 4 && y < 4 && !(x === 2 && y === 2));
    expect(c.map(area).sort((a: number, b: number) => a - b)).toEqual([-1, 9]);
    expect(contornos(2, 2, (x, y) => x === y).map(area)).toEqual([1, 1]);
  });
  it('una imagen vacía no truena', () => { expect(vectorizar(img(20, 20, () => [255, 255, 255])).capas).toEqual([]); });
});

describe('archivos', () => {
  it('PDF con tabla xref correcta', () => {
    const b = crearPDF([{ jpg: new Uint8Array([255, 216, 255, 217]), px: [1, 1] }, { jpg: new Uint8Array([255, 216, 255, 217]), px: [1, 1] }], [792, 612], 'Boda de Ñu');
    const s = Buffer.from(b).toString('latin1'), x = +s.match(/startxref\n(\d+)/)![1];
    expect(s.slice(x, x + 4)).toBe('xref');
    [...s.slice(x).matchAll(/^(\d{10}) 00000 n/gm)].forEach((m, i) => expect(s.slice(+m[1]).startsWith(`${i + 1} 0 obj`)).toBe(true));
  });
  it('ZIP y CSV', () => {
    expect(crc32(new TextEncoder().encode('123456789'))).toBe(0xcbf43926);
    expect(Buffer.from(crearZIP([{ n: 'a.txt', d: new Uint8Array([65]) }])).readUInt32LE(0)).toBe(0x04034b50);
    expect(aCSV([['a,b', '=1+1', 3]])).toBe('\ufeff"a,b",\'=1+1,3');
  });
});
