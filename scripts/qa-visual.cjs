// QA visual: recorre las páginas en iPhone, Android, tablet y escritorio; detecta desbordes
// horizontales, páginas sin un único <h1>, errores de consola y prueba los menús.
// Uso: SITE_URL=https://… SHOTS_DIR=/ruta node scripts/qa-visual.cjs   (requiere playwright)
// Ignora errores de static.parastorage.com / wixAnalytics: scripts que Wix inyecta.
const { chromium, devices } = require('playwright');
const B = process.env.SITE_URL || 'https://headless-egjjeqeejzh-shunamfotografiayv-1412.wix-site-host.com';
const OUT = process.env.SHOTS_DIR || require('os').tmpdir();
const targets = [
  ['iphone', devices['iPhone 14']],
  ['android', devices['Pixel 7']],
  ['tablet', devices['iPad Mini']],
  ['desktop', { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 }],
];
const pages = ['/', '/ajaw', '/leemba', '/montarte', '/foto-video', '/servicios', '/galeria', '/cotizar?unidad=print', '/nosotros', '/contacto'];
(async () => {
  const browser = await chromium.launch({ proxy: process.env.HTTPS_PROXY ? { server: process.env.HTTPS_PROXY } : undefined });
  const issues = [];
  for (const [name, dev] of targets) {
    const ctx = await browser.newContext({ ...dev, ignoreHTTPSErrors: true });
    const page = await ctx.newPage();
    const errs = [];
    page.on('pageerror', (e) => !e.message.includes('trackEvent') && errs.push(e.message));
    page.on('console', (m) => m.type() === 'error' && !m.text().includes('ERR_TUNNEL') && !m.text().includes('trackEvent') && errs.push(m.text()));
    for (const p of pages) {
      errs.length = 0;
      await page.goto(B + p, { waitUntil: 'networkidle', timeout: 60000 });
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      const h1 = await page.locator('h1').count();
      if (overflow > 1) issues.push(`${name} ${p}: desborde horizontal ${overflow}px`);
      if (h1 !== 1) issues.push(`${name} ${p}: ${h1} h1`);
      if (errs.length) issues.push(`${name} ${p}: errores consola: ${errs.join(' | ').slice(0, 300)}`);
      if (['/', '/ajaw'].includes(p)) await page.screenshot({ path: `${OUT}/${name}${p === '/' ? '-home' : p.replace(/\W/g, '-')}.png`, fullPage: false });
    }
    if (name === 'iphone') {
      await page.goto(B + '/', { waitUntil: 'networkidle' });
      await page.click('[data-menu-toggle]');
      const expanded = await page.getAttribute('[data-menu-toggle]', 'aria-expanded');
      const visible = await page.isVisible('#mobile-menu');
      if (expanded !== 'true' || !visible) issues.push('iphone: el menú móvil no abre');
      await page.screenshot({ path: `${OUT}/iphone-menu.png` });
      await page.keyboard.press('Escape');
      if (await page.isVisible('#mobile-menu')) issues.push('iphone: Escape no cierra el menú');
    }
    if (name === 'desktop') {
      await page.goto(B + '/', { waitUntil: 'networkidle' });
      await page.click('[data-units-menu] summary');
      if (!(await page.isVisible('[data-units-menu] ul'))) issues.push('desktop: menú Unidades no abre');
      await page.screenshot({ path: `${OUT}/desktop-unidades.png` });
      await page.goto(B + '/servicios', { waitUntil: 'networkidle' });
      await page.screenshot({ path: `${OUT}/desktop-servicios.png`, fullPage: true });
    }
    await ctx.close();
  }
  await browser.close();
  console.log(issues.length ? issues.join('\n') : 'Sin incidencias: 0 desbordes, 1 h1 por página, 0 errores de consola, menús OK');
})().catch((e) => { console.error(e); process.exit(1); });
