# BMW M3 Heritage & Evolution

An interactive two-page web showcase celebrating four decades of BMW M3 performance across six generations (`E30`, `E36`, `E46`, `E92`, `F80`, and `G80`). Built as a static site with HTML5 Canvas scroll-driven frame animations, hover-activated timeline videos, and an interactive telemetry comparison matrix.

## Pages & Features

### 1. Generations Showroom (`index.html`)
- **Scroll-Driven 3D Canvas Animations:** Smooth linear-interpolated (LERP) HTML5 Canvas rendering across 801 WebP frames (`frames/<gen>/frame_XXX.webp`) with speculative frame chunk preloading.
- **Six Generation Zones:** Dedicated sections for `E30`, `E36`, `E46`, `E92`, `F80`, and `G80` with animated specification counters and glassmorphic HUD overlays.
- **The Heritage Gap (`#comparison`):** Interactive side-by-side comparison matrix allowing you to compare any two M3 generations across Horsepower, Torque, 0–60 MPH, and Curb Weight.
- **Sidebar Stepper Navigation:** Fixed section indicator dots on desktop viewports.

### 2. Heritage Archive (`legend.html`)
- **Racing Pedigree Showcase:** Editorial mosaic highlighting BMW M3 motorsport history.
- **Development Milestones Timeline:** Alternating 6-generation timeline (`1986`–`2020`) with a scroll-driven glowing progress spine and image-to-video hover previews (`M3_<GEN>_Animation.mp4`), lazy-preloaded via `IntersectionObserver`.
- **Technical Evolution:** Animated engine benchmark cards for the `E46 S54` (343 HP), `E92 S65` (420 HP), and `G80 S58` (510 HP).

## Generations Covered

| Generation | Era | Power | Torque | 0–60 / 0–100 | Curb Weight | WebP Frames |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **BMW M3 E30** | 1986 – 1991 | 200 BHP | 177 LB-FT | 6.7s | 1200 KG | 119 |
| **BMW M3 E36** | 1992 – 1999 | 321 BHP | 258 LB-FT | 5.5s | 1460 KG | 120 |
| **BMW M3 E46** | 2000 – 2006 | 343 BHP | 269 LB-FT | 4.8s | 1495 KG | 119 |
| **BMW M3 E92** | 2007 – 2013 | 420 BHP | 295 LB-FT | 4.4s | 1655 KG | 143 |
| **BMW M3 F80** | 2014 – 2018 | 431 BHP | 406 LB-FT | 4.1s | 1595 KG | 120 |
| **BMW M3 G80** | 2020 – PRESENT | 510 BHP | 479 LB-FT | 3.4s | 1730 KG | 180 |

## Tech Stack

- **HTML5 & CSS3** (`index.html`, `legend.html`, `styles.css`)
- **Tailwind CSS** (CDN)
- **Vanilla JavaScript** (`app.js`) using HTML5 `<canvas>`, `requestAnimationFrame`, and `IntersectionObserver`
- **Cloudflare Workers Static Assets** (`wrangler.toml`, `.assetsignore`)

## Project Structure

```text
├── index.html               # Generations showroom & comparison matrix
├── legend.html              # Heritage narrative & milestone timeline
├── app.js                   # Canvas LERP engine, frame preloader, & comparison logic
├── styles.css               # Design tokens & custom layout styles
├── wrangler.toml            # Cloudflare Workers static assets configuration
├── .assetsignore            # Files excluded from Cloudflare static asset uploads
├── bmw_m_logo.png           # Navbar & footer brand logo
├── M3_<GEN>.jpeg            # Static car imagery per generation
├── M3_<GEN>_Animation.mp4   # Milestone hover animations
└── frames/
    ├── e30/                 # 119 WebP frames
    ├── e36/                 # 120 WebP frames
    ├── e46/                 # 119 WebP frames
    ├── e92/                 # 143 WebP frames
    ├── f80/                 # 120 WebP frames
    └── g80/                 # 180 WebP frames
```

## Running Locally

Because this is a pure static site with no build step required, clone the repository and serve it with any local HTTP server:

```bash
git clone https://github.com/soumik2007/BMW-M3.git
cd BMW-M3
python -m http.server 8000
```

Then open `http://localhost:8000` in your browser.

## Deployment (Cloudflare)

The repository includes `wrangler.toml` configured to serve the root directory (`./`) as static assets, and `.assetsignore` to exclude non-web files from uploads:

```bash
npx wrangler deploy
```

## Credits

Created by **Soumik De**, pair-programmed with Antigravity AI.
