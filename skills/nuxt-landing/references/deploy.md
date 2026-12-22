# Publishing to GitHub Pages with an own domain

The `deploy.yml` workflow: on push to `main` it runs `npm run check` in the Playwright container of the version from the lock file,
then publishes `.output/public`. It does not run on a PR, so the first CI check happens at the merge:
run the whole `npm run check` locally before merging.

## In the repository (admin rights needed, the owner has them)

1. Settings → Pages → Source: **GitHub Actions**.
2. Settings → Secrets and variables → Actions → the **Variables** tab (not Secrets!): `SITE_URL` = `https://domain`.
   The workflow reads `vars.SITE_URL`; it does not see a secret and stops with a clear error.
3. Settings → Pages → Custom domain: `domain` → Save.

You are not the owner: WRITE rights are enough for push and PR but not for settings. A personal repository cannot give admin rights to others:
the owner does the settings, or the repository moves to an organization.

## DNS (Cloudflare or any registrar)

- `A` for the root → `185.199.108.153`, `185.199.109.153`, `185.199.110.153`, `185.199.111.153`
- `CNAME` `www` → `<owner>.github.io`
- In Cloudflare the cloud is grey (DNS only), otherwise GitHub does not issue the certificate.

Check: `dig +short domain`, `gh api repos/<owner>/<repo>/pages`.

## After the first publication

- The certificate is issued by itself, usually within an hour (`https_certificate.state: approved`). Stuck → remove Custom domain,
  save, enter it again.
- Then **Enforce HTTPS**. `www` and `http://` redirect by themselves.
- Check: `curl -sI https://domain/`, pages in all languages, `/robots.txt`, `/sitemap_index.xml`, the preview
  (`/images/og/<locale>.jpg`), and the link in Telegram and WhatsApp.
