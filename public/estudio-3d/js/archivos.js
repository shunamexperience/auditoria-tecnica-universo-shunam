// Escritura de archivos sin dependencias: PDF de láminas (una imagen por página), ZIP y CSV.
const enc = new TextEncoder();
/** paginas: [{jpg:Uint8Array, px:[ancho,alto]}]; hoja: [ancho, alto] en puntos. */
export function crearPDF(paginas, hoja, titulo = '') {
  const trozos = [], pos = []; let n = 0;
  const w = (d) => { const b = typeof d === 'string' ? enc.encode(d) : d; trozos.push(b); n += b.length; };
  const obj = (id, cuerpo) => { pos[id] = n; w(`${id} 0 obj\n`); cuerpo(); w('\nendobj\n'); };
  const utf16 = `<FEFF${[...titulo].flatMap((c) => Array.from({ length: c.length }, (_, i) => c.charCodeAt(i).toString(16).padStart(4, '0'))).join('')}>`;
  w('%PDF-1.4\n%\xe2\xe3\xcf\xd3\n');
  obj(1, () => w('<</Type/Catalog/Pages 2 0 R>>'));
  obj(2, () => w(`<</Type/Pages/Count ${paginas.length}/Kids[${paginas.map((_, i) => `${4 + i * 3} 0 R`).join(' ')}]>>`));
  obj(3, () => w(`<</Title ${utf16}/Producer(Ajaw Estudio 3D)>>`));
  paginas.forEach((p, i) => {
    const a = 4 + i * 3, c = `q ${hoja[0]} 0 0 ${hoja[1]} 0 0 cm /I Do Q`;
    obj(a, () => w(`<</Type/Page/Parent 2 0 R/MediaBox[0 0 ${hoja[0]} ${hoja[1]}]/Resources<</XObject<</I ${a + 2} 0 R>>>>/Contents ${a + 1} 0 R>>`));
    obj(a + 1, () => w(`<</Length ${c.length}>>stream\n${c}\nendstream`));
    obj(a + 2, () => { w(`<</Type/XObject/Subtype/Image/Width ${p.px[0]}/Height ${p.px[1]}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${p.jpg.length}>>stream\n`); w(p.jpg); w('\nendstream'); });
  });
  const x = n, tot = 4 + paginas.length * 3;
  w(`xref\n0 ${tot}\n0000000000 65535 f \n`); for (let i = 1; i < tot; i++) w(`${String(pos[i]).padStart(10, '0')} 00000 n \n`);
  w(`trailer\n<</Size ${tot}/Root 1 0 R/Info 3 0 R>>\nstartxref\n${x}\n%%EOF`);
  return unir(trozos);
}
export function unir(t) { const o = new Uint8Array(t.reduce((s, b) => s + b.length, 0)); let i = 0; for (const b of t) { o.set(b, i); i += b.length; } return o; }

const TAB = Uint32Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; });
export const crc32 = (b) => { let c = 0xffffffff; for (const x of b) c = TAB[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
/** ZIP sin compresión: [{n:nombre, d:Uint8Array}] */
export function crearZIP(arch) {
  const loc = [], cen = []; let off = 0;
  for (const { n, d } of arch) {
    const nb = enc.encode(n), c = crc32(d), cab = (firma, extra) => { const v = new DataView(new ArrayBuffer(extra ? 46 : 30)); let i = 0; const s = (x) => { v.setUint16(i, x, true); i += 2; }, l = (x) => { v.setUint32(i, x, true); i += 4; }; l(firma); if (extra) s(20); s(20); s(0x800); s(0); s(0); s(0x21); l(c); l(d.length); l(d.length); s(nb.length); s(0); if (extra) { s(0); s(0); s(0); l(0); l(off); } return new Uint8Array(v.buffer); };
    cen.push(cab(0x02014b50, true), nb); const h = cab(0x04034b50, false); loc.push(h, nb, d); off += h.length + nb.length + d.length;
  }
  const c = unir(cen), f = new DataView(new ArrayBuffer(22)); f.setUint32(0, 0x06054b50, true); f.setUint16(8, arch.length, true); f.setUint16(10, arch.length, true); f.setUint32(12, c.length, true); f.setUint32(16, off, true);
  return unir([...loc, c, new Uint8Array(f.buffer)]);
}
export const aCSV = (filas) => '\ufeff' + filas.map((f) => f.map((v) => { let s = String(v ?? ''); if (typeof v === 'string' && /^[=+\-@]/.test(s)) s = `'${s}`; return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; }).join(',')).join('\r\n');
