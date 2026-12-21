import { describe, expect, it } from 'vitest';
import { isAdminMember, isSameOrigin, parseAdminEmails } from '../src/lib/admin/access';
import { isFolio, isQuoteStatus, validateOps } from '../src/lib/admin/edit';
import { addService, buildOps, moveService, pageScope, removeService, servicesOf, updateService } from '../src/lib/admin/draft';
import type { AdminData } from '../src/lib/admin/types';

describe('acceso de administrador', () => {
  const admins = parseAdminEmails(' Dueno@Ejemplo.com, otro@ejemplo.mx ; no-es-correo ');
  const ok = { loginEmail: 'dueno@ejemplo.com', loginEmailVerified: true, status: 'APPROVED' };

  it('lee la lista del secreto sin distinguir mayúsculas y descarta basura', () => {
    expect(admins).toEqual(['dueno@ejemplo.com', 'otro@ejemplo.mx']);
    expect(parseAdminEmails(undefined)).toEqual([]);
  });
  it('acepta solo al dueño verificado y aprobado', () => {
    expect(isAdminMember(ok, admins)).toBe(true);
    expect(isAdminMember({ ...ok, loginEmail: 'DUENO@ejemplo.com ' }, admins)).toBe(true);
  });
  it('falla cerrado', () => {
    expect(isAdminMember(null, admins)).toBe(false);
    expect(isAdminMember(ok, [])).toBe(false);
    expect(isAdminMember({ ...ok, loginEmail: 'cliente@ejemplo.com' }, admins)).toBe(false);
    expect(isAdminMember({ ...ok, loginEmailVerified: false }, admins)).toBe(false);
    expect(isAdminMember({ ...ok, loginEmailVerified: undefined }, admins)).toBe(false);
    expect(isAdminMember({ ...ok, status: 'PENDING' }, admins)).toBe(false);
    expect(isAdminMember({ ...ok, status: 'BLOCKED' }, admins)).toBe(false);
  });
  it('solo acepta guardados desde el propio sitio', () => {
    expect(isSameOrigin('https://sitio.com', 'https://sitio.com/api/admin/guardar')).toBe(true);
    expect(isSameOrigin('https://malo.com', 'https://sitio.com/api/admin/guardar')).toBe(false);
    expect(isSameOrigin(null, 'https://sitio.com/api/admin/guardar')).toBe(false);
  });
});

describe('validación de cambios', () => {
  it('acepta cambios válidos', () => {
    const r = validateOps({
      ops: [
        { tipo: 'texto', id: 'abc-1', titulo: 'Hola', cuerpo: 'Uno\n\nDos' },
        { tipo: 'unidad', id: 'u1', nombre: 'Print', titulo: 'Shunam Print', resumen: '', descripcion: '' },
        { tipo: 'servicios', unidad: 'ajaw', items: [{ id: '', nombre: 'Mesas', descripcion: '', precio: 'Desde $100' }] },
        { tipo: 'ajustes', valores: { whatsapp: '52 984 169 9995', correo: '' } },
      ],
    });
    expect(r.ok).toBe(true);
  });
  it('rechaza unidades, claves y valores no válidos', () => {
    expect(validateOps({ ops: [{ tipo: 'servicios', unidad: 'inventada', items: [] }] }).ok).toBe(false);
    expect(validateOps({ ops: [{ tipo: 'ajustes', valores: { clave_rara: 'x' } }] }).ok).toBe(false);
    expect(validateOps({ ops: [{ tipo: 'ajustes', valores: { whatsapp: '123' } }] }).ok).toBe(false);
    expect(validateOps({ ops: [{ tipo: 'ajustes', valores: { instagram: 'https://malo.com/x' } }] }).ok).toBe(false);
    expect(validateOps({ ops: [{ tipo: 'privados', correoCotizaciones: 'x@y.com' }] }).ok).toBe(false);
    expect(validateOps({ ops: [{ tipo: 'texto', id: '../x', titulo: '', cuerpo: '' }] }).ok).toBe(false);
    expect(validateOps({ ops: [{ tipo: 'borrar-todo' }] }).ok).toBe(false);
    expect(validateOps({ ops: [] }).ok).toBe(false);
    expect(validateOps(null).ok).toBe(false);
  });
  it('exige nombre en servicios y unidades, y limita el largo', () => {
    expect(validateOps({ ops: [{ tipo: 'servicios', unidad: 'ajaw', items: [{ id: '', nombre: '  ' }] }] }).ok).toBe(false);
    expect(validateOps({ ops: [{ tipo: 'unidad', id: 'u1', nombre: '', titulo: 'x' }] }).ok).toBe(false);
    expect(validateOps({ ops: [{ tipo: 'texto', id: 'a', titulo: 'x'.repeat(161), cuerpo: '' }] }).ok).toBe(false);
  });
  it('estados y folios de cotización', () => {
    expect(isQuoteStatus('atendida')).toBe(true);
    expect(isQuoteStatus('cerrada')).toBe(false);
    expect(isFolio('US-261221-E6HWE8')).toBe(true);
    expect(isFolio('US-261221-e6hwe8')).toBe(false);
  });
});

describe('borrador del modo edición', () => {
  const base: AdminData = {
    textos: [{ id: 't1', clave: 'inicio-hero', titulo: 'Grupo', cuerpo: 'Lema' }],
    unidades: [{ id: 'u1', slug: 'ajaw', nombre: 'Ajaw', titulo: 'Ajaw', resumen: 'r', descripcion: 'd' }],
    servicios: [
      { id: 's1', unidad: 'ajaw', nombre: 'Mesas', descripcion: '', precio: '', orden: 1 },
      { id: 's2', unidad: 'ajaw', nombre: 'Sillas', descripcion: '', precio: '', orden: 2 },
      { id: 's3', unidad: 'print', nombre: 'Lona', descripcion: '', precio: '', orden: 1 },
    ],
    ajustes: { whatsapp: '529841699995' },
  };

  it('sin cambios no genera nada', () => {
    expect(buildOps(base, structuredClone(base))).toEqual([]);
  });
  it('genera solo lo que cambió y pasa la validación', () => {
    let d = structuredClone(base);
    d.textos[0].cuerpo = 'Nuevo lema';
    d = moveService(d, 'ajaw', 1, -1);
    d = updateService(d, 'ajaw', 0, { precio: 'Desde $50' });
    d = addService(d, 'ajaw');
    d = updateService(d, 'ajaw', 2, { nombre: 'Manteles' });
    d.ajustes.telefono = '984 169 9995';
    const ops = buildOps(base, d);
    expect(ops.map((o) => o.tipo)).toEqual(['texto', 'servicios', 'ajustes']);
    const serv = ops[1] as { unidad: string; items: { id: string; nombre: string; precio: string }[] };
    expect(serv.unidad).toBe('ajaw');
    expect(serv.items.map((i) => i.id)).toEqual(['s2', 's1', '']);
    expect(serv.items[0].precio).toBe('Desde $50');
    expect(validateOps({ ops }).ok).toBe(true);
  });
  it('quitar y reordenar no toca otras unidades', () => {
    const d = removeService(moveService(base, 'ajaw', 0, 1), 'ajaw', 0);
    expect(servicesOf(d, 'ajaw').map((s) => s.id)).toEqual(['s1']);
    expect(servicesOf(d, 'print').map((s) => s.id)).toEqual(['s3']);
    expect(moveService(base, 'ajaw', 0, -1)).toBe(base);
  });
  it('sabe qué se edita en cada página', () => {
    const slugs = ['ajaw', 'print'];
    expect(pageScope('/', slugs)).toEqual({ kind: 'inicio' });
    expect(pageScope('/nosotros/', slugs)).toEqual({ kind: 'nosotros' });
    expect(pageScope('/ajaw', slugs)).toEqual({ kind: 'unidad', slug: 'ajaw' });
    expect(pageScope('/cotizar', slugs)).toEqual({ kind: 'otra' });
  });
});
