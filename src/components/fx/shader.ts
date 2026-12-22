// Corre un shader de pantalla completa sobre un <canvas>. Sin dependencias.
// - Devuelve null si el navegador no tiene WebGL: el fondo estático (CSS) queda visible.
// - Con "reducir movimiento" pinta un solo cuadro fijo.
// - Se pausa fuera de pantalla y con la pestaña oculta; resolución limitada para cuidar la batería.
export interface ShaderHandle {
  setColors(colors: readonly string[]): void;
  stop(): void;
}

const VERT = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';

export function hexToRgb(hex: string): [number, number, number] {
  const n = parseInt(hex.replace('#', ''), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

export function startShader(canvas: HTMLCanvasElement, frag: string, colors: readonly string[]): ShaderHandle | null {
  const gl = canvas.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'low-power' });
  if (!gl) return null;
  const sh = (type: number, src: string) => {
    const s = gl.createShader(type)!;
    gl.shaderSource(s, src);
    gl.compileShader(s);
    return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null;
  };
  const vs = sh(gl.VERTEX_SHADER, VERT);
  const fs = sh(gl.FRAGMENT_SHADER, 'precision mediump float;' + frag);
  if (!vs || !fs) return null;
  const prog = gl.createProgram()!;
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, 'p');
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const u = (n: string) => gl.getUniformLocation(prog, n);
  const uT = u('uT'), uR = u('uR'), uM = u('uM'), uC = [u('uC0'), u('uC1'), u('uC2')];

  // Los colores cambian con una transición suave (al cambiar de unidad).
  let cur = colors.map(hexToRgb);
  let target = cur.map((c) => [...c] as [number, number, number]);
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const mouse = { x: 0.5, y: 0.5, tx: 0.5, ty: 0.5 };
  const dpr = Math.min(devicePixelRatio || 1, innerWidth < 768 ? 1 : 1.5);
  let raf = 0, visible = true, t0 = performance.now(), frozenT = 12;

  const resize = () => {
    const r = canvas.getBoundingClientRect();
    canvas.width = Math.max(1, Math.round(r.width * dpr * 0.6));
    canvas.height = Math.max(1, Math.round(r.height * dpr * 0.6));
    gl.viewport(0, 0, canvas.width, canvas.height);
    if (still.matches) draw(frozenT);
  };
  const draw = (t: number) => {
    cur = cur.map((c, i) => c.map((v, k) => v + (target[i][k] - v) * 0.06) as [number, number, number]);
    mouse.x += (mouse.tx - mouse.x) * 0.05;
    mouse.y += (mouse.ty - mouse.y) * 0.05;
    gl.uniform1f(uT, t);
    gl.uniform2f(uR, canvas.width, canvas.height);
    gl.uniform2f(uM, mouse.x, mouse.y);
    cur.forEach((c, i) => gl.uniform3f(uC[i], c[0], c[1], c[2]));
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  const loop = () => {
    draw((performance.now() - t0) / 1000);
    raf = requestAnimationFrame(loop);
  };
  const play = () => {
    cancelAnimationFrame(raf);
    if (still.matches) {
      cur = target.map((c) => [...c] as [number, number, number]);
      draw(frozenT);
    } else if (visible && !document.hidden) raf = requestAnimationFrame(loop);
  };
  const onMove = (e: PointerEvent) => {
    const r = canvas.getBoundingClientRect();
    mouse.tx = (e.clientX - r.left) / r.width;
    mouse.ty = 1 - (e.clientY - r.top) / r.height;
  };
  const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; play(); });
  const ro = new ResizeObserver(resize);
  io.observe(canvas);
  ro.observe(canvas);
  addEventListener('pointermove', onMove, { passive: true });
  document.addEventListener('visibilitychange', play);
  still.addEventListener('change', play);
  resize();
  play();
  canvas.dataset.webgl = 'on';

  return {
    setColors(next) {
      target = next.map(hexToRgb);
      if (still.matches) play();
    },
    stop() {
      cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
      removeEventListener('pointermove', onMove);
      document.removeEventListener('visibilitychange', play);
      still.removeEventListener('change', play);
    },
  };
}
