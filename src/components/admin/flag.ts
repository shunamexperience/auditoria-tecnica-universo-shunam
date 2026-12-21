// Marca local "modo edición encendido". NO es una credencial ni da permisos: solo evita preguntar
// al servidor en cada visita de un cliente. Quién es administrador lo decide el servidor
// (/api/admin/sesion) y cada guardado lo vuelve a comprobar.
export const EDIT_FLAG = 'shunam-modo-edicion';

export function editFlagOn(): boolean {
  try {
    return localStorage.getItem(EDIT_FLAG) === '1';
  } catch {
    return false;
  }
}

export function clearEditFlag(): void {
  try {
    localStorage.removeItem(EDIT_FLAG);
  } catch {
    /* nada */
  }
}
