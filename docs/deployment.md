# Deployment

## GitHub Pages
1. Push repo to GitHub.
2. Settings → Pages → Source: `main` branch, `/root`.
3. Ensure `.nojekyll` exists (already present).
4. Site: `https://<user>.github.io/<repo>/`

## Cloudflare Pages (recommended)
1. Cloudflare Dashboard → Pages → Create project → Connect to Git.
2. Build command: *(none)*
3. Output directory: `/`
4. Deploy.

## Required files in repo
- `libs/fflate.min.js` — copy from https://cdn.jsdelivr.net/npm/fflate@0.8.2/umd/index.js
- `shell/base.apk` — your 2.8 MB shell
- `shell/shell-meta.json`

## CORS
`base.apk` is fetched same-origin (`./shell/base.apk`). No CORS setup needed.

## Updating the shell
Replace `shell/base.apk`, update `shell/shell-meta.json`, bump `shellVersion`.
