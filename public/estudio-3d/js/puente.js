// Lo que cambia según dónde se abra el estudio: dentro de Claude (descargas, IA y guardado privado de la cuenta)
// o en el sitio propio (descarga normal del navegador y guardado en este equipo).
import { crearZIP } from './archivos.js';
import { aligerar } from './datos.js';
const C = globalThis.claude, usar = (n) => (C?.use ? C.use(n).catch(() => null) : Promise.resolve(null));
const enClaude = !!C?.use, dl = usar('downloads'), ia = usar('sample'), dbP = usar('db'), usr = usar('user'), arch = usar('assets');

export async function descargar(filename, data) {
  if (enClaude) {
    const d = await dl; if (!d) throw new Error('Esta vista no permite descargar archivos. Abre el estudio desde tu cuenta de Claude.');
    if (filename.endsWith('.glb')) { data = crearZIP([{ n: filename, d: data }]); filename = filename.replace(/\.glb$/, '.zip'); }
    try { await d.save({ filename, data }); return true; } catch (e) { if (e.code === 'declined') return false; throw new Error(e.code === 'rate_limited' ? 'Hay otra descarga en espera. Confírmala o inténtalo en un momento.' : 'No se pudo descargar el archivo.'); }
  }
  const u = URL.createObjectURL(data instanceof Blob ? data : new Blob([data])), a = document.createElement('a'); a.href = u; a.download = filename; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 30000); return true;
}

const MSJ = { not_granted: 'No diste permiso para usar Claude en esta página.', sampling_disabled: 'Claude no está disponible en esta cuenta.', rate_limited: 'Llegaste al límite de uso por ahora. Inténtalo más tarde.', session_expired: 'Tu sesión venció. Vuelve a entrar.', image_rejected: 'No se pudo leer esa imagen. Prueba con JPG o PNG.', refused: 'Claude no pudo trabajar con ese contenido.', invalid_json: 'La respuesta llegó incompleta. Inténtalo de nuevo.' };
export async function iaLista() { const s = await ia; if (!s) return null; const l = await s.limits().catch(() => null); return { imagenes: !!l?.images }; }
export async function preguntar(prompt, imagen, signal) { const s = await ia; try { return await s.json(prompt, { cache: false, signal, ...(imagen ? { images: [imagen] } : {}) }); } catch (e) { if (e.code === 'cancelled') return null; throw new Error(MSJ[e.code] || 'No hubo respuesta. Inténtalo de nuevo.'); } }

/* Proyectos guardados */
const K = 'ajaw3d.proyectos', leer = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } }, escribir = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } };
/* Las imágenes pesan: en este equipo viven en IndexedDB y el proyecto solo guarda su clave. */
let bd; const almacen = (modo) => (bd ||= new Promise((si, no) => { const q = indexedDB.open('ajaw3d', 1); q.onupgradeneeded = () => q.result.createObjectStore('fotos'); q.onsuccess = () => si(q.result); q.onerror = () => no(q.error); })).then((d) => d.transaction('fotos', modo).objectStore('fotos'));
const ped = (q) => new Promise((si, no) => { q.onsuccess = () => si(q.result); q.onerror = () => no(q.error); });
export const fotos = {
  async pon(m) { try { for (const [k, u] of Object.entries(m || {})) await ped((await almacen('readwrite')).put(u, k)); return true; } catch { return false; } },
  async lee(ks) { const o = {}; try { for (const k of ks || []) { const u = await ped((await almacen('readonly')).get(k)); if (u) o[k] = u; } } catch { /* sin almacén: la pieza queda sin imagen */ } return o; },
};
const sinFotos = (p) => ({ ...p, imagenes: {}, fotos: Object.keys(p.imagenes || {}) }), conFotos = async (p) => (p?.fotos?.length ? { ...p, imagenes: await fotos.lee(p.fotos) } : p);
const aBlob = (u) => { const [c, d] = u.split(','), b = atob(d), a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return new Blob([a], { type: c.slice(5, c.indexOf(';')) }); };
async function deAsset(id) { const i = new Image(); i.src = `/_blob/${id}`; await i.decode(); const c = document.createElement('canvas'); c.width = i.naturalWidth; c.height = i.naturalHeight; c.getContext('2d').drawImage(i, 0, 0); return c.toDataURL('image/webp', 0.92); }

export const borrador = { lee: () => conFotos(leer('ajaw3d.borrador', null)), guarda: (p) => escribir('ajaw3d.borrador', sinFotos(aligerar(p))) }, precios = { lee: () => leer('ajaw3d.precios', {}), guarda: (p) => escribir('ajaw3d.precios', p) };
let col; const nube = () => (col ||= (async () => { const [d, u] = await Promise.all([dbP, usr]); if (!d || !u) return null; const id = await u.id().catch(() => null); return id ? { d, base: `data/users/${id}` } : null; })());
export const proyectos = {
  async donde() { return (await nube()) ? 'cuenta' : 'equipo'; },
  async lista() { const n = await nube(); const l = n ? (await n.d.collection(n.base).get()).docs.map((s) => s.data()).filter((x) => x && x.json).map((x) => ({ id: x.id, nombre: x.nombre, t: x.t })) : Object.values(leer(K, {})).map((x) => ({ id: x.p.id, nombre: x.p.nombre, t: x.t })); return l.sort((a, b) => b.t - a.t); },
  async abre(id) { const n = await nube(); if (n) { const s = await n.d.doc(`${n.base}/${id}`).get(); if (!s.exists) throw new Error('Ese proyecto ya no existe.'); const d = s.data(), p = JSON.parse(d.json); p.imagenes = {}; await Promise.all(Object.entries(d.fotos || {}).map(async ([k, a]) => { try { p.imagenes[k] = await deAsset(a); } catch (e) { console.warn('Imagen no disponible', k, e); } })); return p; } return conFotos(leer(K, {})[id]?.p); },
  async guarda(p0) {
    const p = aligerar(p0), n = await nube(), t = Date.now();
    if (n) {
      const ref = n.d.doc(`${n.base}/${p.id}`), hay = Object.entries(p.imagenes), s = await ref.get(), antes = (s.exists && s.data().fotos) || {}, f = {}, a = hay.length || Object.keys(antes).length ? await arch : null;
      if (hay.some(([k]) => !antes[k]) && !a) throw new Error('No se pudieron guardar las imágenes en tu cuenta. Usa «Descargar proyecto» para conservarlas.');
      for (const [k, u] of hay) f[k] = antes[k] || (await a.upload(aBlob(u))).id;
      await ref.set({ id: p.id, nombre: p.nombre, t, fotos: f, json: JSON.stringify({ ...p, imagenes: {} }) });
      for (const [k, id] of Object.entries(antes)) if (!f[k]) await a?.delete(id).catch(() => {}); return;
    }
    await fotos.pon(p.imagenes); const m = leer(K, {}); m[p.id] = { p: sinFotos(p), t }; if (!escribir(K, m)) throw new Error('No hay espacio en este navegador. Descarga el proyecto como archivo.');
  },
  async borra(id) { const n = await nube(); if (n) { const ref = n.d.doc(`${n.base}/${id}`), s = await ref.get(), f = (s.exists && s.data().fotos) || {}; await ref.delete(); const a = Object.keys(f).length ? await arch : null; for (const x of Object.values(f)) await a?.delete(x).catch(() => {}); return; } const m = leer(K, {}); delete m[id]; escribir(K, m); },
};
