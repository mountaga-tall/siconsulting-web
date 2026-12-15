(() => {
  const $ = (selector, root=document) => root.querySelector(selector);
  const $$ = (selector, root=document) => [...root.querySelectorAll(selector)];
  const escapeHtml = value => String(value ?? "").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  function normalizeImage(image) {
    if (!image) return "";
    if (/^(https?:|\/)/i.test(image)) return image;
    if (image.startsWith("media/public/")) return "/api/media?pathname="+encodeURIComponent(image);
    return "";
  }
  let loadedContent = null;
  const NEWS_MONTHS = {
    january:0,jan:0,janeiro:0,janvier:0,
    february:1,feb:1,fevereiro:1,fevrier:1,
    march:2,mar:2,marco:2,mars:2,
    april:3,apr:3,abril:3,avril:3,
    may:4,mai:4,
    june:5,jun:5,junho:5,juin:5,
    july:6,jul:6,julho:6,juillet:6,
    august:7,aug:7,agosto:7,aout:7,
    september:8,sep:8,setembro:8,septembre:8,
    october:9,oct:9,outubro:9,octobre:9,
    november:10,nov:10,novembro:10,novembre:10,
    december:11,dec:11,dezembro:11,decembre:11
  };
  const NEWS_MONTH_PATTERN = Object.keys(NEWS_MONTHS).sort((a,b)=>b.length-a.length).join("|");
  function parseNewsDate(value) {
    const normalized=String(value||"").normalize("NFD").replace(/[\\u0300-\\u036f]/g,"").toLowerCase().trim();
    let match=normalized.match(/\\b(20\\d{2})[-/](\\d{1,2})[-/](\\d{1,2})\\b/);
    if(match)return Date.UTC(Number(match[1]),Number(match[2])-1,Number(match[3]));
    match=normalized.match(/\\b(\\d{1,2})[/.](\\d{1,2})[/.](20\\d{2})\\b/);
    if(match)return Date.UTC(Number(match[3]),Number(match[2])-1,Number(match[1]));
    match=normalized.match(new RegExp('\\\\b(\\\\d{1,2})(?:\\\\s*(?:-|–|—|au|to)\\\\s*\\\\d{1,2})?\\\\s+(?:de\\\\s+)?('+NEWS_MONTH_PATTERN+')\\\\s+(?:de\\\\s+)?(20\\\\d{2})\\\\b','i'));
    if(match)return Date.UTC(Number(match[3]),NEWS_MONTHS[match[2]],Number(match[1]));
    match=normalized.match(new RegExp('\\\\b('+NEWS_MONTH_PATTERN+')\\\\s+(\\\\d{1,2})(?:st|nd|rd|th)?(?:\\\\s*(?:-|–|—|to)\\\\s*\\\\d{1,2})?,?\\\\s+(20\\\\d{2})\\\\b','i'));
    if(match)return Date.UTC(Number(match[3]),NEWS_MONTHS[match[1]],Number(match[2]));
    match=normalized.match(new RegExp('\\\\b('+NEWS_MONTH_PATTERN+')\\\\s+(20\\\\d{2})\\\\b','i'));
    if(match)return Date.UTC(Number(match[2]),NEWS_MONTHS[match[1]],1);
    const parsed=Date.parse(value);
    return Number.isFinite(parsed)?parsed:0;
  }
  function newsTimestamp(item) {
    const dateText=item?.translations?.fr?.date || item?.date || item?.translations?.en?.date || item?.translations?.pt?.date || "";
    const fromDate=parseNewsDate(dateText);
    if(fromDate)return fromDate;
    for(const key of ["publishedAt","createdAt","updatedAt"]) {
      const value=Date.parse(item?.[key]||"");
      if(Number.isFinite(value))return value;
    }
    return 0;
  }
  function sortNewsNewestFirst(items) {
    return (Array.isArray(items)?items:[]).map((item,index)=>({item,index,timestamp:newsTimestamp(item)}))
      .sort((a,b)=>b.timestamp-a.timestamp || a.index-b.index).map(entry=>entry.item);
  }
  function renderNews(container, items, language, limit=3) {
    if (!container) return;
    container.innerHTML = sortNewsNewestFirst(items).slice(0,limit).map(item => {
      const localized=item.translations?.[language]||{};
      
      const dictionary=window.SI_TRANSLATIONS?.[language]||{};
      const featured=item.id==="sirexe-2026";
      const title=localized.title||(featured?dictionary.newsEventTitle:"");
      const date=localized.date||(featured?dictionary.newsEventDate:"");
      const summary=localized.summary||(featured?dictionary.homeNewsEventText:"");
      const image=normalizeImage(item.image);
      if(!title&&!date&&!summary)return "";
      return '<article class="cms-news-card">'+(image?'<div class="cms-news-image"><img src="'+escapeHtml(image)+'" alt="" loading="lazy"></div>':'')+
        '<div class="cms-news-copy"><span class="eyebrow">'+escapeHtml(date)+'</span><h3>'+escapeHtml(title)+'</h3><p>'+escapeHtml(summary)+'</p></div></article>';
    }).join("");
  }
  function applyLocalizedContent(language) {
    if(!loadedContent)return;
    const activeLanguage=["fr","en","pt"].includes(language)?language:"fr";
    const data=loadedContent,products=data.products||{};
    if(activeLanguage==="fr") {
      $$("[data-site-home]").forEach(element=>{
        const value=data.home?.[element.dataset.siteHome];
        if(typeof value==="string" && value.trim()) {
          if(element.matches("h1[data-site-home='headline']")) {
            const spans=element.querySelectorAll(":scope > span[data-i18n]");
            const match=value.match(/^(.+?[.!?])\\s+(.+)$/) || value.match(/^(Des solutions de charbon actif)\\s+(pour les mines et l’industrie en Afrique de l’Ouest)$/i);
            if(spans.length>=2 && match) {spans[0].textContent=match[1];spans[1].textContent=match[2];}
            else element.textContent=value;
          } else element.textContent=value;
        }
      });
      const summaries={
        carbonSummary:products.carbon?.publicSummary,
        waterSummary:products.water?.publicSummary,
        airSummary:products.air?.publicSummary,
        foodSummary:products.food?.publicSummary
      };
      $$("[data-site-content]").forEach(element=>{
        const value=summaries[element.dataset.siteContent];
        if(typeof value==="string" && value.trim())element.textContent=value;
      });

    }
    const event=(Array.isArray(data.news)?data.news:[]).find(item=>item.id==="sirexe-2026");
    if(event) {
      const localized=event.translations?.[activeLanguage]||{};
      const french=event.translations?.fr||{};
      const dictionary=window.SI_TRANSLATIONS?.[activeLanguage]||{};
      $$("[data-site-event]").forEach(element=>{
        const key=element.dataset.siteEvent;
        if(key==="title") {const value=localized.title||dictionary.newsEventTitle||(french.title||event.title||"");if(value)element.textContent=value;}
        else if(key==="date") {const value=localized.date||dictionary.newsEventDate||(french.date||event.date||"");if(value)element.textContent=value;}
        else if(key==="summary") {const value=localized.summary||dictionary.homeNewsEventText||(french.summary||event.summary||"");if(value)element.textContent=value;}
        else if(key==="image"){const image=normalizeImage(event.image);if(image)element.src=image;}
      });
    }
    const pageCopy=data.pages||{};
    const translatedCopy=data.pageTranslations?.[activeLanguage]||{};
    $$("[data-cms-field]").forEach(element=>{
      const key=element.dataset.cmsField;
      const value=translatedCopy[key] || (activeLanguage === "fr" ? pageCopy[key] : "");
      if(typeof value==="string" && value.trim())element.textContent=value;
    });
    const news=sortNewsNewestFirst(Array.isArray(data.news)?data.news:[]);
    const latestSection=$("#latestContentSection");
    if(latestSection)latestSection.hidden=news.length===0;
    renderNews($("#cmsLatestContent"),news,activeLanguage,3);
    renderNews($("#cmsNewsList"),news,activeLanguage,6);
    const count=$("#cmsNewsCount");if(count)count.textContent=String(news.length);
  }
  window.SI_CMS_UPDATE_LANGUAGE = applyLocalizedContent;
  async function init() {
    try {
      const response=await fetch("/api/site-content",{headers:{"Accept":"application/json"},cache:"no-store"});
      if (!response.ok) return;
      const data=await response.json(), settings=data.settings||{}, images=settings.images||{};
      loadedContent=data;
      $$("[data-site-contact]").forEach(element=>{
        const key=element.dataset.siteContact;
        if (key==="email" && settings.email) {element.textContent=settings.email;if(element.tagName==="A")element.href="mailto:"+settings.email;}
        if (key==="managerEmail" && settings.managerEmail) {element.textContent=settings.managerEmail;if(element.tagName==="A")element.href="mailto:"+settings.managerEmail;}
        if (key==="phone" && settings.phone) {element.textContent=settings.phone;if(element.tagName==="A")element.href="tel:"+settings.phone.replace(/[^\d+]/g,"");}
        if (key==="phoneInternational" && settings.phoneInternational) {element.textContent=settings.phoneInternational;if(element.tagName==="A")element.href="tel:"+settings.phoneInternational.replace(/[^\d+]/g,"");}
        if (key==="address" && settings.address) element.textContent=settings.address;
        if (key==="manufacturerAddress" && settings.manufacturerAddress) element.textContent=settings.manufacturerAddress;
      });
      $$("[data-site-whatsapp]").forEach(element=>{
        const whatsappNumber = settings.whatsapp || "4917662176721";
        element.href="https://wa.me/"+String(whatsappNumber).replace(/\D/g,"")+"?text="+encodeURIComponent("Bonjour SI Consulting, je souhaite obtenir des renseignements.");
      });
      $$("[data-site-image]").forEach(element=>{
        const image=normalizeImage(images[element.dataset.siteImage]);
        if(image)element.src=image;
      });
      applyLocalizedContent(document.documentElement.lang || "fr");
    } catch(error) {console.warn("Dynamic site content unavailable",error);}
  }
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init);else init();
})();