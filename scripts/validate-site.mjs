import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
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
  const scriptSources=[...html.matchAll(/<script\\b[^>]*src="([^"]+)"[^>]*>/gi)].map(match=>match[1]);
  assert.equal(scriptSources.length,new Set(scriptSources).size,page + ': duplicate script includes');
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
assert.ok(script.includes("$('[data-i18n-alt]')"),'All translated alt attributes must be updated.');
assert.ok(script.includes("$('[data-i18n-placeholder]')"),'All translated placeholders must be updated.');
assert.ok(script.includes("$('[data-i18n-aria-label]')"),'All translated aria-labels must be updated.');
assert.ok(script.includes("$('[data-i18n-title]')"),'All translated titles must be updated.');
assert.ok(script.includes('/api/leads'));
assert.ok(script.includes('wa.me/'));
assert.ok(translations.fr.labelSubject);
assert.ok(translations.fr.productHydraffin.includes('HYDRAFFIN®'));
assert.ok(!/ALCARBON®®/.test([...htmlByPage.values()].join('\\n')));
for(const page of pages) assert.ok(sw.includes(`./${page}`),`Service worker misses ${page}`);
assert.ok(sw.includes('./site-cms.js'),'Service worker must cache site-cms.js');
assert.ok(sw.includes("requestUrl.pathname.startsWith('/api/')"),'Service worker must never cache API responses');
const apiEntrypoints=readdirSync('api',{withFileTypes:true}).filter(item=>item.isFile()&&item.name.endsWith('.js')).map(item=>item.name);
assert.deepEqual(apiEntrypoints,['index.js'],'Vercel must expose one API function to stay within the Hobby function limit.');
for(const path of ['api/index.js','backend/leads.js','backend/site-content.js','backend/admin/content.js','backend/admin/leads.js','backend/admin/document-link.js','backend/requested-document.js','backend/backup.js']) {
  assert.ok(existsSync(path),'Missing consolidated API module: '+path);
}
const apiRouter=await import('../api/index.js');
const requiredApiRoutes=['/api/admin/attachment','/api/admin/backups','/api/admin/content','/api/admin/document-link','/api/admin/document','/api/admin/documents','/api/admin/export','/api/admin/leads','/api/admin/password','/api/admin/restore','/api/admin/upload','/api/auth/login','/api/auth/session','/api/backup','/api/lead-attachment','/api/leads','/api/media','/api/requested-document','/api/site-content'];
assert.equal(Object.keys(apiRouter.API_ROUTES).length,requiredApiRoutes.length,'Unexpected API route count.');
for(const route of requiredApiRoutes) assert.equal(typeof apiRouter.API_ROUTES[route],'function','Missing route handler: '+route);
const rewriteTests=[
  [{url:"/api?path=admin/leads",query:{path:"admin/leads"}}, "/api/admin/leads"],
  [{url:"/api?path=auth/session",query:{path:"auth/session"}}, "/api/auth/session"],
  [{url:"/api?path=site-content",query:{path:"site-content"}}, "/api/site-content"],
  [{url:"/api?path=media",query:{path:"media",pathname:"media/public/test.webp"}}, "/api/media"],
  [{url:"/api?path=lead-attachment",query:{path:"lead-attachment"}}, "/api/lead-attachment"]
];
for(const [request,expected] of rewriteTests) assert.equal(apiRouter.resolveRoutePath(request),expected,'API rewrite did not resolve '+expected);
const adminHtml=readFileSync('admin.html','utf8');
const adminJs=readFileSync('admin.js','utf8');
assert.ok(adminHtml.includes('data-tab="pages"')&&adminHtml.includes('id="pageEditorSelect"')&&adminHtml.includes('id="savePageFieldsButton"'),'Admin page editor UI is missing.');
assert.ok(adminHtml.includes('data-section="leads"')&&adminHtml.includes('id="leadList"'),'Admin leads inbox UI is missing.');
const cmsKeys=[...htmlByPage.values()].flatMap(html=>[...html.matchAll(/data-cms-field="([^"]+)"/g)].map(match=>match[1]));
assert.equal(cmsKeys.length,new Set(cmsKeys).size,'CMS field keys must be unique across public pages.');
const schemaSection=adminJs.slice(adminJs.indexOf('const PAGE_EDITORS'),adminJs.indexOf('async function api'));
const editorKeys=[...schemaSection.matchAll(/\["([a-z][a-z0-9]*(?:\.[a-z][a-z0-9]*){1,3})","/g)].map(match=>match[1]);
for(const key of cmsKeys) assert.ok(editorKeys.includes(key),'Page CMS field has no editor: '+key);
for(const key of editorKeys) assert.ok(cmsKeys.includes(key),'Admin editor has no matching page field: '+key);
assert.ok(sw.includes('Promise.allSettled(IMAGE_FILES.map((url) => cache.add(url)))'),'Image-cache failures must not block service-worker installation.');
assert.ok(!sw.includes('si_consulting_image_01_hq.webp') && !sw.includes('si_consulting_image_12_hq.webp'),'Service worker still references deleted image names.');
assert.ok(![...htmlByPage.values()].some(html=>html.includes('si_consulting_image_01_hq.webp')||html.includes('si_consulting_image_12_hq.webp')),'HTML contains deleted image names.');
const manifest=JSON.parse(readFileSync('manifest.webmanifest','utf8'));
assert.equal(manifest.display,'standalone');
assert.equal(manifest.scope,'./');
assert.ok(manifest.icons.some(icon=>icon.src==='./icon-192.svg'&&icon.sizes==='192x192'));
assert.equal((css.match(/\{/g)||[]).length,(css.match(/\}/g)||[]).length,'CSS braces must balance');

for (const [page, html] of Object.entries(htmlByPage)) {
  for (const language of ['fr','en','de']) assert.ok(html.includes(`data-lang="${language}"`), `${page} is missing the ${language.toUpperCase()} language control.`);
}
for (const language of ['fr','en','de']) {
  assert.ok(translations[language].solIncineratorIntro, 'Incinerator product content is missing for '+language);
  assert.ok(translations[language].incinFormIntro, 'Incinerator request form is missing for '+language);
  assert.ok(translations[language].privacyUseText, 'Privacy server-storage notice is missing for '+language);
}
console.log('Site validation passed: public pages, multilingual content, CMS page editor, 19 API routes behind one Vercel function, admin inbox, local assets, links and PWA cache.');
