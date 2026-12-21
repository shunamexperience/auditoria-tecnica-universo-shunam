// Tipos compartidos entre el servidor (lib/admin/server.ts) y el panel del navegador.
export interface AdminTexto {
  id: string;
  clave: string;
  titulo: string;
  cuerpo: string;
  /** Vista previa de la imagen guardada ('' = sin imagen). */
  imagen: string;
}
export interface AdminUnidad {
  id: string;
  slug: string;
  nombre: string;
  titulo: string;
  resumen: string;
  descripcion: string;
  /** Vista previa de la portada guardada ('' = sin imagen). */
  imagen: string;
}
export interface AdminServicio {
  /** "" = nuevo, todavía sin guardar. */
  id: string;
  unidad: string;
  nombre: string;
  descripcion: string;
  precio: string;
  orden: number;
}
export interface AdminData {
  textos: AdminTexto[];
  unidades: AdminUnidad[];
  servicios: AdminServicio[];
  ajustes: Record<string, string>;
}
export interface ReceivedQuote {
  folio: string;
  estado: string;
  nombre: string;
  email: string;
  telefono: string;
  fechaEvento: string;
  unidades: string;
  servicios: string[];
  detalles: string;
  enviada: string;
}
