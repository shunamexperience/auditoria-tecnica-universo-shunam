// Lo que cambia según dónde se abra el estudio: dentro de Claude (descargas, IA y guardado privado de la cuenta)
// o en el sitio propio (descarga normal del navegador y guardado en este equipo).
import { crearZIP } from './archivos.js';
const C = globalThis.claude, usar = (n) => (C?.use ? C.use(n).catch(() => null) : Promise.resolve(null));
const enClaude = !!C?.use, dl = usar('downloads'), ia = usar('sample'), dbP = usar('db'), usr = usar('user');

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
export const borrador = { lee: () => leer('ajaw3d.borrador', null), guarda: (p) => escribir('ajaw3d.borrador', p) }, precios = { lee: () => leer('ajaw3d.precios', {}), guarda: (p) => escribir('ajaw3d.precios', p) };
let col; const nube = () => (col ||= (async () => { const [d, u] = await Promise.all([dbP, usr]); if (!d || !u) return null; const id = await u.id().catch(() => null); return id ? { d, base: `data/users/${id}` } : null; })());
export const proyectos = {
  async donde() { return (await nube()) ? 'cuenta' : 'equipo'; },
  async lista() { const n = await nube(); const l = n ? (await n.d.collection(n.base).get()).docs.map((s) => s.data()).filter((x) => x && x.json).map((x) => ({ id: x.id, nombre: x.nombre, t: x.t })) : Object.values(leer(K, {})).map((x) => ({ id: x.p.id, nombre: x.p.nombre, t: x.t })); return l.sort((a, b) => b.t - a.t); },
  async abre(id) { const n = await nube(); if (n) { const s = await n.d.doc(`${n.base}/${id}`).get(); if (!s.exists) throw new Error('Ese proyecto ya no existe.'); return JSON.parse(s.data().json); } return leer(K, {})[id]?.p; },
  async guarda(p) { const n = await nube(), t = Date.now(); if (n) { await n.d.doc(`${n.base}/${p.id}`).set({ id: p.id, nombre: p.nombre, t, json: JSON.stringify(p) }); return; } const m = leer(K, {}); m[p.id] = { p, t }; if (!escribir(K, m)) throw new Error('No hay espacio en este navegador. Descarga el proyecto como archivo.'); },
  async borra(id) { const n = await nube(); if (n) return n.d.doc(`${n.base}/${id}`).delete(); const m = leer(K, {}); delete m[id]; escribir(K, m); },
};
