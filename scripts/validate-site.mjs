import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import vm from 'node:vm';

const pages = [
  'accueil.html','produits.html','incinerateur.html','entreprise.html','documentation.html','coordonnees.html',
  'actualites.html','mentions-legales.html','confidentialite.html'
];
const assets = [
  'style.css','script.js','translations.js','manifest.webmanifest','service-worker.js','site-cms.js','index.html','administration.html','admin.js','admin.css','admin-guide.html','package.json','vercel.json','robots.txt','sitemap.xml',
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
const expectedPrimaryNav=[
  ["home","navHome"],["products","navProducts"],["incinerator","navIncinerator"],
  ["enterprise","navEnterprise"],["documentation","navDocumentation"],
  ["administration","navAdministration"],["coordinates","navCoordinates"]
];
for(const [page,html] of htmlByPage){
  const nav=html.match(/<nav class="main-nav" id="mainNav"[^>]*>([\s\S]*?)<\/nav>/);
  assert.ok(nav, page+": main navigation is missing");
  const items=[...nav[1].matchAll(/data-nav="([^"]+)" data-i18n="([^"]+)"/g)].map(m=>[m[1],m[2]]);
  assert.deepEqual(items,expectedPrimaryNav,page+": primary navigation must contain exactly the seven requested pages in order");
  for(const [,key] of expectedPrimaryNav) for(const language of languages) assert.ok(translations[language][key],page+": missing translated nav key "+key+" for "+language);
}


for(const [page,html] of htmlByPage){
  assert.match(html,/^<!doctype html>/i,`${page}: missing doctype`);
  assert.match(html,/<\/body>\s*<\/html>\s*$/i,`${page}: document is not closed`);
  for(const required of ['id="main-content"','href="manifest.webmanifest"','href="icon-192.svg"','src="icon-192.svg"','src="translations.js"','src="script.js"','data-lang="fr"','id="themeToggle"','id="menuToggle"']){
    assert.ok(html.includes(required),`${page}: missing ${required}`);
  }
  const scriptSources=[...html.matchAll(/<script\b[^>]*src="([^"]+)"[^>]*>/gi)].map(match=>match[1]);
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


assert.ok(!existsSync("solutions.html")&&!existsSync("fiches-techniques.html")&&!existsSync("expertise.html")&&!existsSync("contact.html")&&!existsSync("admin.html"),"Legacy page files must not remain as canonical pages.");
assert.ok(readFileSync("index.html","utf8").includes("accueil.html"),"Root entry point must redirect to the new home URL.");
assert.ok(readFileSync("accueil.html","utf8").includes('href="incinerateur.html"'),"The homepage incinerator card must point to its standalone page.");
assert.ok(!readFileSync("produits.html","utf8").includes('id="incinerator"'),"Products page must not contain the standalone Incinerator section.");
const routing=JSON.parse(readFileSync("vercel.json","utf8"));
const redirectTargets=new Map((routing.redirects||[]).map(item=>[item.source,item.destination]));
for(const [source,destination] of [["/","/accueil.html"],["/solutions.html","/produits.html"],["/fiches-techniques.html","/documentation.html"],["/expertise.html","/entreprise.html"],["/contact.html","/coordonnees.html"],["/admin.html","/administration.html"]]) assert.equal(redirectTargets.get(source),destination,"Missing canonical redirect for "+source);
const contact=readFileSync("coordonnees.html","utf8");
for(const id of ["quoteForm","requestType","productSelect","privacyConsent","attachment","submitLead","formStatus"]) assert.ok(contact.includes('id="'+id+'"'),"Contact / quote form is missing "+id);
const leadHandler=readFileSync("backend/leads.js","utf8");
for(const field of ["lead.company","lead.subject","lead.message","lead.privacyConsent","lead.quantity","lead.destination","lead.reference"]) assert.ok(leadHandler.includes(field),"Server-side form validation is missing "+field);
const adminSource=readFileSync("admin.js","utf8");
for(const pageId of ["home","products","incinerator","enterprise","documentation","coordinates"]) assert.ok(adminHtml.includes('value="'+pageId+'"'),"Admin page selector is missing "+pageId);
for(const path of ["accueil.html","produits.html","incinerateur.html","entreprise.html","documentation.html","coordonnees.html"]) assert.ok(adminSource.includes(path),"Admin editor is missing new page path "+path);
const adminLoginHtml=readFileSync("administration.html","utf8");
assert.ok(!adminLoginHtml.includes('value="admin"'),"Admin login must not prefill the default username.");
const guide=readFileSync("admin-guide.html","utf8");
assert.ok(guide.includes("administration.html")&&!guide.includes("admin.html"),"Admin guide must use the new Administration URL.");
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
for(const path of ["mentions-legales.html","confidentialite.html"]){
  const html=readFileSync(path,"utf8");
  const nav=html.match(/<nav class="main-nav" id="mainNav"[^>]*>([\s\S]*?)<\/nav>/);
  assert.ok(nav,path+": legal page navigation is missing");
  const items=[...nav[1].matchAll(/data-nav="([^"]+)" data-i18n="([^"]+)"/g)].map(m=>[m[1],m[2]]);
  assert.deepEqual(items,expectedPrimaryNav,path+": legal pages must share the exact seven-item navigation");
}
for(const page of ["accueil.html","produits.html","incinerateur.html","entreprise.html","documentation.html","coordonnees.html","actualites.html","mentions-legales.html","confidentialite.html","admin-guide.html","offline.html"]){
  const html=readFileSync(page,"utf8");
  assert.doesNotMatch(html,/(?:href|src)="(?:index|solutions|fiches-techniques|expertise|contact|admin)\.html(?:[?#"])/,page+": stale legacy route reference");
}

assert.equal(translations.fr.waterTitle,'HYDRAFFIN®','French water brand must be HYDRAFFIN®.');
assert.ok(translations.fr.labelSubject,'French enquiry subject label is required.');
assert.ok(translations.fr.productHydraffin.includes('HYDRAFFIN®'),'French form option must use the correct brand spelling.');
assert.equal(translations.en.waterTitle,'HYDRAFFIN®','English water brand must be HYDRAFFIN®.');
assert.equal(translations.de.waterTitle,'HYDRAFFIN®','German water brand must be HYDRAFFIN®.');
assert.ok(translations.fr.optionHydrafin.includes('HYDRAFFIN®'));
assert.ok(script.includes("products:'navProducts'"));
assert.ok(script.includes("incinerator:'navIncinerator'"));
assert.ok(script.includes("enterprise:'navEnterprise'"));
assert.ok(script.includes("documentation:'navDocumentation'"));
assert.ok(script.includes("administration:'navAdministration'"));
assert.ok(script.includes("coordinates:'navCoordinates'"));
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
assert.ok(sw.includes("si-consulting-shell-v14"),"Service worker cache must be versioned for the new pages.");
const sitemap=readFileSync("sitemap.xml","utf8");
for(const page of ["accueil.html","produits.html","incinerateur.html","entreprise.html","documentation.html","coordonnees.html"]) assert.ok(sitemap.includes("/"+page+"</loc>"),"Sitemap misses "+page);

assert.ok(sw.includes("requestUrl.pathname.startsWith('/api/')"),'Service worker must never cache API responses');
const apiEntrypoints=readdirSync('api',{withFileTypes:true}).filter(item=>item.isFile()&&item.name.endsWith('.js')).map(item=>item.name);
assert.deepEqual(apiEntrypoints,['index.js'],'Vercel must expose one API function to stay within the Hobby function limit.');
for(const path of ['api/index.js','backend/leads.js','backend/site-content.js','backend/admin/content.js','backend/admin/leads.js','backend/admin/document-link.js','backend/requested-document.js','backend/backup.js']) {
  assert.ok(existsSync(path),'Missing consolidated API module: '+path);
}
const apiRouter=await import('../api/index.js');
const { assertSameOrigin } = await import("../lib/server.js");
assert.equal(assertSameOrigin({headers:{origin:"https://www.siconsultingsarl.com",host:"www.siconsultingsarl.com"}}),true,"Same-origin request must be accepted.");
assert.equal(assertSameOrigin({headers:{origin:"https://attacker.example",host:"www.siconsultingsarl.com"}}),false,"Cross-origin request must be rejected.");
assert.equal(assertSameOrigin({headers:{host:"www.siconsultingsarl.com"}}),false,"Requests without Origin must be rejected for write operations.");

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
const adminHtml=readFileSync('administration.html','utf8');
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
assert.ok(css.includes("@media(min-width:901px) and (max-width:1240px)"),"Tablet and compact desktop navigation must collapse at 1240px.");
assert.ok(script.includes("window.innerWidth > 1240"),"JavaScript menu close breakpoint must match CSS breakpoint.");
assert.deepEqual([translations.fr.navHome,translations.fr.navProducts,translations.fr.navIncinerator,translations.fr.navEnterprise,translations.fr.navDocumentation,translations.fr.navAdministration,translations.fr.navCoordinates],["Accueil","Produits","Incinérateur","Entreprise","Documentation","Administration","Coordonnées"],"French navigation titles must exactly match the seven requested titles.");

for (const [page, html] of Object.entries(htmlByPage)) {
  for (const language of ['fr','en','de']) assert.ok(html.includes(`data-lang="${language}"`), `${page} is missing the ${language.toUpperCase()} language control.`);
}
for (const language of ['fr','en','de']) {
  assert.ok(translations[language].solIncineratorIntro, 'Incinerator product content is missing for '+language);
  assert.ok(translations[language].incinFormIntro, 'Incinerator request form is missing for '+language);
  assert.ok(translations[language].privacyUseText, 'Privacy server-storage notice is missing for '+language);
}
console.log('Site validation passed: seven primary pages, FR/EN/DE navigation, CMS editors, contact and quote form contracts, same-origin protections, 19 API routes, admin inbox, local assets, links and PWA cache.');
