# Kraiom

Independent game studio. We make games because we love making games.

## Develop

Requires Node.js 20.19+ or 22.12+.

```sh
npm install
npm run dev
```

## Deploy

```sh
npm run build
```

The GitHub Actions workflow deploys `dist/` on pushes to `src`. In repository Settings → Pages, set the source to **GitHub Actions** and configure the custom domain `kraiom.com`. The site is static; no server runtime or API is required. The canonical URL, sitemap, and social metadata assume `kraiom.com` remains the production domain.

The 3D whale uses Three.js and is generated in code; the SVG illustration is the accessible fallback when WebGL is unavailable or reduced motion is requested. `public/llms.txt` describes the site for language-model crawlers.
