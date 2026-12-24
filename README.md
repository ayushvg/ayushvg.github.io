# Ayush Vaibhav Gond

[Live portfolio](https://ayushvg.github.io/) · Electronics & Communication Engineering and Railway Engineering

## Preview locally

Run `python -m http.server 8000` in the repository root, then open [localhost:8000](http://localhost:8000/). No package installation or build step is required. The project list needs internet access.

## Editing guide

| File or folder | What to edit |
| --- | --- |
| `index.html` | Section content, navigation, links, SEO and profile metadata |
| `css/style.css` | Typography, responsive layout, colours and reduced-motion styles |
| `js/main.js` | Mobile menu, navigation and section signals |
| `js/projects.js` | Public GitHub repository sync and project cards |
| `js/railway-yard.js` | Animated railway background and canvas fallback |
| `assets/images/` | Portrait, institution logos and favicon |
| `assets/fonts/` | Local Inter and Space Grotesk fonts and licenses |

Keep section IDs aligned with navigation links. The portrait at the root preserves the existing social preview URL. Update it together with `assets/images/portrait.webp` when replacing the photo.

## Project updates

Update the About description in a public repository to change its card. Add the GitHub topic `portfolio-hide` to exclude a repository. The profile README and this website repository are excluded automatically. Cards refresh on load and every five minutes while visible. Refresh also checks immediately. No GitHub token is needed.

## Deployment

GitHub Pages publishes the root of the main branch. Commit new assets together with their references. Keep `robots.txt`, `sitemap.xml` and the Google verification HTML file at the root. After a deployment, check the navigation, project links and animations on desktop and mobile.

The bundled GSAP, ScrollTrigger and Three.js files live alongside the application scripts in `js/`. Keep their notices and the Three.js license when updating dependencies. The railway scene is illustrative.
