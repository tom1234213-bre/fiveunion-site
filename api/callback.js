// Étape 2 : GitHub renvoie ici. On vérifie le state, on échange le code contre un jeton,
// on contrôle (facultatif) que l'utilisateur fait partie des éditeurs autorisés, puis on transmet au CMS.
import { config, readCookie, sameSecret, popupResponse, STATE_COOKIE } from './_oauth.js';

const CLEAR = { 'Set-Cookie': `${STATE_COOKIE}=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0` };

export async function GET(request) {
  let cfg;
  try { cfg = config(); } catch { return new Response('Relais de connexion non configuré', { status: 500 }); }
  const fail = (message) => popupResponse(cfg.origin, 'error', { message }, CLEAR);

  const params = new URL(request.url).searchParams;
  const code = params.get('code');
  if (params.get('error') || !code) return fail('Connexion annulée');
  if (!sameSecret(params.get('state'), readCookie(request, STATE_COOKIE))) return fail('Requête de connexion invalide ou expirée, réessayez');

  let token;
  try {
    const res = await fetch('https://github.com/login/oauth/access_token', {
      method: 'POST',
      headers: { Accept: 'application/json', 'Content-Type': 'application/json', 'User-Agent': 'fiveunion-cms' },
      body: JSON.stringify({ client_id: cfg.clientId, client_secret: cfg.clientSecret, code, redirect_uri: cfg.redirectUri }),
    });
    const data = await res.json();
    token = data.access_token;
    if (!token) return fail('GitHub a refusé la connexion');
  } catch {
    return fail('GitHub est injoignable, réessayez');
  }

  if (cfg.editeurs.length) {
    try {
      const res = await fetch('https://api.github.com/user', {
        headers: { Authorization: `Bearer ${token}`, Accept: 'application/vnd.github+json', 'User-Agent': 'fiveunion-cms' },
      });
      const user = await res.json();
      if (!user.login || !cfg.editeurs.includes(String(user.login).toLowerCase())) return fail('Ce compte GitHub n’est pas autorisé à modifier le site');
    } catch {
      return fail('Impossible de vérifier le compte GitHub');
    }
  }

  return popupResponse(cfg.origin, 'success', { token, provider: 'github' }, CLEAR);
}
