#!/usr/bin/env node
/**
 * Builds the appfide.github.io landing page: a list of Appfide's public repositories (from the
 * GitHub API, so it stays current), plus /.well-known/security.txt (RFC 9116) with an Expires
 * date renewed on every build.
 *
 *   GH_TOKEN=... node scripts/build.mjs [outDir]   (default: _site)
 */
import { mkdir, writeFile, cp } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.resolve(ROOT, process.argv[2] || '_site');
const ORG = 'appfide';
const SITE = `https://${ORG}.github.io/`;

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const httpsOnly = (u) => (/^https:\/\/[^\s"'<>]+$/.test(u || '') ? u : '');

async function repos() {
  const headers = { accept: 'application/vnd.github+json', 'user-agent': `${ORG}.github.io build` };
  if (process.env.GH_TOKEN) headers.authorization = `Bearer ${process.env.GH_TOKEN}`;
  const res = await fetch(`https://api.github.com/orgs/${ORG}/repos?type=public&per_page=100&sort=pushed`, { headers });
  if (!res.ok) throw new Error(`GitHub API: HTTP ${res.status}`);
  return (await res.json())
    .filter((r) => !r.private && !r.fork && !r.archived && r.name !== `${ORG}.github.io`)
    .sort((a, b) => b.stargazers_count - a.stargazers_count || Date.parse(b.pushed_at) - Date.parse(a.pushed_at));
}

const list = await repos();
const items = list.map((r) => {
  const home = httpsOnly(r.homepage);
  return `      <li>
        <h3>${esc(r.name)}</h3>
        ${r.description ? `<p>${esc(r.description)}</p>` : ''}
        <p class="links">${home ? `<a href="${esc(home)}">Website</a>` : ''}<a href="${esc(r.html_url)}">Source code</a></p>
      </li>`;
}).join('\n');

const now = new Date();
await mkdir(path.join(OUT, '.well-known'), { recursive: true });
await cp(path.join(ROOT, 'site'), OUT, { recursive: true });
await writeFile(path.join(OUT, 'index.html'), `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'self'; img-src 'self'; base-uri 'none'; form-action 'none'; upgrade-insecure-requests">
  <meta name="referrer" content="strict-origin-when-cross-origin">
  <title>Appfide on GitHub · open-source projects</title>
  <meta name="description" content="Open-source projects by Appfide Private Limited, an app studio from India that builds mobile apps, AI products and open-source software.">
  <link rel="canonical" href="${SITE}">
  <link rel="stylesheet" href="style.css">
</head>
<body>
  <main>
    <h1>Appfide on GitHub</h1>
    <p class="lead">Open-source projects by <a href="https://appfide.com">Appfide Private Limited</a>, an app studio from India that builds mobile apps, AI products and open-source software.</p>
    <h2>Projects</h2>
    <ul class="projects">
${items}
    </ul>
    <h2>Security</h2>
    <p>Found a security problem in one of our projects? Please report it privately through the project’s <em>Security</em> tab on GitHub, or email <a href="mailto:code@appfide.com">code@appfide.com</a>. See <a href=".well-known/security.txt">security.txt</a>.</p>
    <footer>
      <p>© ${now.getUTCFullYear()} Appfide Private Limited · <a href="https://github.com/${ORG}">github.com/${ORG}</a> · This page has no cookies, scripts or tracking.</p>
    </footer>
  </main>
</body>
</html>
`);
const expires = new Date(now.getTime() + 180 * 86400000).toISOString().replace(/\.\d{3}Z$/, 'Z');
await writeFile(path.join(OUT, '.well-known', 'security.txt'), `# Security contact for Appfide Private Limited projects hosted at ${SITE}
# Each project's own policy is in its repository (Security tab). Renewed every month.
Contact: mailto:code@appfide.com
Expires: ${expires}
Preferred-Languages: en
Canonical: ${SITE}.well-known/security.txt
Policy: https://github.com/${ORG}/${ORG}.github.io/blob/main/SECURITY.md
`);
await writeFile(path.join(OUT, 'robots.txt'), `User-agent: *\nAllow: /\n`);
console.log(`Built ${SITE}: ${list.length} projects → ${path.relative(ROOT, OUT)}`);
