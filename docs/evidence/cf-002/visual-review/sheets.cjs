/* eslint-disable -- builds the approval sheets from the references: node sheets.cjs <repo root> */
const fs = require('fs');
const path = require('path');
const repo = path.resolve(process.argv[2] ?? '.');
const { chromium } = require(path.join(repo, 'node_modules/@playwright/test'));
const refs = path.join(repo, 'apps/web/e2e/baseline/baseline.spec.ts-snapshots');
const out = path.join(repo, 'docs/evidence/cf-002/visual-review');
const all = fs.readdirSync(refs).map((f) => f.replace('-chromium-desktop-win32.png', '')).sort();
const groups = [];
for (const theme of ['dark', 'light', 'high-contrast']) {
  const of = (re) => all.filter((n) => re.test(n));
  const t = theme === 'high-contrast' ? 'high-contrast' : `(?<!high-)${theme}`;
  groups.push(
    [`1-components-${theme}`, of(new RegExp(`^(actions|forms|navigation|button-(focus|hover))-${t}(-|$)`)), 4],
    [`2-overlays-${theme}`, of(new RegExp(`^(tooltip|dialog|dialog-menu|app-workspace-menu|app-organize-dialog)-${t}(-|$)`)), 3],
    [`3-app-desktop-${theme}`, of(new RegExp(`^app-.*-${t}-desktop$`)), 3],
    [`4-app-phone-${theme}`, of(new RegExp(`^app-.*-${t}-phone$`)), 6],
  );
}
(async () => {
  const listed = groups.flatMap((g) => g[1]);
  if (new Set(listed).size !== all.length || listed.length !== all.length)
    throw new Error(`sheets list ${listed.length} of ${all.length} references`);
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1800, height: 600 } });
  for (const [name, files, columns] of groups.sort()) {
    const width = Math.floor((1800 - (columns + 1) * 10) / columns);
    await page.setContent(
      `<body style="margin:0;padding:10px;background:#8a8f98;display:flex;flex-wrap:wrap;gap:10px;align-items:start;font:14px sans-serif">${files
        .map((f) => {
          const data = fs.readFileSync(path.join(refs, `${f}-chromium-desktop-win32.png`)).toString('base64');
          return `<figure style="margin:0;width:${width}px"><figcaption>${f}</figcaption><img style="max-width:100%" src="data:image/png;base64,${data}"></figure>`;
        })
        .join('')}</body>`,
    );
    await page.screenshot({ path: path.join(out, `${name}.jpg`), fullPage: true, type: 'jpeg', quality: 80 });
    console.log(name, files.length);
  }
  await browser.close();
})();
