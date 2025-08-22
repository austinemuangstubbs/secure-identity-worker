import type { R2Bucket } from '@cloudflare/workers-types';

interface Env {
	country_flags_private: R2Bucket;
	country_flags_public: R2Bucket;
}


export default {
	async fetch(request, env, ctx): Promise<Response> {
	  const url = new URL(request.url);
	  const path = url.pathname;
  
	  // --- Identity data from Cloudflare Access ---------------------------
	  const email   = request.headers.get('Cf-Access-Authenticated-User-Email'); // [[2]]
	  const country = request.cf?.country || 'US';
	  const timeISO = new Date().toISOString();
  
	  // --- /secure  --------------------------------------------------------
	  if (path === '/secure') {
		const html = `
		  <!DOCTYPE html><html><body>
		  ${email} authenticated at ${timeISO} from
		  <a href="/secure/${country}">${country}</a>
		  </body></html>`;
		return new Response(html, { headers: { 'Content-Type': 'text/html' }});
	  }
  
	  // --- /secure/XX  -----------------------------------------------------
	  const m = path.match(/^\/secure\/([A-Z]{2})$/);
	  if (m) {
		const key = `flags/${m[1].toLowerCase()}.png`;   // object key in R2
		const obj = await env.country_flags_private.get(key);     // [[13]]
		if (!obj) return new Response('Not found', { status: 404 });
  
		const h = new Headers();
		obj.writeHttpMetadata(h);            // sets Content-Type automatically [[17]]
		h.set('Cache-Control','public, max-age=86400');
		return new Response(obj.body, { headers: h });
	  }
  
	  return new Response('Not Found', { status: 404 });
	}
  } satisfies ExportedHandler<Env>;
  