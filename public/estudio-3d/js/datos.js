// Catálogo de Ajaw Estudio 3D: qué piezas existen, qué medidas aceptan, qué partes se pintan
// y qué materiales piden. Lógica pura (sin Three.js): la usan el editor, el diseño automático y las pruebas.

/** Papeles de color. Una pieza usa papeles, no colores fijos: al cambiar la paleta cambia todo. */
export const PAPELES = [
  ['estructura', 'Estructura y metal'], ['tela', 'Mantelería'], ['acento', 'Acento'], ['silla', 'Sillas'],
  ['fondo', 'Paneles y fondos'], ['flor1', 'Flor principal'], ['flor2', 'Flor secundaria'], ['follaje', 'Follaje'],
];
const pal = (id, n, ...c) => ({ id, n, c: Object.fromEntries(PAPELES.map(([k], i) => [k, c[i]])) });
export const PALETAS = [
  pal('ajaw', 'Rosa y salvia', '#c9a45c', '#ffffff', '#e87896', '#c9a45c', '#f6d5dd', '#e87896', '#fff1ea', '#698a58'),
  pal('blanco', 'Blanco clásico', '#d8d8d6', '#ffffff', '#e9e4da', '#ffffff', '#f7f5f0', '#ffffff', '#f3ead9', '#5f7f55'),
  pal('borgona', 'Borgoña y oro', '#b98a3c', '#fbf6ef', '#6d1a2d', '#b98a3c', '#8c2f43', '#7a1830', '#d98c95', '#4c6045'),
  pal('boho', 'Terracota boho', '#8b5e3c', '#f3e7d7', '#c4683f', '#7a4e30', '#e2b48f', '#cf7a50', '#f0d9bd', '#8a9068'),
  pal('noche', 'Azul noche', '#c7ccd4', '#ffffff', '#1f3a68', '#c7ccd4', '#2c4a7c', '#f5f7fb', '#7fa0cf', '#4f7465'),
  pal('lavanda', 'Lavanda', '#cfd0d6', '#ffffff', '#9b7fc4', '#ffffff', '#ddd0ee', '#a98bd0', '#f4effa', '#7c9a78'),
  pal('esmeralda', 'Esmeralda', '#c6a04f', '#ffffff', '#0f5c46', '#c6a04f', '#1d6f57', '#ffffff', '#f2e3c2', '#2f6b48'),
  pal('mexicana', 'Fiesta mexicana', '#a8683a', '#ffffff', '#e4007c', '#a8683a', '#f7a600', '#e4007c', '#ff7a1a', '#3f8a4a'),
  pal('talavera', 'Talavera', '#ffffff', '#ffffff', '#1f4fa3', '#ffffff', '#cfe0f5', '#2d63bd', '#ffd34d', '#4f8a55'),
  pal('durazno', 'Durazno', '#d9b27a', '#fffaf5', '#f4a582', '#ffffff', '#fbdcc8', '#f6a88a', '#fde8d8', '#86a07a'),
  pal('negro', 'Negro y oro', '#c39a45', '#1d1b1c', '#c39a45', '#1d1b1c', '#2a2728', '#ffffff', '#d8b76a', '#3d5240'),
  pal('cielo', 'Azul bebé', '#e6e6e4', '#ffffff', '#8fbfe3', '#ffffff', '#d3e8f6', '#ffffff', '#9ec9e8', '#8fae8a'),
];
export const ACABADOS = [
  ['mate', 'Mate'], ['satin', 'Satinado'], ['brillo', 'Brillante'], ['metal', 'Metálico'], ['tela', 'Tela'],
  ['madera', 'Madera'], ['acrilico', 'Acrílico transparente'], ['luz', 'Luminoso'],
];

const num = (k, n, def, min, max, step = 0.1, u = 'm') => ({ k, n, t: 'num', def, min, max, step, u });
const ent = (k, n, def, min, max, u = '') => ({ k, n, t: 'num', def, min, max, step: 1, u });
const pct = (k, n, def) => ({ k, n, t: 'num', def, min: 0, max: 100, step: 5, u: '%' });
const sel = (k, n, def, opts) => ({ k, n, t: 'sel', def, opts });
const si = (k, n, def) => ({ k, n, t: 'bool', def });
const txt = (k, n, def, max = 12) => ({ k, n, t: 'text', def, max });
const S = (n, rol, fin) => ({ n, rol, fin });
const FLORES = { flor1: S('Flor principal', 'flor1', 'flor'), flor2: S('Flor secundaria', 'flor2', 'flor'), follaje: S('Follaje', 'follaje', 'flor') };

export const SILLAS = [
  ['tiffany', 'Tiffany'], ['crossback', 'Crossback'], ['ghost', 'Ghost'], ['plegable', 'Plegable avant garde'],
  ['luis', 'Luis XV'], ['funda', 'Con funda y moño'],
];
const nomSilla = (t) => (SILLAS.find((s) => s[0] === t) || ['', ''])[1];
const rolSilla = (t) => (t === 'ghost' ? '#eef4f7' : 'silla');
export const FINSILLA = { tiffany: 'metal', crossback: 'madera', ghost: 'acrilico', plegable: 'satin', luis: 'madera', funda: 'tela' };
const CENTROS = [['no', 'Sin centro'], ['bajo', 'Floral bajo'], ['alto', 'Floral alto'], ['velas', 'Velas'], ['candelabro', 'Candelabro']];
const MANTELES = [['largo', 'Hasta el piso'], ['corto', 'Caída corta'], ['sin', 'Sin mantel (madera)']];

const r1 = (x) => Math.round(x * 10) / 10;
const up = Math.ceil;
/** Flor estimada por metro lineal de arreglo tupido (45 tallos/m con follaje). */
function floral(m, k = 1) {
  if (!(m > 0)) return [];
  const t = m * 45 * k;
  return [
    { g: 'Flores', n: 'Flor principal', q: up(t * 0.5), u: 'tallos', s: 'flor1' },
    { g: 'Flores', n: 'Flor secundaria', q: up(t * 0.3), u: 'tallos', s: 'flor2' },
    { g: 'Flores', n: 'Follaje', q: up(t / 60), u: 'manojos', s: 'follaje' },
    { g: 'Flores', n: 'Espuma floral', q: up(m * 2.5), u: 'bloques' },
  ];
}
const L = (g, n, q, u = 'pza', s) => ({ g, n, q, u, ...(s ? { s } : {}) });
const tubo = (m, s = 'marco') => L('Fabricación', 'Tubo metálico 1"', r1(m * 1.05), 'm', s);
const pint = (m2, s) => L('Fabricación', 'Pintura (2 manos)', r1((m2 * 2) / 9), 'l', s);

/* ── mesas ── */
const paramMesa = (n, max, conSilla = 'tiffany', centro = 'bajo') => [
  ent('n', 'Lugares', n, 0, max), sel('silla', 'Silla', conSilla, SILLAS), sel('mantel', 'Mantel', 'largo', MANTELES),
  si('camino', 'Camino o cubremantel', true), si('montaje', 'Montaje de platos y copas', true), sel('centro', 'Centro de mesa', centro, CENTROS),
];
const slotsMesa = (p) => ({
  mantel: S(p.mantel === 'sin' ? 'Madera de la mesa' : 'Mantel', p.mantel === 'sin' ? 'estructura' : 'tela', p.mantel === 'sin' ? 'madera' : 'tela'),
  ...(p.camino && p.mantel !== 'sin' ? { camino: S('Camino', 'acento', 'tela') } : {}),
  ...(p.n ? { silla: S('Silla', rolSilla(p.silla), FINSILLA[p.silla]), cojin: S(p.silla === 'funda' ? 'Moño' : 'Cojín', p.silla === 'funda' ? 'acento' : 'tela', 'tela') } : {}),
  ...(p.montaje && p.n ? { servilleta: S('Servilleta', 'acento', 'tela') } : {}),
  ...(p.centro !== 'no' && p.centro ? { base: S('Base del centro', 'estructura', 'metal') } : {}),
  ...(p.centro !== 'no' && p.centro !== 'velas' && p.centro ? FLORES : {}),
});
function bomMesa(p, tabla, areaMantel, largoCamino) {
  const o = [L('Mobiliario', tabla, 1)];
  if (p.mantel !== 'sin') o.push(L('Textiles', 'Tela para mantel', r1(areaMantel * 1.1), 'm²', 'mantel'));
  if (p.camino && p.mantel !== 'sin') o.push(L('Textiles', 'Tela para camino', r1(largoCamino * 0.4), 'm²', 'camino'));
  if (p.n) {
    o.push(L('Mobiliario', `Silla ${nomSilla(p.silla)}`, p.n, 'pza', 'silla'));
    if (p.silla === 'funda') o.push(L('Textiles', 'Moño para silla', p.n, 'pza', 'cojin'));
    else if (p.silla !== 'ghost') o.push(L('Textiles', 'Cojín para silla', p.n, 'pza', 'cojin'));
  }
  if (p.n && p.montaje) o.push(L('Montaje', 'Plato base', p.n), L('Montaje', 'Plato trinche', p.n), L('Montaje', 'Copa', p.n * 2), L('Montaje', 'Juego de cubiertos', p.n), L('Textiles', 'Servilleta de tela', p.n, 'pza', 'servilleta'));
  if (p.centro === 'bajo') o.push(L('Decoración', 'Base baja para centro', 1, 'pza', 'base'), ...floral(0.45));
  if (p.centro === 'alto') o.push(L('Decoración', 'Base alta para centro', 1, 'pza', 'base'), ...floral(0.8));
  if (p.centro === 'candelabro') o.push(L('Decoración', 'Candelabro de 5 luces', 1, 'pza', 'base'), L('Decoración', 'Vela larga', 5), ...floral(0.35));
  if (p.centro === 'velas') o.push(L('Decoración', 'Vela en cilindro de vidrio', 5));
  return o;
}
const SEP = 0.62; // de la orilla de la mesa al fondo de la silla
const caida = (p) => (p.mantel === 'largo' ? 0.74 : 0.3);

/* ── catálogo ── nivel: 0 piso, 1 plataforma, 2 mueble (se sube a plataformas), 3 adorno (se sube a todo) */
const T = {};
const def = (id, cat, n, o) => { T[id] = { id, cat, n, params: [], slots: {}, nivel: 2, top: () => 0, foot: () => ({ w: 0.5, d: 0.5 }), bom: () => [L('Mobiliario', n, 1)], ...o }; };

// Estructuras
def('arco_circular', 'estructuras', 'Aro circular', {
  params: [num('d', 'Diámetro', 2.2, 1, 4), pct('flores', 'Cobertura floral', 45)], slots: { marco: S('Aro', 'estructura', 'metal'), ...FLORES },
  foot: (p) => ({ w: p.d, d: 0.7 }), bom: (p) => [tubo(Math.PI * p.d + 2.4), ...floral(Math.PI * p.d * p.flores / 100)],
});
def('arco_rect', 'estructuras', 'Arco rectangular', {
  params: [num('w', 'Ancho', 2.4, 1.2, 6), num('h', 'Alto', 2.4, 1.8, 4), si('cortina', 'Cortinas laterales', true), pct('flores', 'Cobertura floral', 50)],
  slots: (p) => ({ marco: S('Marco', 'estructura', 'metal'), ...(p.cortina ? { tela: S('Cortina', 'tela', 'tela') } : {}), ...FLORES }),
  foot: (p) => ({ w: p.w, d: 0.8 }), bom: (p) => [tubo(2 * p.w + 4 * p.h + 2.4), ...(p.cortina ? [L('Textiles', 'Gasa para cortina', r1(p.h * 4), 'm²', 'tela')] : []), ...floral((p.w + p.h) * p.flores / 100)],
});
def('panel_arco', 'estructuras', 'Panel chiara', {
  params: [num('w', 'Ancho', 1, 0.5, 2.4), num('h', 'Alto', 2.1, 1, 3.5)], slots: { panel: S('Panel', 'fondo', 'mate') },
  foot: (p) => ({ w: p.w, d: 0.4 }), bom: (p) => [L('Fabricación', 'Triplay o MDF 12 mm', r1(p.w * p.h * 1.15), 'm²', 'panel'), pint(p.w * p.h, 'panel'), L('Fabricación', 'Pata de soporte', 2)],
});
def('trio_chiara', 'estructuras', 'Trío de paneles chiara', {
  params: [num('w', 'Ancho total', 3, 2, 6), num('h', 'Alto mayor', 2.4, 1.6, 3.5), pct('flores', 'Arreglo floral', 60)],
  slots: { p1: S('Panel central', 'fondo', 'mate'), p2: S('Panel izquierdo', 'acento', 'mate'), p3: S('Panel derecho', 'tela', 'mate'), ...FLORES },
  foot: (p) => ({ w: p.w, d: 0.9 }),
  bom: (p) => [['p1', 0.42 * p.w * p.h], ['p2', 0.36 * p.w * p.h * 0.82], ['p3', 0.36 * p.w * p.h * 0.7]].flatMap(([s, a]) => [L('Fabricación', 'Triplay o MDF 12 mm', r1(a * 1.15), 'm²', s), pint(a, s)]).concat(L('Fabricación', 'Pata de soporte', 6), ...floral(p.w * 0.9 * p.flores / 100)),
});
def('backdrop_tela', 'estructuras', 'Cortinaje de fondo', {
  params: [num('w', 'Ancho', 4, 1.5, 14), num('h', 'Alto', 3, 2, 5), si('cenefa', 'Cenefa drapeada', true)],
  slots: (p) => ({ tela: S('Cortina', 'tela', 'tela'), ...(p.cenefa ? { cenefa: S('Cenefa', 'acento', 'tela') } : {}), marco: S('Portacortina', 'estructura', 'metal') }),
  foot: (p) => ({ w: p.w, d: 0.5 }), bom: (p) => [L('Textiles', 'Tela para cortinaje (vuelo 2:1)', r1(p.w * p.h * 2), 'm²', 'tela'), ...(p.cenefa ? [L('Textiles', 'Tela para cenefa', r1(p.w * 1.4), 'm²', 'cenefa')] : []), tubo(p.w + 2 * p.h + 2.4)],
});
def('muro_flores', 'estructuras', 'Muro de flores', {
  params: [num('w', 'Ancho', 2.4, 1, 6), num('h', 'Alto', 2.4, 1, 3.5)], slots: { ...FLORES, marco: S('Bastidor', 'estructura', 'mate') },
  foot: (p) => ({ w: p.w, d: 0.5 }), bom: (p) => [L('Flores', 'Panel de flor artificial 40×60 cm', up(p.w * p.h / 0.24), 'pza', 'flor1'), L('Fabricación', 'Bastidor de madera', r1(2 * p.w + 3 * p.h), 'm', 'marco')],
});
def('shimmer', 'estructuras', 'Muro de lentejuela', {
  params: [num('w', 'Ancho', 2.1, 0.9, 6), num('h', 'Alto', 2.1, 0.9, 3.6)], slots: { brillo: S('Lentejuela', 'acento', 'metal'), marco: S('Bastidor', 'estructura', 'metal') },
  foot: (p) => ({ w: p.w, d: 0.4 }), bom: (p) => [L('Decoración', 'Panel shimmer 30×30 cm', up(p.w / 0.3) * up(p.h / 0.3), 'pza', 'brillo'), tubo(2 * p.w + 2 * p.h + 1.6)],
});
def('celosia', 'estructuras', 'Celosía de madera', {
  params: [num('w', 'Ancho', 2, 1, 5), num('h', 'Alto', 2.2, 1, 3.5), pct('flores', 'Enredadera', 35)], slots: { madera: S('Madera', 'estructura', 'madera'), ...FLORES },
  foot: (p) => ({ w: p.w, d: 0.5 }), bom: (p) => [L('Fabricación', 'Tira de madera 1×2"', r1(p.w * p.h * 9 + 2 * (p.w + p.h)), 'm', 'madera'), ...floral((p.w + p.h) * 0.7 * p.flores / 100)],
});
def('pergola', 'estructuras', 'Pérgola', {
  params: [num('w', 'Ancho', 3.6, 2, 8), num('d', 'Fondo', 3, 2, 8), num('h', 'Alto', 2.8, 2.2, 4), si('telas', 'Telas en postes', true), pct('flores', 'Cobertura floral', 45)], nivel: 1,
  slots: (p) => ({ marco: S('Estructura', 'estructura', 'madera'), ...(p.telas ? { tela: S('Telas', 'tela', 'tela') } : {}), ...FLORES }),
  foot: (p) => ({ w: p.w, d: p.d, hueco: true }), bom: (p) => [L('Fabricación', 'Viga de madera 4×4"', r1(4 * p.h + 2 * p.w + 2 * p.d), 'm', 'marco'), L('Fabricación', 'Travesaño 2×4"', r1((up(p.w / 0.5) + 1) * p.d), 'm', 'marco'), ...(p.telas ? [L('Textiles', 'Gasa para cortina', r1(p.h * 8), 'm²', 'tela')] : []), ...floral((p.w * 1.6) * p.flores / 100)],
});
def('carpa', 'estructuras', 'Carpa', {
  params: [num('w', 'Ancho', 10, 3, 30, 0.5), num('d', 'Fondo', 10, 3, 40, 0.5), num('h', 'Alto lateral', 3, 2.4, 5)], nivel: 0,
  slots: { lona: S('Lona', 'tela', 'tela'), marco: S('Postes', 'estructura', 'metal') },
  foot: (p) => ({ w: p.w, d: p.d, hueco: true }), bom: (p) => [L('Mobiliario', `Carpa ${p.w}×${p.d} m`, 1, 'pza', 'lona'), L('Fabricación', 'Poste de carpa', 2 * (up(p.w / 5) + up(p.d / 5)), 'pza', 'marco')],
});
def('letras', 'estructuras', 'Letras gigantes', {
  params: [txt('texto', 'Texto', 'LOVE'), num('h', 'Alto', 1.2, 0.3, 2.5), si('focos', 'Con focos', true)],
  slots: (p) => ({ letra: S('Letra', 'tela', 'satin'), ...(p.focos ? { foco: S('Focos', '#ffd9a0', 'luz') } : {}) }), nivel: 3,
  foot: (p) => ({ w: Math.max(0.4, [...p.texto].length * p.h * 0.72), d: 0.3 }),
  bom: (p) => { const n = [...p.texto.replace(/\s/g, '')].length; return [L('Fabricación', 'Triplay o MDF 12 mm', r1(n * p.h * p.h * 0.95), 'm²', 'letra'), pint(n * p.h * p.h * 1.2, 'letra'), ...(p.focos ? [L('Iluminación', 'Foco LED G45 con base', up(n * p.h * 11), 'pza')] : [])]; },
});
def('tarima', 'estructuras', 'Tarima', {
  params: [num('w', 'Ancho', 6, 1.2, 16), num('d', 'Fondo', 3, 1.2, 12), num('h', 'Altura', 0.4, 0.1, 1.2), si('escalon', 'Escalón frontal', true)], nivel: 1, top: (p) => p.h,
  slots: { cubierta: S('Cubierta', 'fondo', 'satin'), faldon: S('Faldón', 'tela', 'tela') },
  foot: (p) => ({ w: p.w, d: p.d }), bom: (p) => [L('Fabricación', 'Módulo de tarima 1.22×2.44 m', up(p.w * p.d / 2.97), 'pza', 'cubierta'), L('Textiles', 'Faldón para tarima', r1(2 * (p.w + p.d)), 'm', 'faldon')],
});
def('pista', 'estructuras', 'Pista de baile', {
  params: [num('w', 'Ancho', 5, 2, 14, 0.5), num('d', 'Fondo', 5, 2, 14, 0.5), si('led', 'Iluminada', false)], nivel: 0, top: () => 0.04,
  slots: (p) => ({ a: S('Cuadro claro', 'tela', p.led ? 'luz' : 'brillo'), b: S('Cuadro oscuro', 'fondo', p.led ? 'luz' : 'brillo') }),
  foot: (p) => ({ w: p.w, d: p.d }), bom: (p) => [L('Mobiliario', p.led ? 'Módulo de pista LED 50×50 cm' : 'Módulo de pista 50×50 cm', up(p.w / 0.5) * up(p.d / 0.5))],
});
def('truss', 'estructuras', 'Estructura truss con luces', {
  params: [num('w', 'Ancho', 6, 2, 16, 0.5), num('h', 'Alto', 4, 2.5, 7), ent('luces', 'Cabezas de luz', 6, 0, 16)], nivel: 1,
  slots: { truss: S('Truss', '#c9ced3', 'metal'), foco: S('Luz', 'acento', 'luz') },
  foot: (p) => ({ w: p.w, d: 0.6, hueco: true }), bom: (p) => [L('Iluminación', 'Truss de aluminio 30 cm', r1(p.w + 2 * p.h), 'm'), L('Iluminación', 'Cabeza móvil', p.luces)],
});
def('barra', 'estructuras', 'Barra de bebidas', {
  params: [num('w', 'Ancho', 2.4, 1.2, 6), si('repisa', 'Repisa trasera', true)], top: () => 1.1,
  slots: { frente: S('Frente', 'fondo', 'mate'), cubierta: S('Cubierta', 'estructura', 'madera'), botella: S('Botellas', 'follaje', 'brillo') },
  foot: (p) => ({ w: p.w, d: 0.7 }), bom: (p) => [L('Mobiliario', `Barra de ${p.w} m`, 1, 'pza', 'frente'), ...(p.repisa ? [L('Mobiliario', 'Repisa para barra', 1)] : [])],
});

// Mesas
const redonda = (p) => ({ w: p.d + (p.n ? SEP * 2 : 0), d: p.d + (p.n ? SEP * 2 : 0), circ: true });
def('mesa_redonda', 'mesas', 'Mesa redonda', {
  params: [num('d', 'Diámetro', 1.8, 0.8, 2.4), ...paramMesa(10, 14)], slots: slotsMesa, top: () => 0.76, foot: redonda, mesa: true,
  bom: (p) => bomMesa(p, `Mesa redonda ${p.d} m`, Math.PI * (p.d / 2 + caida(p)) ** 2, p.d + 0.6),
});
const recta = (p) => ({ w: p.w, d: p.d + (p.n ? SEP * 2 : 0) });
def('mesa_rect', 'mesas', 'Mesa rectangular', {
  params: [num('w', 'Largo', 2.4, 1.2, 4), num('d', 'Ancho', 0.9, 0.6, 1.5), ...paramMesa(8, 14)], slots: slotsMesa, top: () => 0.76, foot: recta, mesa: true,
  bom: (p) => bomMesa(p, `Mesa rectangular ${p.w}×${p.d} m`, (p.w + 2 * caida(p)) * (p.d + 2 * caida(p)), p.w + 0.6),
});
def('mesa_imperial', 'mesas', 'Mesa imperial', {
  params: [num('w', 'Largo', 4.8, 3, 12), num('d', 'Ancho', 1.2, 0.8, 1.6), ...paramMesa(16, 40, 'crossback')], slots: slotsMesa, top: () => 0.76, foot: recta, mesa: true,
  bom: (p) => bomMesa(p, `Mesa imperial ${p.w}×${p.d} m`, (p.w + 2 * caida(p)) * (p.d + 2 * caida(p)), p.w + 0.6),
});
def('mesa_cuadrada', 'mesas', 'Mesa cuadrada', {
  params: [num('d', 'Lado', 1.5, 0.8, 2), ...paramMesa(8, 12)], slots: slotsMesa, top: () => 0.76, mesa: true, foot: (p) => ({ w: p.d + (p.n ? SEP * 2 : 0), d: p.d + (p.n ? SEP * 2 : 0) }),
  bom: (p) => bomMesa(p, `Mesa cuadrada ${p.d} m`, (p.d + 2 * caida(p)) ** 2, p.d + 0.6),
});
def('mesa_novios', 'mesas', 'Mesa de honor', {
  params: [num('w', 'Largo', 2.2, 1.4, 6), num('d', 'Ancho', 0.8, 0.6, 1.2), ...paramMesa(2, 8, 'luis')], slots: (p) => ({ ...slotsMesa(p), ...FLORES }), top: () => 0.76, mesa: true, foot: (p) => ({ w: p.w, d: p.d + (p.n ? SEP * 2 : 0) }),
  bom: (p) => [...bomMesa(p, `Mesa de honor ${p.w}×${p.d} m`, (p.w + 2 * caida(p)) * (p.d + 2 * caida(p)), p.w + 0.6), ...floral(p.w * 0.6)],
});
def('mesa_serpentina', 'mesas', 'Mesa curva', {
  params: [num('d', 'Diámetro exterior', 3, 2, 6), num('f', 'Ancho de cubierta', 0.75, 0.5, 1.2), sel('mantel', 'Mantel', 'largo', MANTELES)], top: () => 0.76,
  slots: (p) => ({ mantel: S(p.mantel === 'sin' ? 'Madera' : 'Mantel', p.mantel === 'sin' ? 'estructura' : 'tela', p.mantel === 'sin' ? 'madera' : 'tela') }),
  foot: (p) => ({ w: p.d, d: p.d / 2, media: true }), bom: (p) => [L('Mobiliario', `Mesa curva ${p.d} m`, 1), ...(p.mantel !== 'sin' ? [L('Textiles', 'Tela para mantel', r1(Math.PI * p.d * 0.5 * (p.f + caida(p) * 2)), 'm²', 'mantel')] : [])],
});
def('mesa_coctel', 'mesas', 'Mesa de coctel', {
  params: [num('d', 'Diámetro', 0.7, 0.5, 1), ent('n', 'Bancos', 0, 0, 5), si('mono', 'Tela entallada', true)], top: () => 1.1,
  slots: (p) => ({ mantel: S(p.mono ? 'Tela' : 'Mesa', p.mono ? 'tela' : 'estructura', p.mono ? 'tela' : 'madera'), ...(p.mono ? { camino: S('Moño', 'acento', 'tela') } : {}), ...(p.n ? { silla: S('Banco', 'silla', 'metal'), cojin: S('Asiento', 'tela', 'tela') } : {}) }),
  foot: (p) => ({ w: p.d + (p.n ? 0.9 : 0), d: p.d + (p.n ? 0.9 : 0), circ: true }), bom: (p) => [L('Mobiliario', `Mesa de coctel ${p.d} m`, 1), ...(p.mono ? [L('Textiles', 'Funda para mesa de coctel', 1, 'pza', 'mantel')] : []), ...(p.n ? [L('Mobiliario', 'Banco alto', p.n, 'pza', 'silla')] : [])],
});
def('mesa_postres', 'mesas', 'Mesa de postres', {
  params: [num('w', 'Largo', 2.4, 1.4, 5), num('d', 'Ancho', 0.8, 0.6, 1.2), sel('mantel', 'Mantel', 'largo', MANTELES)], top: () => 0.76,
  slots: (p) => ({ mantel: S(p.mantel === 'sin' ? 'Madera' : 'Mantel', p.mantel === 'sin' ? 'estructura' : 'tela', p.mantel === 'sin' ? 'madera' : 'tela'), camino: S('Dulces', 'acento', 'satin'), base: S('Bases y charolas', 'estructura', 'metal'), betun: S('Pastelitos', 'fondo', 'satin'), ...FLORES }),
  foot: (p) => ({ w: p.w, d: p.d }), bom: (p) => [L('Mobiliario', `Mesa rectangular ${p.w}×${p.d} m`, 1), ...(p.mantel !== 'sin' ? [L('Textiles', 'Tela para mantel', r1((p.w + 2 * caida(p)) * (p.d + 2 * caida(p)) * 1.1), 'm²', 'mantel')] : []), L('Decoración', 'Base para postres', up(p.w * 2.5), 'pza', 'base'), ...floral(0.6)],
});

// Asientos
for (const [t, n] of SILLAS) def(`silla_${t}`, 'asientos', `Silla ${n[0].toLowerCase() + n.slice(1)}`.replace('tiffany', 'Tiffany').replace('luis', 'Luis').replace('ghost', 'Ghost').replace('crossback', 'Crossback'), {
  slots: { silla: S(t === 'funda' ? 'Funda' : 'Silla', t === 'funda' ? 'tela' : rolSilla(t), FINSILLA[t]), cojin: S(t === 'funda' ? 'Moño' : 'Cojín', t === 'funda' ? 'acento' : 'tela', 'tela') },
  foot: () => ({ w: 0.45, d: 0.5 }), bom: () => [L('Mobiliario', `Silla ${n}`, 1, 'pza', 'silla'), ...(t === 'ghost' ? [] : [L('Textiles', t === 'funda' ? 'Moño para silla' : 'Cojín para silla', 1, 'pza', 'cojin')])],
});
def('fila_sillas', 'asientos', 'Fila de sillas', {
  params: [ent('n', 'Sillas', 6, 2, 20), sel('silla', 'Silla', 'tiffany', SILLAS)], slots: (p) => ({ silla: S('Silla', rolSilla(p.silla), FINSILLA[p.silla]), cojin: S(p.silla === 'funda' ? 'Moño' : 'Cojín', p.silla === 'funda' ? 'acento' : 'tela', 'tela') }),
  foot: (p) => ({ w: p.n * 0.52, d: 0.5 }), bom: (p) => [L('Mobiliario', `Silla ${nomSilla(p.silla)}`, p.n, 'pza', 'silla'), ...(p.silla === 'ghost' ? [] : [L('Textiles', p.silla === 'funda' ? 'Moño para silla' : 'Cojín para silla', p.n, 'pza', 'cojin')])],
});
def('banco_alto', 'asientos', 'Banco alto', { slots: { silla: S('Banco', 'silla', 'metal'), cojin: S('Asiento', 'tela', 'tela') }, foot: () => ({ w: 0.4, d: 0.4, circ: true }), bom: () => [L('Mobiliario', 'Banco alto', 1, 'pza', 'silla')] });
def('sofa', 'asientos', 'Sofá lounge', {
  params: [num('w', 'Ancho', 1.9, 0.8, 3)], slots: { tapiz: S('Tapiz', 'fondo', 'tela'), cojin: S('Cojines', 'acento', 'tela'), pata: S('Patas', 'estructura', 'metal') },
  foot: (p) => ({ w: p.w, d: 0.85 }), bom: (p) => [L('Mobiliario', `Sofá lounge ${p.w} m`, 1, 'pza', 'tapiz'), L('Textiles', 'Cojín decorativo', p.w > 1.3 ? 3 : 1, 'pza', 'cojin')],
});
def('trono', 'asientos', 'Sillón de honor', { slots: { marco: S('Marco', 'estructura', 'metal'), tapiz: S('Tapiz', 'acento', 'tela') }, foot: () => ({ w: 0.95, d: 0.85 }), bom: () => [L('Mobiliario', 'Sillón de honor', 1, 'pza', 'tapiz')] });
def('puff', 'asientos', 'Puff', { params: [num('d', 'Diámetro', 0.5, 0.35, 1.2)], top: () => 0.43, slots: { tapiz: S('Tapiz', 'acento', 'tela'), pata: S('Aro base', 'estructura', 'metal') }, foot: (p) => ({ w: p.d, d: p.d, circ: true }), bom: () => [L('Mobiliario', 'Puff', 1, 'pza', 'tapiz')] });
def('mesa_lounge', 'asientos', 'Mesa de centro lounge', { params: [num('d', 'Diámetro', 0.8, 0.4, 1.4)], top: () => 0.42, slots: { cubierta: S('Cubierta', 'tela', 'brillo'), pata: S('Estructura', 'estructura', 'metal') }, foot: (p) => ({ w: p.d, d: p.d, circ: true }), bom: () => [L('Mobiliario', 'Mesa de centro lounge', 1, 'pza', 'cubierta')] });

// Flores y globos
def('centro_bajo', 'flores', 'Centro floral bajo', { nivel: 3, params: [num('d', 'Diámetro', 0.45, 0.2, 1.2, 0.05)], slots: { base: S('Base', 'estructura', 'metal'), ...FLORES }, foot: (p) => ({ w: p.d, d: p.d, circ: true }), bom: (p) => [L('Decoración', 'Base baja para centro', 1, 'pza', 'base'), ...floral(p.d)] });
def('centro_alto', 'flores', 'Centro floral alto', { nivel: 3, params: [num('h', 'Alto de base', 0.7, 0.3, 1.6), num('d', 'Diámetro floral', 0.6, 0.3, 1.4)], slots: { base: S('Base', 'estructura', 'metal'), ...FLORES }, foot: (p) => ({ w: p.d, d: p.d, circ: true }), bom: (p) => [L('Decoración', 'Base alta para centro', 1, 'pza', 'base'), ...floral(p.d * 1.35)] });
def('arreglo_piso', 'flores', 'Arreglo de piso', { nivel: 3, params: [num('w', 'Ancho', 1.4, 0.4, 4), num('h', 'Alto', 0.7, 0.2, 1.8)], slots: FLORES, foot: (p) => ({ w: p.w, d: Math.min(0.8, p.w * 0.5) }), bom: (p) => floral(p.w * (0.7 + p.h * 0.6)) });
def('guia_floral', 'flores', 'Guía de follaje y flor', { nivel: 3, params: [num('w', 'Largo', 2, 0.6, 8), pct('flores', 'Cantidad de flor', 40)], slots: FLORES, foot: (p) => ({ w: p.w, d: 0.3 }), bom: (p) => floral(p.w * (0.35 + p.flores / 100 * 0.65)) });
def('pampas', 'flores', 'Jarrón con pampas', { nivel: 3, params: [num('h', 'Alto', 1.5, 0.6, 2.4)], slots: { jarron: S('Jarrón', 'fondo', 'mate'), pampa: S('Pampas', '#e3cfae', 'flor') }, foot: () => ({ w: 0.7, d: 0.7, circ: true }), bom: () => [L('Decoración', 'Jarrón de piso', 1, 'pza', 'jarron'), L('Flores', 'Vara de pampas', 14, 'pza', 'pampa')] });
def('palma', 'flores', 'Palma en maceta', { nivel: 3, params: [num('h', 'Alto', 1.8, 0.8, 3)], slots: { maceta: S('Maceta', 'fondo', 'mate'), hoja: S('Hojas', 'follaje', 'flor') }, foot: () => ({ w: 1, d: 1, circ: true }), bom: (p) => [L('Decoración', `Palma en maceta ${p.h} m`, 1)] });
const GLOB = { g1: S('Globo 1', 'flor1', 'brillo'), g2: S('Globo 2', 'fondo', 'brillo'), g3: S('Globo 3', 'tela', 'brillo'), g4: S('Globo metálico', 'estructura', 'metal') };
const globos = (m) => [['g1', 0.35], ['g2', 0.3], ['g3', 0.25], ['g4', 0.1]].map(([s, f]) => L('Globos', 'Globo de látex (12" y 5")', up(m * 34 * f), 'pza', s)).concat(L('Globos', 'Cinta para guirnalda', r1(m * 1.1), 'm'));
def('globos_guia', 'flores', 'Guirnalda de globos', { nivel: 3, params: [num('w', 'Ancho', 2.6, 1, 8), num('h', 'Alto', 2.3, 0.6, 4), sel('forma', 'Forma', 'medio', [['medio', 'Media luna lateral'], ['arco', 'Arco completo'], ['piso', 'Línea de piso']])], slots: GLOB, foot: (p) => ({ w: p.w, d: 0.7 }), bom: (p) => globos(p.forma === 'arco' ? 2 * p.h + p.w * 0.6 : p.forma === 'medio' ? p.h + p.w * 0.6 : p.w) });
def('globos_columna', 'flores', 'Columna de globos', { nivel: 3, params: [num('h', 'Alto', 1.9, 0.8, 3)], slots: GLOB, foot: () => ({ w: 0.7, d: 0.7, circ: true }), bom: (p) => [...globos(p.h * 0.8), L('Globos', 'Base para columna', 1)] });

// Decoración e iluminación
def('pastel', 'deco', 'Pastel', { nivel: 3, params: [ent('pisos', 'Pisos', 3, 1, 6), num('d', 'Diámetro base', 0.4, 0.2, 0.8, 0.05), si('flor', 'Con flores', true)], slots: (p) => ({ betun: S('Betún', 'tela', 'satin'), liston: S('Listón', 'acento', 'satin'), base: S('Base', 'estructura', 'metal'), ...(p.flor ? FLORES : {}) }), foot: (p) => ({ w: p.d, d: p.d, circ: true }), bom: (p) => [L('Decoración', `Pastel de ${p.pisos} pisos`, 1, 'pza', 'betun'), L('Decoración', 'Base para pastel', 1, 'pza', 'base')] });
def('pedestales', 'deco', 'Trío de cilindros', { params: [num('h', 'Alto mayor', 1, 0.5, 1.4), num('d', 'Diámetro', 0.4, 0.25, 0.7, 0.05)], top: (p) => p.h, slots: { c1: S('Cilindro alto', 'fondo', 'satin'), c2: S('Cilindro medio', 'acento', 'satin'), c3: S('Cilindro bajo', 'tela', 'satin') }, foot: (p) => ({ w: p.d, d: p.d, circ: true }), bom: () => [['c1'], ['c2'], ['c3']].map(([s]) => L('Mobiliario', 'Cilindro decorativo', 1, 'pza', s)) });
def('velas_piso', 'deco', 'Grupo de velas', { nivel: 3, params: [ent('n', 'Velas', 7, 1, 20)], slots: { vidrio: S('Cilindro', '#ffffff', 'acrilico'), vela: S('Vela', '#fff6e6', 'satin'), foco: S('Flama', '#ffb45e', 'luz') }, foot: () => ({ w: 0.6, d: 0.6, circ: true }), bom: (p) => [L('Decoración', 'Vela en cilindro de vidrio', p.n)] });
def('candelabro', 'deco', 'Candelabro', { nivel: 3, params: [num('h', 'Alto', 0.8, 0.4, 1.8)], slots: { base: S('Candelabro', 'estructura', 'metal'), vela: S('Velas', '#fff6e6', 'satin'), foco: S('Flama', '#ffb45e', 'luz') }, foot: () => ({ w: 0.5, d: 0.5, circ: true }), bom: () => [L('Decoración', 'Candelabro de 5 luces', 1, 'pza', 'base'), L('Decoración', 'Vela larga', 5)] });
def('pasillo', 'deco', 'Alfombra o pasillo', { nivel: 0, params: [num('w', 'Ancho', 1.4, 0.6, 6), num('d', 'Largo', 6, 1, 30, 0.5), si('petalos', 'Con pétalos', false)], slots: (p) => ({ tela: S('Alfombra', 'tela', 'tela'), ...(p.petalos ? { flor1: FLORES.flor1 } : {}) }), foot: (p) => ({ w: p.w, d: p.d }), bom: (p) => [L('Textiles', 'Alfombra para pasillo', r1(p.w * p.d), 'm²', 'tela'), ...(p.petalos ? [L('Flores', 'Bolsa de pétalos', up(p.d / 2), 'pza', 'flor1')] : [])] });
def('letrero', 'deco', 'Letrero de bienvenida', { nivel: 3, params: [txt('texto', 'Texto', 'Bienvenidos', 40), num('h', 'Alto', 1.6, 0.6, 2.2), si('flor', 'Con flores', true)], slots: (p) => ({ tabla: S('Tablero', 'tela', 'mate'), tinta: S('Texto', 'acento', 'mate'), marco: S('Caballete', 'estructura', 'madera'), ...(p.flor ? FLORES : {}) }), foot: (p) => ({ w: p.h * 0.55, d: 0.6 }), bom: (p) => [L('Decoración', 'Letrero con caballete', 1, 'pza', 'tabla'), L('Fabricación', 'Vinil de corte', r1(p.h * 0.5), 'm²', 'tinta'), ...(p.flor ? floral(0.4) : [])] });
def('candil', 'deco', 'Candil colgante', { nivel: 9, params: [num('alt', 'Altura del piso', 2.8, 1.8, 6), num('d', 'Diámetro', 1, 0.4, 2.4)], slots: { base: S('Estructura', 'estructura', 'metal'), cristal: S('Cristal', '#ffffff', 'acrilico'), foco: S('Luz', '#ffd9a0', 'luz') }, foot: (p) => ({ w: p.d, d: p.d, circ: true, aereo: true }), bom: (p) => [L('Iluminación', `Candil de ${p.d} m`, 1, 'pza', 'base')] });
def('focos', 'deco', 'Serie de focos', { nivel: 9, params: [num('w', 'Ancho', 8, 2, 30, 0.5), num('d', 'Fondo', 8, 0, 30, 0.5), num('alt', 'Altura', 3.4, 2.2, 6), ent('hilos', 'Líneas', 5, 1, 14)], slots: { cable: S('Cable', '#2b2523', 'mate'), foco: S('Focos', '#ffcf87', 'luz') }, foot: (p) => ({ w: p.w, d: Math.max(0.2, p.d), aereo: true }), bom: (p) => [L('Iluminación', 'Serie de focos vintage', r1(p.hilos * p.w * 1.08), 'm'), L('Iluminación', 'Foco LED ámbar', p.hilos * up(p.w / 0.6))] });
def('plafon', 'deco', 'Plafón de telas', { nivel: 9, params: [num('w', 'Diámetro', 9, 3, 24, 0.5), num('alt', 'Altura', 4, 2.6, 8), ent('n', 'Tiras', 10, 4, 24)], slots: { tela: S('Tela', 'tela', 'tela') }, foot: (p) => ({ w: p.w, d: p.w, circ: true, aereo: true }), bom: (p) => [L('Textiles', 'Gasa para plafón', r1(p.n * p.w * 0.55 * 1.5), 'm²', 'tela')] });
def('persona', 'deco', 'Persona a escala', { nivel: 3, params: [num('h', 'Estatura', 1.7, 0.9, 2)], slots: { cuerpo: S('Figura', '#b9b4b0', 'mate') }, foot: () => ({ w: 0.5, d: 0.35 }), bom: () => [] });
// Panel creado con «Modelar con imagen»: sus partes salen de las capas del dibujo.
def('figura', 'imagen', 'Figura vectorizada', { nivel: 3, params: [num('h', 'Alto', 1.8, 0.1, 4), num('g', 'Grosor por capa', 0.02, 0.005, 0.15, 0.005), si('base', 'Con soporte', true)], foot: () => ({ w: 1, d: 0.3 }) });

export const TIPOS = T;
export const CATEGORIAS = [['estructuras', 'Estructuras'], ['mesas', 'Mesas'], ['asientos', 'Sillas y salas'], ['flores', 'Flores y globos'], ['deco', 'Decoración y luces']];

export const HEX = /^#[0-9a-f]{6}$/i;
const lim = (v, a, b) => Math.min(b, Math.max(a, v));
/** Completa y limpia los parámetros: lo que falta toma su valor base, lo que se pasa se recorta. */
export function limpiarParams(tipo, p = {}) {
  const o = {};
  for (const d of T[tipo].params) {
    let v = p[d.k];
    if (d.t === 'num') { v = v === null || v === '' || !Number.isFinite(+v) || v === undefined ? d.def : lim(+v, d.min, d.max); v = Math.round(v * 1000) / 1000; if (d.step === 1) v = Math.round(v); }
    else if (d.t === 'bool') v = typeof v === 'boolean' ? v : d.def;
    else if (d.t === 'sel') v = d.opts.some((x) => x[0] === v) ? v : d.def;
    else v = typeof v === 'string' && v.trim() ? v.slice(0, d.max) : d.def;
    o[d.k] = v;
  }
  if (tipo === 'figura') o.img = String(p.img || '');
  return o;
}
let serie = 0;
export const nuevoId = () => `i${Date.now().toString(36)}${(serie++).toString(36)}`;
export function crearPieza(tipo, o = {}) {
  return { id: o.id || nuevoId(), tipo, x: o.x || 0, z: o.z || 0, r: o.r || 0, e: o.e || 0, p: limpiarParams(tipo, o.p), c: { ...(o.c || {}) }, f: { ...(o.f || {}) }, ...(o.fijo ? { fijo: true } : {}), ...(o.nombre ? { nombre: o.nombre } : {}) };
}
export function partes(it, dibujos = {}) {
  if (it.tipo === 'figura') {
    const d = dibujos[it.p.img];
    return Object.fromEntries((d ? d.capas : []).map((c, i) => [`c${i}`, S(i ? `Color ${i + 1}` : 'Color base', c.color, 'mate')]).concat([['soporte', S('Soporte', 'estructura', 'madera')]]));
  }
  const s = T[it.tipo].slots;
  return typeof s === 'function' ? s(it.p) : s;
}
export function huella(it, dibujos = {}) {
  if (it.tipo === 'figura') { const d = dibujos[it.p.img]; return { w: d ? it.p.h * d.w / d.h : 1, d: it.p.base ? 0.4 : 0.12 }; }
  return T[it.tipo].foot(it.p);
}
/** Color real de una parte: el elegido a mano o el del papel en la paleta activa. */
export function colorDe(it, parte, def, paleta) { const v = it.c[parte] || def.rol; return HEX.test(v) ? v : paleta[v] || '#cccccc'; }
export const nombreDe = (it) => it.nombre || T[it.tipo].n;

/** Punto (px,pz) dentro de la huella girada de una pieza. */
export function dentro(it, px, pz, dibujos, margen = 0) {
  const f = huella(it, dibujos), a = -it.r, dx = px - it.x, dz = pz - it.z;
  const x = dx * Math.cos(a) + dz * Math.sin(a), z = -dx * Math.sin(a) + dz * Math.cos(a);
  return f.circ ? Math.hypot(x, z) <= f.w / 2 + margen : Math.abs(x) <= f.w / 2 + margen && Math.abs(z) <= f.d / 2 + margen;
}
/** Cubierta útil: en una mesa con sillas solo cuenta la mesa, no el espacio de las sillas. */
function sobreCubierta(it, x, z, dib) { const t = T[it.tipo]; return dentro(it, x, z, dib, t.mesa && it.p.n ? -SEP : 0); }
/** Altura de apoyo de cada pieza: un pastel sube a la mesa y la mesa sube a la tarima. */
export function alturas(items, dib = {}) {
  const y = {};
  for (const it of [...items].sort((a, b) => T[a.tipo].nivel - T[b.tipo].nivel)) {
    const n = T[it.tipo].nivel; let base = 0;
    if (n < 9) for (const s of items) {
      const ts = T[s.tipo]; if (s === it || ts.nivel >= n) continue;
      const alto = ts.top(s.p); if (alto > 0 && sobreCubierta(s, it.x, it.z, dib)) base = Math.max(base, (y[s.id] || 0) + alto);
    }
    y[it.id] = base + (it.e || 0);
  }
  return y;
}

export const precioClave = (l) => `${l.n}|${l.u}`;
/** Lista de materiales del proyecto, sumada por artículo y color. */
export function materiales(proy) {
  const m = new Map();
  for (const it of proy.items) {
    const ps = partes(it, proy.dibujos);
    let lineas;
    if (it.tipo === 'figura') {
      const d = proy.dibujos[it.p.img]; if (!d) continue;
      const k = (it.p.h / d.h) ** 2;
      lineas = d.capas.flatMap((c, i) => { const a = c.area * k; return [L('Fabricación', `Placa de MDF o acrílico ${Math.round(it.p.g * 1000)} mm`, Math.max(0.01, Math.round(a * 1.25 * 100) / 100), 'm²', `c${i}`)]; });
      if (it.p.base) lineas.push(L('Fabricación', 'Pata de soporte', 2, 'pza', 'soporte'));
    } else lineas = T[it.tipo].bom(it.p);
    for (const l of lineas) {
      if (!(l.q > 0)) continue;
      const color = l.s && ps[l.s] ? colorDe(it, l.s, ps[l.s], proy.paleta) : null;
      const k = `${l.g}|${l.n}|${l.u}|${color || ''}`;
      const v = m.get(k) || { g: l.g, n: l.n, u: l.u, color, q: 0 };
      v.q = Math.round((v.q + l.q) * 100) / 100; m.set(k, v);
    }
  }
  const orden = ['Mobiliario', 'Textiles', 'Montaje', 'Flores', 'Globos', 'Decoración', 'Iluminación', 'Fabricación'];
  return [...m.values()].sort((a, b) => orden.indexOf(a.g) - orden.indexOf(b.g) || a.n.localeCompare(b.n, 'es') || String(a.color).localeCompare(String(b.color)));
}
export const lugares = (items) => items.reduce((s, i) => s + (i.tipo.startsWith('silla_') ? 1 : i.tipo === 'fila_sillas' || T[i.tipo].mesa ? i.p.n : 0), 0);

const NOMBRES = [['blanco', 255, 255, 255], ['marfil', 250, 243, 228], ['beige', 226, 207, 174], ['negro', 28, 26, 27], ['gris', 140, 140, 142], ['plata', 205, 208, 214], ['dorado', 200, 160, 80], ['café', 130, 85, 55], ['terracota', 200, 108, 68], ['naranja', 255, 125, 30], ['amarillo', 255, 210, 70], ['durazno', 248, 175, 145], ['rosa claro', 247, 214, 222], ['rosa', 232, 120, 150], ['rosa mexicano', 228, 0, 124], ['rojo', 205, 30, 45], ['borgoña', 112, 25, 45], ['lavanda', 215, 202, 236], ['morado', 135, 95, 185], ['azul claro', 160, 200, 232], ['azul', 40, 95, 185], ['azul marino', 30, 55, 105], ['verde salvia', 130, 155, 115], ['verde', 85, 130, 85], ['esmeralda', 20, 100, 78], ['menta', 175, 220, 200]];
export function nombreColor(hex) {
  const n = parseInt(hex.slice(1), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255;
  let m = '', d = 1e9; for (const [nm, a, c, e] of NOMBRES) { const q = 2 * (r - a) ** 2 + 4 * (g - c) ** 2 + 3 * (b - e) ** 2; if (q < d) { d = q; m = nm; } }
  return m;
}

export const PISOS = [['madera', 'Duela', '#b0917a'], ['marmol', 'Mármol', '#eeebe7'], ['concreto', 'Concreto', '#bdb8b2'], ['pasto', 'Pasto', '#a3b98a'], ['alfombra', 'Alfombra', '#d9cfc8']];
export const espacioBase = () => ({ w: 14, d: 12, h: 4, lugar: 'salon', piso: 'madera', colorPiso: '#b0917a', colorMuro: '#f3ece6', luz: 'dia', cuadricula: false });
export function proyectoNuevo(o = {}) {
  return { v: 1, id: `p${Date.now().toString(36)}`, nombre: 'Proyecto sin título', cliente: '', fecha: '', evento: '', espacio: espacioBase(), paleta: { ...PALETAS[0].c }, items: [], dibujos: {}, tomas: [], precios: {}, ...o };
}
/** Lee un proyecto guardado o importado y descarta lo que no se entienda. */
export function limpiarProyecto(o) {
  if (!o || typeof o !== 'object' || !Array.isArray(o.items)) throw new Error('El archivo no es un proyecto de Ajaw Estudio 3D.');
  const b = proyectoNuevo(), e = o.espacio || {}, s = (v, n = 80) => (typeof v === 'string' ? v.slice(0, n) : '');
  const nz = (v, d, a, z) => (Number.isFinite(+v) ? lim(+v, a, z) : d);
  const dibujos = {};
  for (const [k, d] of Object.entries(o.dibujos || {})) if (d && d.w > 0 && d.h > 0 && Array.isArray(d.capas)) dibujos[k] = { w: +d.w, h: +d.h, capas: d.capas.filter((c) => HEX.test(c.color) && Array.isArray(c.polis)).map((c) => ({ color: c.color, area: +c.area || 0, polis: c.polis })) };
  const cols = (c) => Object.fromEntries(Object.entries(c || {}).filter(([, v]) => HEX.test(v) || PAPELES.some((r) => r[0] === v)));
  const fins = (f) => Object.fromEntries(Object.entries(f || {}).filter(([, v]) => ACABADOS.some((a) => a[0] === v)));
  const ids = new Set();
  return {
    ...b, id: s(o.id, 40).replace(/[^\w-]/g, '') || b.id, nombre: s(o.nombre) || b.nombre, cliente: s(o.cliente), fecha: s(o.fecha, 20), evento: s(o.evento, 40),
    espacio: { w: nz(e.w, 14, 4, 60), d: nz(e.d, 12, 4, 60), h: nz(e.h, 4, 2.4, 10), lugar: ['salon', 'jardin', 'estudio'].includes(e.lugar) ? e.lugar : 'salon', piso: PISOS.some((p) => p[0] === e.piso) ? e.piso : 'madera', colorPiso: HEX.test(e.colorPiso) ? e.colorPiso : '#b0917a', colorMuro: HEX.test(e.colorMuro) ? e.colorMuro : '#f3ece6', luz: ['dia', 'tarde', 'noche'].includes(e.luz) ? e.luz : 'dia', cuadricula: !!e.cuadricula },
    paleta: { ...b.paleta, ...Object.fromEntries(Object.entries(o.paleta || {}).filter(([k, v]) => k in b.paleta && HEX.test(v))) }, dibujos,
    items: o.items.filter((i) => i && Object.hasOwn(T, i.tipo) && (i.tipo !== 'figura' || (i.p && dibujos[i.p.img]))).slice(0, 600).map((i) => { let id = s(i.id, 40); if (!id || ids.has(id)) id = nuevoId(); ids.add(id); return crearPieza(i.tipo, { ...i, id, x: nz(i.x, 0, -40, 40), z: nz(i.z, 0, -40, 40), r: nz(i.r, 0, -100, 100), e: nz(i.e, 0, 0, 8), c: cols(i.c), f: fins(i.f), nombre: s(i.nombre) }); }),
    tomas: (Array.isArray(o.tomas) ? o.tomas : []).filter((t) => t && [t.p, t.o].every((v) => Array.isArray(v) && v.length === 3 && v.every(Number.isFinite))).slice(0, 12).map((t) => ({ n: s(t.n, 40) || 'Toma', p: t.p, o: t.o })),
    precios: Object.fromEntries(Object.entries(o.precios || {}).filter(([, v]) => Number.isFinite(+v) && +v >= 0).map(([k, v]) => [k, +v])),
  };
}
