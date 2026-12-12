# stassinos.xyz

Christopher Stassinos — cybersecurity and enterprise IT.

[Portfolio](https://www.stassinos.xyz/) · [CV](https://www.stassinos.xyz/christopher-stassinos-cv.pdf)

GitHub Pages publishes the repository root from `main`. Keep the custom domain in
`CNAME` and preserve `.nojekyll`. There is no build step for the site.

## Editing

- `index.html` contains navigation, the profile, project cards and experience.
- `assets/folio/app.js` contains the project details, legacy URL mapping and interface.
- `assets/folio/sculpture.js` renders the six interactive ASCII models.
- `assets/folio/style.css` contains the responsive layout and themes.
- `cv/CV.html` is the print source. Run `python build_cv.py` to regenerate the root and assets PDF downloads. Review the rendered page before publishing.
- When changing a versioned script or stylesheet, update its query string in the HTML to the first 12 characters of its SHA-256 digest.

## Local verification

Run `npm ci` and `npx playwright install chromium`, or set `CHROMIUM_PATH` to an
existing Chromium executable after installing dependencies. Run `npm test` for the
browser checks. For a local preview run `python -m http.server 4173 --bind 127.0.0.1`.

After pushing a release, verify the Pages build and the live homepage and CV.
