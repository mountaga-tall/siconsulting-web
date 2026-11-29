import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import vm from 'node:vm';

const pages = [
  'index.html','solutions.html','fiches-techniques.html','expertise.html','contact.html',
  'actualites.html','mentions-legales.html','confidentialite.html'
];
const assets = [
  'style.css','script.js','translations.js','manifest.webmanifest','service-worker.js','site-cms.js','admin.html','admin.js','admin.css','admin-guide.html','package.json','vercel.json','robots.txt','sitemap.xml',
  'icon.svg','icon-192.svg','icon-512.svg','offline.html','logo.jpg',
  'images/charbon actif.webp','images/charbon actif coque.webp','images/recuperation or.webp',
  'images/traitement eau.webp','images/filtration.webp','images/reactivation.webp',
  'images/purification liquide.webp','images/donau-carbon-brand.webp',
  'images/sirexe_2026_photo_01_max_quality.webp','images/sirexe_2026_photo_02_max_quality.webp',
  'images/sirexe_2026_photo_03_max_quality.webp','images/sirexe_2026_photo_04_max_quality.webp'
];
for (const path of [...pages,...assets]) assert.ok(existsSync(path),`Required site file is missing: ${path}`);

const htmlByPage = new Map(pages.map((path)=>[path,readFileSync(path,'utf8')]));
const css=readFileSync('style.css','utf8');
const script=readFileSync('script.js','utf8');
const translationSource=readFileSync('translations.js','utf8');
const sw=readFileSync('service-worker.js','utf8');
const context={window:{}};
vm.runInNewContext(translationSource,context);
const translations=context.window.SI_TRANSLATIONS;
assert.ok(translations,'Translation dictionary is unavailable.');
const languages=['fr','en','de'];
for(const language of languages) assert.ok(translations[language],`Missing language dictionary: ${language}`);

for(const [page,html] of htmlByPage){
  assert.match(html,/^<!doctype html>/i,`${page}: missing doctype`);
  assert.match(html,/<\/body>\s*<\/html>\s*$/i,`${page}: document is not closed`);
  for(const required of ['id="main-content"','href="manifest.webmanifest"','href="icon-192.svg"','src="icon-192.svg"','src="translations.js"','src="script.js"','data-lang="fr"','id="themeToggle"','id="menuToggle"']){
    assert.ok(html.includes(required),`${page}: missing ${required}`);
  }
  const ids=[...html.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);
  assert.equal(ids.length,new Set(ids).size,`${page}: duplicate IDs`);
  const keys=[
    ...[...html.matchAll(/data-i18n="([^"]+)"/g)].map(m=>m[1]),
    ...[...html.matchAll(/data-i18n-placeholder="([^"]+)"/g)].map(m=>m[1]),
    ...[...html.matchAll(/data-i18n-alt="([^"]+)"/g)].map(m=>m[1])
  ];
  for(const language of languages) for(const key of new Set(keys)){
    assert.ok(Object.hasOwn(translations[language],key),`${page}: missing ${language} translation for ${key}`);
  }
}

for(const [page,html] of htmlByPage){
  for(const m of html.matchAll(/(?:href|src)="([^"]+)"/g)){
    const href=m[1];
    if(/^(https?:|mailto:|tel:|data:|javascript:|#)/i.test(href)) continue;
    const [pathPart,hash]=href.split('#');
    const path=decodeURIComponent(pathPart.split('?')[0]).replace(/^\.\//,'');
    if(path.endsWith('.html')){
      assert.ok(existsSync(path),`${page}: broken local page link ${href}`);
      if(hash && htmlByPage.has(path)) assert.ok(htmlByPage.get(path).includes(`id="${hash}"`),`${page}: broken anchor ${href}`);
    }else if(path) assert.ok(existsSync(path),`${page}: missing local asset ${href}`);
  }
}
for(const [page,html] of htmlByPage){
  assert.match(html,/data-page=/,`${page}: missing page identifier`);
  assert.match(html,/<meta name="description"/,`${page}: missing meta description`);
  assert.match(html,/<title>/,`${page}: missing title`);
}
assert.equal(translations.fr.waterTitle,'HYDRAFFIN®','French water brand must be HYDRAFFIN®.');
assert.ok(translations.fr.labelSubject,'French enquiry subject label is required.');
assert.ok(translations.fr.productHydraffin.includes('HYDRAFFIN®'),'French form option must use the correct brand spelling.');
assert.equal(translations.en.waterTitle,'HYDRAFFIN®','English water brand must be HYDRAFFIN®.');
assert.equal(translations.de.waterTitle,'HYDRAFFIN®','German water brand must be HYDRAFFIN®.');
assert.ok(translations.fr.optionHydrafin.includes('HYDRAFFIN®'));
assert.ok(script.includes("news:'navNews'"));
assert.ok(script.includes("data-i18n-alt"));
assert.ok(script.includes('/api/leads'));
assert.ok(script.includes('wa.me/'));
assert.ok(translations.fr.labelSubject);
assert.ok(translations.fr.productHydraffin.includes('HYDRAFFIN®'));
assert.ok(!/ALCARBON®®/.test([...htmlByPage.values()].join('\\n')));
for(const page of pages) assert.ok(sw.includes(`./${page}`),`Service worker misses ${page}`);
assert.ok(sw.includes('./site-cms.js'),'Service worker must cache site-cms.js');
assert.ok(sw.includes("requestUrl.pathname.startsWith('/api/')"),'Service worker must never cache API responses');
assert.ok(existsSync('api/leads.js') && existsSync('api/admin/content.js') && existsSync('api/admin/document-link.js') && existsSync('api/requested-document.js'),'Vercel API routes are missing.');
assert.ok(existsSync('api/admin/leads.js') && existsSync('api/admin/documents.js') && existsSync('api/backup.js'),'Admin storage routes are missing.');
assert.ok(sw.includes('Promise.allSettled(IMAGE_FILES.map((url) => cache.add(url)))'),'Image-cache failures must not block service-worker installation.');
assert.ok(!sw.includes('si_consulting_image_01_hq.webp') && !sw.includes('si_consulting_image_12_hq.webp'),'Service worker still references deleted image names.');
assert.ok(![...htmlByPage.values()].some(html=>html.includes('si_consulting_image_01_hq.webp')||html.includes('si_consulting_image_12_hq.webp')),'HTML contains deleted image names.');
const manifest=JSON.parse(readFileSync('manifest.webmanifest','utf8'));
assert.equal(manifest.display,'standalone');
assert.equal(manifest.scope,'./');
assert.ok(manifest.icons.some(icon=>icon.src==='./icon-192.svg'&&icon.sizes==='192x192'));
assert.equal((css.match(/\{/g)||[]).length,(css.match(/\}/g)||[]).length,'CSS braces must balance');
console.log('Site validation passed: 8 pages, FR/EN/DE, local assets, links, SIREXE photos, brand names, contact form and PWA cache.');
