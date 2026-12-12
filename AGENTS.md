# Publishing

The GitHub Pages source is the repository root on `main`. Keep CNAME and
.nojekyll in place. Run the smoke tests before pushing an authorized release.
After pushing, check the Pages build for the new commit and separately verify
the public homepage and CV. A successful build alone does not confirm that
www.stassinos.xyz serves the release.

For GitHub-only requests, stop after verification and report any mismatch.
Do not run a separate deployment or modify hosting or DNS.
