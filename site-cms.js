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
  function renderNews(container, items, language) {
    if (!container) return;
    container.innerHTML = items.slice(0,6).map(item => {
      const localized=item.translations?.[language]||{};
      const french=item.translations?.fr||{};
      const dictionary=window.SI_TRANSLATIONS?.[language]||{};
      const featured=item.id==="sirexe-2026";
      const title=localized.title||(featured?dictionary.newsEventTitle:"")||french.title||item.title||"";
      const date=localized.date||(featured?dictionary.newsEventDate:"")||french.date||item.date||"";
      const summary=localized.summary||(featured?dictionary.homeNewsEventText:"")||french.summary||item.summary||"";
      const image=normalizeImage(item.image);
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
        if(key==="title") {const value=localized.title||dictionary.newsEventTitle||french.title||event.title||"";if(value)element.textContent=value;}
        else if(key==="date") {const value=localized.date||dictionary.newsEventDate||french.date||event.date||"";if(value)element.textContent=value;}
        else if(key==="summary") {const value=localized.summary||dictionary.homeNewsEventText||french.summary||event.summary||"";if(value)element.textContent=value;}
        else if(key==="image"){const image=normalizeImage(event.image);if(image)element.src=image;}
      });
    }
    const pageCopy=data.pages||{};
    const translatedCopy=data.pageTranslations?.[activeLanguage]||{};
    $$("[data-cms-field]").forEach(element=>{
      const key=element.dataset.cmsField;
      const value=translatedCopy[key] || pageCopy[key] || "";
      if(typeof value==="string" && value.trim())element.textContent=value;
    });
    const news=(Array.isArray(data.news)?data.news:[]).filter(item=>item.id!=="sirexe-2026");
    renderNews($("#cmsNewsList"),news,activeLanguage);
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
        const whatsappNumber = settings.phoneInternational || "+49 176 621 76 721";
        if(whatsappNumber)element.href="https://wa.me/"+String(whatsappNumber).replace(/\D/g,"")+"?text="+encodeURIComponent("Bonjour SI Consulting, je souhaite obtenir des renseignements.");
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