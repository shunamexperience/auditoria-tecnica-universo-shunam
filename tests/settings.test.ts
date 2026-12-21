// Ajustes editables (colección "Ajustes"): validación de WhatsApp, correo y redes.
import { describe, expect, it, vi } from 'vitest';

vi.mock('../src/wix/cms/items', () => ({ queryItems: vi.fn() }));

import { queryItems } from '../src/wix/cms/items';
import {
  EMPTY_SETTINGS,
  fetchSettings,
  normalizeWhatsapp,
  safeSocialUrl,
  telHref,
  toSettings,
  whatsappHref,
} from '../src/lib/content/settings';

describe('número de WhatsApp', () => {
  it('acepta el número con espacios, guiones o "+"', () => {
    expect(normalizeWhatsapp('+52 998 123-4567')).toBe('529981234567');
    expect(normalizeWhatsapp('(52) 998.123.4567')).toBe('529981234567');
  });
  it('rechaza vacíos, letras y números cortos', () => {
    expect(normalizeWhatsapp('')).toBeNull();
    expect(normalizeWhatsapp('   ')).toBeNull();
    expect(normalizeWhatsapp('998abc4567')).toBeNull();
    expect(normalizeWhatsapp('12345')).toBeNull();
    expect(normalizeWhatsapp(undefined)).toBeNull();
  });
  it('arma el enlace de chat con el mensaje codificado', () => {
    expect(whatsappHref('529981234567', 'Hola, ¿precio?')).toBe(
      'https://wa.me/529981234567?text=Hola%2C%20%C2%BFprecio%3F',
    );
    expect(whatsappHref('529981234567')).toBe('https://wa.me/529981234567');
  });
});

describe('redes y contacto', () => {
  it('solo acepta https del dominio de la red', () => {
    expect(safeSocialUrl('https://www.instagram.com/shunam', ['instagram.com'])).toBe('https://www.instagram.com/shunam');
    expect(safeSocialUrl('http://instagram.com/shunam', ['instagram.com'])).toBeNull();
    expect(safeSocialUrl('https://evil.com/instagram.com', ['instagram.com'])).toBeNull();
    expect(safeSocialUrl('javascript:alert(1)', ['instagram.com'])).toBeNull();
  });
  it('convierte las filas del CMS y oculta lo vacío o inválido', () => {
    const s = toSettings([
      { clave: 'whatsapp', valor: '52 998 123 4567' },
      { clave: 'whatsapp-mensaje', valor: ' Hola ' },
      { clave: 'telefono', valor: '' },
      { clave: 'correo', valor: 'no-es-correo' },
      { clave: 'horario', valor: 'Lunes a sábado' },
      { clave: 'facebook', valor: 'https://facebook.com/shunam' },
      { clave: 'tiktok', valor: 'https://otro.com/x' },
    ]);
    expect(s.whatsapp).toBe('529981234567');
    expect(s.whatsappMensaje).toBe('Hola');
    expect(s.telefono).toBeNull();
    expect(s.correo).toBeNull();
    expect(s.horario).toBe('Lunes a sábado');
    expect(s.redes).toEqual([{ nombre: 'Facebook', url: 'https://facebook.com/shunam' }]);
  });
  it('arma el enlace tel: solo con dígitos', () => {
    expect(telHref('998 123 4567')).toBe('tel:9981234567');
  });
});

describe('fetchSettings', () => {
  it('devuelve ajustes vacíos si el CMS falla', async () => {
    vi.mocked(queryItems).mockRejectedValueOnce(new Error('boom'));
    vi.spyOn(console, 'error').mockImplementation(() => {});
    await expect(fetchSettings()).resolves.toEqual(EMPTY_SETTINGS);
  });
});
