import { JSDOM } from 'jsdom';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);

const dom = new JSDOM('<!DOCTYPE html><html><head></head><body><div id="root"></div></body></html>', {
  url: 'http://localhost/',
  pretendToBeVisual: true,
});

globalThis.window = dom.window;
globalThis.document = dom.window.document;
globalThis.navigator = dom.window.navigator;
globalThis.HTMLElement = dom.window.HTMLElement;
globalThis.Node = dom.window.Node;
globalThis.Element = dom.window.Element;
globalThis.SVGElement = dom.window.SVGElement || function () {};
globalThis.getComputedStyle = dom.window.getComputedStyle.bind(dom.window);
globalThis.requestAnimationFrame = (cb) => setTimeout(() => cb(Date.now()), 0);
globalThis.cancelAnimationFrame = (id) => clearTimeout(id);
globalThis.IntersectionObserver = class { observe() {} unobserve() {} disconnect() {} takeRecords() { return []; } };
globalThis.ResizeObserver = class { observe() {} unobserve() {} disconnect() {} };
const mmImpl = (q) => ({ matches: false, media: q, addListener() {}, removeListener() {}, addEventListener() {}, removeEventListener() {}, onchange: null, dispatchEvent() { return false; } });
globalThis.matchMedia = mmImpl;
dom.window.matchMedia = mmImpl;
dom.window.requestAnimationFrame = globalThis.requestAnimationFrame;
dom.window.cancelAnimationFrame = globalThis.cancelAnimationFrame;
dom.window.scrollTo = () => {};
dom.window.IntersectionObserver = globalThis.IntersectionObserver;
dom.window.ResizeObserver = globalThis.ResizeObserver;
for (const k of ['DocumentFragment','MutationObserver','CustomEvent','Event','MessageChannel','MessagePort','DOMParser','XMLSerializer','HTMLCanvasElement','CanvasRenderingContext2D','Path2D','ImageData','DOMRect','TextEncoder','TextDecoder']) {
  if (dom.window[k] && !globalThis[k]) { try { globalThis[k] = dom.window[k]; } catch {} }
}
try { dom.window.crypto = dom.window.crypto || { getRandomValues: (b) => { for (let i = 0; i < b.length; i++) b[i] = Math.floor(Math.random() * 256); return b; }, subtle: {} }; } catch {}
dom.window.structuredClone = dom.window.structuredClone || ((v) => JSON.parse(JSON.stringify(v)));
try { dom.window.localStorage.setItem('blueresin_user', JSON.stringify({ id: '1', name: 'Juan Hurtado', username: 'juan.hurtado', role: 'gestor', password: 'JHp2532009' })); } catch {}

const mkResp = (body, status = 200) => new dom.window.Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
const fetchImpl = async (url) => {
  const u = String(url);
  if (u.includes('reset_log')) return mkResp([{ id: 'x', mes: 99, ano: 99 }]);
  if (u.includes('configuracoes')) return mkResp([]);
  if (u.includes('users')) return mkResp([{ id: '1', name: 'Juan Hurtado', username: 'juan.hurtado', role: 'gestor' }]);
  return mkResp([]);
};
globalThis.fetch = fetchImpl;
dom.window.fetch = fetchImpl;

const errors = [];
dom.window.addEventListener('error', (e) => { errors.push('WINDOW: ' + (e.error?.stack || e.message)); });
process.on('unhandledRejection', (r) => { errors.push('UNHANDLED: ' + (r?.stack || String(r))); });
const origErr = console.error;
console.error = (...a) => { origErr('[console.error]', ...a); };

// Dynamic import so globals are set before the bundle runs.
await import('/workspace/dist-test/repro-app.js').catch((e) => console.error('[IMPORT ERR]', e?.stack || e?.message || e));

await new Promise((r) => setTimeout(r, 9000));
origErr('\n=== collected ===');
if (errors.length) errors.forEach((e) => origErr(e));
else origErr('(no errors captured)');
process.exit(0);
