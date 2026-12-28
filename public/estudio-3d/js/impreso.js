// Arte impreso de coroplast y paneles: compone fondo, imagen y nombre en un lienzo que se usa como textura.
import * as THREE from 'three';
import { partes, colorDe, fuente } from './datos.js';

/** Avisa («lista») cuando termina de cargar una imagen, para volver a pintar la escena. */
export const cargas = new EventTarget();
const cache = new Map();
/** Imagen del proyecto ya decodificada, o null mientras carga. */
export function imagenDe(proy, id) {
  const u = id && proy.imagenes?.[id]; if (!u) return null;
  let c = cache.get(id);
  if (!c || c.u !== u) { const i = new Image(); c = { u, i, ok: false }; c.p = new Promise((r) => { i.onload = () => { c.ok = true; r(); cargas.dispatchEvent(new Event('lista')); }; i.onerror = () => r(); }); i.src = u; cache.set(id, c); }
  return c.ok ? c.i : null;
}
export const esperaImagenes = (proy) => { for (const i of proy.items) imagenDe(proy, i.p.img); return Promise.all(proy.items.map((i) => cache.get(i.p.img)?.p)); };

/** Reparte el texto en renglones que quepan en `max`. */
function renglones(x, t, max) { const o = []; for (const w of t.split(/\s+/).filter(Boolean)) { const p = o.length ? `${o.at(-1)} ${w}` : w; if (o.length && x.measureText(p).width <= max) o[o.length - 1] = p; else o.push(w); } return o; }

export function dibujaArte(it, proy, W, H, img) {
  const p = it.p, ps = partes(it, proy.dibujos), col = (k, d) => (ps[k] ? colorDe(it, k, ps[k], proy.paleta) : d), k = 1500 / Math.max(W, H), c = document.createElement('canvas'), w = (c.width = Math.max(8, Math.round(W * k))), h = (c.height = Math.max(8, Math.round(H * k))), x = c.getContext('2d');
  const fondo = col('fondo', col('relleno', '#ffffff')); x.fillStyle = fondo; x.fillRect(0, 0, w, h); x.imageSmoothingQuality = 'high';
  if (img) { const iw = img.naturalWidth || 1, ih = img.naturalHeight || 1, libre = it.tipo !== 'coroplast' || p.forma === 'silueta'; const e = p.ajuste === 'completa' ? Math.min(w / iw, h / ih) : Math.max(w / iw, h / ih); if (libre) x.drawImage(img, 0, 0, w, h); else x.drawImage(img, (w - iw * e) / 2, (h - ih * e) / 2, iw * e, ih * e); }
  if (it.tipo !== 'coroplast' || !(p.texto || p.sub)) return c;
  const max = w * ({ circulo: 0.74, arco: 0.84 }[p.forma] || 0.88), css = fuente(p.letra), alto = p.letra === 'script' ? 1.05 : 1.12; let t = Math.max(12, h * 0.5 * (p.tam / 100)), L = [], S = [], ts, total;
  const mide = () => { x.font = css.replace('$', t); L = p.texto ? renglones(x, p.texto, max) : []; const a = Math.max(0, ...L.map((l) => x.measureText(l).width)); ts = p.texto ? t * (p.letra === 'script' ? 0.27 : 0.34) : t * 0.6; x.font = `600 ${ts}px "Hanken Grotesk", Arial, sans-serif`; S = p.sub ? renglones(x, p.sub, max) : []; const b = Math.max(0, ...S.map((l) => x.measureText(l).width)); total = L.length * t * alto + (S.length ? S.length * ts * 1.25 + (L.length ? ts * 0.5 : 0) : 0); return Math.max(a, b) <= max && total <= h * 0.86; };
  for (let n = 0; n < 80 && !mide(); n++) t *= 0.94;
  const m = h * (p.forma === 'circulo' ? 0.16 : p.forma === 'arco' ? 0.12 : 0.06), y0 = p.lugar === 'arriba' ? m : p.lugar === 'abajo' ? h - m - total : (h - total) / 2;
  x.textAlign = 'center'; x.textBaseline = 'alphabetic'; x.fillStyle = col('tinta', '#222222'); x.strokeStyle = fondo; x.lineJoin = 'round';
  const pon = (l, y, tam) => { if (p.borde) { x.lineWidth = tam * 0.16; x.strokeText(l, w / 2, y); } x.fillText(l, w / 2, y); };
  x.font = css.replace('$', t); L.forEach((l, i) => pon(l, y0 + t * alto * (i + 0.8), t)); x.font = `600 ${ts}px "Hanken Grotesk", Arial, sans-serif`; const y1 = y0 + L.length * t * alto + (L.length ? ts * 0.5 : 0); S.forEach((l, i) => pon(l, y1 + ts * 1.25 * (i + 0.8), ts));
  return c;
}

let CANAL; // acanalado del coroplast: apenas se nota con luz rasante
function canal() { if (CANAL) return CANAL; const c = document.createElement('canvas'); c.width = 16; c.height = 2; const x = c.getContext('2d'); for (let i = 0; i < 16; i++) { const v = i < 2 ? 70 : 128; x.fillStyle = `rgb(${v},${v},${v})`; x.fillRect(i, 0, 1, 2); } return (CANAL = c); }
/** Viste la cara impresa de una pieza; solo vuelve a dibujar cuando algo del arte cambió. */
export function impresion(malla, g, it, proy) {
  const [W, H] = g.userData.arte || [1, 1], img = imagenDe(proy, it.p.img), ps = partes(it, proy.dibujos);
  const { plano, montaje, cal, ...p } = it.p; const clave = JSON.stringify([p, W, H, !!img, ...['fondo', 'relleno', 'tinta'].map((k) => ps[k] && colorDe(it, k, ps[k], proy.paleta))]); void plano; void montaje; void cal;
  if (malla.userData.clave !== clave) {
    soltar(malla); malla.userData.clave = clave; const t = new THREE.CanvasTexture(dibujaArte(it, proy, W, H, img)); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const b = new THREE.CanvasTexture(canal()); b.wrapS = b.wrapT = THREE.RepeatWrapping; b.repeat.set(W * 90, 1); b.anisotropy = 8;
    malla.userData.mat = new THREE.MeshStandardMaterial({ map: t, bumpMap: b, bumpScale: 0.25, roughness: 0.5, vertexColors: true, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 });
  }
  malla.material = malla.userData.mat; malla.castShadow = false; malla.receiveShadow = true;
}
export function soltar(malla) { const m = malla.userData.mat; if (m) { m.map.dispose(); m.bumpMap.dispose(); m.dispose(); malla.userData.mat = null; } }
