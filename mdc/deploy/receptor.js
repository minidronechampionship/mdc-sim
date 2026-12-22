/*
 * receptor.js: el Worker de la web de pruebas. Los archivos los sigue
 * sirviendo Cloudflare sin pasar por aquí; esto solo atiende a
 * POST /mdc/diario, el diario de las gafas (src/mdc/diario.js), y lo escribe
 * en el registro en vivo del Worker. No lo guarda en ningún sitio.
 * Se lee con: node mdc/tools/diario.mjs
 * En producción no existe.
 */
const TOPE = 32 * 1024;

export default {
  async fetch(request) {
    const url = new URL(request.url);
    if (url.pathname !== '/mdc/diario') {
      return new Response('No encontrado', { status: 404 });
    }
    if (request.method !== 'POST' || request.headers.get('origin') !== url.origin) {
      return new Response(null, { status: 403 });
    }
    const texto = await request.text();
    if (texto.length > TOPE) {
      return new Response(null, { status: 413 });
    }
    try {
      const { id, lote } = JSON.parse(texto);
      if (typeof id !== 'string' || !Array.isArray(lote)) {
        throw new Error('forma');
      }
      console.log(JSON.stringify({ diario: id.slice(0, 12), lote }));
    } catch (e) {
      return new Response(null, { status: 400 });
    }
    return new Response(null, { status: 204 });
  },
};
