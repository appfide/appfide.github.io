# appfide.github.io

The landing page for [Appfide Private Limited](https://appfide.com) on GitHub Pages: <https://appfide.github.io/>.

- `scripts/build.mjs` lists the organisation's public repositories (from the GitHub API, so new projects appear
  automatically) and writes `/.well-known/security.txt` (RFC 9116).
- `.github/workflows/deploy.yml` builds and deploys on every push, on the 1st of every month (which renews
  security.txt), and on demand.
- No dependencies, no scripts on the page, no cookies, no tracking. Strict Content-Security-Policy.

Build locally: `node scripts/build.mjs` (writes `_site/`). Licensed under the [MIT License](LICENSE).
Security: see [SECURITY.md](SECURITY.md).
