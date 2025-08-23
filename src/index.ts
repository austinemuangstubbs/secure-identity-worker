import type { R2Bucket } from '@cloudflare/workers-types';
import jwt from '@tsndr/cloudflare-worker-jwt'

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
	  const token = request.headers.get('Cf-Access-Jwt-Assertion')
	  const country = request.cf?.country || 'US';
	  const payload = jwt.decode(token ?? '').payload as unknown as any
	  const issuedAtTimestamp = payload.iat
	  const userTimezone = request.cf?.timezone
	  const issuedAtDate = new Date(issuedAtTimestamp * 1000).toLocaleString(undefined, { timeZone: userTimezone })
	  
  
	  // --- /secure  --------------------------------------------------------
	  if (path === '/secure') {
		const userEmail = email ?? 'Unknown user';
		const userInitial = (userEmail?.[0] ?? '?').toUpperCase();
		const html = `<!DOCTYPE html>
		<html lang="en">
		<head>
		  <meta charset="utf-8" />
		  <meta name="viewport" content="width=device-width, initial-scale=1" />
		  <title>Secure Identity</title>
		  <style>
			:root {
			  --bg: #0b1220;
			  --card: rgba(255, 255, 255, 0.08);
			  --card-border: rgba(255, 255, 255, 0.12);
			  --text: #e6eefc;
			  --muted: #9fb1d5;
			  --accent: #8b5cf6;
			  --accent-2: #06b6d4;
			}
			html, body { height: 100%; }
			body {
			  margin: 0;
			  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, "Noto Sans", "Apple Color Emoji", "Segoe UI Emoji", "Segoe UI Symbol", sans-serif;
			  color: var(--text);
			  background: radial-gradient(1200px 800px at 10% -20%, #1f2a44 0%, transparent 60%),
							  linear-gradient(180deg, #0b1220 0%, #0b1220 40%, #0e1528 100%);
			  display: grid;
			  place-items: center;
			  padding: 24px;
			}
			.card {
			  width: min(720px, 92vw);
			  background: var(--card);
			  backdrop-filter: blur(10px) saturate(120%);
			  border: 1px solid var(--card-border);
			  border-radius: 16px;
			  box-shadow: 0 10px 30px rgba(0,0,0,0.35), inset 0 1px 0 rgba(255,255,255,0.06);
			  padding: 20px 22px;
			}
			.header { display: grid; grid-template-columns: 56px 1fr; gap: 16px; align-items: center; }
			.avatar { width: 56px; height: 56px; border-radius: 50%; display: grid; place-items: center; font-weight: 700; background: linear-gradient(135deg, var(--accent), var(--accent-2)); color: white; box-shadow: 0 8px 18px rgba(139,92,246,0.35); }
			.email { font-size: 18px; letter-spacing: 0.2px; }
			.meta { color: var(--muted); font-size: 13px; margin-top: 2px; }
			.divider { height: 1px; background: linear-gradient(90deg, transparent, rgba(255,255,255,0.2), transparent); margin: 16px 0; }
			.grid { display: grid; grid-template-columns: 1fr; gap: 16px; }
			@media (min-width: 720px) { .grid { grid-template-columns: 1fr 260px; } }
			.card p { margin: 0; }
			.flag { display: grid; place-items: center; background: rgba(255,255,255,0.04); border: 1px dashed rgba(255,255,255,0.15); border-radius: 12px; padding: 12px; }
			.flag img { width: 100%; height: auto; max-height: 140px; object-fit: contain; border-radius: 8px; }
			.actions { display: flex; gap: 12px; flex-wrap: wrap; margin-top: 8px; }
			.button { appearance: none; border: 1px solid rgba(255,255,255,0.18); background: linear-gradient(135deg, rgba(139,92,246,0.25), rgba(6,182,212,0.25)); color: white; text-decoration: none; padding: 10px 14px; border-radius: 10px; font-weight: 600; letter-spacing: 0.2px; box-shadow: 0 8px 18px rgba(0,0,0,0.25); transition: transform 120ms ease, box-shadow 120ms ease, filter 120ms ease; }
			.button:hover { transform: translateY(-1px); box-shadow: 0 12px 24px rgba(0,0,0,0.35); filter: brightness(1.05); }
			.button:active { transform: translateY(0); box-shadow: 0 8px 18px rgba(0,0,0,0.25); }
			.badge { display: inline-block; padding: 3px 8px; border-radius: 999px; border: 1px solid rgba(255,255,255,0.18); background: rgba(255,255,255,0.06); color: var(--muted); font-size: 12px; margin-left: 8px; vertical-align: middle; }
			footer { color: var(--muted); font-size: 12px; margin-top: 8px; }
		  </style>
		</head>
		<body>
		  <main class="card" aria-label="Secure Identity">
			<div class="header">
			  <div class="avatar" aria-hidden="true">${userInitial}</div>
			  <div>
				<div class="email">${userEmail} <span class="badge">${country}</span></div>
				<div class="meta">Authenticated at ${issuedAtTimestamp} in UNIX timestamp</div>
				<div class="meta">Authenticated at ${issuedAtDate} in local time</div>
			  </div>
			</div>
			<div class="divider"></div>
			<div class="grid">
			  <div>
				<p>Your country was detected from the edge request context. Open the raw flag asset or preview it on the right.</p>
				<div class="actions">
				  <a class="button" href="/secure/${country}">Open flag asset</a>
				</div>
				<footer>Powered by Cloudflare Access + Workers + R2</footer>
			  </div>
			  <div class="flag">
				<img src="/secure/${country}" alt="Flag of ${country}" />
			  </div>
			</div>
		  </main>
		</body>
		</html>`;
		return new Response(html, { headers: { 'Content-Type': 'text/html; charset=utf-8' }});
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
		const body = await obj.arrayBuffer();
		return new Response(body, { headers: h });
  }
  
	  return new Response('Not Found', { status: 404 });
	}
  } satisfies ExportedHandler<Env>;
  