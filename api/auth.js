// Étape 1 : redirige vers GitHub avec un jeton anti-falsification (state) stocké en cookie sécurisé.
import { config, newState, redirect, popupResponse, STATE_COOKIE } from './_oauth.js';

export async function GET(request) {
  let cfg;
  try { cfg = config(); } catch { return new Response('Relais de connexion non configuré', { status: 500 }); }
  const provider = new URL(request.url).searchParams.get('provider');
  if (provider !== 'github') return popupResponse(cfg.origin, 'error', { message: 'Fournisseur non pris en charge' });

  const state = newState();
  const url = new URL('https://github.com/login/oauth/authorize');
  url.searchParams.set('client_id', cfg.clientId);
  url.searchParams.set('redirect_uri', cfg.redirectUri);
  url.searchParams.set('state', state);
  url.searchParams.set('allow_signup', 'false');
  return redirect(url.toString(), {
    'Set-Cookie': `${STATE_COOKIE}=${state}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=600`,
  });
}
