// Los componentes de React Bits se renderizan en el servidor (Wix/Cloudflare, sin `window`):
// deben producir su HTML con el texto completo, sin lanzar errores.
import { describe, expect, it } from 'vitest';
import { renderToString } from 'react-dom/server';
import SplitText from '../src/components/reactbits/SplitText';
import ShinyText from '../src/components/reactbits/ShinyText';
import ScrollReveal from '../src/components/reactbits/ScrollReveal';

describe('React Bits en el servidor', () => {
  it('no depende de window', () => {
    expect(typeof window).toBe('undefined');
  });
  it('SplitText entrega el título completo como h1', () => {
    const html = renderToString(<SplitText tag="h1" text="Universo Shunam" />);
    expect(html).toMatch(/^<h1[^>]*>Universo Shunam<\/h1>$/);
  });
  it('ShinyText entrega su texto', () => {
    expect(renderToString(<ShinyText text="Grupo creativo" />)).toContain('Grupo creativo');
  });
  it('ScrollReveal expone el texto accesible', () => {
    expect(renderToString(<ScrollReveal>Una idea puede crecer</ScrollReveal>)).toContain('aria-label="Una idea puede crecer"');
  });
});
