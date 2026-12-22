// Cambios de campos para items.patch del SDK de Wix (@wix/data). El SDK espera
// { fieldPath, action: 'SET_FIELD', value }; la forma de la API REST ({ setFieldOptions: { value } })
// NO sirve aquí: el SDK la acepta sin error pero guarda el campo vacío. Por eso todo cambio de
// campo del modo edición se arma solo con estas funciones (probadas en tests/admin-patch.test.ts).
// Tipos: node_modules/@wix/wix-data-items-common/dist/types/api/FieldModification.d.ts
import { auth } from '@wix/essentials';
import { items } from '@wix/data';

export type FieldModification = items.FieldModification;
type Row = Record<string, any> & { _id: string };

/** Un SET_FIELD por campo. */
export function setFields(fields: Record<string, unknown>): FieldModification[] {
  return Object.entries(fields).map(([fieldPath, value]) => ({ fieldPath, action: 'SET_FIELD', value }));
}

/** Pone una imagen en el campo, o lo quita si ref está vacío. */
export function imageField(fieldPath: string, ref: string): FieldModification[] {
  return ref ? setFields({ [fieldPath]: ref }) : [{ fieldPath, action: 'REMOVE_FIELD' }];
}

/** items.patch con permisos elevados (solo servidor, después de comprobar que es el dueño). */
export const elevatedPatch = auth.elevate(
  items.patch as unknown as (collection: string, id: string, mods: FieldModification[]) => Promise<Row>,
);
