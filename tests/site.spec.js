const { test, expect } = require('@playwright/test');
const fs = require('node:fs');
const path = require('node:path');

test('portfolio navigation and audio', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('#sound')).toHaveAttribute('aria-pressed','false');
  await page.locator('#sound').click();
  for (const id of ['work','experience','about','contact','home']) {
    await page.locator('nav [href="#'+id+'"]').click();
    await expect(page.locator('#'+id)).toBeInViewport();
    await expect(page.locator('#sound')).toHaveAttribute('aria-pressed','true');
  }
  await page.locator('#sound').click();
});

test('mobile menu and responsive layout', async ({page}) => {
  for(const width of [390,320]){
    await page.setViewportSize({width,height:844});
    await page.goto('/');
    await page.locator('#toggle').click();
    await page.locator('nav [href="#about"]').click();
    await expect(page.locator('#about')).toBeInViewport();
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(width);
  }
});

test('projects, filters, images and case studies', async ({page}) => {
  await page.goto('/#/trajectory');
  await expect(page.locator('#work')).toBeInViewport();
  for (const [filter,count] of [['security',4],['systems',5],['all',9]]) {
    await page.locator('[data-filter="'+filter+'"]').click();
    const cards = page.locator('.projects a:visible');
    await expect(cards).toHaveCount(count);
    if(filter!=='all')continue;
    for (const card of await cards.all()) {
      const title = await card.locator('h3').textContent();
      await card.click();
      await expect(page.locator('dialog h2')).toHaveText(title);
      await page.locator('img').evaluateAll(imgs=>Promise.all(imgs.map(img=>img.decode())));
      await page.keyboard.press('Escape');
      await expect(page.locator('dialog')).toBeHidden();
    }
  }
});

test('legacy URLs, job history and credentials', async ({page}) => {
  await page.goto('/#/trajectory/siem-home-lab');
  await expect(page.locator('dialog')).toContainText('Wazuh');
  await page.goto('/#/bot');
  await expect(page.locator('#experience')).toBeInViewport();
  await expect(page.locator('.roles details')).toHaveCount(4);
  await expect(page.locator('.roles')).toContainText('724IT');
  await page.goto('/#/memory');
  await expect(page.locator('#about')).toBeInViewport();
  await expect(page.locator('#about')).toContainText('6 years');
  await expect(page.locator('.facts').first().locator('li')).toHaveCount(4);
});

test('both download buttons and original PDF link serve the current CV',async ({page})=>{
  await page.goto('/');
  const pdf=fs.readFileSync(path.join(__dirname,'..','christopher-stassinos-cv.pdf'));
  expect((await page.request.get('/assets/christopher-stassinos-cv.pdf').then(r=>r.body())).equals(pdf)).toBe(true);
  await expect(page.locator('[download]')).toHaveCount(2);
  for(const link of await page.locator('[download]').all()){
    const [file]=await Promise.all([page.waitForEvent('download'),link.click()]);
    expect(fs.readFileSync(await file.path()).equals(pdf)).toBe(true);
  }
});

test('the dice cycle through six models and respect reduced motion',async ({page})=>{
  await page.goto('/');
  await expect(page.locator('#motion')).toHaveAttribute('aria-label','Play rotation');
  for (const name of ['Three rings','Orbital weave','Smiley','RAM sticks','French pit bull','Trefoil knot']){
    await page.locator('#change').click();
    await expect(page.locator('#shape-name')).toHaveText(name);
  }
  await page.locator('#motion').click();
  await expect(page.locator('#motion')).toHaveAttribute('aria-label','Pause rotation');
});

test('switching styles keeps dark mode, layout and scroll position', async ({page}) => {
  const geometry = () => page.evaluate(async () => {
    await document.fonts.ready;
    const rects = [...document.querySelectorAll(
      'header,nav,#theme,#style-switch,h1,.actions a,figure,#object,#change,.rail,.section,.projects a,.print,#contact'
    )].map(el => {
      const {x,y,width,height}=el.getBoundingClientRect();
      return [x,y,width,height];
    });
    return [scrollY,document.documentElement.scrollHeight,...rects];
  });
  for(const width of [1440,390]){
    await page.setViewportSize({width,height:844});
    await page.goto('/?style=classic');
    const root=page.locator('html');
    const toggle=page.locator('#style-switch');
    if(await root.getAttribute('data-theme')!=='dark') await page.locator('#theme').click();
    await page.locator('#work').evaluate(el=>el.scrollIntoView({behavior:'instant'}));
    await expect(toggle).toHaveAccessibleName('Switch to Vice style');
    const before=await geometry();
    await toggle.click();
    await expect(root).toHaveAttribute('data-style','vice');
    await expect(root).toHaveAttribute('data-theme','dark');
    expect(await geometry()).toEqual(before);
    await page.locator('img').evaluateAll(imgs=>Promise.all(imgs.map(img=>img.decode())));
    await expect(page.locator('#shape-name')).toHaveText('Smiley with sunglasses');
    await expect(toggle).toHaveAccessibleName('Switch to Classic style');
    await expect(page.locator('.projects img[src^="assets/folio/vice/"]')).toHaveCount(9);
    await page.reload();
    await expect(root).toHaveAttribute('data-style','vice');
    await expect(root).toHaveAttribute('data-theme','dark');
    await toggle.click();
    await expect(root).toHaveAttribute('data-style','classic');
    await expect(root).toHaveAttribute('data-theme','dark');
  }
});

test('saved Pixel preferences and old preview links open Vice', async ({page})=>{
  await page.goto('/');
  await page.evaluate(()=>{localStorage.csStyle='pixel';localStorage.csTheme='dark'});
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-style','vice');
  await expect(page.locator('html')).toHaveAttribute('data-theme','dark');
  expect(await page.evaluate(()=>localStorage.csStyle)).toBe('vice');
  await page.locator('#style-switch').click();
  await expect(page.locator('html')).toHaveAttribute('data-style','classic');
  await page.goto('/?style=pixel#work');
  await expect(page.locator('html')).toHaveAttribute('data-style','vice');
  await expect(page.locator('#work')).toBeInViewport();
  await page.locator('#style-switch').click();
  await expect(page).toHaveURL(/\/#work$/);
});
