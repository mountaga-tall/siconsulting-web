import { getJsonBody, getSiteContent, requireAdmin, saveSiteContent, sendJson, writeAuditEvent } from "../../lib/server.js";
export default async function handler(req,res) {
  if (!(await requireAdmin(req,res))) return;
  if (req.method === "GET") return sendJson(res,200,{content:await getSiteContent()});
  if (req.method === "PUT") {
    const body = getJsonBody(req), content = body.content;
    if (!content || typeof content !== "object" || Array.isArray(content)) return sendJson(res,400,{error:"Contenu invalide."});
    if (JSON.stringify(content).length > 250000) return sendJson(res,413,{error:"Le contenu dépasse la limite autorisée."});
    if (!content.settings || typeof content.settings !== "object" || Array.isArray(content.settings) || !Array.isArray(content.news)) return sendJson(res,400,{error:"Paramètres et actualités obligatoires."});
    if (content.pages === undefined) content.pages = {};
    if (!content.pages || typeof content.pages !== "object" || Array.isArray(content.pages)) return sendJson(res,400,{error:"Textes de pages invalides."});
    const pageEntries = Object.entries(content.pages);
    if (pageEntries.length > 80) return sendJson(res,400,{error:"Trop de champs de page."});
    const safePages = {};
    for (const [key,value] of pageEntries) {
      if (!/^[a-z][a-z0-9]*(?:\.[a-z][a-z0-9]*){1,3}$/.test(key) || typeof value !== "string" || value.length > 3000) return sendJson(res,400,{error:"Un champ de page est invalide ou trop long."});
      safePages[key] = value.trim();
    }
    content.pages = safePages;
    const incomingPageTranslations=content.pageTranslations===undefined?{}:content.pageTranslations;
    if(!incomingPageTranslations || typeof incomingPageTranslations!=="object" || Array.isArray(incomingPageTranslations)) return sendJson(res,400,{error:"Traductions de pages invalides."});
    const safePageTranslations={};
    for(const language of ["fr","en","pt"]) {
      const values=incomingPageTranslations[language] || {};
      if(!values || typeof values!=="object" || Array.isArray(values)) return sendJson(res,400,{error:"Un dictionnaire de traduction est invalide."});
      const entries=Object.entries(values);
      if(entries.length>80) return sendJson(res,400,{error:"Trop de champs traduits pour une langue."});
      safePageTranslations[language]={};
      for(const [key,value] of entries) {
        if(!/^[a-z][a-z0-9]*(?:\.[a-z][a-z0-9]*){1,3}$/.test(key) || typeof value!=="string" || value.length>3000) return sendJson(res,400,{error:"Un texte traduit est invalide ou trop long."});
        safePageTranslations[language][key]=value.trim();
      }
    }
    content.pageTranslations=safePageTranslations;
    content.news = content.news.slice(0,100).map((raw,index)=>{
      const item=raw && typeof raw==="object" && !Array.isArray(raw)?raw:{};
      const incoming=item.translations && typeof item.translations==="object" && !Array.isArray(item.translations)?item.translations:{};
      const translations={};
      for(const language of ["fr","en","pt"]) {
        const value=incoming[language] && typeof incoming[language]==="object" && !Array.isArray(incoming[language])?incoming[language]:{};
        translations[language]={
          title:String(value.title||"").slice(0,180),
          date:String(value.date||"").slice(0,80),
          summary:String(value.summary||"").slice(0,1200)
        };
      }
      return {
        id:String(item.id || ("news-"+(index+1))).slice(0,80),
        title:String(item.title || "").slice(0,180),date:String(item.date || "").slice(0,80),
        summary:String(item.summary || "").slice(0,1200),translations,
        image:String(item.image || "").slice(0,1000),published:item.published === true
      };
    });
    for (const key of ["email","managerEmail"]) {
      content.settings[key] = String(content.settings[key] || "").slice(0,180);
      if (content.settings[key] && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(content.settings[key])) return sendJson(res,400,{error:"Adresse e-mail invalide : "+key});
    }
    content.settings.phone = String(content.settings.phone || "").slice(0,50);
    content.settings.whatsapp = String(content.settings.whatsapp || "").replace(/\D/g,"").slice(0,20);
    content.updatedAt = new Date().toISOString();
    await saveSiteContent(content);
    await writeAuditEvent("update","site-content","site","Coordonnées, textes, traductions, images et actualités modifiés.");
    return sendJson(res,200,{ok:true,updatedAt:content.updatedAt});
  }
  return sendJson(res,405,{error:"Méthode non autorisée."});
}