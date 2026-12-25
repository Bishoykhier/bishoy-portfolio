# Bishoy Khier — portfolio

A single static page: a WebGL hero that follows the pointer, scroll-driven reveals, and a
project list that leads to the real repositories. No frameworks, no build step, no CDN.

Total weight: **about 160 KB** (one HTML file, one stylesheet, one script, one SVG icon, one
compressed portrait).

## Run it

```bash
python3 -m http.server 8000
```

Then open http://localhost:8000. Opening `index.html` straight from disk works too, except
that the browser blocks the script tag on `file://` in some setups — the server is safer.

## Publish to GitHub Pages

1. Create a repository (or use the existing `portfolio` one) and push these files to the
   branch Pages serves, usually `main`.
2. In **Settings → Pages**, set *Source* to **Deploy from a branch**, branch `main`,
   folder `/ (root)`.
3. The site appears at `https://<username>.github.io/<repo>/`.

There is nothing to build: what is in the folder is what gets served.

## What's in here

| Path | What it is |
| --- | --- |
| `index.html` | The whole page: header, hero, marquee, work list, about, contact, footer |
| `assets/style.css` | All styling. Palette in `:root`, fluid type with `clamp()`, three breakpoints (980, 720, 420) |
| `assets/main.js` | Preloader, the WebGL field, scroll reveals, custom cursor, hover preview, magnetic buttons, hero parallax |
| `assets/favicon.svg` | The icon |
| `assets/bishoy-khier.jpg` | The portrait in the About section: 800x1000, progressive JPEG, all metadata stripped |

## The motion

- **Hero field.** A full-viewport fragment shader: a warped contour field that bends toward the
  pointer and answers scrolling by dimming. Pointer position is smoothed in JS, so the field
  trails the cursor instead of snapping to it.
- **Scroll reveals.** `IntersectionObserver` adds `.is-in`; rows stagger by index. Content is
  visible without JavaScript (the `.reveal` rule only applies when `<html>` has `.js`).
- **Hero parallax.** On scroll the eyebrow, headline, lead and buttons drift at different
  rates and fade as the section leaves.
- **Hover preview.** Project rows raise a small colour card that follows the pointer but stays
  clear of the paragraph text. Desktop pointers only.
- **Cursor.** A dot that tracks exactly and a ring that lags behind, growing over links.
- **Marquee.** A CSS-only stack strip, paused on hover.

## Performance and accessibility

- No fonts, no libraries: four requests, all local. The portrait is 98 KB and lazy-loaded.
- The canvas renders at `devicePixelRatio` capped to 1.6 (1.25 on phones), and skips drawing
  while the tab is hidden.
- `prefers-reduced-motion: reduce` turns off the shader animation, the preloader count, the
  marquee, the cursor and every reveal, and leaves the content in place.
- Keyboard focus is visible, sections are labelled, headings are in order, and the page is
  readable with the script blocked.

## Content

The education, experience, projects and dates come from Bishoy's CV. Everything else comes
from the public repositories at github.com/Bishoykhier. The phone number, email address and
LinkedIn profile are the ones published on that CV — check they are still current before
publishing.

The visual direction is inspired by the motion on resn.co.nz (dark field, large light type,
pointer-driven motion); none of its copy, branding or imagery is used.
