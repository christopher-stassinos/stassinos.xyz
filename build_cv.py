"""Rebuild both portfolio PDF downloads from the print-ready CV."""
from pathlib import Path
import shutil
import subprocess

root = Path(__file__).resolve().parent
subprocess.run(["node", "-e", """
const { chromium } = require('@playwright/test');
const { pathToFileURL } = require('node:url');
(async () => {
  const browser = await chromium.launch({executablePath: process.env.CHROMIUM_PATH || undefined});
  try {
    const page = await browser.newPage();
    await page.emulateMedia({media: 'print'});
    await page.goto(pathToFileURL('cv/CV.html').href);
    await page.evaluate(() => document.fonts.ready);
    if (await page.evaluate(() => document.body.offsetHeight > 1056 || !document.images[0].naturalWidth)) {
      throw new Error('Check the CV length and artwork before publishing.');
    }
    await page.pdf({path:'christopher-stassinos-cv.pdf', preferCSSPageSize:true, printBackground:true, tagged:true});
  } finally {
    await browser.close();
  }
})();
"""], cwd=root, check=True)
shutil.copyfile(root / "christopher-stassinos-cv.pdf", root / "assets/christopher-stassinos-cv.pdf")
