// Punto de entrada del modo edición en todas las páginas. Para un cliente no hace nada: no hay
// marca local, no pide nada al servidor y no dibuja nada. Para el dueño (marca local + sesión
// confirmada por el servidor) carga el panel bajo demanda.
import { lazy, Suspense, useEffect, useState } from 'react';
import { clearEditFlag, editFlagOn } from './flag';

const AdminPanel = lazy(() => import('./AdminPanel'));

export default function AdminBar() {
  const [admin, setAdmin] = useState(false);

  useEffect(() => {
    if (!editFlagOn()) return;
    let alive = true;
    fetch('/api/admin/sesion', { credentials: 'same-origin', cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((s: { admin?: boolean } | null) => {
        if (!alive) return;
        if (s?.admin) setAdmin(true);
        else clearEditFlag(); // la sesión terminó o no es el dueño: se apaga la marca
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  if (!admin) return null;
  return (
    <Suspense fallback={null}>
      <AdminPanel />
    </Suspense>
  );
}
