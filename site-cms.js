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
  function renderNews(container, items) {
    if (!container) return;
    container.innerHTML = items.slice(0,6).map(item => {
      const image=normalizeImage(item.image);
      return '<article class="cms-news-card">'+(image?'<div class="cms-news-image"><img src="'+escapeHtml(image)+'" alt="" loading="lazy"></div>':'')+
        '<div class="cms-news-copy"><span class="eyebrow">'+escapeHtml(item.date)+'</span><h3>'+escapeHtml(item.title)+'</h3><p>'+escapeHtml(item.summary)+'</p></div></article>';
    }).join("");
  }
  async function init() {
    try {
      const response=await fetch("/api/site-content",{headers:{"Accept":"application/json"},cache:"no-store"});
      if (!response.ok) return;
      const data=await response.json(), settings=data.settings||{};
      $$("[data-site-contact]").forEach(element=>{
        const key=element.dataset.siteContact;
        if (key==="email" && settings.email) {element.textContent=settings.email;if(element.tagName==="A")element.href="mailto:"+settings.email;}
        if (key==="managerEmail" && settings.managerEmail) {element.textContent=settings.managerEmail;if(element.tagName==="A")element.href="mailto:"+settings.managerEmail;}
        if (key==="phone" && settings.phone) {element.textContent=settings.phone;if(element.tagName==="A")element.href="tel:"+settings.phone.replace(/[^\d+]/g,"");}
        if (key==="phoneInternational" && settings.phoneInternational) {element.textContent=settings.phoneInternational;if(element.tagName==="A")element.href="tel:"+settings.phoneInternational.replace(/[^\d+]/g,"");}
        if (key==="address" && settings.address) element.textContent=settings.address;
        if (key==="manufacturerAddress" && settings.manufacturerAddress) element.textContent=settings.manufacturerAddress;
      });
      $$("[data-site-whatsapp]").forEach(element=>{if(settings.whatsapp)element.href="https://wa.me/"+String(settings.whatsapp).replace(/\D/g,"")+"?text="+encodeURIComponent("Bonjour SI Consulting, je souhaite obtenir des renseignements.");});
      const news=Array.isArray(data.news)?data.news:[];
      renderNews($("#cmsNewsList"),news);
      const count=$("#cmsNewsCount");if(count)count.textContent=String(news.length);
    } catch(error) {console.warn("Dynamic site content unavailable",error);}
  }
  if (document.readyState==="loading") document.addEventListener("DOMContentLoaded",init); else init();
})();