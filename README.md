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

The whale uses the original artwork in `art/original.svg` and the original Nexa webfont. Three.js renders the padded mesh on demand; the page shows a shaded WebP if WebGL is unavailable. Drag to turn, press to squeeze, or use the arrow keys and Space with keyboard focus.

The finished assets are checked in. To regenerate them, run `python tools/plush.py` in a Python environment with CairoSVG, NumPy, Pillow, SciPy and scikit-image.
