// Verifica WCAG 2.1 (4.5:1 texto normal) para cada paleta definida en src/styles/global.css:
// la corporativa (@theme) y cada bloque [data-unit='…'] (que hereda lo que no sobrescribe).
// Uso: node scripts/check-contrast.mjs   → sale con código 1 si algún par falla.
import { readFileSync } from 'node:fs';

const css = readFileSync(new URL('../src/styles/global.css', import.meta.url), 'utf8');
const parseVars = (block) =>
  Object.fromEntries([...block.matchAll(/--(color-[\w-]+):\s*hsl\(([\d.]+) ([\d.]+)% ([\d.]+)%\)/g)].map((m) => [m[1], [+m[2], +m[3], +m[4]]]));

const base = parseVars(css.match(/@theme\s*{([^}]*)}/)[1]);
const palettes = { corporativa: base };
for (const m of css.matchAll(/\[data-unit='([\w-]+)'\]\s*{([^}]*)}/g)) palettes[m[1]] = { ...base, ...parseVars(m[2]) };

function hslToRgb([h, s, l]) {
  s /= 100; l /= 100;
  const k = (n) => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  return [f(0), f(8), f(4)];
}
const lum = (hsl) => hslToRgb(hsl).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)).reduce((acc, c, i) => acc + c * [0.2126, 0.7152, 0.0722][i], 0);
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };

const PAIRS = [
  ['color-foreground', 'color-background'],
  ['color-muted-foreground', 'color-background'],
  ['color-primary', 'color-background'],
  ['color-accent', 'color-background'],
  ['color-destructive', 'color-background'],
  ['color-primary-foreground', 'color-primary'],
  ['color-foreground', 'color-secondary'],
  ['color-muted-foreground', 'color-secondary'],
  ['color-primary', 'color-secondary'],
];

let failed = 0;
for (const [name, p] of Object.entries(palettes)) {
  const rows = PAIRS.map(([fg, bg]) => { const r = ratio(p[fg], p[bg]); if (r < 4.5) failed++; return `${r < 4.5 ? 'FALLA' : 'ok   '} ${r.toFixed(2).padStart(5)}  ${fg} / ${bg}`; });
  console.log(`\n${name}\n  ${rows.join('\n  ')}`);
}
console.log(failed ? `\n${failed} pares por debajo de 4.5:1` : '\nTodos los pares cumplen 4.5:1');
process.exit(failed ? 1 : 0);
