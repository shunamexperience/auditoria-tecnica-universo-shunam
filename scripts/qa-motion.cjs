// QA de movimiento: comprueba en el sitio publicado que
//  1) con movimiento normal, Lenis está activo (escritorio) y TODOS los bloques data-reveal
//     terminan visibles al recorrer la página (nada queda oculto);
//  2) con "reducir movimiento", no se activa Lenis ni se oculta contenido;
//  3) el título animado (SplitText) conserva su texto accesible.
// Uso: SITE_URL=https://… node scripts/qa-motion.cjs   (requiere playwright)
const { chromium, devices } = require('playwright');
const B = process.env.SITE_URL || 'https://headless-egjjeqeejzh-shunamfotografiayv-1412.wix-site-host.com';
const pages = ['/', '/ajaw', '/leemba', '/servicios', '/nosotros'];
const modes = [
  ['escritorio', { viewport: { width: 1440, height: 900 } }, 'no-preference'],
  ['iphone', devices['iPhone 14'], 'no-preference'],
  ['escritorio-reducido', { viewport: { width: 1440, height: 900 } }, 'reduce'],
];
(async () => {
  const browser = await chromium.launch({ proxy: process.env.HTTPS_PROXY ? { server: process.env.HTTPS_PROXY } : undefined });
  const issues = [];
  for (const [name, dev, reducedMotion] of modes) {
    const ctx = await browser.newContext({ ...dev, reducedMotion, ignoreHTTPSErrors: true });
    const page = await ctx.newPage();
    for (const p of pages) {
      await page.goto(B + p, { waitUntil: 'networkidle', timeout: 60000 });
      const state = await page.evaluate(() => ({
        lenis: document.documentElement.classList.contains('lenis'),
        motionOk: document.documentElement.classList.contains('motion-ok'),
        h1: document.querySelector('h1')?.textContent?.replace(/\s+/g, ' ').trim(),
        h1Label: document.querySelector('h1')?.getAttribute('aria-label'),
        h1Visible: getComputedStyle(document.querySelector('h1')).visibility === 'visible',
      }));
      if (reducedMotion === 'reduce' && (state.lenis || state.motionOk)) issues.push(`${name} ${p}: movimiento activo con "reducir movimiento"`);
      if (name === 'escritorio' && !state.lenis) issues.push(`${name} ${p}: Lenis no se activó`);
      if (!state.h1Visible) issues.push(`${name} ${p}: h1 oculto`);
      if (!state.h1 && !state.h1Label) issues.push(`${name} ${p}: h1 sin texto`);
      // Recorre la página como un visitante.
      const height = await page.evaluate(() => document.documentElement.scrollHeight);
      for (let y = 0; y < height; y += 500) {
        if (dev.isMobile) await page.evaluate((top) => window.scrollTo(0, top), y);
        else await page.mouse.wheel(0, 500);
        await page.waitForTimeout(120);
      }
      await page.waitForTimeout(1800);
      const hidden = await page.evaluate(() =>
        [...document.querySelectorAll('[data-reveal], [data-reveal-group] > *')]
          .filter((el) => { const s = getComputedStyle(el); return s.visibility !== 'visible' || Number(s.opacity) < 0.99; })
          .map((el) => (el.textContent || el.tagName).trim().slice(0, 40)),
      );
      if (hidden.length) issues.push(`${name} ${p}: ${hidden.length} bloques sin mostrarse (${hidden.slice(0, 3).join(' | ')})`);
      console.log(`${name.padEnd(20)} ${p.padEnd(11)} lenis=${state.lenis} h1="${(state.h1 || state.h1Label || '').slice(0, 30)}" ocultos=${hidden.length}`);
    }
    await ctx.close();
  }
  await browser.close();
  console.log(issues.length ? `\nIncidencias:\n- ${issues.join('\n- ')}` : '\nSin incidencias');
  process.exit(issues.length ? 1 : 0);
})();
