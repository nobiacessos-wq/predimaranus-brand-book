importScripts('entrada/cofre.js');
const TIPOS = { html: 'text/html; charset=utf-8', css: 'text/css; charset=utf-8', js: 'text/javascript; charset=utf-8', json: 'application/json', svg: 'image/svg+xml', png: 'image/png', jpg: 'image/jpeg', webp: 'image/webp', ttf: 'font/ttf', pdf: 'application/pdf', zip: 'application/zip', md: 'text/plain; charset=utf-8', webmanifest: 'application/manifest+json' };
const raiz = new URL(self.registration.scope);
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== raiz.origin || !u.pathname.startsWith(raiz.pathname)) return;
  const caminho = decodeURIComponent(u.pathname.slice(raiz.pathname.length)) || 'index.html';
  if (/^(c|entrada)\//.test(caminho) || caminho === 'sw.js' || caminho === 'cofre.json') return;
  e.respondWith(servir(e.request, u, caminho));
});
async function servir(pedido, u, caminho) {
  const navega = pedido.mode === 'navigate';
  const porta = () => fetch(raiz.href, { cache: 'no-store' });
  if (navega && u.searchParams.has('sair')) {
    await Cofre.apagar();
    return Response.redirect(raiz.href);
  }
  const ch = await Cofre.ler().catch(() => null);
  if (!ch) return navega ? porta() : new Response('', { status: 403 });
  let dados;
  try {
    dados = await Cofre.abrir(ch, caminho, raiz);
  } catch {
    return new Response('Sem ligação à internet.', { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
  }
  if (!dados) {
    if (navega && caminho === 'index.html') {
      await Cofre.apagar();
      return porta();
    }
    return new Response('Ficheiro não encontrado.', { status: 404, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
  }
  return new Response(dados, { headers: { 'Content-Type': TIPOS[caminho.split('.').pop().toLowerCase()] || 'application/octet-stream', 'Cache-Control': 'no-store' } });
}
