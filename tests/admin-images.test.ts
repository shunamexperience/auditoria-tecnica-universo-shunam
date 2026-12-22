import { describe, expect, it } from 'vitest';
import { imageRefFromFile, isImageRef, moveId, validateFotoOp } from '../src/lib/admin/images';
import { imgSrc } from '../src/wix/media';

const REF = 'wix:image://v1/2de5ac_6c0b9dca3451462dbd12a2fb4868b87a~mv2.jpg/boda.jpg#originWidth=2400&originHeight=1600';

describe('referencias de imagen', () => {
  it('arma la referencia de un archivo subido y el sitio la sabe escalar', () => {
    const ref = imageRefFromFile({ id: '2de5ac_6c0b9dca3451462dbd12a2fb4868b87a~mv2.jpg', width: 2400, height: 1600, filename: 'XV años.jpg' });
    expect(ref).not.toBeNull();
    expect(isImageRef(ref)).toBe(true);
    const url = imgSrc(ref!, 640, 480);
    expect(url).toMatch(/^https:\/\/static\.wixstatic\.com\/media\/2de5ac_6c0b9dca3451462dbd12a2fb4868b87a~mv2\.jpg/);
    expect(url).toContain('w_640');
  });
  it('rechaza archivos y referencias que no son de Wix Media', () => {
    expect(imageRefFromFile({ id: '../../x.jpg' })).toBeNull();
    expect(isImageRef('https://evil.example/x.jpg')).toBe(false);
    expect(isImageRef('wix:image://v1/abc~mv2.jpg/"><script>')).toBe(false);
  });
});

describe('operaciones de fotos', () => {
  it('acepta operaciones válidas', () => {
    expect(validateFotoOp({ tipo: 'portada-unidad', unidad: 'ajaw', ref: REF }).ok).toBe(true);
    expect(validateFotoOp({ tipo: 'portada-unidad', unidad: 'ajaw', ref: '' }).ok).toBe(true);
    expect(validateFotoOp({ tipo: 'imagen-texto', clave: 'inicio-grupo', ref: REF }).ok).toBe(true);
    expect(validateFotoOp({ tipo: 'foto-agregar', projectId: 'p-1', refs: [REF, REF] }).ok).toBe(true);
    expect(validateFotoOp({ tipo: 'fotos-orden', projectId: 'p-1', itemIds: ['a', 'b'] }).ok).toBe(true);
    expect(validateFotoOp({ tipo: 'album-crear', unidad: 'print', titulo: '  Vasos  ', ref: REF })).toEqual({
      ok: true,
      op: { tipo: 'album-crear', unidad: 'print', titulo: 'Vasos', ref: REF },
    });
  });
  it('rechaza lo que no corresponde', () => {
    expect(validateFotoOp({ tipo: 'portada-unidad', unidad: 'otra', ref: REF }).ok).toBe(false);
    expect(validateFotoOp({ tipo: 'imagen-texto', clave: 'ajustes-x', ref: REF }).ok).toBe(false);
    expect(validateFotoOp({ tipo: 'foto-agregar', projectId: 'p-1', refs: [] }).ok).toBe(false);
    expect(validateFotoOp({ tipo: 'foto-agregar', projectId: 'p-1', refs: ['https://x.com/a.jpg'] }).ok).toBe(false);
    expect(validateFotoOp({ tipo: 'fotos-orden', projectId: 'p-1', itemIds: ['a', 'a'] }).ok).toBe(false);
    expect(validateFotoOp({ tipo: 'foto-borrar', projectId: '../x', itemId: 'a' }).ok).toBe(false);
    expect(validateFotoOp({ tipo: 'album-crear', unidad: 'print', titulo: '', ref: REF }).ok).toBe(false);
    expect(validateFotoOp({ tipo: 'borrar-todo' }).ok).toBe(false);
    expect(validateFotoOp(null).ok).toBe(false);
  });
  it('reordena sin salirse de la lista', () => {
    expect(moveId(['a', 'b', 'c'], 0, 1)).toEqual(['b', 'a', 'c']);
    expect(moveId(['a', 'b', 'c'], 0, -1)).toEqual(['a', 'b', 'c']);
    expect(moveId(['a', 'b', 'c'], 2, -2)).toEqual(['c', 'a', 'b']);
  });
});

describe('logos', () => {
  const ref = 'wix:image://v1/2de5ac_abc~mv2.png/logo.png#originWidth=800&originHeight=400';
  it('acepta el logo de una unidad y el emblema del grupo', () => {
    expect(validateFotoOp({ tipo: 'logo-unidad', unidad: 'leemba', ref })).toEqual({ ok: true, op: { tipo: 'logo-unidad', unidad: 'leemba', ref } });
    expect(validateFotoOp({ tipo: 'logo-grupo', ref })).toEqual({ ok: true, op: { tipo: 'logo-grupo', ref } });
  });
  it('ref vacío = volver al logo original', () => {
    expect(validateFotoOp({ tipo: 'logo-grupo', ref: '' }).ok).toBe(true);
  });
  it('rechaza unidades o imágenes que no son de Wix', () => {
    expect(validateFotoOp({ tipo: 'logo-unidad', unidad: 'otra', ref }).ok).toBe(false);
    expect(validateFotoOp({ tipo: 'logo-grupo', ref: 'https://ejemplo.com/x.png' }).ok).toBe(false);
  });
});
