# CostLean CMS GitHub OAuth Worker (`cloudflare-oauth-worker`)

Stateless, zero-dependency Cloudflare Worker that handles GitHub OAuth authentication for the static **Sveltia CMS** editorial studio hosted at `https://costlean.com/admin/`.

## Security Design

- **Zero Client Secrets in Frontend**: `GITHUB_CLIENT_SECRET` resides exclusively in Cloudflare Worker encrypted secrets.
- **CSRF State Cookie Verification**: `/auth` binds a single-use `crypto.randomUUID()` token in an `HttpOnly; Secure; SameSite=Lax` cookie (`Max-Age=600`) and rejects mismatched or replayed `/callback` requests with `HTTP 403`.
- **Strict `postMessage` Origin Allowlist**: `/callback` verifies `event.origin` against `ALLOWED_ORIGINS` (`https://costlean.com`) before transmitting the GitHub access token. Wildcard (`*`) `postMessage` target origins are strictly prohibited.

## 3-Step Production Deployment

### Step 1: Register a GitHub OAuth App

1. Open **GitHub Settings -> Developer settings -> OAuth Apps -> New OAuth App**.
2. Set **Application name** to `CostLean Editorial CMS`.
3. Set **Homepage URL** to `https://costlean.com/admin/`.
4. Set **Authorization callback URL** to `https://costlean-cms-oauth.<your-subdomain>.workers.dev/callback`.
5. Copy the **Client ID** and generate a **Client Secret**.

### Step 2: Configure Secrets & Deploy the Worker

```bash
cd cloudflare-oauth-worker
npx wrangler secret put GITHUB_CLIENT_ID
npx wrangler secret put GITHUB_CLIENT_SECRET
npx wrangler deploy
```

Verify health endpoint:

```bash
curl https://costlean-cms-oauth.<your-subdomain>.workers.dev/health
```

### Step 3: Bind `base_url` in `public/admin/config.yml`

Ensure `backend.base_url` in `public/admin/config.yml` matches your deployed Worker URL:

```yaml
backend:
  name: github
  repo: pinkandy77/costlean-web
  branch: main
  base_url: https://costlean-cms-oauth.<your-subdomain>.workers.dev
  auth_endpoint: auth
```

Commit and push to `main`. Authorized GitHub collaborators can now sign in at `https://costlean.com/admin/` to draft bilingual articles, upload images to `public/images/blog/`, and open editorial Pull Requests automatically verified by `npm run prebuild`.
