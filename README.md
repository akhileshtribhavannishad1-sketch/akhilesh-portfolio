# AKHILESH // DEV — Portfolio Website

A production-ready, responsive developer portfolio built with modular **HTML5**, **CSS3**, and **Vanilla JavaScript** featuring a dark cyberpunk HUD aesthetic (`#07090f` / `#0d111a`), glassmorphic surfaces, cyan–violet–magenta neon accents, animated grid/particle background, and a Doomsnight-inspired interactive **3D holographic Developer ID Card**.

## File Structure

- `index.html` — Semantic HTML5 structure, sticky navbar, mobile drawer, hero with interactive ID card, about & education timeline, dynamic section mounts, contact form, footer CTA, case-study modal, and toast notification container.
- `css/styles.css` — Complete CSS design system with custom properties, responsive layouts, chamfered cards, scanline/holographic ID badge styles, modal/drawer animations, and `prefers-reduced-motion` support.
- `js/data.js` — Centralized portfolio data (profile, roles, skills matrix, open-source contributions, projects with full modal case-study data, and credentials).
- `js/main.js` — Vanilla JS controller for rendering, particle network, typing role switcher, 3D ID card tilt, project filter tabs, accessible modal, ScrollSpy navigation, mobile drawer, clipboard copy + toast, and validated contact form with `mailto:` fallback.

## Local Preview

Open `index.html` directly in any browser, or run a quick local static server:

```bash
python3 -m http.server 8000
```

Then visit `http://localhost:8000`.

## Deployment

- **Vercel:** Import this folder/repo on Vercel — zero build step required.
- **GitHub Pages:** Push to a repository and enable Pages from the root branch.
