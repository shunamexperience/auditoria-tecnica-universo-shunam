// Folios de cotización: "US-AAMMDD-XXXXXX".
// - AAMMDD: fecha (zona America/Cancun) para que el equipo ordene y ubique solicitudes a simple vista.
// - XXXXXX: 6 caracteres aleatorios criptográficos de un alfabeto de 30 símbolos sin 0/O/1/I/L/U
//   (se dictan sin confusión): 30^6 ≈ 729 millones de combinaciones por día.
// La unicidad la GARANTIZA Wix: el folio se usa como _id del elemento y Insert Data Item falla
// si el _id ya existe (ver api/cotizaciones.ts, que reintenta con un folio nuevo).

export const FOLIO_ALPHABET = '23456789ABCDEFGHJKMNPQRSTVWXYZ';
export const FOLIO_RE = /^US-\d{6}-[23456789ABCDEFGHJKMNPQRSTVWXYZ]{6}$/;
const TIME_ZONE = 'America/Cancun';

export function folioDatePart(now: Date): string {
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: TIME_ZONE, year: '2-digit', month: '2-digit', day: '2-digit' }).formatToParts(now);
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? '00';
  return `${get('year')}${get('month')}${get('day')}`;
}

export function randomSuffix(length = 6, random: (n: number) => Uint8Array = defaultRandom): string {
  // Muestreo por rechazo para no sesgar: 256 no es múltiplo de 30.
  const limit = 256 - (256 % FOLIO_ALPHABET.length);
  let out = '';
  while (out.length < length) {
    for (const byte of random(length * 2)) {
      if (byte < limit) out += FOLIO_ALPHABET[byte % FOLIO_ALPHABET.length];
      if (out.length === length) break;
    }
  }
  return out;
}

function defaultRandom(n: number): Uint8Array {
  return crypto.getRandomValues(new Uint8Array(n));
}

export function generateFolio(now: Date = new Date(), random?: (n: number) => Uint8Array): string {
  return `US-${folioDatePart(now)}-${randomSuffix(6, random)}`;
}
