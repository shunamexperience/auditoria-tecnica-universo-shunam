// Claves de la colección "Ajustes" que el administrador puede cambiar (sin dependencias: lo usa
// también el panel del navegador).
export const SETTING_KEYS = [
  'whatsapp',
  'whatsapp-mensaje',
  'telefono',
  'correo',
  'ubicacion',
  'horario',
  'instagram',
  'facebook',
  'tiktok',
] as const;
export type SettingKey = (typeof SETTING_KEYS)[number];
