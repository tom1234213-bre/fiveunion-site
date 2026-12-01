// Relais de connexion GitHub pour le CMS (protocole des CMS Netlify/Decap/Sveltia).
// Variables d'environnement (à définir dans Vercel, jamais dans le code) :
//   GITHUB_CLIENT_ID      identifiant client de la GitHub App
//   GITHUB_CLIENT_SECRET  secret client de la GitHub App
//   SITE_ORIGIN           origine autorisée du CMS, ex. https://fiveunion-site.vercel.app
//   CMS_EDITEURS          (facultatif) logins GitHub autorisés, séparés par des virgules
import { randomBytes, timingSafeEqual } from 'node:crypto';

export const STATE_COOKIE = '__Host-fu_cms_state';

export function config() {
  const { GITHUB_CLIENT_ID, GITHUB_CLIENT_SECRET, SITE_ORIGIN, CMS_EDITEURS } = process.env;
  if (!GITHUB_CLIENT_ID || !GITHUB_CLIENT_SECRET || !SITE_ORIGIN) throw new Error('Relais de connexion non configuré');
  const origin = new URL(SITE_ORIGIN).origin;
  const editeurs = (CMS_EDITEURS || '').split(',').map((s) => s.trim().toLowerCase()).filter(Boolean);
  return { clientId: GITHUB_CLIENT_ID, clientSecret: GITHUB_CLIENT_SECRET, origin, editeurs, redirectUri: origin + '/api/callback' };
}

export const newState = () => randomBytes(32).toString('hex');

export function readCookie(request, name) {
  const raw = request.headers.get('cookie') || '';
  for (const part of raw.split(';')) {
    const i = part.indexOf('=');
    if (i > 0 && part.slice(0, i).trim() === name) return decodeURIComponent(part.slice(i + 1).trim());
  }
  return null;
}

export function sameSecret(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length || a.length < 32) return false;
  return timingSafeEqual(Buffer.from(a), Buffer.from(b));
}

const SECURITY_HEADERS = {
  'Cache-Control': 'no-store',
  'Referrer-Policy': 'no-referrer',
  'X-Content-Type-Options': 'nosniff',
  'X-Robots-Tag': 'noindex, nofollow',
};

export function redirect(url, extraHeaders = {}) {
  return new Response(null, { status: 302, headers: { Location: url, ...SECURITY_HEADERS, ...extraHeaders } });
}

// Page de retour affichée dans la fenêtre de connexion : transmet le résultat au CMS
// uniquement vers l'origine autorisée, puis se ferme.
export function popupResponse(origin, status, content, extraHeaders = {}) {
  const nonce = randomBytes(16).toString('base64');
  const message = `authorization:github:${status}:${JSON.stringify(content)}`;
  const js = (v) => JSON.stringify(v).replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');
  const html = `<!doctype html><html lang="fr"><head><meta charset="utf-8"><title>Connexion</title></head><body>
<p>${status === 'success' ? 'Connexion réussie, cette fenêtre va se fermer.' : 'La connexion a échoué. Vous pouvez fermer cette fenêtre.'}</p>
<script nonce="${nonce}">
(function () {
  var origin = ${js(origin)}, message = ${js(message)};
  if (!window.opener) return;
  window.addEventListener('message', function onMsg(e) {
    if (e.origin !== origin || e.source !== window.opener || e.data !== 'authorizing:github') return;
    window.removeEventListener('message', onMsg);
    window.opener.postMessage(message, origin);
    setTimeout(function () { window.close(); }, 200);
  });
  window.opener.postMessage('authorizing:github', origin);
})();
</script></body></html>`;
  return new Response(html, {
    status: 200,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Content-Security-Policy': `default-src 'none'; script-src 'nonce-${nonce}'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'`,
      ...SECURITY_HEADERS,
      ...extraHeaders,
    },
  });
}
