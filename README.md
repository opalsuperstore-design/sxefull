# Reels Showcase (Lightweight Vercel Static Clone)

A zero-build, lightweight static clone of the Blogger Reels Grid UI, stripped of Blogger XML overhead, external icon font dependencies, and third-party ad/popunder scripts. Ready for GitHub and Vercel (`*.vercel.app` or a custom domain).

## Project Structure

- `index.html` — Semantic HTML5 shell with Open Graph tags and preconnect hints
- `styles.css` — Minimal dark-theme Reels grid & animation styles (only used rules)
- `config.js` — Card data, destination URLs, 3-second redirect setting, and refresh rotation toggle
- `app.js` — Safe DOM rendering (`DocumentFragment`), refresh top-card rotation, `IntersectionObserver` lazy loading, inline SVGs
- `vercel.json` — Clean URLs and HTTP caching/security headers
- `robots.txt` — Standard crawler permissions
- `favicon.svg` — Lightweight vector favicon

## Local Preview

```powershell
cd vercel-reels-clone
py -m http.server 4173
```

Open `http://localhost:4173` in your browser.

## Deploy to GitHub & Vercel

1. Push the contents of `vercel-reels-clone/` to a GitHub repository.
2. Import the repository at [vercel.com/new](https://vercel.com/new).
3. Leave **Framework Preset** as `Other` and **Build Command** empty.
4. Deploy.

## Facebook & Instagram Link Compliance Notes

No code can guarantee a URL will never be blocked on Facebook or Instagram, and crawler-cloaking should never be used. To minimize legitimate risk of automated flags:
- Keep third-party popunder/ad scripts removed.
- Keep `autoRedirectSeconds: 0` in `config.js` so visitors are not auto-redirected without clicking.
- Link to real, policy-compliant destinations in `config.js` that match your Open Graph metadata (`og:title`, `og:description`, `og:image`).
- Connect a clean custom domain on Vercel rather than relying solely on shared `*.vercel.app` subdomains.
