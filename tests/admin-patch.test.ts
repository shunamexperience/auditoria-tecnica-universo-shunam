import { describe, expect, it, vi } from 'vitest';

// patch.ts importa el SDK solo para elevar la llamada; aquí se prueban las formas de los cambios.
vi.mock('@wix/essentials', () => ({ auth: { elevate: (fn: unknown) => fn } }));
vi.mock('@wix/data', () => ({ items: { patch: () => undefined } }));

const { setFields, imageField } = await import('../src/lib/admin/patch');

describe('cambios de campos para items.patch del SDK', () => {
  it('usa { fieldPath, action, value } (la forma del SDK, no la de REST)', () => {
    expect(setFields({ precio: '1500', activo: true })).toEqual([
      { fieldPath: 'precio', action: 'SET_FIELD', value: '1500' },
      { fieldPath: 'activo', action: 'SET_FIELD', value: true },
    ]);
    for (const m of setFields({ a: 1 })) expect(m).not.toHaveProperty('setFieldOptions');
  });
  it('imagen: pone la referencia o quita el campo', () => {
    const ref = 'wix:image://v1/2de5ac_x~mv2.jpg/x.jpg';
    expect(imageField('imagen', ref)).toEqual([{ fieldPath: 'imagen', action: 'SET_FIELD', value: ref }]);
    expect(imageField('logo', '')).toEqual([{ fieldPath: 'logo', action: 'REMOVE_FIELD' }]);
  });
});
