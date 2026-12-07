/**
 * CostLean AI — Stateless GitHub OAuth Proxy for Sveltia / Decap CMS (/admin/)
 * Zero dependencies · Strict CSRF state verification · Explicit Origin allowlist
 */

function parseCookies(header) {
  const out = {};
  for (const part of (header || '').split(';')) {
    const idx = part.indexOf('=');
    if (idx > 0) out[part.slice(0, idx).trim()] = part.slice(idx + 1).trim();
  }
  return out;
}

function getAllowedOrigins(env) {
  const raw = env.ALLOWED_ORIGINS || 'https://costlean.com';
  return raw.split(',').map((s) => s.trim()).filter(Boolean);
}

function renderPostMessageHtml(payloadObj, allowedOrigins) {
  const safePayload = JSON.stringify(payloadObj).replace(/</g, '\\u003c');
  const safeOrigins = JSON.stringify(allowedOrigins).replace(/</g, '\\u003c');
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"/><title>CMS Authentication</title></head><body><script>
(function() {
  var allowed = ${safeOrigins};
  var data = ${safePayload};
  var msg = data.error
    ? "authorization:github:error:" + JSON.stringify({ message: data.error })
    : "authorization:github:success:" + JSON.stringify({ token: data.token, provider: "github" });
  if (!window.opener) { document.body.textContent = "Authentication complete. You may close this window."; return; }
  function onReply(event) {
    if (allowed.indexOf(event.origin) === -1) return;
    window.removeEventListener("message", onReply, false);
    window.opener.postMessage(msg, event.origin);
    window.close();
  }
  window.addEventListener("message", onReply, false);
  for (var i = 0; i < allowed.length; i++) {
    try { window.opener.postMessage("authorizing:github", allowed[i]); } catch (_e) {}
  }
})();
</script></body></html>`;
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const allowedOrigins = getAllowedOrigins(env);

    if (url.pathname === '/health') {
      return Response.json({ ok: true, service: 'costlean-cms-oauth' });
    }

    if (!env.GITHUB_CLIENT_ID || !env.GITHUB_CLIENT_SECRET) {
      return new Response('Missing GITHUB_CLIENT_ID or GITHUB_CLIENT_SECRET secret.', { status: 500 });
    }

    if (url.pathname === '/auth') {
      const state = crypto.randomUUID();
      const scope = url.searchParams.get('scope') || 'repo,user:email';
      const redirectUri = `${url.origin}/callback`;
      const ghUrl = new URL('https://github.com/login/oauth/authorize');
      ghUrl.searchParams.set('client_id', env.GITHUB_CLIENT_ID);
      ghUrl.searchParams.set('redirect_uri', redirectUri);
      ghUrl.searchParams.set('scope', scope);
      ghUrl.searchParams.set('state', state);

      return new Response(null, {
        status: 302,
        headers: {
          Location: ghUrl.toString(),
          'Set-Cookie': `cms_oauth_state=${state}; HttpOnly; Secure; SameSite=Lax; Path=/callback; Max-Age=600`,
          'Cache-Control': 'no-store',
        },
      });
    }

    if (url.pathname === '/callback') {
      const code = url.searchParams.get('code');
      const state = url.searchParams.get('state');
      const cookies = parseCookies(request.headers.get('Cookie'));
      if (!code || !state || !cookies.cms_oauth_state || state !== cookies.cms_oauth_state) {
        return new Response('Invalid or expired OAuth CSRF state.', { status: 403 });
      }

      const tokenRes = await fetch('https://github.com/login/oauth/access_token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({
          client_id: env.GITHUB_CLIENT_ID,
          client_secret: env.GITHUB_CLIENT_SECRET,
          code,
          redirect_uri: `${url.origin}/callback`,
        }),
      });
      const tokenJson = await tokenRes.json();
      const bodyHtml = tokenJson.access_token
        ? renderPostMessageHtml({ token: tokenJson.access_token }, allowedOrigins)
        : renderPostMessageHtml({ error: tokenJson.error_description || 'OAuth token exchange failed' }, allowedOrigins);

      return new Response(bodyHtml, {
        status: 200,
        headers: {
          'Content-Type': 'text/html; charset=utf-8',
          'Set-Cookie': 'cms_oauth_state=; HttpOnly; Secure; SameSite=Lax; Path=/callback; Max-Age=0',
          'Cache-Control': 'no-store',
        },
      });
    }

    return new Response('Not Found', { status: 404 });
  },
};
