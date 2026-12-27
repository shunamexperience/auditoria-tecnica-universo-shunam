// Lógica pura del borrador del modo edición (sin DOM ni red): compara lo que había con lo que el
// dueño cambió y arma la lista mínima de cambios para /api/admin/guardar. Se prueba en tests.
import { SETTING_KEYS } from './keys';
import type { AdminData, AdminServicio } from './types';

type Op = Record<string, unknown>;

const servKey = (s: AdminServicio) => JSON.stringify([s.id, s.nombre.trim(), s.descripcion.trim(), s.precio.trim()]);

/** Servicios de una unidad, en el orden en que se muestran. */
export function servicesOf(data: AdminData, unidad: string): AdminServicio[] {
  return data.servicios.filter((s) => s.unidad === unidad);
}

export function buildOps(original: AdminData, draft: AdminData): Op[] {
  const ops: Op[] = [];

  for (const t of draft.textos) {
    const o = original.textos.find((x) => x.id === t.id);
    if (o && (o.titulo !== t.titulo || o.cuerpo !== t.cuerpo)) {
      ops.push({ tipo: 'texto', id: t.id, titulo: t.titulo, cuerpo: t.cuerpo });
    }
  }

  for (const u of draft.unidades) {
    const o = original.unidades.find((x) => x.id === u.id);
    if (o && (o.nombre !== u.nombre || o.titulo !== u.titulo || o.resumen !== u.resumen || o.descripcion !== u.descripcion)) {
      ops.push({ tipo: 'unidad', id: u.id, nombre: u.nombre, titulo: u.titulo, resumen: u.resumen, descripcion: u.descripcion });
    }
  }

  const unidades = new Set([...original.servicios, ...draft.servicios].map((s) => s.unidad));
  for (const unidad of unidades) {
    const a = servicesOf(original, unidad).map(servKey).join('|');
    const bList = servicesOf(draft, unidad);
    if (a !== bList.map(servKey).join('|')) {
      ops.push({
        tipo: 'servicios',
        unidad,
        items: bList.map((s) => ({ id: s.id, nombre: s.nombre, descripcion: s.descripcion, precio: s.precio })),
      });
    }
  }

  const valores: Record<string, string> = {};
  for (const k of SETTING_KEYS) {
    const before = original.ajustes[k] ?? '';
    const after = draft.ajustes[k] ?? '';
    if (before !== after) valores[k] = after;
  }
  if (Object.keys(valores).length) ops.push({ tipo: 'ajustes', valores });
  if (original.diseno && draft.diseno && JSON.stringify(original.diseno) !== JSON.stringify(draft.diseno)) {
    ops.push({ tipo: 'diseno', diseno: draft.diseno });
  }
  return ops;
}

/** Mueve el servicio `index` de una unidad una posición (dir -1 arriba, +1 abajo). */
export function moveService(data: AdminData, unidad: string, index: number, dir: -1 | 1): AdminData {
  const list = servicesOf(data, unidad);
  const j = index + dir;
  if (index < 0 || j < 0 || j >= list.length) return data;
  [list[index], list[j]] = [list[j], list[index]];
  const others = data.servicios.filter((s) => s.unidad !== unidad);
  return { ...data, servicios: [...others, ...list] };
}

export function removeService(data: AdminData, unidad: string, index: number): AdminData {
  const list = servicesOf(data, unidad);
  list.splice(index, 1);
  return { ...data, servicios: [...data.servicios.filter((s) => s.unidad !== unidad), ...list] };
}

export function addService(data: AdminData, unidad: string): AdminData {
  const nuevo: AdminServicio = { id: '', unidad, nombre: '', descripcion: '', precio: '', orden: 0 };
  return { ...data, servicios: [...data.servicios, nuevo] };
}

export function updateService(data: AdminData, unidad: string, index: number, patch: Partial<AdminServicio>): AdminData {
  const list = servicesOf(data, unidad).map((s, i) => (i === index ? { ...s, ...patch } : s));
  return { ...data, servicios: [...data.servicios.filter((s) => s.unidad !== unidad), ...list] };
}

/** Qué se edita en "Esta página" según la ruta. */
export type PageScope = { kind: 'inicio' } | { kind: 'nosotros' } | { kind: 'unidad'; slug: string } | { kind: 'otra' };

export function pageScope(pathname: string, unitSlugs: readonly string[]): PageScope {
  const p = pathname.replace(/\/+$/, '') || '/';
  if (p === '/') return { kind: 'inicio' };
  if (p === '/nosotros') return { kind: 'nosotros' };
  const slug = p.slice(1);
  if (unitSlugs.includes(slug)) return { kind: 'unidad', slug };
  return { kind: 'otra' };
}
