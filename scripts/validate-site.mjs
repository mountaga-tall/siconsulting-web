import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import vm from "node:vm";
import { getWhatsAppNumber } from "../lib/server.js";
const pages = [
  "accueil.html", "produits.html", "incinerateur.html", "entreprise.html",
  "documentation.html", "coordonnees.html", "actualites.html",
  "mentions-legales.html", "confidentialite.html"
];
const menu = [
  ['accueil.html','home','navHome'],
  ['produits.html','products','navProducts'],
  ['incinerateur.html','incinerator','navIncinerator'],
  ['entreprise.html','enterprise','navEnterprise'],
  ['documentation.html','documentation','navDocumentation'],
  ['coordonnees.html','coordinates','navCoordinates']
];
const assets = [
  "style.css", "script.js", "translations.js", "manifest.webmanifest", "service-worker.js",
  "site-cms.js", "administration.html", "admin.js", "admin.css", "admin-guide.html",
  "package.json", "vercel.json", "robots.txt", "sitemap.xml", "icon.svg", "icon-192.svg",
  "icon-512.svg", "offline.html", "logo.jpg",
  "images/charbon actif.webp", "images/charbon actif coque.webp", "images/recuperation or.webp",
  "images/traitement eau.webp", "images/filtration.webp", "images/reactivation.webp",
  "images/purification liquide.webp", "images/donau-carbon-brand.webp",
  "images/sirexe_2026_photo_01_max_quality.webp", "images/sirexe_2026_photo_02_max_quality.webp",
  "images/sirexe_2026_photo_03_max_quality.webp", "images/sirexe_2026_photo_04_max_quality.webp"
];
for (const path of [...pages, ...assets, "index.html"]) assert.ok(existsSync(path), "Required site file is missing: " + path);
for (const legacy of ["solutions.html","fiches-techniques.html","expertise.html","contact.html","admin.html"]) {
  assert.ok(!existsSync(legacy), "Legacy URL should be replaced: " + legacy);
}
const htmlByPage = new Map(pages.map(path => [path, readFileSync(path, "utf8")]));
for (const path of readdirSync(".").filter((name) => name.endsWith(".html"))) {
  const html = readFileSync(path, "utf8");
  const bodyTag = html.match(/<body\b[^>]*>/i)?.[0] || "";
  assert.ok(bodyTag && !bodyTag.slice(5, -1).includes("<"), path + ": malformed body opening tag; close <body> before page content");
}
const css = readFileSync("style.css", "utf8");
const script = readFileSync("script.js", "utf8");
const siteCmsSource = readFileSync("site-cms.js", "utf8");
const translationsSource = readFileSync("translations.js", "utf8");
const sw = readFileSync("service-worker.js", "utf8");
const translationsContext = { window: {} };
vm.runInNewContext(translationsSource, translationsContext);
const translations = translationsContext.window.SI_TRANSLATIONS;
assert.ok(translations, "Translation dictionary is unavailable.");
const languages = ["fr", "en", "pt"];
for (const language of languages) assert.ok(translations[language], "Missing language dictionary: " + language);
assert.equal(getWhatsAppNumber({phone:"+223 77 19 80 80",phoneInternational:"+49 176 621 76 721",whatsapp:"22377198080"}),"4917662176721","Legacy WhatsApp value must resolve to the official international company number");
assert.equal(getWhatsAppNumber({phone:"+223 77 19 80 80",phoneInternational:"+49 176 621 76 721",whatsapp:"4917662176721"}),"4917662176721","Configured official WhatsApp value must be preserved");
for (const [page, html] of htmlByPage) {
  assert.match(html, /^<!doctype html>/i, page + ": missing doctype");
  assert.ok(html.includes('rel="canonical"') && html.includes('hreflang="fr"') && html.includes('hreflang="en"') && html.includes('hreflang="pt"'), page + ": static canonical and hreflang links are missing");
  assert.ok(!html.includes('data-nav="administration"'), page + ": private Administration must not appear in public navigation");
  assert.ok(html.includes('data-i18n="brandRegion"'), page + ": company regional label must be localized in the page shell");
  assert.match(html, /<\/body>\s*<\/html>\s*$/i, page + ": document is not closed");
  for (const required of ['id="main-content"','href="manifest.webmanifest"','href="icon-192.svg"','src="icon-192.svg"','data-lang="fr"','id="themeToggle"','id="menuToggle"']) {
    assert.ok(html.includes(required), page + ": missing " + required);
  }
  const scriptSources = [...html.matchAll(/<script\b[^>]*src="([^"]+)"[^>]*>/gi)].map(match => match[1]);
  assert.ok(scriptSources.some(source => /^translations\.js(?:\?v=\d+)?$/.test(source)), page + ": missing translations.js");
  assert.ok(scriptSources.some(source => /^script\.js(?:\?v=\d+)?$/.test(source)), page + ": missing script.js");
  assert.equal(scriptSources.length, new Set(scriptSources).size, page + ": duplicate script includes");
  const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map(match => match[1]);
  assert.equal(ids.length, new Set(ids).size, page + ": duplicate IDs");
  const navMatch = html.match(/<nav class="main-nav" id="mainNav"[^>]*>([\s\S]*?)<\/nav>/);
  assert.ok(navMatch, page + ": seven-item main navigation is missing");
  const navEntries = [...navMatch[1].matchAll(/<a\b[^>]*href="([^"]+)"[^>]*data-nav="([^"]+)"[^>]*data-i18n="([^"]+)"[^>]*>/g)]
    .map(match => [match[1], match[2], match[3]]);
  assert.deepEqual(navEntries, menu, page + ": navigation must contain exactly the six requested entries in order");
  assert.ok(navMatch[0].includes('data-i18n-aria-label="mainNavigation"'), page + ": translated navigation accessibility label is missing");
  const keys = [
    ...[...html.matchAll(/data-i18n="([^"]+)"/g)].map(m => m[1]),
    ...[...html.matchAll(/data-i18n-placeholder="([^"]+)"/g)].map(m => m[1]),
    ...[...html.matchAll(/data-i18n-alt="([^"]+)"/g)].map(m => m[1]),
    ...[...html.matchAll(/data-i18n-aria-label="([^"]+)"/g)].map(m => m[1]),
    ...[...html.matchAll(/data-i18n-title="([^"]+)"/g)].map(m => m[1])
  ];
  for (const language of languages) for (const key of new Set(keys)) {
    assert.ok(Object.hasOwn(translations[language], key), page + ": missing " + language + " translation for " + key);
  }
  assert.match(html, /data-page=/, page + ": missing page identifier");
  assert.match(html, /<meta name="description"/, page + ": missing meta description");
  assert.match(html, /<title>/, page + ": missing title");
  const mainStart = html.indexOf("<main");
  const mainEnd = html.indexOf("</main>", mainStart);
  const mainContent = mainStart >= 0 && mainEnd >= 0 ? html.slice(mainStart, mainEnd + 7) : "";
  const mainText = mainContent.replace(/<[^>]*>/g," ").replaceAll("&nbsp;"," ").replaceAll("&#160;"," ").replaceAll("\n"," ").split(" ").filter(Boolean).join(" ");
  assert.ok(mainText.length > 500, page + ": main page content appears empty or incomplete");
  assert.ok(mainContent.includes("<h1"), page + ": main page heading is missing");
  for (const language of languages) assert.ok(html.includes('data-lang="' + language + '"'), page + ": missing " + language + " language control");
  const switcherStart = html.indexOf('<div class="language-switcher"');
  const switcherEnd = html.indexOf('</div>', switcherStart);
  const languageSwitcher = switcherStart >= 0 && switcherEnd >= 0 ? html.slice(switcherStart, switcherEnd + 6) : "";
  const flagCount = [...languageSwitcher.matchAll(/class="language-flag flag-(?:fr|en|pt)"/g)].length;
  assert.equal(flagCount, 3, page + ": all three visible SVG flags must be present");
  for (const language of languages) assert.ok(languageSwitcher.includes('class="language-flag flag-' + language + '"'), page + ": missing SVG flag for " + language);
  assert.ok(!/[🇫🇷🇬🇧🇵🇹]/u.test(languageSwitcher), page + ": language selector must not rely on platform emoji fonts");
}
for (const [page, html] of htmlByPage) {
  for (const match of html.matchAll(/(?:href|src)="([^"]+)"/g)) {
    const href = match[1];
    if (/^(https?:|mailto:|tel:|data:|javascript:|#)/i.test(href)) continue;
    const [pathPart, hash] = href.split("#");
    const path = decodeURIComponent(pathPart.split("?")[0]).replace(/^\.\//, "");
    if (path.endsWith(".html")) {
      assert.ok(!["solutions.html","fiches-techniques.html","expertise.html","contact.html","admin.html"].includes(path), page + ": obsolete local URL remains in " + href);
      assert.ok(existsSync(path), page + ": broken local page link " + href);
      if (hash && htmlByPage.has(path)) assert.ok(htmlByPage.get(path).includes('id="' + hash + '"'), page + ": broken anchor " + href);
    } else if (path) assert.ok(existsSync(path), page + ": missing local asset " + href);
  }
}
const expectedPages = {
  "accueil.html":"home","produits.html":"products","incinerateur.html":"incinerator",
  "entreprise.html":"enterprise","documentation.html":"documentation","coordonnees.html":"coordinates"
};
for (const [page, key] of Object.entries(expectedPages)) {
  assert.match(htmlByPage.get(page), new RegExp('data-page="' + key + '"'), page + ": incorrect page identity");
}
assert.ok(readFileSync("index.html","utf8").includes("accueil.html"), "Root index must redirect to accueil.html");
assert.ok(readFileSync("administration.html","utf8").includes('name="robots" content="noindex,nofollow,noarchive"'), "Administration must remain noindex");
assert.ok(readFileSync("admin-guide.html","utf8").includes("administration.html"), "Admin guide must link to the new administration URL");
assert.ok(readFileSync("robots.txt","utf8").includes("Disallow: /administration.html"), "Robots must exclude the private administration URL");
assert.ok(readFileSync("sitemap.xml","utf8").includes("/fr/incinerateur.html"), "Sitemap must include the French incinerator URL");
const sitemapSource=readFileSync("sitemap.xml","utf8");
assert.equal((sitemapSource.match(/<loc>/g)||[]).length,27,"Sitemap must list all 9 public pages in 3 languages");
for(const language of languages) assert.ok(sitemapSource.includes("https://www.siconsultingsarl.com/"+language+"/accueil.html"),"Sitemap is missing "+language+" localized URLs");
assert.ok(sitemapSource.includes('hreflang="x-default"'),"Sitemap must include x-default alternates");
const vercelConfig=JSON.parse(readFileSync("vercel.json","utf8"));
for(const language of languages) {
  assert.ok(vercelConfig.redirects.some(route=>route.source==="/"+language+"/"&&route.destination==="/"+language+"/accueil.html"),"Locale root redirect missing for "+language);
  assert.ok(vercelConfig.rewrites.some(route=>route.source==="/"+language+"/:path*"),"Locale path rewrite missing for "+language);
}
assert.ok(readFileSync("accueil.html","utf8").includes('"@type":"Organization"'), "Home page must expose Organization structured data");
assert.ok(!readFileSync("sitemap.xml","utf8").includes("administration.html"), "Private administration must not be indexed");
const requiredNavKeys = ["mainNavigation","navHome","navProducts","navIncinerator","navEnterprise","navDocumentation","navCoordinates"];
for (const language of languages) for (const key of requiredNavKeys) {
  assert.ok(translations[language][key], "Missing " + language + " navigation translation: " + key);
}
for (const key of ["titleProducts","titleIncinerator","titleEnterprise","titleDocumentation","titleCoordinates","descProducts","descIncinerator","descEnterprise","descDocumentation","descCoordinates","placeholderDesiredDate","placeholderDatasheetMessage","incineratorPageTitle","incineratorPageLead"]) {
  for (const language of languages) assert.ok(translations[language][key], "Missing " + language + " page/form translation: " + key);
}
for (const key of ["goldCircuitTitle","goldCircuitLead","goldCipTitle","goldCilTitle","goldCicTitle","goldCircuitDisclaimer"]) {
  for (const language of languages) assert.ok(translations[language][key], "Missing "+language+" gold recovery circuit copy: "+key);
}
for (const [language, brand] of [["fr","HYDRAFFIN®"],["en","HYDRAFFIN®"],["pt","HYDRAFFIN®"]]) {
  assert.equal(translations[language].waterTitle, brand, language + ": water brand spelling must be HYDRAFFIN®");
}
assert.ok(script.includes("products:'navProducts'") && script.includes("incinerator:'navIncinerator'") && !script.includes("administration:'navAdministration'"), "Current-page labels must cover only public site sections");
assert.ok(script.includes("$$('[data-lang]').forEach"), "All language buttons must be updated as a collection");
assert.ok(!script.includes("    $('[data-lang]').forEach"), "A single querySelector must never be used as a collection");
assert.ok(script.indexOf("scanWowRoot();") < script.indexOf("classList.add('reveal-ready')"), "Reveal mode must only start after reveal initialization");
assert.ok(script.includes("store.get('si-language')"), "Selected language must be restored on subsequent visits");
assert.ok(script.includes("routeLanguage") && script.includes("localizedPath"), "Locale-specific URLs must drive the active site language");
assert.ok(script.includes("hreflang") && script.includes('rel="canonical"'), "Language switching must update canonical and hreflang metadata");
assert.ok(script.includes("isLegacyPublicUrl") && script.includes("window.location.replace(localizedPath(currentLanguage)"), "Legacy unprefixed page URLs must redirect to the selected locale");
assert.ok(script.includes("hreflang") && script.includes("rel=\"canonical\""), "Canonical and hreflang tags must be generated for every locale");
assert.ok(css.includes(".site-header .language-switcher .language-flag"), "SVG language flags must have explicit responsive styling");
for (const selector of ["$('[data-i18n-alt]')","$('[data-i18n-placeholder]')","$('[data-i18n-aria-label]')","$('[data-i18n-title]')"]) assert.ok(script.includes(selector), "All matching translated attributes must be updated: " + selector);
const cmsSource = readFileSync("site-cms.js","utf8");
assert.ok(cmsSource.includes('      $$("[data-site-whatsapp]").forEach'), "CMS must update all WhatsApp links");
assert.ok(!cmsSource.includes('      $("[data-site-whatsapp]").forEach'), "CMS must not use one selector as a collection");
assert.ok(cmsSource.includes('$$("[data-cms-field]").forEach'), "CMS must update all page editor fields");
assert.ok(!cmsSource.includes('        $("[data-cms-field]").forEach'), "CMS must not use one selector as a collection");
assert.ok(cmsSource.includes("window.SI_CMS_UPDATE_LANGUAGE = applyLocalizedContent"), "CMS must expose a language refresh hook");
assert.ok(cmsSource.includes("item.translations?.[language]"), "Dynamic news must select the active language");
assert.ok(cmsSource.includes("event.translations?.[activeLanguage]"), "Featured SIREXE event must select the active language");
assert.ok(cmsSource.includes('(french.title||event.title||"")'), "Missing SIREXE translations must retain the built-in English and Portuguese copy");
assert.ok(cmsSource.includes('$$("[data-site-event]").forEach'), "Featured SIREXE event fields must be updated");
assert.ok(cmsSource.includes("data.pageTranslations?.[activeLanguage]"), "CMS page copy must support all locales");
const adminContentSource = readFileSync("backend/admin/content.js","utf8");
const publicContentSource = readFileSync("backend/site-content.js","utf8");
assert.ok(adminContentSource.includes("safePageTranslations"), "CMS API must validate translated page fields");
assert.ok(adminContentSource.includes("translations[language]"), "CMS API must validate translated news fields");
assert.ok(publicContentSource.includes("pageTranslations:content.pageTranslations || {}"), "Public CMS API must expose translated page content");
assert.ok(publicContentSource.includes("settings.whatsapp = getWhatsAppNumber(settings)"), "Public CMS API must expose the canonical company WhatsApp value");
const serverSource = readFileSync("lib/server.js", "utf8");
assert.ok(serverSource.includes('whatsapp: "4917662176721"'), "Default company WhatsApp must be the official +49 number");
assert.ok(serverSource.includes("configured !== local") && serverSource.includes("international"), "Legacy WhatsApp equal to the Mali number must resolve to the international contact");
assert.ok(readFileSync("admin.js","utf8").includes("settingWhatsapp:officialWhatsapp"), "CMS editor must show the migrated official WhatsApp setting");
const leadsAdminSource=readFileSync("backend/admin/leads.js","utf8");
for(const stage of ["new","qualified","in_progress","quote_sent","won","lost","closed"]) assert.ok(leadsAdminSource.includes('"'+stage+'"'), "CRM backend is missing pipeline stage "+stage);
assert.ok(readFileSync("administration.html","utf8").includes("WhatsApp officiel SI Consulting (+49)"), "CMS must identify the official +49 contact");
assert.ok(readFileSync("backend/leads.js","utf8").includes("getWhatsAppNumber"), "Lead confirmation must use the official company WhatsApp setting");
assert.ok(script.includes("result.whatsapp || '4917662176721'"), "Lead confirmation fallback must be the +49 company number");
const quoteBackend=readFileSync("backend/admin/quotes.js","utf8");
for(const field of ["clientName","company","email","product","reference","quantity","unitPrice","packaging","destination","validity"]) assert.ok(quoteBackend.includes(field),"Quote backend missing "+field);
assert.ok(quoteBackend.includes("quote.total") && quoteBackend.includes("writePrivateJson"),"Quotes must be calculated and stored privately");
assert.ok(quoteBackend.includes("quotePrefix") && quoteBackend.includes("nextSequence"),"Quote numbers must remain sequential within the calendar year");
const auditSource=readFileSync("backend/admin/audit.js","utf8");
assert.ok(auditSource.includes("requireAdmin") && auditSource.includes("audit-log.json"), "Audit journal must require authentication and use private storage");
for(const path of ["backend/admin/content.js","backend/admin/leads.js","backend/admin/quotes.js","backend/admin/documents.js","backend/admin/password.js","backend/admin/restore.js"]) assert.ok(readFileSync(path,"utf8").includes("writeAuditEvent"),"Missing admin audit event in "+path);
assert.ok(!quoteBackend.includes(String.raw`\\s`) && !quoteBackend.includes(String.raw`\\d`),"Quote validators must use standard single-backslash regex classes");
const auditSources=["lib/server.js","backend/admin/content.js","backend/admin/leads.js","backend/admin/quotes.js","backend/admin/documents.js","backend/admin/password.js","backend/admin/restore.js"].map(path=>readFileSync(path,"utf8"));
assert.ok(auditSources.every(source=>source.includes("writeAuditEvent") || source.includes("export async function writeAuditEvent")), "Admin mutations must write to the audit journal");
assert.ok(readFileSync("backend/admin/audit.js","utf8").includes("requireAdmin"), "Audit journal must remain protected by admin authentication");
assert.ok(readFileSync("administration.html","utf8").includes('id="pageEditorLanguage"'), "Admin must expose a FR/EN/PT page editor");
for (const id of ["newsTitleEn","newsDateEn","newsSummaryEn","newsTitlePt","newsDatePt","newsSummaryPt"]) assert.ok(readFileSync("administration.html","utf8").includes('id="'+id+'"'), "Admin news editor is missing "+id);
assert.ok(readFileSync("admin.js","utf8").includes("pageTranslations[language]"), "Admin must save locale-specific page copy");
assert.ok(readFileSync("admin.js","utf8").includes("translations.en"), "Admin must save localized news content");
assert.ok(css.includes(".reveal-ready .reveal"), "Page content must remain visible until reveal initialization succeeds");
assert.ok(script.includes("placeholderDatasheetMessage"), "Datasheet placeholder must respect the selected language");
assert.ok(script.includes("window.innerWidth > 1280"), "Menu must remain collapsed at tablet and compact-desktop widths");
const formHtml = htmlByPage.get("coordonnees.html");
for (const id of ["quoteForm","requestType","name","company","country","email","phone","productSelect","subject","message","privacyConsent","submitLead"]) {
  assert.ok(formHtml.includes('id="' + id + '"'), "Contact/quotation form is missing " + id);
}
assert.ok(formHtml.includes('data-i18n-placeholder="placeholderDesiredDate"'), "Desired date field must have a translated placeholder");
assert.ok(!/data-site-contact="phone"[^>]*data-site-contact="phone"/.test(formHtml), "Contact phone anchor must not contain duplicate data attributes");
const leadSource = readFileSync("backend/leads.js","utf8");
for (const validation of ["!lead.company","!lead.subject","!lead.message","!lead.privacyConsent","UNITS.has(lead.unit)","PACKAGING.has(lead.packaging)"]) {
  assert.ok(leadSource.includes(validation), "Server-side enquiry validation missing: " + validation);
}
assert.ok(leadSource.includes("assertSameOrigin(req)"), "Public leads route must enforce same-origin requests");
assert.ok(readFileSync("backend/lead-attachment.js","utf8").includes("Nom de fichier invalide"), "Malformed upload filenames must be rejected");
assert.ok(readFileSync("backend/auth/login.js","utf8").includes("assertSameOrigin(req)"), "Admin login must enforce same-origin requests");
assert.ok(css.includes(".reveal-ready .reveal{opacity:1;transform:none"), "Page content must remain visible even if the reveal observer fails");
assert.ok(!css.includes(".reveal-ready .reveal{opacity:0"), "Reveal animations must never hide the page content");
const manifest = JSON.parse(readFileSync("manifest.webmanifest","utf8"));
assert.equal(manifest.start_url, "./accueil.html", "PWA start URL must point to the new home page");
assert.equal(manifest.display, "standalone");
assert.equal(manifest.scope, "./");
assert.ok(manifest.icons.some(icon => icon.src === "./icon-192.svg" && icon.sizes === "192x192"));
assert.match(sw, /const CACHE_NAME = ['"]si-consulting-shell-v\d+['"]/, "Service-worker cache must use a versioned cache name");
for (const page of pages) assert.ok(sw.includes("./" + page), "Service worker misses " + page);
assert.ok(!sw.includes("./administration.html"), "Private administration must not be cached");
for (const oldPath of ["./solutions.html","./fiches-techniques.html","./expertise.html","./contact.html","./index.html"]) assert.ok(!sw.includes(oldPath), "Service worker contains obsolete URL " + oldPath);
assert.ok(sw.includes("Promise.allSettled(IMAGE_FILES.map((url) => cache.add(url)))"), "Image-cache failures must not block service-worker installation");
assert.ok(sw.includes("requestUrl.pathname.startsWith('/api/')"), "Service worker must never cache API responses");
const apiEntrypoints = readdirSync("api",{withFileTypes:true}).filter(item => item.isFile() && item.name.endsWith(".js")).map(item => item.name);
assert.deepEqual(apiEntrypoints, ["index.js"], "Vercel must expose one API function to stay within the Hobby function limit");
for (const path of ["api/index.js","backend/leads.js","backend/site-content.js","backend/admin/content.js","backend/admin/leads.js","backend/admin/quotes.js","backend/admin/audit.js","backend/admin/documents.js","backend/admin/password.js","backend/admin/restore.js","backend/admin/document-link.js","backend/requested-document.js","backend/backup.js"]) {
  assert.ok(existsSync(path), "Missing consolidated API module: " + path);
}
const apiRouter = await import("../api/index.js");
const requiredApiRoutes = [
  "/api/admin/attachment","/api/admin/audit","/api/admin/backups","/api/admin/content","/api/admin/quotes","/api/admin/document-link",
  "/api/admin/document","/api/admin/documents","/api/admin/export","/api/admin/leads",
  "/api/admin/password","/api/admin/restore","/api/admin/upload","/api/auth/login",
  "/api/auth/session","/api/backup","/api/lead-attachment","/api/leads","/api/media",
  "/api/requested-document","/api/site-content"
];
assert.equal(Object.keys(apiRouter.API_ROUTES).length, requiredApiRoutes.length, "Unexpected API route count");
for (const route of requiredApiRoutes) assert.equal(typeof apiRouter.API_ROUTES[route], "function", "Missing route handler: " + route);
const rewriteTests = [
  [{url:"/api?path=admin/leads",query:{path:"admin/leads"}}, "/api/admin/leads"],
  [{url:"/api?path=auth/session",query:{path:"auth/session"}}, "/api/auth/session"],
  [{url:"/api?path=site-content",query:{path:"site-content"}}, "/api/site-content"],
  [{url:"/api?path=admin/audit",query:{path:"admin/audit"}}, "/api/admin/audit"],
  [{url:"/api?path=admin/quotes",query:{path:"admin/quotes"}}, "/api/admin/quotes"],
  [{url:"/api?path=media",query:{path:"media",pathname:"media/public/test.webp"}}, "/api/media"],
  [{url:"/api?path=lead-attachment",query:{path:"lead-attachment"}}, "/api/lead-attachment"]
];
for (const [request, expected] of rewriteTests) assert.equal(apiRouter.resolveRoutePath(request), expected, "API rewrite did not resolve " + expected);
function mockResponse() {
  return {
    headers:{}, statusCode:0, body:"",
    setHeader(name,value){this.headers[name]=value;},
    status(code){this.statusCode=code;return this;},
    send(value){this.body=String(value);return this;},
    end(){return this;}
  };
}
const unauthenticatedResponse = mockResponse();
await apiRouter.API_ROUTES["/api/admin/leads"]({method:"GET",headers:{}},unauthenticatedResponse);
assert.equal(unauthenticatedResponse.statusCode,401,"Admin data must be unavailable without a valid session");
const crossOriginAdminWriteResponse = mockResponse();
await apiRouter.API_ROUTES["/api/admin/password"]({method:"POST",headers:{host:"example.test",origin:"https://attacker.example.test"},body:{password:"a-secure-password"}} ,crossOriginAdminWriteResponse);
assert.equal(crossOriginAdminWriteResponse.statusCode,403,"Admin write endpoints must reject cross-origin requests before session checks");
const sameOriginAdminWriteResponse = mockResponse();
await apiRouter.API_ROUTES["/api/admin/password"]({method:"POST",headers:{host:"example.test",origin:"https://example.test"},body:{password:"a-secure-password"}} ,sameOriginAdminWriteResponse);
assert.equal(sameOriginAdminWriteResponse.statusCode,401,"Admin write endpoints must still require a valid session");
const noOriginResponse = mockResponse();
await apiRouter.API_ROUTES["/api/leads"]({method:"POST",url:"/api/leads",headers:{host:"example.test"},body:{}},noOriginResponse);
assert.equal(noOriginResponse.statusCode,403,"Public lead submissions must reject requests without an Origin");
const crossOriginResponse = mockResponse();
await apiRouter.API_ROUTES["/api/leads"]({method:"POST",url:"/api/leads",headers:{host:"example.test",origin:"https://attacker.test"},body:{}},crossOriginResponse);
assert.equal(crossOriginResponse.statusCode,403,"Public lead submissions must reject cross-origin requests");
const invalidLeadResponse = mockResponse();
await apiRouter.API_ROUTES["/api/leads"]({method:"POST",url:"/api/leads",headers:{host:"example.test",origin:"https://example.test"},body:{requestType:"contact"}},invalidLeadResponse);
assert.equal(invalidLeadResponse.statusCode,400,"Lead endpoint must validate required fields server-side");
const logoutCsrfResponse = mockResponse();
await apiRouter.API_ROUTES["/api/auth/session"]({method:"POST",headers:{host:"example.test",origin:"https://attacker.test"},body:{}},logoutCsrfResponse);
assert.equal(logoutCsrfResponse.statusCode,403,"Admin logout must reject cross-origin requests");
const loginCsrfResponse = mockResponse();
await apiRouter.API_ROUTES["/api/auth/login"]({method:"POST",headers:{host:"example.test",origin:"https://attacker.test"},body:{}},loginCsrfResponse);
assert.equal(loginCsrfResponse.statusCode,403,"Admin login must reject cross-origin requests");
const adminHtml = readFileSync("administration.html","utf8");
const adminJs = readFileSync("admin.js","utf8");
assert.ok(adminJs.includes("data-lead-assignee") && adminJs.includes("data-lead-followup") && adminJs.includes("data-lead-notes"), "CRM lead cards must support assignment, follow-up and internal notes");
assert.ok(adminHtml.includes('id="statFollowUps"') && adminHtml.includes('value="follow_up"'), "Dashboard must display overdue follow-ups");
assert.ok(adminHtml.includes('data-tab="pages"') && adminHtml.includes('id="pageEditorSelect"') && adminHtml.includes('id="savePageFieldsButton"'), "Admin page editor UI is missing");
assert.ok(adminHtml.includes('data-section="leads"') && adminHtml.includes('id="leadList"'), "Admin leads inbox UI is missing");
assert.ok(adminHtml.includes('data-section="quotes"') && adminHtml.includes('id="quoteForm"') && adminHtml.includes('id="quoteList"'), "Admin quote module UI is missing");
assert.ok(adminHtml.includes('id="auditList"') && adminHtml.includes('id="refreshAuditButton"'), "Admin audit history UI is missing");
assert.ok(adminJs.includes("/api/admin/audit") && adminJs.includes("renderAudit"), "Admin must load the private audit journal");
assert.ok(adminJs.includes("/api/admin/quotes") && adminJs.includes("window.print()"), "Admin must save quotes privately and support browser PDF printing");
for (const [value, label] of [["products","Produits"],["incinerator","Incinérateur"],["enterprise","Entreprise"],["documentation","Documentation"],["coordinates","Coordonnées"]]) {
  assert.ok(adminHtml.includes('<option value="' + value + '">' + label + '</option>'), "Admin editor selector is missing " + label);
}
const cmsKeys = [...htmlByPage.values()].flatMap(html => [...html.matchAll(/data-cms-field="([^"]+)"/g)].map(match => match[1]));
assert.equal(cmsKeys.length, new Set(cmsKeys).size, "CMS field keys must be unique across public pages");
for (const [page,html] of htmlByPage) {
  if (page === "accueil.html") assert.ok(html.includes('id="latestContentSection"') && html.includes('id="cmsLatestContent"'), "Homepage must keep its latest-news feed");
  else assert.ok(!html.includes('id="latestContentSection"'), page + ": latest-news feed must not repeat across secondary pages");
  assert.ok(html.includes('src="site-cms.js?v=33"'), page + ": CMS renderer is missing");
}
for (const language of languages) {
  assert.ok(translations[language].latestContentEyebrow && translations[language].latestContentTitle, "Latest-content heading must be translated for " + language);
  assert.ok(!Object.hasOwn(translations[language],"latestContentLead") && !Object.hasOwn(translations[language],"techDisclaimer") && !Object.hasOwn(translations[language],"navSirexeGallery"), "Retired copy must not remain in " + language);
}
assert.ok(siteCmsSource.includes("function sortNewsNewestFirst") && siteCmsSource.includes("cmsLatestContent") && siteCmsSource.includes("sortNewsNewestFirst(items)"), "Latest published news must be date-sorted and rendered at the top of the pages");
assert.ok(siteCmsSource.includes("function parseNewsDate"), "News ordering must parse dates displayed in French, English and Portuguese");
assert.ok(script.includes("activeLanguage") && script.includes("data-locale"), "Photo lightbox must display the active-language caption");
assert.ok(css.includes(".sirexe-gallery{display:block;column-count:4") && css.includes("break-inside:avoid"), "SIREXE photographs must use a compact masonry layout without empty grid rows");
assert.ok(css.includes(".cms-news-image img{display:block;width:100%;height:auto"), "News images must keep their individual proportions without empty image frames");
assert.ok(htmlByPage.get("accueil.html").indexOf('class="home-news-section') < htmlByPage.get("accueil.html").indexOf('class="trust-strip"'), "Latest homepage content must appear directly below the hero");
assert.ok(htmlByPage.get("accueil.html").indexOf('id="latestContentSection"') < htmlByPage.get("accueil.html").indexOf('class="trust-strip"'), "Homepage news feed must appear directly below the hero");
assert.ok(!htmlByPage.get("actualites.html").includes('id="latestContentSection"'), "SIREXE event page must not repeat the general homepage news feed");
const sirexePage = htmlByPage.get("actualites.html");
assert.ok(sirexePage.includes('data-cms-field="news.gallery.title"'), "SIREXE gallery heading must remain editable in the CMS");
assert.ok(sirexePage.includes('data-cms-field="news.gallery.lead"'), "SIREXE gallery introduction must remain editable in the CMS");
assert.ok(sirexePage.indexOf("news-hero-image") < sirexePage.indexOf("news-photo-actions") && sirexePage.indexOf("news-photo-actions") < sirexePage.indexOf("news-event-section"), "SIREXE gallery action must sit directly beneath the lead photograph, before the album");
assert.ok(sirexePage.includes('src="images/02_Photos_SIREXE/sirexe%202.webp"') && sirexePage.includes('og:image" content="images/02_Photos_SIREXE/sirexe%202.webp"'), "SIREXE lead and social preview must use the requested photo 02");
assert.equal((sirexePage.match(/data-nav="news"/g)||[]).length,0,"SIREXE must not appear as a repeated global navigation item");
assert.ok(!sirexePage.includes('class="news-feature'), "The old SIREXE event feature block must be removed");
assert.ok(!sirexePage.includes("Retour en images.") && !sirexePage.includes("news-gallery-featured"), "The duplicate SIREXE photo section must be removed");
const sirexeCards = [...sirexePage.matchAll(/<figure class="news-photo reveal">.*?<\/figure>/g)].filter(match => match[0].includes('data-lightbox="sirexe"'));
assert.equal(sirexeCards.length, 43, "The consolidated SIREXE gallery must contain 43 photographs");
const sirexePaths = sirexeCards.map(match => match[0].match(/data-lightbox="sirexe"><img src="([^"]+)"/)?.[1]).filter(Boolean);
assert.equal(sirexePaths.length, 43, "Every SIREXE gallery card must contain a linked image");
assert.equal(new Set(sirexePaths).size, 43, "The SIREXE gallery must not show duplicate image paths");
for (const [index, card] of sirexeCards.entries()) {
  for (const language of languages) {
    const caption = card[0].match(new RegExp('<span data-locale="' + language + '">([^<]+)</span>'));
    assert.ok(caption && caption[1].trim(), "SIREXE caption " + (index+1) + " is missing " + language);
  }
  assert.ok(card[0].includes('data-i18n-alt="sirexeGalleryPhotoAlt"'), "SIREXE photo " + (index+1) + " is missing its localized alternative text");
}
for (const language of languages) {
  assert.ok(translations[language].newsGalleryEyebrow && translations[language].newsGalleryTitle && translations[language].newsGalleryLead, "SIREXE gallery heading is not translated for " + language);
  assert.ok(translations[language].sirexeGalleryPhotoAlt, "SIREXE gallery alternative text is not translated for " + language);
}
const packageConfig = JSON.parse(readFileSync("package.json","utf8"));
const packageLock = JSON.parse(readFileSync("package-lock.json","utf8"));
assert.equal(packageConfig.engines.node,"22.x","Runtime Node version must be pinned to the tested major release");
assert.equal(packageLock.packages[""].engines.node,"22.x","Lockfile runtime must match package.json");
assert.ok(sw.includes("request.headers.has('range')"),"Service worker must bypass partial media requests");
assert.ok(sw.includes("/images/03_Videos_Recuperation_Or_CIP_CIL/"),"Service worker must leave large CIP/CIL videos to the network");
assert.ok(css.includes(".sirexe-gallery .news-photo img{width:100%;height:auto;aspect-ratio:auto;max-height:420px;object-fit:contain}"),"SIREXE gallery must preserve complete photographs without cropping");
const scheduledBackupSource = readFileSync("backend/backup.js","utf8");
const restoreSource = readFileSync("backend/admin/restore.js","utf8");
const exportSource = readFileSync("backend/admin/export.js","utf8");
for (const source of [scheduledBackupSource,exportSource]) {
  assert.ok(source.includes("cms/quotes.json"),"Backups and exports must include private quotations");
  assert.ok(source.includes("cms/audit-log.json"),"Backups and exports must include the audit journal");
}
assert.ok(restoreSource.includes("snapshot.quotes") && restoreSource.includes("cms/quotes.json"),"Restore must recover private quotations");
assert.ok(restoreSource.includes("snapshot.audit") && restoreSource.includes("cms/audit-log.json"),"Restore must recover the audit journal");
const schemaSection = adminJs.slice(adminJs.indexOf("const PAGE_EDITORS"), adminJs.indexOf("async function api"));
const editorKeys = [...schemaSection.matchAll(/\["([a-z][a-z0-9]*(?:\.[a-z][a-z0-9]*){1,3})","/g)].map(match => match[1]);
for (const key of cmsKeys) assert.ok(editorKeys.includes(key), "Page CMS field has no editor: " + key);
for (const key of editorKeys) assert.ok(cmsKeys.includes(key), "Admin editor has no matching page field: " + key);
for (const [value, path] of [["home","accueil.html"],["products","produits.html"],["incinerator","incinerateur.html"],["enterprise","entreprise.html"],["documentation","documentation.html"],["coordinates","coordonnees.html"]]) {
  assert.ok(schemaSection.includes(value + ': {path:"' + path + '"'), "Admin editor is not mapped to " + path);
}
assert.ok(adminJs.includes('await refreshState();\n  $("#loginPanel").hidden=true'), "Admin dashboard must only be revealed after its private data loads");
assert.ok(sw.includes("Promise.allSettled(IMAGE_FILES.map((url) => cache.add(url)))"));
assert.ok(!/ALCARBON®®/.test([...htmlByPage.values()].join("\n")));
assert.equal((css.match(/\{/g)||[]).length,(css.match(/\}/g)||[]).length, "CSS braces must balance");
const genericContainerRules = [...css.matchAll(/\.container\s*\{([^}]*)\}/g)].map((match) => match[1]);
assert.ok(genericContainerRules.length >= 3, "Shared container layout rules must exist at desktop and mobile breakpoints");
assert.ok(genericContainerRules.every((rule) => !/\bpadding-(?:left|right|inline)\s*:/.test(rule)), "Generic .container sizing must not erase the horizontal padding owned by component panels");
assert.ok(css.includes("@media(min-width:901px) and (max-width:1280px)"), "Tablet and compact desktop navigation breakpoint is missing");
assert.ok(readFileSync("vercel.json","utf8").includes("X-Content-Type-Options"), "Security headers must be configured at the edge");
assert.match(script, /const initInfiniteCarousel[\s\S]*?\$\$\s*\(selector\)\.forEach/, "Infinite carousels must iterate over every matching container");
assert.ok(script.includes("initInfiniteCarousel('.solution-grid'") && script.includes("initInfiniteCarousel('.method-grid'"), "Carousel initializers are missing");
assert.ok(script.includes("carousel-controls") && script.includes("carousel-arrow") && script.includes("carousel-manual"), "Carousels must expose working two-way navigation controls");
assert.ok(css.includes(".infinite-carousel .carousel-clone{pointer-events:auto}"), "Visible duplicated cards must keep their links clickable");
for (const language of languages) {
  assert.ok(translations[language].carouselNavigation && translations[language].carouselPrevious && translations[language].carouselNext, "Carousel controls must be translated for " + language);
}
const homeSolutionLinks = [...htmlByPage.get("accueil.html").matchAll(/<a class="solution-card[^\"]*" href="([^\"]+)"/g)].map(match => match[1]);
assert.ok(homeSolutionLinks.includes("produits.html#gold"), "Mining activated-carbon card must link to its product section");
for (const href of homeSolutionLinks) {
  const [path, hash] = href.split("#");
  assert.ok(htmlByPage.has(path), "Home solution card points to a missing page: " + href);
  if (hash) assert.ok(htmlByPage.get(path).includes('id="' + hash + '"'), "Home solution card points to a missing section: " + href);
}
for (const page of pages) {
  const html = htmlByPage.get(page);
  assert.match(html, /data-site-whatsapp[^>]*href="https:\/\/wa\.me\/4917662176721/, page + ": WhatsApp fallback must use the official company +49 number");
  assert.ok(html.includes('class="whatsapp-logo"'), page + ": WhatsApp logo must be an inline SVG");
  assert.ok(html.includes('class="whatsapp-icon-wrap"'), page + ": WhatsApp SVG must have a dedicated centering wrapper");
  assert.ok(html.includes('id="readingProgressFill"'), page + ": Scroll progress indicator is missing");
}
assert.match(css, /\.btn\{[^}]*border-radius:999px;/, "Main action buttons must be rounded");
assert.match(css, /\.floating-contact\{[^}]*width:60px;height:60px;[^}]*border-radius:50%;/, "Desktop WhatsApp control must be circular");
assert.ok(css.includes("@media(max-width:650px)") && css.includes(".floating-contact{right:15px;bottom:15px;width:56px;height:56px"), "Mobile WhatsApp control must remain circular");
assert.ok(css.includes("a.floating-contact[data-site-whatsapp]") && css.includes("place-items: center !important") && css.includes("padding: 0 !important"), "WhatsApp control must enforce exact centered circular geometry");
assert.ok(css.includes(".reading-progress") && css.includes("transform-origin: left center"), "Scroll progress indicator must have a stable left-origin transform");
assert.ok(script.includes("const setLocalizedText") && script.includes("lastIndexOf(nestedText)") && !script.includes("element.textContent = dictionary[key]"), "Nested translations must preserve styled title elements");
assert.ok(script.includes("event.key !== 'Tab'") && script.includes("lightbox.contains(event.target)"), "Image viewer must contain keyboard focus while open");
assert.ok(script.includes("readingProgressFill") && script.includes("scaleX("), "Scroll progress must update from the shared scroll handler");
for (const jsonPath of ["package.json", "vercel.json", "manifest.webmanifest"]) {
  assert.doesNotThrow(() => JSON.parse(readFileSync(jsonPath, "utf8")), jsonPath + ": invalid JSON");
}
for (const [name, source] of [["script.js", script], ["style.css", css], ["translations.js", translationsSource]]) {
  assert.ok(!/\n[ \t]*\n[ \t]*\n/.test(source), name + ": redundant blank lines remain");
}
assert.ok(translations.fr.contactGermany === "INTERNATIONAL" && translations.en.contactGermany === "INTERNATIONAL" && translations.pt.contactGermany === "INTERNACIONAL", "International number must be labelled as SI Consulting international contact in all locales");
console.log("Site validation passed: public navigation, FR/EN/PT localized URLs and translations, SEO metadata, official +49 WhatsApp routing, CRM pipeline, private quotes and audit history, enquiry validation, admin authentication, API routes, local assets, responsive breakpoints and PWA cache.");
