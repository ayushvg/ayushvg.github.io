# Ayush Vaibhav Gond

[Live portfolio](https://ayushvg.github.io/) · Electronics & Communication Engineering and Railway Engineering

## Update the portfolio

1. Sign in to [Pages CMS](https://app.pagescms.org/) with the repository owner's GitHub account. Choose only ayushvg/ayushvg.github.io and the main branch.
2. Choose the section, edit the fields and save. Each save updates the repository. Wait for GitHub Pages to finish publishing.
3. In Section visibility, turn individual sections on or off. Home always stays visible. New certificates need at least one item before the section appears. For a resume, select a PDF under Resume, then enable it in Section visibility.
4. Use exact repository names for featured or excluded projects. The featured list sets priority. Only eligible public projects appear.
5. Use full HTTPS links. For Education, place the university first and leave the degree field empty for school rows. Use a portrait with the same proportions and light background for the current cutout effect.

**Privacy** — This repository is public, including uploaded files and previous commits. Upload only public versions of certificates and resumes. Visibility switches control the page layout. Avoid secrets, personal IDs, private documents and unpublished drafts.

## Source and preview

GitHub Pages uses Jekyll to render index.html from the JSON files in _data. The root .pages.yml maps those files to the editing dashboard. Adding a field requires both the schema and the template to handle it. You can also edit the JSON directly. With Jekyll installed, run `jekyll serve` in the root and open http://localhost:4000. A plain file server cannot process Liquid templates.

## Editing guide

| File or folder | What to edit |
| --- | --- |
| `index.html` | Liquid template for layout, content and SEO |
| `css/style.css` | Typography, responsive layout, colours and reduced-motion styles |
| `js/main.js` | Mobile menu, navigation and section signals |
| `js/projects.js` | Public GitHub repository sync and project cards |
| `js/railway-yard.js` | Animated railway background and canvas fallback |
| `assets/images/` | Portrait, institution logos and favicon |
| `assets/fonts/` | Local Inter and Space Grotesk fonts and licenses |

Keep section IDs aligned with navigation links. The Home portrait supplies the social preview. The legacy root portrait is retained for old links.

## Project updates

Update the About description in a public repository to change its card. Add the GitHub topic `portfolio-hide` to exclude a repository. The profile README and this website repository are excluded automatically. Cards refresh on load and every five minutes while visible. Refresh also checks immediately. No GitHub token is needed.

## Deployment

GitHub Pages publishes the root of the main branch. Commit new assets together with their references. Keep `robots.txt`, `sitemap.xml` and the Google verification HTML file at the root. After a deployment, check the navigation, project links and animations on desktop and mobile.

The bundled GSAP, ScrollTrigger and Three.js files live alongside the application scripts in `js/`. Keep their notices and the Three.js license when updating dependencies. The railway scene is illustrative.
